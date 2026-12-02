import { useEffect, useRef, useState } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import content from "../content/teacherHelp.json";
import { colors, spacing, touchTarget, typeScale } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { guideLabel, guideSteps, guideTopics, WorkedExample, type GuideTopic } from "./WorkedExample";

const topics = Object.keys(guideTopics) as GuideTopic[];

export function TeacherHelp({
  topic, stepIndex, onStepChange, onTopicChange, hasTextWork, onClose, returnFocusLabel,
  onStartLookup, onStartText, exampleReady,
}: {
  topic: GuideTopic;
  stepIndex: number;
  onStepChange: (index: number) => void;
  onTopicChange?: (topic: GuideTopic, step?: number) => void;
  hasTextWork: boolean;
  onClose: () => void;
  returnFocusLabel: string;
  onStartLookup: () => void;
  onStartText: (exampleText: string) => void;
  exampleReady: boolean;
}) {
  const title = onTopicChange ? "Quick guide" : guideLabel(topic);
  const [listReturn,setListReturn] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const stepsRef = useRef<View>(null);
  const currentStepRef = useRef<View>(null);
  const focusSteps = () => {
    if (Platform.OS === "web") setTimeout(() => (stepsRef.current as unknown as HTMLElement | null)?.focus?.(), 0);
  };
  const chooseStep = (index: number) => {
    setStepsOpen(false);
    onStepChange(index);
    focusSteps();
  };
  useEffect(() => {
    if (stepsOpen && Platform.OS === "web") {
      const timer = setTimeout(() => (currentStepRef.current as unknown as HTMLElement | null)?.focus?.(), 0);
      return () => clearTimeout(timer);
    }
  }, [stepsOpen]);
  const last = guideSteps[topic].length - 1;
  const closeRef = useRef<View>(null);
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const timer = setTimeout(() => (closeRef.current as unknown as HTMLElement | null)?.focus?.(), 0);
    return () => {
      clearTimeout(timer);
      setTimeout(() => {
        const target = [...document.querySelectorAll<HTMLElement>('[role="button"]')].find(
          (node) => node.getAttribute("aria-label") === returnFocusLabel && node.getClientRects().length,
        );
        target?.focus({ preventScroll: true });
      }, 0);
    };
  }, [returnFocusLabel]);
  const practiceLabel = topic === "browse"
    ? "Try a word lookup"
    : (hasTextWork ? "Continue with my text" : "Try this passage");
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View role="dialog" accessibilityLabel={title} accessibilityViewIsModal style={styles.sheet}>
          <View style={styles.header}>
            <Text accessibilityRole="header" aria-level={1} style={styles.title}>{title}</Text>
            <Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel="Close help" onPress={onClose} style={styles.close}>
              <Text style={styles.closeLabel}>Close</Text>
            </Pressable>
          </View>
          {onTopicChange ? (
            <View role="tablist" accessibilityLabel="Guide topics" style={styles.topics}>
              {topics.map(item => (
                <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: topic === item }} aria-selected={topic === item}
                  onPress={() => { setStepsOpen(false); setListReturn(false); onTopicChange(item); }} style={[styles.topic, topic === item && styles.topicActive]}>
                  <Text style={[styles.topicLabel, topic === item && styles.topicLabelActive]}>{guideTopics[item]}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <Pressable ref={stepsRef} accessibilityRole="button" accessibilityLabel={`Steps, ${stepIndex + 1} of ${last + 1}`}
            aria-expanded={stepsOpen}
            accessibilityState={{ expanded: stepsOpen }} onPress={() => setStepsOpen(!stepsOpen)} style={styles.stepsToggle}>
            <Text style={styles.stepsLabel}>Steps · {stepIndex + 1} of {last + 1} {stepsOpen ? "▴" : "▾"}</Text>
          </Pressable>
          <ScrollView testID="guide-scroll" key={topic + "-" + stepIndex + "-" + stepsOpen} style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {stepsOpen ? <View style={styles.stepList}>
              <Text style={styles.stepsHint}>Choose a step to view.</Text>
              {guideSteps[topic].map((step, index) => <Pressable key={step.id}
                ref={index === stepIndex ? currentStepRef : undefined}
                accessibilityRole="button" accessibilityLabel={`Step ${index + 1}: ${step.title}`}
                aria-current={index === stepIndex ? "step" : undefined}
                accessibilityState={{ selected: index === stepIndex }}
                onPress={() => chooseStep(index)} style={[styles.stepChoice, index === stepIndex && styles.stepCurrent]}>
                <Text style={styles.stepNumber}>{index + 1}</Text>
                <Text style={styles.stepName}>{step.title}{index === stepIndex ? " · Current" : ""}</Text>
              </Pressable>)}
            </View> : <>
            {listReturn && topic === "browse" ? <ActionButton kind="secondary" label="Back to passage comparison" onPress={() => { setListReturn(false); onTopicChange?.("check",4); }} /> : null}
            <WorkedExample topic={topic} stepIndex={stepIndex} onListHelp={() => { setListReturn(true); onTopicChange?.("browse",4); }}>
              {stepIndex === 0 ? <ActionButton kind="secondary" label={practiceLabel} disabled={!exampleReady}
                onPress={topic === "browse" ? onStartLookup : () => onStartText(content.workedExample.passage)} /> : null}
            </WorkedExample>
            </>}
          </ScrollView>
          <View style={styles.footer}>
            <ActionButton kind="secondary" label="Previous" accessibilityLabel="Previous step" disabled={stepIndex === 0}
              onPress={() => chooseStep(stepIndex - 1)} />
            <Text accessibilityLiveRegion="polite" style={styles.position}>Step {stepIndex + 1} of {last + 1}</Text>
            <ActionButton label={stepIndex === last ? (topic === "browse" ? "Check a text →" : "Done") : "Next"} accessibilityLabel={stepIndex === last ? (topic === "browse" ? "Continue to Check a text" : "Finish guide") : "Next step"}
              onPress={() => {
                setStepsOpen(false);
                onStepChange(stepIndex === last ? 0 : stepIndex + 1);
                if (stepIndex === last) {
                  if (topic === "browse") { setListReturn(false); onTopicChange?.("check",0); }
                  else onClose();
                }
              }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", alignItems: "center", backgroundColor: "rgba(0,0,0,0.40)" },
  sheet: { backgroundColor: colors.surface, width: "100%", maxWidth: 500, height: "94%",
    borderTopLeftRadius: 18, borderTopRightRadius: 18, overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs,
    paddingLeft: spacing.md, paddingRight: spacing.sm, paddingVertical: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  title: { ...typeScale.section, fontWeight: "700", flex: 1, color: colors.ink },
  close: { minHeight: touchTarget, minWidth: touchTarget, paddingHorizontal: spacing.sm, justifyContent: "center" },
  closeLabel: { ...typeScale.control, fontWeight: "700", color: colors.primary },
  topics: { flexDirection: "row", gap: spacing.xs, paddingHorizontal: spacing.md, paddingTop: spacing.sm },
  topic: { flex: 1, minWidth: 0, minHeight: touchTarget, borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    alignItems: "center", justifyContent: "center", padding: spacing.xs },
  topicActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  topicLabel: { ...typeScale.control, fontWeight: "700", color: colors.ink, textAlign: "center" },
  topicLabelActive: { color: colors.surface },
  stepsToggle: { marginHorizontal: spacing.md, marginTop: spacing.xs, paddingHorizontal: spacing.sm,
    minHeight: touchTarget, justifyContent: "center", borderWidth: 1, borderColor: colors.primary, borderRadius: 8,
    backgroundColor: colors.canvas },
  stepsLabel: { ...typeScale.control, fontWeight: "700", color: colors.primary },
  stepsHint: { ...typeScale.support, color: colors.muted },
  stepList: { gap: spacing.xs },
  stepChoice: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: touchTarget,
    padding: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  stepCurrent: { borderColor: colors.primary, backgroundColor: colors.canvas },
  stepNumber: { ...typeScale.control, fontWeight: "700", color: colors.primary, minWidth: 20 },
  stepName: { ...typeScale.control, color: colors.ink, flex: 1 },
  scroll: { flexGrow: 1, flexShrink: 1, minHeight: 0 },
  body: { padding: spacing.md, gap: spacing.md },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs,
    paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  position: { ...typeScale.support, color: colors.muted, fontWeight: "700", textAlign: "center", flexShrink: 1 },
});
