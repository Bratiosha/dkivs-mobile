import { Text as RNText, type TextProps } from "react-native";

import { FONTS } from "@/constants/fonts";

/**
 * Šriftas parenkamas pagal className: font-display / font-mono ir storis
 * (font-medium / font-semibold / font-bold). Su savais šriftais Android'e
 * kiekvienam storiui reikia atskiro šrifto failo, o fontWeight jo nepakeičia.
 */
function fontFor(className = "") {
  const has = (token: string) =>
    new RegExp(`(^|\\s)${token}(\\s|$)`).test(className);
  const bold = has("font-bold") || has("font-extrabold");

  if (has("font-mono")) return bold ? FONTS.monoBold : FONTS.mono;
  if (has("font-display")) return bold ? FONTS.displayBold : FONTS.display;
  if (bold) return FONTS.bodyBold;
  if (has("font-semibold")) return FONTS.bodySemibold;
  if (has("font-medium")) return FONTS.bodyMedium;
  return FONTS.body;
}

export function Text({
  className,
  style,
  ...props
}: TextProps & { className?: string }) {
  return (
    <RNText
      className={className}
      // fontWeight „normal“ — kad Android nepastorintų jau storo šrifto
      style={[{ fontFamily: fontFor(className), fontWeight: "normal" }, style]}
      {...props}
    />
  );
}
