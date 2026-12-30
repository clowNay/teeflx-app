// Ships what's on master to the app's users the cheapest way that works:
//
//   node scripts/ship.mjs --message "Mere luft på forsiden" [--whats-new "…"] [--platform ios|android] [--dry-run]
//
// - JS-only change (the runtime fingerprint matches a finished production build):
//   publishes an EAS Update to the production channel. Installed apps pick it up the
//   next time they're opened; no build and no App Review.
// - Native change on iPhone (new fingerprint): builds with EAS, uploads to TestFlight, and sends
//   it to App Review with scripts/app-store-release.mjs. Bump "version" in app.json
//   first, and pass --whats-new for the App Store's "Nyheder".
// - Native change on Android: builds an .aab, which is uploaded by hand in Play Console.
// Ships both platforms, but skips Android until it has its first production build.
import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const args = process.argv.slice(2)
const arg = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined }
const dryRun = args.includes('--dry-run')
const message = arg('--message')
const whatsNew = arg('--whats-new')
if (!message) fail('--message "…" is required')

const run = (cmd, opts = {}) => execSync(cmd, { encoding: 'utf8', stdio: opts.quiet ? ['ignore', 'pipe', 'ignore'] : 'inherit', ...opts })
const q = s => `"${s.replace(/"/g, '\\"')}"`
function fail(m) { console.error(`✖ ${m}`); process.exit(1) }

if (run('git status --porcelain', { quiet: true }).trim()) fail('Commit and push first: the working tree has changes')

const json = (cmd, env) => JSON.parse(run(cmd, { quiet: true, env: { ...process.env, ...env } }))

/** Whether installed apps can take the change as an update, or need a new build. */
function check(platform) {
    // app.config.js adds the Android-only settings when APP_PLATFORM is android
    const env = { APP_PLATFORM: platform }
    const builds = json(`npx eas build:list --platform ${platform} --build-profile production --status finished --limit 20 --json --non-interactive`, env)
    const runtime = json(`npx expo-updates runtimeversion:resolve --platform ${platform}`, env).runtimeVersion
    const match = builds.find(b => b.runtimeVersion === runtime)
    console.log(`${platform}: runtime ${runtime.slice(0, 10)}… ${match ? `matches build ${match.appBuildVersion} (${match.appVersion})` : 'has no build yet'}`)
    return { platform, env, match, hasBuilds: builds.length > 0 }
}

const only = arg('--platform')
if (only && !['ios', 'android'].includes(only)) fail('--platform is ios or android')
// Android joins in by itself once it has its first production build
const plans = (only ? [only] : ['ios', 'android']).map(check).filter(p => only || p.platform === 'ios' || p.hasBuilds)

// Checked before anything is sent, so one platform isn't shipped without the other
if (plans.some(p => p.platform === 'ios' && !p.match) && !whatsNew) {
    fail('Native change: a new iPhone build goes to the App Store, so --whats-new "…" is required')
}

const version = JSON.parse(readFileSync('app.json', 'utf8')).expo.version
for (const { platform, env, match } of plans) {
    const opts = { env: { ...process.env, ...env } }
    if (match) {
        console.log(`→ ${platform}: JS-only change, publishing an EAS Update`)
        if (!dryRun) run(`npx eas update --channel production --platform ${platform} --message ${q(message)} --non-interactive`, opts)
    } else if (platform === 'ios') {
        console.log(`→ ios: native change, building ${version} and sending it to App Review`)
        if (!dryRun) {
            run('npx eas build --platform ios --profile production --auto-submit --non-interactive --wait', opts)
            run(`node scripts/app-store-release.mjs --whats-new ${q(whatsNew)}`)
        }
    } else {
        // Google only takes uploads from EAS once the first one is made by hand in Play Console
        console.log(`→ android: native change, building ${version}. Upload the .aab in Play Console`)
        if (!dryRun) run('npx eas build --platform android --profile production --non-interactive --wait', opts)
    }
}
