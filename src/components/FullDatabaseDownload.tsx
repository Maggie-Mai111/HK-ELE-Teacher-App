import { useState } from "react";
import type { HkeleRepository } from "../domain/hkele";
import { StyleSheet, Text, View } from "react-native";
import { downloadFullDatabase } from "../services/fullDatabaseWorkbook";
import type { WordView } from "../services/wordView";
import { colors, spacing } from "../theme/tokens";
import { ActionButton } from "./ActionButton";

export function FullDatabaseDownload({ repository }: { repository: HkeleRepository }) {
  const [busy, setBusy] = useState<WordView | null>(null);
  const [message, setMessage] = useState("");
  const download = async (view: WordView) => {
    setBusy(view);
    setMessage("");
    try {
      await downloadFullDatabase(await repository.getDataVersion?.() ?? "", view);
      setMessage("Download started.");
    } catch {
      setMessage("We couldn't download the file. Check your connection and try again.");
    } finally {
      setBusy(null);
    }
  };
  return (
    <View style={styles.box}>
      <Text style={styles.heading}>Download the database</Text>
      {(["all", "familiar"] as const).map(view => (
        <ActionButton
          key={view} kind="secondary" disabled={busy !== null}
          label={busy === view ? "Preparing download…" : view === "all" ? "All forms (.xlsx)" : "Familiar forms (.xlsx)"}
          onPress={() => void download(view)}
        />
      ))}
      {message ? <Text accessibilityLiveRegion="polite" style={styles.note}>{message}</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  box: { gap: spacing.sm },
  heading: { color: colors.ink, fontSize: 18, fontWeight: "700" },
  note: { fontSize: 18, lineHeight: 26, color: colors.muted },
});
