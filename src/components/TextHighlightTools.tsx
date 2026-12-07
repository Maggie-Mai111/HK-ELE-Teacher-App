import { useAppDimensions } from "./useAppDimensions";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { choiceReturnPosition } from "./choiceReturnPosition";
import type { ResolvedOccurrence } from "../domain/hkele";
import type { CoverageTarget } from "../services/coverageLists";
import { readerMultiMarks } from "../services/readerHighlights";
import policy, { type MultiSettings } from "../services/reader_highlight_policy.js";
import { colors } from "../theme/tokens";
import { MultiChoiceSheet } from "./MultiChoiceSheet";
import { HighlightedText } from "./HighlightedText";

interface Props {
  text: string; results: ResolvedOccurrence[]; settings: MultiSettings; onChange: (s: MultiSettings) => void;
  coverageTarget: CoverageTarget; onWordPress: (item: ResolvedOccurrence, labels: string[]) => void;
  resultRef: RefObject<View | null>;
}
type Picker = "ranks" | "lists" | "grades";
const titles = {ranks: "HK family ranks", lists: "Word lists", grades: "US grade reference"};
const selectionUnits = {ranks: "band", lists: "list", grades: "grade"};
const ids = {ranks: "rank", lists: "list", grades: "yearSource"};
const options = {
  ranks: policy.rankBands.map(b => ({value: b.value, label: `HK ranks ${b.label}`, colour: b.background})),
  lists: policy.multiLists,
  grades: Array.from({length: 13}, (_, i) => ({value: String(i), label: policy.gradeLabel(String(i))})),
};
export function TextHighlightTools({text, results, settings, onChange, coverageTarget, onWordPress, resultRef}: Props) {
  const display = useAppDimensions();
  const controlsRef = useRef<View>(null);
  const [largeText, setLargeText] = useState(false);
  const rows = display.width < 360 || display.fontScale > 1.3 || largeText;
  useEffect(() => {
    if (Platform.OS !== "web" || typeof ResizeObserver === "undefined") return;
    const node = controlsRef.current as unknown as HTMLElement | null;
    if (!node) return;
    const measure = () => {
      const label = node.firstElementChild?.firstElementChild;
      if (label) setLargeText(parseFloat(getComputedStyle(label).fontSize) > 18);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node); measure();
    return () => observer.disconnect();
  }, []);
  const [picker, setPicker] = useState<Picker | null>(null);
  const triggers = useRef<Partial<Record<Picker, View | null>>>({});
  const returnPosition = useRef<() => void>(() => {});
  const counts = results.reduce((n, item) => {
    const m = readerMultiMarks(item, settings);
    return {ranks: n.ranks + Number(Boolean(m.rank)), lists: n.lists + Number(m.lists.length > 0), grades: n.grades + Number(m.year)};
  }, {ranks: 0, lists: 0, grades: 0});
  const close = () => {
    setPicker(null);
  };
  const full = (key: Picker) => options[key].filter(o => settings[key].includes(o.value)).map(o => o.label).join(", ") || "Off";
  const summary = (key: Picker) => {
    const values = settings[key];
    if (!values.length) return "Off";
    if (key === "ranks") return values.length === 6 ? "All bands" : values.length > 1 ? `${values.length} bands` : policy.rankBands.find(b => b.value === values[0])!.label;
    if (key === "grades") return values.length > 1 ? `${values.length} grades` : policy.gradeLabel(values[0]!);
    const names = policy.multiLists.filter(o => values.includes(o.value)).map(o => o.short);
    return names.join(" + ").length <= 17 ? names.join(" + ") : `${values.length} lists`;
  };
  const activeOptions = picker === "lists" ? options.lists.filter(o => !o.value.startsWith("outside:") || o.value === `outside:${coverageTarget}` || settings.lists.includes(o.value)) : picker ? options[picker] : [];
  return <View style={styles.container}>
    <View testID="highlight-tools" style={styles.tools}>
      <Text accessibilityRole="header" aria-level={3} style={styles.title}>✎ Highlight words</Text>
      <View ref={controlsRef} style={[styles.controls, rows && styles.controlRows]}>
        {(["ranks", "lists", "grades"] as const).map(key => <Pressable key={key}
          testID={`highlight-choice-${ids[key]}`} ref={node => {triggers.current[key] = node;}}
          accessibilityRole="button" aria-haspopup="dialog"
          accessibilityLabel={`${titles[key]}, ${full(key)}, ${counts[key]} words marked`}
          onPress={() => {returnPosition.current = choiceReturnPosition(triggers.current[key]); setPicker(key);}} style={[styles.control, rows && styles.controlRow, settings[key].length > 0 && styles.active]}>
          <Text style={[styles.label, rows && styles.rowLabel]}>{titles[key]} ▾</Text>
          <Text style={[styles.value, settings[key].length > 0 && (key === "ranks" ? styles.colour : key === "lists" ? styles.underline : styles.outline)]}>{summary(key)}</Text>
        </Pressable>)}
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => onChange(policy.multiPlain)} style={styles.textButton}><Text style={styles.link}>Plain text</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => onChange(policy.multiDefaults)} style={styles.textButton}><Text style={styles.link}>Restore defaults</Text></Pressable>
      </View>
    </View>
    <View ref={resultRef} testID="mark-result"><View testID="marked-passage">
      <HighlightedText text={text} results={results} settings={settings} coverageTarget={coverageTarget} onWordPress={onWordPress} />
    </View></View>
    <MultiChoiceSheet visible={picker !== null} title={picker ? titles[picker] : "Highlight words"}
      options={activeOptions} selected={picker ? settings[picker] : []}
      onChange={values => {
        if (!picker) return;
        const addedOutside = picker === "lists" ? values.find(value => value.startsWith("outside:") && !settings.lists.includes(value)) : undefined;
        const selected = addedOutside ? values.filter(value => !value.startsWith("outside:") || value === addedOutside)
          : picker === "grades" ? [...values].sort((a, b) => Number(a) - Number(b)) : values;
        onChange({...settings, [picker]: selected});
      }} onClose={close} onAfterClose={() => returnPosition.current()}
      selectAll={picker === "ranks"}
      status={picker ? `${settings[picker].length} ${selectionUnits[picker]}${settings[picker].length === 1 ? "" : "s"} · ${counts[picker]} ${counts[picker] === 1 ? "word" : "words"} marked` : ""} />
  </View>;
}
const styles = StyleSheet.create({
  container: {gap: 10, minWidth: 0},
  tools: {gap: 6, padding: 8, borderWidth: 1, borderColor: "#8EBAAA", borderRadius: 12, backgroundColor: "#F1F7F3"},
  title: {fontSize: 18, lineHeight: 24, fontWeight: "700", color: colors.primary},
  controls: {flexDirection: "row", gap: 6, flexWrap: "wrap"},
  control: {flex: 1, minWidth: 75, minHeight: 88, paddingHorizontal: 3, paddingVertical: 6, gap: 6,
    justifyContent: "space-between", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 7},
  controlRows: {flexDirection: "column", flexWrap: "nowrap"},
  controlRow: {flexGrow: 0, flexShrink: 0, flexBasis: "auto", width: "100%", alignSelf: "stretch", minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 6, flexWrap: "wrap"},
  rowLabel: {flexGrow: 1, flexShrink: 1, minWidth: 120},
  active: {borderColor: "#8EBAAA"}, label: {fontSize: 14, lineHeight: 19, fontWeight: "700", color: colors.ink},
  value: {fontSize: 14, lineHeight: 20, color: colors.primary, alignSelf: "flex-start"},
  colour: {backgroundColor: "#e1f0e7"}, underline: {borderBottomWidth: 3, borderBottomColor: "#6d3294"},
  outline: {borderWidth: 1, borderColor: "#795018", borderRadius: 3, paddingHorizontal: 2},
  actions: {flexDirection: "row", gap: 6, flexWrap: "wrap"},
  textButton: {minHeight: 44, paddingHorizontal: 6, justifyContent: "center"},
  link: {fontSize: 14, lineHeight: 20, color: colors.primary, fontWeight: "600"},
});
