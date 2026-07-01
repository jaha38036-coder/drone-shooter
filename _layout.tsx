import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import mobileAds from 'react-native-google-mobile-ads';
import { useEffect } from 'react';

export default function RootLayout() {
  useEffect(() => {
    mobileAds().initialize().then(() => console.log('[AdMob] Ready'));
  }, []);
  return (
    <GestureHandlerRootView style={{ flex:1 }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown:false, animation:'fade', contentStyle:{ backgroundColor:'#001122' } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="screens/GameScreen"         options={{ animation:'slide_from_bottom' }} />
          <Stack.Screen name="screens/ShopScreen" />
          <Stack.Screen name="screens/MissionsScreen" />
          <Stack.Screen name="screens/LeaderboardScreen" />
          <Stack.Screen name="screens/SkinScreen" />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
