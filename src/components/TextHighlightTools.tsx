import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import type { CoverageTarget } from "../services/coverageLists";
import policy, { type ClassYear, type HighlightList, type HighlightRank, type HighlightSettings } from "../services/reader_highlight_policy.js";
import { colors, spacing } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { HighlightedText } from "./HighlightedText";
import { ProgressiveDisclosure } from "./ProgressiveDisclosure";

interface Props {
  text: string;
  results: ResolvedOccurrence[];
  settings: HighlightSettings;
  onChange: (settings: HighlightSettings) => void;
  coverageTarget: CoverageTarget;
  onWordPress: (item: ResolvedOccurrence, labels: string[]) => void;
}

function HighlightChoice<T extends string>({ title, value, options, open, onOpen, onChange }: {
  title: string; value: T; options: readonly {value: T; label: string}[];
  open: boolean; onOpen: () => void; onChange: (value: T) => void;
}) {
  return (
    <View style={styles.choices}>
      <Text style={styles.label}>{title}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{expanded:open}}
        accessibilityLabel={title + ", " + options.find(item => item.value === value)?.label}
        onPress={onOpen} style={styles.choice}>
        <Text style={styles.label}>{options.find(item => item.value === value)?.label}</Text>
        <Text aria-hidden style={styles.label}>{open ? "▴" : "▾"}</Text>
      </Pressable>
      {open ? <View accessibilityRole="radiogroup" accessibilityLabel={title}>
        {options.map(option => <Pressable key={option.value} accessibilityRole="radio"
          accessibilityState={{checked:option.value === value}} aria-checked={option.value === value}
          onPress={() => onChange(option.value)} style={styles.choice}>
          <Text style={styles.label}>{option.label}</Text>
        </Pressable>)}
      </View> : null}
    </View>
  );
}

export function TextHighlightTools({ text, results, settings, onChange, coverageTarget, onWordPress }: Props) {
  const [picker, setPicker] = useState<"rank" | "list" | "classYear" | null>(null);
  const [classYear, setClassYear] = useState<ClassYear | "">("");
  return (
    <View style={styles.box}>
      <ProgressiveDisclosure title="Highlight words" onOpenChange={() => setPicker(null)}>
        <Text style={styles.label}>Colours show HK rank bands. A dotted underline marks CPB100 sight words.</Text>
        <HighlightChoice<HighlightRank> title="HK family ranks" value={settings.rank} options={policy.rankOptions}
          open={picker==="rank"} onOpen={() => setPicker(picker==="rank" ? null : "rank")}
          onChange={rank => { onChange({...settings,rank}); setPicker(null); }} />
        <HighlightChoice<HighlightList> title="Word list" value={settings.list} options={policy.listOptions}
          open={picker==="list"} onOpen={() => setPicker(picker==="list" ? null : "list")}
          onChange={list => { onChange({...settings,list,classYear:undefined}); setPicker(null); }} />
        <Pressable accessibilityRole="checkbox" accessibilityLabel={policy.cpbLabel}
          accessibilityState={{checked:settings.cpb}} aria-checked={settings.cpb}
          onPress={() => onChange({...settings,cpb:!settings.cpb})} style={styles.checkbox}>
          <Text aria-hidden style={styles.label}>{settings.cpb ? "☑" : "☐"}</Text>
          <Text style={styles.label}>{policy.cpbLabel}</Text>
        </Pressable>
        <View style={styles.actions}>
          <ActionButton kind="secondary" label="Plain text" onPress={() => onChange(policy.plain)} />
          <ActionButton kind="secondary" label="Restore defaults" onPress={() => onChange(policy.defaults)} />
        </View>
      </ProgressiveDisclosure>
      <View style={styles.classReview}>
        <Text accessibilityRole="header" aria-level={3} style={styles.classTitle}>Review for my class</Text>
        <HighlightChoice<ClassYear | ""> title="Class year" value={classYear} options={policy.classYears}
          open={picker==="classYear"} onOpen={() => setPicker(picker==="classYear" ? null : "classYear")}
          onChange={year => {
            setClassYear(year);
            setPicker(null);
            if (settings.classYear) onChange({...settings,classYear:year || undefined});
          }} />
        <ActionButton kind="secondary" label={policy.classYearAction(classYear,Boolean(settings.classYear))}
          disabled={!classYear} onPress={() => {
            if (classYear) onChange({...settings,list:"none",classYear:settings.classYear ? undefined : classYear});
          }} />
        <Text style={styles.classNote}>Uses the first recorded year for each spelling in the Hong Kong textbooks we checked.</Text>
      </View>
      <HighlightedText text={text} results={results} settings={settings}
        coverageTarget={coverageTarget} onWordPress={onWordPress} />
    </View>
  );
}

const styles=StyleSheet.create({
  box:{gap:spacing.sm,minWidth:0},
  choices:{gap:4},
  classReview:{gap:spacing.xs,padding:spacing.sm,borderRadius:8,backgroundColor:colors.subdued,minWidth:0},
  classTitle:{color:colors.ink,fontSize:17,lineHeight:23,fontWeight:"700"},
  classNote:{color:colors.muted,fontSize:14,lineHeight:20},
  label:{color:colors.ink,fontSize:16,lineHeight:22,flexShrink:1},
  checkbox:{flexDirection:"row",alignItems:"center",gap:8,minHeight:44},
  choice:{minHeight:44,padding:8,borderWidth:1,borderColor:colors.border,borderRadius:8,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
  actions:{flexDirection:"row",flexWrap:"wrap",gap:8},
});
