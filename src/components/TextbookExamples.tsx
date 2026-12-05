import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ProgressiveDisclosure } from "./ProgressiveDisclosure";
import { ActionButton } from "./ActionButton";
import { loadTextbookExamples, type TextbookRecord } from "../services/textbookExamples";
import { colors, spacing } from "../theme/tokens";

function Sentence({text, word}: {text: string; word: string}) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(\\b${escaped}\\b)`, "gi"));
  return <Text selectable style={styles.text}>{parts.map((part, index) =>
    <Text key={index} style={index % 2 ? styles.word : undefined}>{part}</Text>)}</Text>;
}
export function TextbookExamples({familyKey, word}: {familyKey: string; word: string}) {
  const [retry, setRetry] = useState(0);
  const [more, setMore] = useState(false);
  const [loaded, setLoaded] = useState<{key: string; record: TextbookRecord | null} | null>(null);
  const [error, setError] = useState(false);
  const key = `${familyKey}\t${word}`;
  useEffect(() => {
    let active = true;
    setError(false); setMore(false);
    void loadTextbookExamples(familyKey, word).then(record => {
      if (active) setLoaded({key, record});
    }).catch(() => {if (active) setError(true);});
    return () => {active = false;};
  }, [familyKey, word, key, retry]);
  const record = loaded?.key === key ? loaded.record : null;
  const examples = record?.examples ?? [];
  return <View testID="textbook-examples" style={styles.card}>
    <Text accessibilityRole="header" aria-level={2} style={styles.title}>Textbook examples</Text>
    {error ? <><Text style={styles.text}>Examples could not be loaded.</Text><ActionButton kind="secondary" label="Try again" onPress={() => setRetry(value => value + 1)} /></>
      : loaded?.key !== key ? <Text style={styles.note}>Loading examples…</Text>
      : examples.length ? <>
        {(more ? examples : examples.slice(0, 1)).map((example, index) => <View key={index} style={styles.example}>
          <Sentence text={example.sentence} word={word} />
          <Text style={styles.note}>{example.title}{example.location ? ` · ${example.location}` : ""}</Text>
        </View>)}
        {examples.length > 1 ? <ActionButton compact kind="secondary" label={more ? "Show fewer examples" : "Show more examples"} onPress={() => setMore(value => !value)} /> : null}
      </> : <>
        <Text style={styles.text}>No verified sentence available for this word form.</Text>
        {record?.records.length ? <ProgressiveDisclosure title="Available sources">
          {record.records.map((source, index) => <Text key={index} style={styles.note}>{source.title}{source.location ? ` · ${source.location}` : ""}</Text>)}
        </ProgressiveDisclosure> : null}
      </>}
  </View>;
}
const styles = StyleSheet.create({
  card: {padding: spacing.md, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.surface, gap: 10},
  title: {color: colors.ink, fontSize: 18, lineHeight: 24, fontWeight: "700"},
  example: {gap: 6}, text: {color: colors.ink, fontSize: 16, lineHeight: 24},
  word: {fontWeight: "700"}, note: {color: colors.muted, fontSize: 14, lineHeight: 20},
});
