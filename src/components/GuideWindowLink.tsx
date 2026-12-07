import { createElement, useState } from "react";
import { Linking, Platform, Pressable, Text, View } from "react-native";
import { guideWindowUrl, type GuideLocation } from "../services/guideWindow";
import { colors } from "../theme/tokens";

export function GuideWindowLink({ topic, step }: { topic: GuideLocation["topic"]; step: number }) {
  const [failed, setFailed] = useState(false);
  const href = guideWindowUrl(Platform.OS === "web" ? window.location.href : "https://maggie-mai111.github.io/HK-ELE-Teacher-App/", topic, step);
  const label = "Open guide in a new window";
  if (Platform.OS === "web") return createElement("a", {
    href, target: "_blank", rel: "noopener noreferrer", "aria-label": label,
    "data-testid": "guide-new-window",
    style: { display: "flex", alignItems: "center", minHeight: 44, color: colors.primary,
      fontSize: 14, textDecoration: "underline", paddingInline: 16, flexShrink: 0 },
  }, label + " ↗");
  return <View><Pressable accessibilityRole="link" accessibilityLabel={label}
    style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 16 }}
    onPress={() => { setFailed(false); void Linking.openURL(href).catch(() => setFailed(true)); }}>
    <Text style={{ color: colors.primary, textDecorationLine: "underline" }}>{label} ↗</Text>
  </Pressable>{failed ? <Text accessibilityRole="alert">Could not open the guide. Please try again.</Text> : null}</View>;
}
