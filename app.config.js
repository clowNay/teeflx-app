// Settings that only the Android app needs. They're left out for iPhone on purpose: the
// runtime version is a fingerprint of the whole config, so an Android setting in app.json
// would also change the iPhone app's fingerprint and cut installed apps off from updates.
// EAS sets EAS_BUILD_PLATFORM while it builds; scripts/ship.mjs sets APP_PLATFORM.
const { withGradleProperties, withMainApplication } = require('expo/config-plugins')

const isAndroid = (process.env.EAS_BUILD_PLATFORM || process.env.APP_PLATFORM) === 'android'

/**
 * Keeps the app dark when the phone uses the light theme, so the phone's own buttons at the
 * bottom are light on our green. (userInterfaceStyle needs expo-system-ui on Android, and a
 * new package would change the iPhone app's fingerprint.)
 */
function withDarkTheme(config) {
    return withMainApplication(config, mod => {
        const call = 'androidx.appcompat.app.AppCompatDelegate.setDefaultNightMode(androidx.appcompat.app.AppCompatDelegate.MODE_NIGHT_YES)'
        const { contents } = mod.modResults
        if (contents.includes(call)) return mod
        if (!contents.includes('super.onCreate()')) throw new Error('withDarkTheme: no super.onCreate() in MainApplication')
        mod.modResults.contents = contents.replace('super.onCreate()', `super.onCreate()\n    ${call}`)
        return mod
    })
}

/**
 * Runs R8 on the store build: it removes unused code and shortens names. Google Play requires
 * it from February 2027. The libraries bring their own rules for what R8 must keep. Unused
 * images are not removed (shrinkResources), since React Native finds images by name.
 */
function withCodeShrinking(config) {
    return withGradleProperties(config, mod => {
        const key = 'android.enableMinifyInReleaseBuilds'
        mod.modResults = mod.modResults.filter(p => !(p.type === 'property' && p.key === key))
        mod.modResults.push({ type: 'property', key, value: 'true' })
        return mod
    })
}

module.exports = ({ config }) => {
    if (!isAndroid) return config
    return withCodeShrinking(withDarkTheme({
        ...config,
        // Our green shows behind the phone's own buttons, not a grey or white bar
        androidNavigationBar: { enforceContrast: false },
        android: {
            ...config.android,
            // Added by libraries and the template; the app only uses the camera, for scanning QR codes
            blockedPermissions: [
                'android.permission.RECORD_AUDIO',
                'android.permission.READ_EXTERNAL_STORAGE',
                'android.permission.WRITE_EXTERNAL_STORAGE',
                'android.permission.SYSTEM_ALERT_WINDOW',
            ],
        },
    }))
}
