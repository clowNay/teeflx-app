import { AppState, Platform } from 'react-native'
import * as WebBrowser from 'expo-web-browser'
import { getToken, PRODUCTION_API_HOST } from '@/lib/api'

export const GOLFER_WEB = 'https://www.teeflx.com'

/** Resolves when the golfer is back in the app after leaving it. */
function backInApp(): Promise<void> {
  return new Promise(resolve => {
    let left = AppState.currentState !== 'active'
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') { left = true; return }
      if (!left) return
      sub.remove()
      resolve()
    })
  })
}

/**
 * Opens a golfer web page in the in-app browser, already logged in: the API mints a
 * one-time handoff token from the golfer's stored DGU token, and golfer web swaps it
 * for its login cookie. Without a token the page opens and asks the golfer to log in.
 * The app has no payments of its own, so buying happens on golfer web.
 * Resolves when the golfer closes the page.
 */
export async function openGolferWeb(path: string): Promise<void> {
  let url = `${GOLFER_WEB}${path}`
  try {
    const token = await getToken()
    if (token) {
      // Always the production API: golfer web exchanges the token there
      const res = await fetch(`${PRODUCTION_API_HOST}/oauth/handoff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({}),
      })
      if (res.ok) {
        const { handoffToken } = await res.json() as { handoffToken: string }
        url += `${path.includes('?') ? '&' : '?'}handoff=${handoffToken}`
      }
    }
  } catch {
    // No handoff: the page asks the golfer to log in
  }
  // Android resolves as soon as the page opens, so wait for the golfer to come back
  const returned = Platform.OS === 'android' ? backInApp() : null
  await WebBrowser.openBrowserAsync(url, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
  })
  await returned
}
