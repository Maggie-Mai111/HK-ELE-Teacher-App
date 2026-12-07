import { StyleSheet, Text, View } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import { estimatePassageReadability, readingEaseDescription, READABILITY_MIN_WORDS } from "../services/readabilityService";
import { colors } from "../theme/tokens";

export function ComplexityPanel({ text, results }: { text: string; results: ResolvedOccurrence[] }) {
  const value = estimatePassageReadability(text, results);
  const score = value.fleschReadingEase?.toFixed(1);
  return (
    <View style={styles.panel}>
      {score !== undefined ? (
        <>
          <View style={styles.metric}>
            <Text style={styles.metricLabel}><Text style={styles.score}>{score}</Text> · Flesch Reading Ease</Text>
            <Text style={styles.verdict}>{readingEaseDescription(Number(score))} on this scale</Text>
          </View>
          <Text style={styles.note}>
            A score of 65 suggests easier reading than 55. The score uses sentence length and estimated syllables.
            When choosing a text, check the key words and the reading task for your class.
          </Text>
          {value.words < 100 ? <Text style={styles.note}>Short passages give less stable estimates.</Text> : null}
        </>
      ) : (
        <Text style={styles.note}>{value.status === "NON_LATIN_TEXT"
          ? "For a readability estimate, check the English passage on its own, without Chinese or other non-Latin text."
          : `Use at least ${READABILITY_MIN_WORDS} English words to see an estimate.`}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { gap: 8, minWidth: 0 },
  note: { fontSize: 16, lineHeight: 23, color: colors.muted },
  metric: { backgroundColor: colors.subdued, borderRadius: 8, padding: 10, gap: 2 },
  metricLabel: { fontSize: 16, lineHeight: 26, color: colors.muted },
  score: { color: colors.primary, fontSize: 24, fontWeight: "800" },
  verdict: { fontSize: 16, lineHeight: 23, color: colors.ink, fontWeight: "700" },
});
