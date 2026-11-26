import { Image, StyleSheet, View } from "react-native";

import { Text } from "@/components/ui/Text";

const LOGO = require("../../../../assets/icon.png");

export function AuthHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View className="mb-8 items-center gap-5">
      <View className="items-center gap-2">
        {/* Dydis per style — className ant Image ne visur pritaikomas */}
        <Image
          source={LOGO}
          accessibilityIgnoresInvertColors
          style={styles.logo}
          resizeMode="contain"
        />
        <Text className="font-mono text-[15px] font-bold tracking-[0.2em] text-brand-600">
          DKIVS
        </Text>
      </View>
      <View className="items-center gap-2">
        <Text className="font-display text-center text-[38px] font-bold uppercase leading-10 tracking-wide text-ink">
          {title}
        </Text>
        <Text className="text-center text-[16px] leading-6 text-ink-muted">
          {subtitle}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 88, height: 88 },
});
