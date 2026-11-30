import { useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import content from "../content/teacherHelp.json";
import { colors, spacing } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { ProgressiveDisclosure } from "./ProgressiveDisclosure";

export function TeacherHelp({
  mode,
  onClose,
  returnFocusLabel,
  onStartLookup,
  onStartText,
  exampleReady = true,
}: {
  mode: "guide" | "columns";
  onClose: () => void;
  returnFocusLabel: string;
  onStartLookup?: () => void;
  onStartText?: () => void;
  exampleReady?: boolean;
}) {
  const [topic, setTopic] = useState(mode);
  useEffect(() => setTopic(mode), [mode]);
  const closeRef = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const timer = setTimeout(() => (closeRef.current as unknown as HTMLElement)?.focus?.(), 0);
    return () => {
      clearTimeout(timer);
      setTimeout(() => {
        const target = [...document.querySelectorAll<HTMLElement>('[role="button"]')].find(
          (node) => node.getAttribute("aria-label") === returnFocusLabel,
        );
        target?.focus({ preventScroll: true });
      }, 0);
    };
  }, [returnFocusLabel]);
  const definitions = (
    <View style={styles.items}>
      {[
        { title: "Words and lists", rows: content.columns.slice(0, 4) },
        { title: "Frequency and ranks", rows: [...content.columns.slice(4, 6), content.columns[12]!] },
        { title: "Textbooks, grades and subject lists", rows: content.columns.slice(6, 10) },
        { title: "Word parts and actions", rows: [...content.columns.slice(10, 12), ...content.columns.slice(13)] },
      ].map(group => <ProgressiveDisclosure key={group.title} title={group.title}>
        {group.rows.map(([title, body]) => <View key={title} style={styles.item}>
          <Text style={styles.label}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </View>)}
      </ProgressiveDisclosure>)}
    </View>
  );
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss help"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View
          role="dialog"
          accessibilityLabel="Quick guide"
          accessibilityViewIsModal
          style={styles.sheet}
        >
          <View style={styles.header}>
            <Text accessibilityRole="header" aria-level={1} style={styles.title}>
              Quick guide
            </Text>
            <Pressable
              ref={closeRef}
              accessibilityRole="button"
              accessibilityLabel="Close help"
              onPress={onClose}
              style={styles.close}
            >
              <Text style={styles.closeLabel}>Close</Text>
            </Pressable>
          </View>
          <View role="tablist" accessibilityLabel="Help topics" style={styles.topics}>
            {([{ key: "guide", label: "Getting started" }, { key: "columns", label: "Word information" }] as const).map(item => (
              <Pressable key={item.key} accessibilityRole="tab" accessibilityState={{ selected: topic === item.key }} aria-selected={topic === item.key}
                onPress={() => setTopic(item.key)} style={[styles.topic, topic === item.key && styles.topicActive]}>
                <Text style={[styles.topicLabel, topic === item.key && styles.topicLabelActive]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
          <ScrollView key={topic} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {topic === "guide" ? (
              <>
                {content.steps.map((step) => {
                  const start = step.mode === "lookup" ? onStartLookup : step.mode === "text" ? onStartText : undefined;
                  return (
                    <View key={step.title} style={styles.item}>
                      <Text style={styles.label}>{step.title}</Text>
                      <Text style={styles.body}>{step.body}</Text>
                      {start && step.action ? <ActionButton label={step.action} disabled={!exampleReady} onPress={start} /> : null}
                    </View>
                  );
                })}
                {onStartText ? null : <ProgressiveDisclosure title="Try this example">
                <View style={styles.example}>
                  <Text selectable style={styles.sentence}>
                    {content.example.sentence}
                  </Text>
                  <Text style={styles.body}>{content.example.body}</Text>
                </View>
                </ProgressiveDisclosure>}
                <ProgressiveDisclosure title="Other features">
                  {content.features.map(([title, body]) => (
                    <ProgressiveDisclosure key={title} title={title!}>
                      <Text style={styles.body}>{body}</Text>
                    </ProgressiveDisclosure>
                  ))}
                </ProgressiveDisclosure>
              </>
            ) : definitions}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.sm,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    backgroundColor: colors.surface,
    width: "100%",
    maxWidth: 760,
    maxHeight: "92%",
    borderRadius: 16,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 23, lineHeight: 30, fontWeight: "800", flex: 1, color: colors.ink },
  close: { minHeight: 44, paddingHorizontal: spacing.sm, justifyContent: "center" },
  closeLabel: { fontSize: 18, fontWeight: "700", color: colors.primary },
  content: { padding: spacing.md, gap: spacing.lg },
  topics: { flexDirection: "row", gap: spacing.xs, paddingHorizontal: spacing.sm, paddingTop: spacing.sm },
  topic: { flex: 1, minHeight: 44, borderWidth: 1, borderColor: colors.border, borderRadius: 8, alignItems: "center", justifyContent: "center", padding: spacing.xs },
  topicActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  topicLabel: { fontSize: 18, lineHeight: 26, fontWeight: "700", color: colors.ink, textAlign: "center" },
  topicLabelActive: { color: colors.surface },
  items: { gap: spacing.md },
  item: { gap: spacing.xs },
  label: { fontSize: 19, fontWeight: "800", lineHeight: 27, color: colors.ink },
  body: { fontSize: 18, lineHeight: 28, color: colors.ink },
  sentence: { fontSize: 19, lineHeight: 28, fontWeight: "600", color: colors.primary },
  example: {
    gap: spacing.sm,
    backgroundColor: colors.primarySoft,
    padding: spacing.md,
    borderRadius: 12,
  },
});
