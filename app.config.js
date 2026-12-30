// Settings that only the Android app needs. They're left out for iPhone on purpose: the
// runtime version is a fingerprint of the whole config, so an Android setting in app.json
// would also change the iPhone app's fingerprint and cut installed apps off from updates.
// EAS sets EAS_BUILD_PLATFORM while it builds; scripts/ship.mjs sets APP_PLATFORM.
const isAndroid = (process.env.EAS_BUILD_PLATFORM || process.env.APP_PLATFORM) === 'android'

module.exports = ({ config }) => {
    if (!isAndroid) return config
    return {
        ...config,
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
    }
}
