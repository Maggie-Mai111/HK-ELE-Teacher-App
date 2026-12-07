import { AppModal } from "./AppModal";
import { DictionaryLink } from "./DictionaryLink";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import type { ResolvedOccurrence } from "../domain/hkele";
import { grammaticalRelationDisplay } from "../services/grammaticalRelationService";
import { textWordAction } from "../services/textReaderService";
import { colors, spacing } from "../theme/tokens";
import { useAppDimensions } from "./useAppDimensions";
import { MarkedContext } from "./MarkedContext";
import type { TextOccurrenceTools } from "../services/textReviewService";
import { ActionButton } from "./ActionButton";
import { CompoundCard } from "./CompoundCard";
import type { TeachingListStore } from "../services/teachingListService";

export function TextWordSheet({
  item,
  onClose,
  onOpenFamily,
  onRetry,
  teaching,
  occurrenceTools,
}: {
  item: ResolvedOccurrence | null;
  onClose: () => void;
  onOpenFamily: (key: string, surface: string, context: string) => void;
  onRetry: () => void;
  teaching?: TeachingListStore;
  occurrenceTools?: TextOccurrenceTools | undefined;
}) {
  const { height } = useAppDimensions();
  if (!item) return null;
  const action = textWordAction(item);
  const owners = item.owners.filter((owner) => !owner.blocked && !owner.display_blocked);
  return (
    <AppModal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View
          accessible={false}
          aria-hidden
          importantForAccessibility="no-hide-descendants"
          onStartShouldSetResponder={() => true}
          onResponderRelease={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View accessibilityViewIsModal style={[styles.sheet, { maxHeight: height - 32 }]}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" aria-level={2} style={styles.word}>
              {item.surface}
            </Text>
            <ActionButton kind="secondary" label="Close" onPress={onClose} />
          </View>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: spacing.md }}>
            {item.status !== "UNSUPPORTED" ? <DictionaryLink word={item.surface} /> : null}
            {occurrenceTools && /[A-Za-z]/.test(item.surface) ? <>
              <Text style={styles.label}>In your text</Text>
              <Text selectable style={styles.note}>{occurrenceTools.excerpt ? <MarkedContext excerpt={occurrenceTools.excerpt} /> : item.context}</Text>
              {occurrenceTools.highlights?.length ? <Text style={styles.note}>Matches {occurrenceTools.highlights.join(" · ")}</Text> : null}
            </> : null}
            {action === "compound" && item.expression && teaching ? (
              <CompoundCard
                expression={item.expression}
                teaching={teaching}
                source="Check a text"
                onOpenFamily={(key, form) => {
                  onClose();
                  onOpenFamily(key, form || item.surface, item.context);
                }}
              />
            ) : action === "choices" ? (
              <>
                <Text style={styles.note}>Choose the family that fits this sentence.</Text>
                {owners.map((owner) => (
                  <ActionButton
                    key={owner.baseword_key}
                    kind="secondary"
                    label={owner.display_family}
                    onPress={() => {
                      onClose();
                      onOpenFamily(owner.baseword_key, item.surface, item.context);
                    }}
                  />
                ))}
              </>
            ) : action === "grammar" && item.grammaticalRelation ? (
              <>
                <Text style={styles.label}>Full form</Text>
                <Text style={styles.note}>
                  {grammaticalRelationDisplay(item.grammaticalRelation)}
                </Text>
              </>
            ) : action === "offline" ? (
              <>
                <Text style={styles.note}>Connect to look up this word.</Text>
                <ActionButton
                  label="Check text again"
                  onPress={() => {
                    onClose();
                    onRetry();
                  }}
                />
              </>
            ) : (
              <Text style={styles.note}>
                {item.status === "BLOCKED"
                  ? "Check how this word is used in the sentence."
                  : item.status === "UNSUPPORTED"
                    ? "This part was not checked. You can still explore the other words."
                    : "Not automatically matched in this text. You can still explore the other words."}
              </Text>
            )}
            {occurrenceTools && /[A-Za-z]/.test(item.surface) ? (
              <ActionButton kind="secondary" label="View all occurrences" onPress={occurrenceTools.onShowOccurrences} />
            ) : null}
          </ScrollView>
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.lg,
    backgroundColor: "rgba(0,0,0,0.35)",
  },
  sheet: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 480,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: spacing.lg,
    gap: spacing.md,
  },
  heading: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: spacing.sm },
  word: { flex: 1, minWidth: 0, fontSize: 24, fontWeight: "800", color: colors.ink },
  label: { fontSize: 18, fontWeight: "700", color: colors.muted },
  note: { fontSize: 19, lineHeight: 28, color: colors.ink },
});
