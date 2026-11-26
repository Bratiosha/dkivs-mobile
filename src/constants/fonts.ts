/**
 * Šriftai (@expo-google-fonts). Įkeliami root _layout.tsx.
 *  - Barlow — tekstas (DIN tipo, kaip transporto ženklai)
 *  - Barlow Condensed — antraštės, užrašai didžiosiomis
 *  - JetBrains Mono — datos, sumos, kodai (kaip bilietuose)
 */
export const FONTS = {
  body: "Barlow_400Regular",
  bodyMedium: "Barlow_500Medium",
  bodySemibold: "Barlow_600SemiBold",
  bodyBold: "Barlow_700Bold",
  display: "BarlowCondensed_600SemiBold",
  displayBold: "BarlowCondensed_700Bold",
  mono: "JetBrainsMono_500Medium",
  monoBold: "JetBrainsMono_700Bold",
} as const;
