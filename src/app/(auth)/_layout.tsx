import { Stack } from "expo-router";

// Atsijungus pirmiausia rodomas prisijungimo ekranas
export const unstable_settings = { initialRouteName: "login" };

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
