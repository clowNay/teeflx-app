import '../global.css'
import { Stack, useRouter, useSegments } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { FLX } from '@/lib/theme'
import { useFonts } from 'expo-font'
import { Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold } from '@expo-google-fonts/barlow'
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed'

SplashScreen.preventAutoHideAsync()

function AuthGate() {
  const { isLoading, isAuthenticated } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (isLoading) return
    SplashScreen.hideAsync()

    const inAuthGroup = segments[0] === '(tabs)'
    const inOAuth = segments[0] === 'oauth'
    const inScan = segments[0] === 'scan'

    if (!isAuthenticated) {
      // Not logged in — send to login unless already on a public route
      if (inAuthGroup) router.replace('/login')
    } else {
      // Logged in — send to tabs, with or without a card (Home sells one to golfers without)
      if (!inAuthGroup && !inOAuth && !inScan) router.replace('/(tabs)/')
    }
  }, [isLoading, isAuthenticated, segments])

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: FLX.green } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="login" />
      <Stack.Screen name="oauth/callback" />
      <Stack.Screen name="scan" />
    </Stack>
  )
}

export default function RootLayout() {
  // The TEEFLX fonts (components/Text.tsx picks the face); the splash stays up until they load
  const [fontsLoaded] = useFonts({
    Barlow_400Regular, Barlow_500Medium, Barlow_600SemiBold, Barlow_700Bold,
    BarlowCondensed_800ExtraBold,
  })
  if (!fontsLoaded) return null

  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  )
}
