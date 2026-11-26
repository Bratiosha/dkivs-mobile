import { Text } from "@/components/ui/Text";
import { cn } from "@/utils/cn";

/** Lauko užrašas kaip bilieto laukuose: mažos didžiosios raidės. */
export function FieldLabel({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <Text
      className={cn(
        "font-display text-[13px] uppercase tracking-label text-ink-muted",
        className,
      )}
    >
      {children}
    </Text>
  );
}
