import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/Text";
import { FONTS } from "@/constants/fonts";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

const LOGO = require("../../../assets/icon.png");

/** Toks pat dydis kaip app.json expo-splash-screen imageWidth — perėjimas be šuolio */
const LOGO_SIZE = 160;
/** Kiek mažiausiai rodomas intro, net jei sesija atkurta greičiau */
const INTRO_MS = 2200;
const INTRO_REDUCED_MS = 600;
const EXIT_MS = 450;
/** Kiek logotipas pakyla, atlaisvindamas vietą pavadinimui */
const LOGO_RISE = 48;

const BRAND = "#0D2B4E";

/** Banga, sklindanti iš už logotipo. offset — fazės poslinkis (0–1). */
function Ripple({
  progress,
  offset,
}: {
  progress: SharedValue<number>;
  offset: number;
}) {
  const style = useAnimatedStyle(() => {
    const p = (progress.get() + offset) % 1;
    return {
      opacity: (1 - p) * 0.35,
      transform: [{ scale: 0.7 + p * 1.5 }],
    };
  });
  return <Animated.View style={[styles.ripple, style]} />;
}

/**
 * Animuotas įvadas paleidus programėlę. Pakeičia sisteminį splash ekraną
 * (tas pats logotipas, ta pati vieta), o pasibaigus atsiveria programėlė.
 *
 * ready — ar programėlė pasiruošusi (pvz. atkurta sesija); intro baigiasi
 * tik kai ready IR praėjo minimalus laikas.
 */
export function AppIntro({
  ready,
  onFinish,
}: {
  ready: boolean;
  onFinish: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [minElapsed, setMinElapsed] = useState(false);

  const logoScale = useSharedValue(1);
  const logoRise = useSharedValue(0);
  const glow = useSharedValue(0);
  const ripples = useSharedValue(0);
  const title = useSharedValue(0);
  const subtitle = useSharedValue(0);
  const bar = useSharedValue(0);
  const exit = useSharedValue(0);

  // Įžanga
  useEffect(() => {
    if (reduceMotion) {
      title.set(1);
      subtitle.set(1);
      logoRise.set(1);
    } else {
      logoScale.set(
        withSequence(
          withTiming(0.9, { duration: 160, easing: Easing.out(Easing.quad) }),
          withSpring(1.08, { damping: 7, stiffness: 140 }),
          withSpring(1, { damping: 14, stiffness: 120 }),
        ),
      );
      glow.set(
        withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }),
      );
      ripples.set(
        withDelay(
          250,
          withRepeat(
            withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }),
            -1,
          ),
        ),
      );
      logoRise.set(
        withDelay(
          550,
          withTiming(1, { duration: 600, easing: Easing.out(Easing.cubic) }),
        ),
      );
      title.set(
        withDelay(
          750,
          withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) }),
        ),
      );
      subtitle.set(
        withDelay(
          950,
          withTiming(1, { duration: 550, easing: Easing.out(Easing.cubic) }),
        ),
      );
      bar.set(
        withDelay(
          1000,
          withTiming(0.85, {
            duration: INTRO_MS - 1000,
            easing: Easing.inOut(Easing.quad),
          }),
        ),
      );
    }

    const timer = setTimeout(
      () => setMinElapsed(true),
      reduceMotion ? INTRO_REDUCED_MS : INTRO_MS,
    );
    return () => clearTimeout(timer);
  }, [reduceMotion, logoScale, glow, ripples, logoRise, title, subtitle, bar]);

  // Išėjimas
  useEffect(() => {
    if (!ready || !minElapsed) return;
    bar.set(withTiming(1, { duration: 200 }));
    exit.set(
      withDelay(
        150,
        withTiming(1, { duration: EXIT_MS, easing: Easing.in(Easing.cubic) }),
      ),
    );
    const timer = setTimeout(onFinish, EXIT_MS + 150);
    return () => clearTimeout(timer);
  }, [ready, minElapsed, bar, exit, onFinish]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: 1 - exit.get(),
  }));

  const logoStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -LOGO_RISE * logoRise.get() },
      { scale: logoScale.get() * (1 + exit.get() * 0.35) },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.get() * 0.9,
    transform: [
      { translateY: -LOGO_RISE * logoRise.get() },
      { scale: 0.5 + glow.get() * 0.5 },
    ],
  }));

  const ripplesStyle = useAnimatedStyle(() => ({
    opacity: 1 - logoRise.get() * 0.4,
    transform: [{ translateY: -LOGO_RISE * logoRise.get() }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: title.get(),
    transform: [{ translateY: (1 - title.get()) * 18 }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitle.get(),
    transform: [{ translateY: (1 - subtitle.get()) * 14 }],
  }));

  const barStyle = useAnimatedStyle(() => ({
    width: `${bar.get() * 100}%`,
  }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.container, containerStyle]}
      // Sisteminis splash paslepiamas tik kai intro jau nupieštas — be baltos blykstės
      onLayout={() => SplashScreen.hideAsync().catch(() => undefined)}
      accessibilityLabel="DKIVS — kraunama"
      accessibilityRole="progressbar"
    >
      <Animated.View style={[styles.glow, glowStyle]} />
      {!reduceMotion && (
        <Animated.View style={[styles.center, ripplesStyle]}>
          <Ripple progress={ripples} offset={0} />
          <Ripple progress={ripples} offset={0.5} />
        </Animated.View>
      )}

      <Animated.View style={logoStyle}>
        <Image source={LOGO} style={styles.logo} resizeMode="contain" />
      </Animated.View>

      <View style={styles.textBlock}>
        <Animated.View style={titleStyle}>
          <Text style={styles.title}>DKIVS</Text>
        </Animated.View>
        <Animated.View style={subtitleStyle}>
          <Text style={styles.subtitle}>Komandiruočių ir išlaidų valdymas</Text>
        </Animated.View>
        <View style={styles.track}>
          <Animated.View style={[styles.bar, barStyle]} />
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  center: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  glow: {
    position: "absolute",
    width: LOGO_SIZE * 2.2,
    height: LOGO_SIZE * 2.2,
    borderRadius: LOGO_SIZE * 1.1,
    backgroundColor: "#EAF0F7",
  },
  ripple: {
    position: "absolute",
    width: LOGO_SIZE * 1.3,
    height: LOGO_SIZE * 1.3,
    borderRadius: LOGO_SIZE * 0.65,
    borderWidth: 2,
    borderColor: BRAND,
  },
  textBlock: {
    position: "absolute",
    top: "50%",
    // Po pakilusiu logotipu
    marginTop: LOGO_SIZE / 2 - LOGO_RISE + 28,
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 40,
    letterSpacing: 8,
    color: "#0E1726",
  },
  subtitle: {
    fontFamily: FONTS.display,
    fontSize: 15,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: "#5A6577",
  },
  track: {
    marginTop: 28,
    width: 140,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#D8DDE5",
    overflow: "hidden",
  },
  bar: {
    height: 4,
    borderRadius: 2,
    // Gintarinis švieslentės akcentas
    backgroundColor: "#FFB21A",
  },
});
