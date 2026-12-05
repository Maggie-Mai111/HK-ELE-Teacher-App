import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ProgressiveDisclosure } from './ProgressiveDisclosure';
import { ActionButton } from './ActionButton';
import { loadTextbookExamples, type TextbookRecord } from '../services/textbookExamples';
import { colors, spacing } from '../theme/tokens';

export function TextbookExamples({familyKey, word}: {familyKey: string; word: string}) {
  const [open, setOpen] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loaded, setLoaded] = useState<{key: string; record: TextbookRecord | null} | null>(null);
  const [error, setError] = useState(false);
  const key = `${familyKey}\t${word}`;
  useEffect(() => {
    if (!open) return;
    let active = true;
    setError(false);
    void loadTextbookExamples(familyKey, word).then(record => {
      if (active) setLoaded({key, record});
    }).catch(() => {if (active) setError(true);});
    return () => {active = false;};
  }, [familyKey, word, key, open, retry]);
  return <View testID="textbook-examples"><ProgressiveDisclosure title="Textbook examples" open={open} onOpenChange={setOpen}>
    {error ? <><Text style={styles.text}>Textbook sources could not be loaded.</Text><ActionButton kind="secondary" label="Try again" onPress={() => setRetry(value => value + 1)} /></> : loaded?.key !== key ? <Text style={styles.text}>Loading textbook sources…</Text> : loaded.record ? <>
      <Text style={styles.text}>Sources containing <Text style={styles.word}>{word}</Text>:</Text>
      {loaded.record.records.map((record, index) => <Text key={index} style={styles.text}>• {record.title}{record.location ? ` · ${record.location}` : ''}</Text>)}
      <Text style={styles.note}>Examples from the materials collected for this project. These are source references, not recommended learning years.</Text>
    </> : <Text style={styles.text}>No example available in this collection.</Text>}
  </ProgressiveDisclosure></View>;
}
const styles = StyleSheet.create({
  text: {color: colors.ink, fontSize: 16, lineHeight: 23},
  word: {fontWeight: '700'},
  note: {color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: spacing.xs},
});
