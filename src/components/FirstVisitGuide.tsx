import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing, typeScale } from "../theme/tokens";

export interface GuideActions { onFinish: () => void }
export interface GuideRun extends GuideActions { request: number; exampleText?: string | undefined }

export function GuideHint({ title, body, onFinish, finish = false, children }: GuideActions & {
  title: string; body: string; finish?: boolean; children?: ReactNode;
}) {
  return <View style={styles.box}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" aria-level={2} style={styles.title}>{title}</Text>
      <Pressable accessibilityRole="button" onPress={onFinish} style={styles.exit}>
        <Text style={styles.exitText}>{finish ? "Finish guide" : "Skip guide"}</Text>
      </Pressable>
    </View>
    <Text accessibilityLiveRegion="polite" style={styles.body}>{body}</Text>
    {children}
  </View>;
}

export function GuideEntry({ label, onPress, firstVisit = false }: { label: string; onPress: () => void; firstVisit?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} aria-haspopup="dialog" onPress={onPress}
      style={({ pressed }) => [styles.entry, pressed && styles.entryPressed]}>
      <View style={styles.entryCopy}>
        <Text style={styles.exitText}>{label}</Text>
        {firstVisit ? <Text style={styles.entryHint}>Start with a short example</Text> : null}
      </View>
      <Text aria-hidden style={styles.entryArrow}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.primarySoft, borderColor: colors.border, borderWidth: 1,
    borderLeftWidth: 4, borderLeftColor: colors.primary, borderRadius: 12, padding: spacing.md, gap: spacing.xs },
  heading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  title: { flex: 1, minWidth: 140, color: colors.ink, ...typeScale.section, fontWeight: "700" },
  body: { color: colors.ink, ...typeScale.body },
  exit: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.xs },
  exitText: { color: colors.primary, ...typeScale.control, fontWeight: "700" },
  entry: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderWidth: 1, borderColor: colors.primary,
    borderRadius: 11, backgroundColor: colors.primarySoft },
  entryPressed: { backgroundColor: colors.subdued },
  entryCopy: { flex: 1 },
  entryHint: { ...typeScale.support, color: colors.muted },
  entryArrow: { fontSize: 23, lineHeight: 25, color: colors.primary },
});
