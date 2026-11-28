import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing } from "../theme/tokens";
import { ActionButton } from "./ActionButton";

export interface GuideActions { onFinish: () => void }
export interface GuideRun extends GuideActions { request: number }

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
  return <View style={styles.box}>
    <Text accessibilityRole="header" aria-level={2} style={styles.title}>New to HK-ELE?</Text>
    <Text style={styles.body}>Try checking a short text, then choose a word to keep.</Text>
    <View style={styles.actions}>
      <ActionButton label="Try an example" onPress={onStart} />
      <ActionButton label="Not now" kind="secondary" onPress={onDismiss} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.primarySoft, borderColor: colors.border, borderWidth: 1,
    borderLeftWidth: 4, borderLeftColor: colors.primary, borderRadius: 12, padding: spacing.md, gap: spacing.xs },
  heading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  title: { flex: 1, minWidth: 140, color: colors.ink, fontSize: 20, lineHeight: 28, fontWeight: "800" },
  body: { color: colors.ink, fontSize: 18, lineHeight: 27 },
  exit: { minHeight: 44, justifyContent: "center", paddingHorizontal: spacing.xs },
  exitText: { color: colors.primary, fontSize: 18, lineHeight: 26, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
});
