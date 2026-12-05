import { createElement, useState } from "react";
import { Linking, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { dictionaryUrl } from "../services/dictionaryLookup";
import { colors } from "../theme/tokens";

export function DictionaryLink({ word }: { word: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const href = dictionaryUrl(word);
  if (!href) return null;
  const label = `Meaning of ${word.trim()} in Wiktionary (${Platform.OS === "web" ? "opens in a new tab" : "opens in your browser"})`;
  if (Platform.OS === "web") return createElement("a", {
    href, target: "_blank", rel: "noopener noreferrer", "aria-label": label,
    "data-testid": "dictionary-lookup",
    style: { display: "inline-flex", alignItems: "center", alignSelf: "flex-start", minHeight: 44,
      maxWidth: "100%", color: colors.primary, fontSize: 16, fontWeight: 600,
      textDecoration: "underline", textUnderlineOffset: ".18em", overflowWrap: "anywhere" },
  }, "Meaning in Wiktionary ↗");
  return <View>
    <Pressable accessibilityRole="link" accessibilityLabel={label} testID="dictionary-lookup"
      style={styles.link} onPress={() => {
        setFailed(null);
        void Linking.openURL(href).catch(() => setFailed(href));
      }}>
      <Text style={styles.text}>Meaning in Wiktionary ↗</Text>
    </Pressable>
    {failed === href ? <Text accessibilityRole="alert" style={styles.error}>Could not open Wiktionary. Try again.</Text> : null}
  </View>;
}
const styles = StyleSheet.create({
  link: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  text: { color: colors.primary, fontSize: 16, fontWeight: "600", textDecorationLine: "underline" },
  error: { color: colors.ink, fontSize: 14, lineHeight: 20 },
});
