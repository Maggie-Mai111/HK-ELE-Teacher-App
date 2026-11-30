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

export function GuideInvitation({ onStart, onDismiss }: { onStart: () => void; onDismiss: () => void }) {
  return <View style={styles.actions}>
    <Pressable accessibilityRole="button" onPress={onStart} style={styles.exit}>
      <Text style={[styles.exitText, styles.invite]}>Try a word lookup</Text>
    </Pressable>
    <Pressable accessibilityRole="button" onPress={onDismiss} style={styles.exit}>
      <Text style={styles.dismiss}>Not now</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.primarySoft, borderColor: colors.border, borderWidth: 1,
    borderLeftWidth: 4, borderLeftColor: colors.primary, borderRadius: 12, padding: spacing.md, gap: spacing.xs },
  heading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  title: { flex: 1, minWidth: 140, color: colors.ink, ...typeScale.section, fontWeight: "700" },
  body: { color: colors.ink, ...typeScale.body },
  exit: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.xs },
  exitText: { color: colors.primary, ...typeScale.control, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  invite: { fontWeight: "700", textDecorationLine: "underline" },
  dismiss: { color: colors.muted, ...typeScale.support },
});
