import { Pressable, StyleSheet, Text, View } from "react-native";

import type { FamilyRecord } from "../domain/hkele";
import type { DisplayedWordRow } from "../services/externalLevelPresentation";
import { colors, spacing, touchTarget, typeScale } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { FamilyListBadges } from "./FamilyListBadges";

interface Props {
  family: DisplayedWordRow;
  onOpen: (family: FamilyRecord) => void;
  onAdd: (family: FamilyRecord) => void;
  added: boolean;
  canAdd?: boolean;
  selectedForm?: string | undefined;
}

export function FamilyCard({ family, onOpen, onAdd, added, canAdd = true, selectedForm }: Props) {
  const word = selectedForm || family.display_family;
  const stage = family.displayedForm.firstSeen;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open word detail for ${word}`}
        onPress={() => onOpen(family)}
        style={({ pressed }) => [styles.wordButton, pressed && styles.pressed]}
      >
        <View style={styles.identity}>
          <Text style={styles.word}>{word}</Text>
          <FamilyListBadges family={family} showOutside={false} />
        </View>
        {word !== family.display_family ? <Text style={styles.stage}>Family: {family.display_family}</Text> : null}
        {stage && stage !== "—" ? <Text style={styles.stage}>HK textbooks · {stage}</Text> : null}
      </Pressable>
      <ActionButton
        disabled={added || !canAdd}
        kind="secondary"
        label={added ? "Added" : "Add"}
        accessibilityLabel={added ? `${word} added to selected words` : `Add ${word} to selected words`}
        onPress={() => onAdd(family)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingVertical: spacing.xs, paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  wordButton: { flex: 1, minWidth: 0, minHeight: touchTarget, justifyContent: "center", gap: 2 },
  identity: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xs },
  word: { ...typeScale.section, color: colors.primary, fontWeight: "700", flexShrink: 1, textDecorationLine: "underline" },
  stage: { ...typeScale.support, color: colors.muted },
  pressed: { opacity: 0.72 },
});
