import type { PropsWithChildren } from "react";
import { StyleSheet, Text, View } from "react-native";

import { colors, spacing, typeScale } from "../theme/tokens";

interface AppCardProps extends PropsWithChildren {
  title: string;
}

export function AppCard({ title, children }: AppCardProps) {
  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" aria-level={2} style={styles.title}>
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  title: {
    color: colors.ink,
    ...typeScale.section,
    fontWeight: "700",
  },
});
