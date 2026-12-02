import { useSyncExternalStore, type PropsWithChildren } from "react";
import { Text } from "react-native";
import { ActionButton } from "./ActionButton";
import { ProgressiveDisclosure } from "./ProgressiveDisclosure";
import content from "../content/teacherHelp.json";
import { getWordView, subscribeWordView } from "../services/wordView";

export function WordViewSelector({ children, onToggle }: PropsWithChildren<{ onToggle: () => void }>) {
  const familiar = useSyncExternalStore(subscribeWordView, getWordView, getWordView) === "familiar";
  return (
    <ProgressiveDisclosure title="Word options" {...(familiar ? { summary: "Browsing familiar forms" } : {})}>
      <ActionButton kind="secondary" label={familiar ? "Use all forms" : "Use familiar forms"} onPress={onToggle} />
      <Text style={{ fontSize: 16, lineHeight: 23 }}>{content.vocabularySetHint}</Text>
      {children}
    </ProgressiveDisclosure>
  );
}
