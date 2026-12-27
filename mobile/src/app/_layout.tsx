import "../../global.css";
import { isRunningInExpoGo } from "expo";
import * as SplashScreen from "expo-splash-screen";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

// Claim the launch screen before Router can hide it on the first render.
void SplashScreen.preventAutoHideAsync().catch(() => {
  console.warn("Could not hold the native launch screen.");
});
if (!isRunningInExpoGo()) SplashScreen.setOptions({ fade: true, duration: 100 });

export default function Layout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Slot />
    </SafeAreaProvider>
  );
}
