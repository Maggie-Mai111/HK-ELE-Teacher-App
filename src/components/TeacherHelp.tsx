import { GuideWindowLink } from "./GuideWindowLink";
import { AppModal } from "./AppModal";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, spacing, touchTarget, typeScale } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { guideLabel, guideSteps, guideTopics, WorkedExample, type GuideTopic } from "./WorkedExample";

const topics = Object.keys(guideTopics) as GuideTopic[];

export function TeacherHelp({
  topic, stepIndex, onStepChange, onTopicChange, onClose, returnFocusLabel, standalone = false,
}: {
  topic: GuideTopic;
  stepIndex: number;
  onStepChange: (index: number) => void;
  onTopicChange?: (topic: GuideTopic, step?: number) => void;
  onClose: () => void;
  returnFocusLabel: string;
  standalone?: boolean;
}) {
  const title = onTopicChange ? "Quick guide" : guideLabel(topic);
  const [listReturn,setListReturn] = useState(false);
  const [stepsOpen, setStepsOpen] = useState(false);
  const stepsRef = useRef<View>(null);
  const currentStepRef = useRef<View>(null);
  const focusSteps = () => {
    if (Platform.OS === "web") setTimeout(() => (stepsRef.current as unknown as HTMLElement | null)?.focus?.(), 0);
  };
  const chooseStep = (index: number, nextTopic: GuideTopic = topic) => {
    setStepsOpen(false);
    if (nextTopic === topic) onStepChange(index);
    else { setListReturn(false); onTopicChange?.(nextTopic, index); }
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
  const content = (
      <View style={[styles.overlay, standalone && { backgroundColor: colors.surface }]}>
        <View accessible={false} style={StyleSheet.absoluteFill} />
        <View role="dialog" accessibilityLabel={title} accessibilityViewIsModal={!standalone} style={[styles.sheet, standalone && {height: "100%", maxWidth: 800, borderTopLeftRadius: 0, borderTopRightRadius: 0}]}>
          <View style={styles.header}>
            <Text accessibilityRole="header" aria-level={1} style={styles.title}>{title}</Text>
            <Pressable ref={closeRef} accessibilityRole="button" accessibilityLabel={standalone ? "Back to first guide step" : "Close help"} onPress={() => { if (standalone) { setStepsOpen(false); setListReturn(false); } onClose(); }} style={styles.close}>
              <Text style={styles.closeLabel}>{standalone ? "First step" : "Close"}</Text>
            </Pressable>
          </View>
          {!standalone ? <GuideWindowLink topic={topic} step={stepIndex} /> : null}
          <View style={styles.navigation}>
            <Text style={styles.chapter}>{guideTopics[topic]}</Text>
            <Pressable ref={stepsRef} accessibilityRole="button" accessibilityLabel="Guide contents"
              aria-expanded={stepsOpen} accessibilityState={{ expanded: stepsOpen }}
              onPress={() => setStepsOpen(!stepsOpen)} style={styles.contentsToggle}>
              <Text style={styles.contentsLabel}>Guide contents {stepsOpen ? "▴" : "▾"}</Text>
            </Pressable>
          </View>
          <ScrollView testID="guide-scroll" key={topic + "-" + stepIndex + "-" + stepsOpen} style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {stepsOpen ? <View style={styles.stepList}>
              <Text style={styles.stepsHint}>Choose any guide step.</Text>
              {(onTopicChange ? topics : [topic]).map(section => <View key={section} style={styles.stepList}>
                <Text accessibilityRole="header" aria-level={2} style={styles.contentsHeading}>{guideTopics[section]}</Text>
                {guideSteps[section].map((step, index) => {
                  const current = section === topic && index === stepIndex;
                  return <Pressable key={step.id} ref={current ? currentStepRef : undefined}
                    accessibilityRole="button" accessibilityLabel={`${guideTopics[section]}, step ${index + 1}: ${step.title}`}
                    aria-current={current ? "step" : undefined} accessibilityState={{ selected: current }}
                    onPress={() => chooseStep(index, section)} style={[styles.stepChoice, current && styles.stepCurrent]}>
                    <Text style={styles.stepNumber}>{index + 1}</Text>
                    <Text style={styles.stepName}>{step.title}{current ? " · Current" : ""}</Text>
                  </Pressable>;
                })}
              </View>)}
            </View> : <>
            {listReturn && topic === "browse" ? <ActionButton kind="secondary" label="Back to passage comparison" onPress={() => { setListReturn(false); onTopicChange?.("check",4); }} /> : null}
            <WorkedExample topic={topic} stepIndex={stepIndex} onListHelp={() => { setListReturn(true); onTopicChange?.("browse",4); }} />
            </>}
          </ScrollView>
          <View style={styles.footer}>
            {stepsOpen ? <ActionButton kind="secondary" label="Back to guide" onPress={() => { setStepsOpen(false); focusSteps(); }} /> : <>
            <ActionButton kind="secondary" label="Previous" accessibilityLabel="Previous step" disabled={stepIndex === 0}
              onPress={() => chooseStep(stepIndex - 1)} />
            <Text accessibilityLiveRegion="polite" style={styles.position}>Step {stepIndex + 1} of {last + 1}</Text>
            <ActionButton label={stepIndex === last ? (topic === "browse" ? "Check a text →" : (standalone ? "Start again" : "Done")) : "Next"} accessibilityLabel={stepIndex === last ? (topic === "browse" ? "Continue to Check a text" : (standalone ? "Back to first guide step" : "Finish guide")) : "Next step"}
              onPress={() => {
                setStepsOpen(false);
                onStepChange(stepIndex === last ? 0 : stepIndex + 1);
                if (stepIndex === last) {
                  if (topic === "browse") { setListReturn(false); onTopicChange?.("check",0); }
                  else onClose();
                }
              }} />
            </>}
          </View>
        </View>
      </View>
  );
  return standalone ? content : <AppModal visible transparent animationType="slide" onRequestClose={onClose}>{content}</AppModal>;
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
  navigation: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs,
    paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  chapter: { ...typeScale.support, color: colors.muted, flexShrink: 1 },
  contentsToggle: { minHeight: touchTarget, paddingHorizontal: spacing.xs, justifyContent: "center" },
  contentsLabel: { ...typeScale.support, fontWeight: "600", color: colors.ink, textDecorationLine: "underline" },
  contentsHeading: { ...typeScale.control, fontWeight: "700", color: colors.muted, marginTop: spacing.sm },
  stepsHint: { ...typeScale.support, color: colors.muted },
  stepList: { gap: spacing.xs },
  stepChoice: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: touchTarget,
    padding: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  stepCurrent: { borderColor: colors.muted, backgroundColor: colors.subdued },
  stepNumber: { ...typeScale.control, fontWeight: "700", color: colors.muted, minWidth: 20 },
  stepName: { ...typeScale.control, color: colors.ink, flex: 1 },
  scroll: { flexGrow: 1, flexShrink: 1, minHeight: 0 },
  body: { padding: spacing.md, gap: spacing.md },
  footer: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.xs,
    paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  position: { ...typeScale.support, color: colors.muted, fontWeight: "700", textAlign: "center", flexShrink: 1 },
});

