import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { SafeAreaView, type Edge } from "react-native-safe-area-context";

import { cn } from "@/utils/cn";

interface ScreenProps {
  children: ReactNode;
  /** Ar turinys slenkamas (formoms — taip). */
  scroll?: boolean;
  edges?: Edge[];
  className?: string;
  contentClassName?: string;
}

/** Bazinis kiekvieno ekrano apvalkalas: saugios zonos, klaviatūra, fonas. */
export function Screen({
  children,
  scroll = true,
  edges = ["top", "bottom"],
  className,
  contentClassName,
}: ScreenProps) {
  const content = scroll ? (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      contentContainerClassName={cn("flex-grow px-6 py-6", contentClassName)}
    >
      {children}
    </ScrollView>
  ) : (
    <View className={cn("flex-1 px-6 py-6", contentClassName)}>{children}</View>
  );

  return (
    <SafeAreaView
      edges={edges}
      className={cn("flex-1 bg-surface-muted", className)}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {content}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
