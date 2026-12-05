import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import { COVERAGE_LISTS, passageCoverage, type CoverageTarget } from "../services/coverageLists";
import { colors } from "../theme/tokens";
import { AppCard } from "./AppCard";
import { ActionButton } from "./ActionButton";
import { ProgressiveDisclosure } from "./ProgressiveDisclosure";
import policy from "../services/reader_highlight_policy.js";

export function PassageCoverage({ results, target, onTarget, onOutside }: {
  results: ResolvedOccurrence[]; target: CoverageTarget; onTarget: (value: CoverageTarget) => void; onOutside: () => void;
}) {
  const { included, total, outside } = passageCoverage(results, target);
  const summary = policy.comparison(included,total);
  return (
    <AppCard title="Compare with an HK-ELE list">
      <View style={styles.choices} accessibilityRole="radiogroup" accessibilityLabel="Word list to compare">
        {(["90", "95", "98"] as const).map(value => (
          <Pressable key={value} accessibilityLabel={COVERAGE_LISTS[value].label} accessibilityRole="radio"
            accessibilityState={{ checked: target === value }} aria-checked={target === value}
            style={[styles.choice, target === value && styles.selected]} onPress={() => onTarget(value)}>
            <Text style={styles.choiceText}>{value}%</Text>
          </Pressable>
        ))}
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.result}>
        {summary.value}
      </Text>
      {outside > 0 ? <ActionButton kind="secondary"
        label={summary.outsideLabel} onPress={onOutside} /> : null}
      <ProgressiveDisclosure title="Which list should I use?">
        <Text style={styles.note}>90% gives you a shorter list to plan vocabulary teaching. 95% and 98% are reading research reference points for supported and more independent reading.</Text>
        <Text style={styles.note}>In a 100-word passage, knowing 95 words leaves about 5 unfamiliar. Knowing 98 leaves about 2.</Text>
        <Text style={styles.note}>The list percentages are coverage targets in the Hong Kong text collections used to build the lists. In your text, repeated words count each time. The match in your passage is not a measure of pupil understanding.</Text>
      </ProgressiveDisclosure>
    </AppCard>
  );
}
const styles = StyleSheet.create({
  choices: { gap: 6, flexDirection: "row" },
  choice: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center", alignItems: "center",
    borderWidth: 1, borderColor: colors.border, borderRadius: 8 },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  choiceText: { fontSize: 16, fontWeight: "700", color: colors.ink },
  result: { fontSize: 18, lineHeight: 25, fontWeight: "700", color: colors.ink },
  note: { fontSize: 16, lineHeight: 22, color: colors.muted },
});
