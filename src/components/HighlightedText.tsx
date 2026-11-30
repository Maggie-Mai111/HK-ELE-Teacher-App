import { Platform, StyleSheet, Text, View } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import type { CoverageTarget } from "../services/coverageLists";
import { readerMarks } from "../services/readerHighlights";
import policy, { type HighlightSettings } from "../services/reader_highlight_policy.js";
import { textReaderSegments } from "../services/textReaderService";
import { colors, spacing, typeScale } from "../theme/tokens";

interface Props {
  text: string;
  results: ResolvedOccurrence[];
  settings: HighlightSettings;
  coverageTarget: CoverageTarget;
  onWordPress: (item: ResolvedOccurrence, labels: string[]) => void;
}

export function HighlightedText({ text, results, settings, coverageTarget, onWordPress }: Props) {
  const bands = policy.rankBands.filter(band => settings.rank === "all" || settings.rank === band.value);
  const target = policy.listForCoverage(settings.list, coverageTarget);
  const listLabel = policy.markLabel(settings,target);
  const classMode = Boolean(settings.classYear);
  const marked = new Map(results.map(item => [item.occurrenceId,readerMarks(item,settings,coverageTarget)]));
  const listCount = [...marked.values()].filter(marks => marks.list).length;
  return (
    <View style={styles.box}>
      <Text selectable style={styles.text}>
        {textReaderSegments(text,results).map(segment => {
          const item = segment.occurrence;
          if (!item) return segment.text;
          const marks = marked.get(item.occurrenceId)!;
          const labels = [
            marks.rank ? "HK family ranks " + marks.rank.label : null,
            marks.list ? listLabel : null,
            marks.cpb ? "CPB100 sight word" : null,
          ].filter((label): label is string => Boolean(label));
          const keyboard = Platform.OS === "web" ? {
            onKeyDown: (event: { key: string; preventDefault: () => void }) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onWordPress(item, labels);
              }
            },
          } : {};
          return (
            <Text key={segment.key} accessibilityRole="link" tabIndex={0}
              accessibilityLabel={[item.surface,...labels].join(", ")}
              onPress={() => onWordPress(item,labels)} {...keyboard}
              style={[
                marks.rank && {backgroundColor:marks.rank.background,color:marks.rank.foreground},
                marks.cpb && styles.cpb,
                marks.list && (classMode ? styles.classYear : marks.cpb ? styles.combined : styles.list),
              ]}>{segment.text}</Text>
          );
        })}
      </Text>
      <View accessibilityLabel="Highlight legend" style={styles.legend}>
        {bands.length ? <Text style={styles.legendItem}>HK family ranks</Text> : null}
        {bands.map(band => <Text key={band.value} style={[styles.legendItem,{backgroundColor:band.background,color:band.foreground}]}>{band.label}</Text>)}
        {classMode || settings.list !== "none" ? <Text accessibilityLiveRegion="polite" style={[styles.legendItem,classMode ? styles.classYear : styles.list]}>{listLabel} · {listCount} {classMode ? "boxed" : "marked"}</Text> : null}
        {settings.cpb ? <Text style={[styles.legendItem,styles.cpb]}>CPB100 · dotted underline</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box:{gap:spacing.sm},
  text:{color:colors.ink,...typeScale.reading},
  list:{textDecorationLine:"underline",textDecorationStyle:"solid",textDecorationColor:colors.primary},
  cpb:{textDecorationLine:"underline",textDecorationStyle:"dotted",textDecorationColor:"#5d3890"},
  combined:{textDecorationLine:"underline",textDecorationStyle:"double"},
  classYear:{boxShadow:"0 0 0 2px #795018",borderRadius:3},
  legend:{flexDirection:"row",flexWrap:"wrap",gap:spacing.xs},
  legendItem:{borderRadius:5,fontSize:14,lineHeight:20,color:colors.ink,overflow:"hidden",paddingHorizontal:spacing.xs,paddingVertical:3},
});
