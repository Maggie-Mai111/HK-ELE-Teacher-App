import { useEffect, useRef, useState, type RefObject } from "react";
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import type { CoverageTarget } from "../services/coverageLists";
import { readerLayerMarks } from "../services/readerHighlights";
import policy, { type LayerSettings } from "../services/reader_highlight_policy.js";
import { colors } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { HighlightedText } from "./HighlightedText";

interface Props {
  text: string;
  results: ResolvedOccurrence[];
  settings: LayerSettings;
  onChange: (s: LayerSettings) => void;
  coverageTarget: CoverageTarget;
  onWordPress: (item: ResolvedOccurrence, labels: string[]) => void;
  resultRef: RefObject<View | null>;
}
type Picker = "rank" | "list" | "yearSource";
const titles = { rank: "HK family ranks", list: "Word list", yearSource: "Year reference" };
const sources = [
  { value: "none", label: "No year marks" },
  { value: "hk", label: "First seen in HK textbooks" },
  { value: "us", label: "US grade reference" },
] as const;
const grades = Array.from({ length: 13 }, (_, i) => ({
  value: String(i),
  label: i ? `Grade ${i}` : "Kindergarten",
}));

export function TextHighlightTools({
  text,
  results,
  settings,
  onChange,
  coverageTarget,
  onWordPress,
  resultRef,
}: Props) {
  const [draft, setDraft] = useState<LayerSettings>(settings);
  const [picker, setPicker] = useState<Picker | null>(null);
  const triggerRefs = useRef<Partial<Record<Picker, View | null>>>({});
  useEffect(() => {
    setDraft(settings);
    setPicker(null);
  }, [settings]);
  const valid =
    draft.yearSource === "none" ||
    (draft.yearSource === "hk" ? Boolean(draft.hkYear) : draft.usGrade !== "");
  const counts = results.reduce(
    (n, item) => {
      const m = readerLayerMarks(item, settings);
      return {
        rank: n.rank + Number(Boolean(m.rank)),
        list: n.list + Number(m.list),
        yearSource: n.yearSource + Number(m.year),
      };
    },
    { rank: 0, list: 0, yearSource: 0 },
  );
  const close = () => {
    const trigger = picker ? triggerRefs.current[picker] : null;
    setPicker(null);
    setTimeout(() => {
      if (Platform.OS === "web")
        (trigger as unknown as { focus?: (o: { preventScroll: boolean }) => void })?.focus?.({
          preventScroll: true,
        });
      else trigger?.focus();
    }, 0);
  };
  const apply = (value: LayerSettings) => {
    onChange(value);
    close();
  };
  const open = (key: Picker) => {
    setDraft(settings);
    setPicker(key);
  };
  const fullLabel = (key: Picker) =>
    key === "rank"
      ? policy.rankOptions.find((x) => x.value === settings.rank)!.label
      : key === "list"
        ? policy.layerListLabel(settings)
        : policy.layerYearLabel(settings);
  const shortLabel = (key: Picker) =>
    key === "rank"
      ? settings.rank === "all"
        ? "All bands"
        : settings.rank === "off"
          ? "Off"
          : policy.rankBands.find((x) => x.value === settings.rank)!.label
      : key === "list"
        ? settings.list === "none"
          ? "Off"
          : settings.list === "cpb"
            ? "CPB100"
            : settings.list === "outside"
              ? `Outside ${settings.outsideTarget}%`
              : ["awl", "msvl"].includes(settings.list)
                ? settings.list.toUpperCase()
                : `${settings.list}% list`
        : settings.yearSource === "none"
          ? "Off"
          : settings.yearSource === "hk"
            ? `${settings.hkYear}${settings.yearMatch === "later" ? " or later" : " only"}`
            : settings.usGrade === "0"
              ? "US · K"
              : `US · Grade ${settings.usGrade}`;
  const active = (key: Picker) =>
    key === "rank"
      ? settings.rank !== "off"
      : key === "list"
        ? settings.list !== "none"
        : settings.yearSource !== "none";
  const choice = (label: string, selected: boolean, onPress: () => void, compact = false) => (
    <Pressable
      key={label}
      accessibilityRole="radio"
      accessibilityLabel={label}
      aria-checked={selected}
      accessibilityState={{ selected, checked: selected }}
      onPress={onPress}
      style={[styles.option, compact && styles.gridOption, selected && styles.selected]}
    >
      <Text style={styles.optionText}>
        {selected ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
  return (
    <View style={styles.container}>
      <View testID="highlight-tools" style={styles.tools}>
        <Text accessibilityRole="header" aria-level={3} style={styles.title}>
          ✎ Highlight words
        </Text>
        <View style={styles.controls} accessibilityLiveRegion="polite">
          {(["rank", "list", "yearSource"] as const).map((key) => (
            <Pressable
              key={key}
              testID={`highlight-choice-${key}`}
              ref={(node) => {
                triggerRefs.current[key] = node;
              }}
              accessibilityRole="button"
              aria-haspopup="dialog"
              accessibilityLabel={`${titles[key]}, ${fullLabel(key)}, ${counts[key]} words marked`}
              onPress={() => open(key)}
              style={[styles.control, active(key) && styles.active]}
            >
              <Text style={styles.label}>{titles[key]} ▾</Text>
              <Text
                style={[
                  styles.value,
                  active(key) &&
                    (key === "rank"
                      ? styles.colour
                      : key === "list"
                        ? styles.underline
                        : styles.outline),
                ]}
              >
                {shortLabel(key)}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => apply(policy.layerPlain)}
            style={styles.textButton}
          >
            <Text style={styles.link}>Plain text</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => apply(policy.layerDefaults)}
            style={styles.textButton}
          >
            <Text style={styles.link}>Restore defaults</Text>
          </Pressable>
        </View>
      </View>
      <View ref={resultRef} testID="mark-result">
        <View testID="marked-passage">
          <HighlightedText
            text={text}
            results={results}
            settings={settings}
            coverageTarget={coverageTarget}
            onWordPress={onWordPress}
          />
        </View>
      </View>
      <Modal visible={picker !== null} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <Pressable accessible={false} onPress={close} style={StyleSheet.absoluteFill} />
          <View
            role="dialog"
            accessibilityViewIsModal
            accessibilityLabel={picker ? titles[picker] : "Highlight choice"}
            style={styles.sheet}
          >
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>
                {picker ? titles[picker] : ""}
              </Text>
              <ActionButton
                compact
                kind="secondary"
                label={picker === "yearSource" ? "Cancel" : "Close choices"}
                onPress={close}
              />
            </View>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.options}>
              {picker === "rank" ? (
                <View accessibilityRole="radiogroup" accessibilityLabel="Frequency colours">
                  {policy.rankOptions.map((o) =>
                    choice(o.label, settings.rank === o.value, () =>
                      apply({ ...settings, rank: o.value }),
                    ),
                  )}
                </View>
              ) : null}
              {picker === "list" ? (
                <View accessibilityRole="radiogroup" accessibilityLabel="Word-list underlines">
                  {policy.layerListOptions.map((o) =>
                    choice(
                      o.value === "outside" ? `Outside the ${coverageTarget}% list` : o.label,
                      settings.list === o.value &&
                        (o.value !== "outside" || settings.outsideTarget === coverageTarget),
                      () =>
                        apply({
                          ...settings,
                          list: o.value,
                          ...(o.value === "outside" ? { outsideTarget: coverageTarget } : {}),
                        }),
                    ),
                  )}
                </View>
              ) : null}
              {picker === "yearSource" ? (
                <>
                  <View accessibilityRole="radiogroup" accessibilityLabel="Year reference">
                    {sources.map((o) =>
                      choice(o.label, draft.yearSource === o.value, () =>
                        setDraft({ ...draft, yearSource: o.value }),
                      ),
                    )}
                  </View>
                  {draft.yearSource !== "none" ? (
                    <View testID="year-conditions" style={styles.conditions}>
                      <Text style={styles.label}>
                        {draft.yearSource === "hk" ? "Year" : "Grade"}
                      </Text>
                      <View
                        style={styles.grid}
                        accessibilityRole="radiogroup"
                        accessibilityLabel={draft.yearSource === "hk" ? "Year" : "Grade"}
                      >
                        {draft.yearSource === "hk"
                          ? policy.classYears
                              .filter((o) => o.value)
                              .map((o) =>
                                choice(
                                  o.value,
                                  draft.hkYear === o.value,
                                  () => setDraft({ ...draft, hkYear: o.value }),
                                  true,
                                ),
                              )
                          : grades.map((o) =>
                              choice(
                                o.label,
                                draft.usGrade === o.value,
                                () => setDraft({ ...draft, usGrade: o.value }),
                                true,
                              ),
                            )}
                      </View>
                      {draft.yearSource === "hk" ? (
                        <View
                          style={styles.actions}
                          accessibilityRole="radiogroup"
                          accessibilityLabel="Match"
                        >
                          {(["only", "later"] as const).map((value) =>
                            choice(
                              `${draft.hkYear || "Selected year"}${value === "only" ? " only" : " or later"}`,
                              draft.yearMatch === value,
                              () => setDraft({ ...draft, yearMatch: value }),
                              true,
                            ),
                          )}
                        </View>
                      ) : null}
                    </View>
                  ) : null}
                </>
              ) : null}
            </ScrollView>
            {picker === "yearSource" ? (
              <ActionButton
                label="Show in text"
                disabled={!valid}
                onPress={() =>
                  apply({
                    ...settings,
                    yearSource: draft.yearSource,
                    hkYear: draft.hkYear,
                    usGrade: draft.usGrade,
                    yearMatch: draft.yearMatch,
                  })
                }
              />
            ) : (
              <Text style={styles.hint}>Choose an option to update the passage.</Text>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { gap: 10, minWidth: 0 },
  tools: {
    gap: 6,
    padding: 8,
    borderWidth: 1,
    borderColor: "#8EBAAA",
    borderRadius: 12,
    backgroundColor: "#F1F7F3",
  },
  title: { fontSize: 18, lineHeight: 24, fontWeight: "700", color: colors.primary },
  controls: { flexDirection: "row", gap: 6 },
  control: {
    flex: 1,
    minWidth: 0,
    minHeight: 88,
    paddingHorizontal: 2,
    paddingVertical: 6,
    gap: 6,
    justifyContent: "space-between",
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 7,
  },
  active: { borderColor: "#8EBAAA" },
  label: { fontSize: 14, lineHeight: 19, fontWeight: "700", color: colors.ink },
  value: { fontSize: 14, lineHeight: 20, color: colors.primary, alignSelf: "flex-start" },
  colour: { backgroundColor: "#e1f0e7" },
  underline: {
    textDecorationLine: "underline",
    textDecorationStyle: "dotted",
    textDecorationColor: "#5d3890",
  },
  outline: { borderWidth: 1, borderColor: "#795018", borderRadius: 3, paddingHorizontal: 2 },
  actions: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  textButton: { minHeight: 44, paddingHorizontal: 6, justifyContent: "center" },
  link: { fontSize: 14, lineHeight: 20, color: colors.primary, fontWeight: "600" },
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    width: "100%",
    maxWidth: 500,
    maxHeight: "85%",
    padding: 12,
    paddingBottom: 24,
    gap: 10,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: colors.surface,
  },
  heading: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  scroll: { flexShrink: 1 },
  options: { gap: 12, paddingBottom: 8 },
  option: {
    minHeight: 44,
    padding: 10,
    marginBottom: 6,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 7,
    backgroundColor: colors.surface,
  },
  optionText: { fontSize: 16, lineHeight: 22, color: colors.ink },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  gridOption: { flexGrow: 1, flexBasis: "29%", minWidth: 68 },
  conditions: { gap: 6 },
  hint: { fontSize: 14, lineHeight: 20, color: colors.muted },
});
