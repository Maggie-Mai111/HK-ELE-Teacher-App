import { Platform, StyleSheet, Text, View, type TextStyle } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import type { CoverageTarget } from "../services/coverageLists";
import { readerMultiMarks } from "../services/readerHighlights";
import policy, { type MultiSettings } from "../services/reader_highlight_policy.js";
import { textReaderSegments } from "../services/textReaderService";
import { colors, spacing, typeScale } from "../theme/tokens";
interface Props {
  text: string; results: ResolvedOccurrence[]; settings: MultiSettings; coverageTarget: CoverageTarget;
  onWordPress: (item: ResolvedOccurrence, labels: string[]) => void;
}
export function HighlightedText({text, results, settings, onWordPress}: Props) {
  const bands = policy.rankBands.filter(b => settings.ranks.includes(b.value));
  const lists = policy.multiLists.filter(l => settings.lists.includes(l.value));
  const marked = new Map(results.map(item => [item.occurrenceId, readerMultiMarks(item, settings)]));
  return <View style={styles.box}>
    <Text selectable style={styles.text}>
      {textReaderSegments(text, results).map(segment => {
        const item = segment.occurrence;
        if (!item) return segment.text;
        const marks = marked.get(item.occurrenceId)!;
        const grade = item.owners[0]?.matched_form_evidence?.external_level_reference;
        const labels = [marks.rank ? `HK family ranks ${marks.rank.label}` : null,
          ...marks.lists.map(l => l.label), marks.year ? `US grade reference: ${grade}` : null].filter((s): s is string => Boolean(s));
        const keyboard = Platform.OS === "web" ? {onKeyDown: (event: {key: string; preventDefault: () => void}) => {
          if (event.key === "Enter" || event.key === " ") {event.preventDefault(); onWordPress(item, labels);}
        }} : {};
        // A background line preserves the original inline text, selection, punctuation and wrapping.
        const underline = Platform.OS === "web" && marks.lists.length ? {
          backgroundImage: policy.underlineStyle(marks.lists), backgroundSize: "100% 3px", backgroundRepeat: "no-repeat",
          backgroundPosition: "left bottom", paddingBottom: 2, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone",
        } as unknown as TextStyle : undefined;
        return <Text key={segment.key} accessibilityRole="link" tabIndex={0}
          accessibilityLabel={[item.surface, ...labels].join(", ")} onPress={() => onWordPress(item, labels)} {...keyboard}
          style={[marks.rank && {backgroundColor: marks.rank.background, color: marks.rank.foreground}, underline, marks.year && styles.year]}>
          {Platform.OS === "web" || !marks.lists.length ? segment.text : marks.lists.map((list, index) =>
            <Text key={list.value} style={{textDecorationLine: "underline", textDecorationStyle: "double", textDecorationColor: list.colour}}>
              {segment.text.slice(Math.floor(index * segment.text.length / marks.lists.length), Math.floor((index + 1) * segment.text.length / marks.lists.length))}
            </Text>)}
        </Text>;
      })}
    </Text>
    <View accessibilityLabel="Highlight legend" style={styles.legend}>
      {bands.length ? <Text style={styles.legendItem}>HK family ranks</Text> : null}
      {bands.map(band => <Text key={band.value} style={[styles.legendItem, {backgroundColor: band.background, color: band.foreground}]}>{band.label}</Text>)}
      {lists.map(list => <Text key={list.value} style={[styles.legendItem, {borderBottomWidth: 3, borderBottomColor: list.colour}]}>{list.short}</Text>)}
      {settings.grades.length ? <Text style={[styles.legendItem, styles.year]}>US reference: {settings.grades.map(g => g === "0" ? "K" : g).join(", ")} · boxes</Text> : null}
    </View>
  </View>;
}
const styles = StyleSheet.create({
  box: {gap: spacing.sm}, text: {color: colors.ink, ...typeScale.reading},
  year: {boxShadow: "0 0 0 2px #795018", borderRadius: 3},
  legend: {flexDirection: "row", flexWrap: "wrap", gap: spacing.xs},
  legendItem: {borderRadius: 5, fontSize: 14, lineHeight: 20, color: colors.ink, paddingHorizontal: spacing.xs, paddingVertical: 3},
});
