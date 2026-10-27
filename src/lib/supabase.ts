import "expo-sqlite/localStorage/install";

import { createClient } from "@supabase/supabase-js";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !key) {
  throw new Error(
    "Trūksta EXPO_PUBLIC_SUPABASE_URL arba EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY. " +
      "Nukopijuokite .env.example į .env.local ir įrašykite reikšmes.",
  );
}

/**
 * Supabase klientas. Sesija (tokenai) saugoma localStorage — telefone tai
 * expo-sqlite, naršyklėje — tikras localStorage. Tokenus atnaujina pats klientas.
 */
export const supabase = createClient(url, key, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Telefone tokenų atnaujinimas veikia tik kol programėlė atidaryta
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
