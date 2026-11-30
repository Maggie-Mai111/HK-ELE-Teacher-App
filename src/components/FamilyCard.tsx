import { FamilyListBadges } from "./FamilyListBadges";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { type FamilyRecord } from "../domain/hkele";
import { colors, spacing } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { EvidenceBadge } from "./EvidenceBadge";
import type { DisplayedWordRow } from "../services/externalLevelPresentation";

interface Props {
  family: DisplayedWordRow;
  onOpen: (family: FamilyRecord) => void;
  onAdd: (family: FamilyRecord) => void;
  added: boolean;
  matchNote?: string;
  canAdd?: boolean;
  selectedForm?: string | undefined;
}

const shown = (value: unknown) =>
  value === null || value === undefined || value === "" ? "—" : String(value);

export function FamilyCard({
  family,
  onOpen,
  onAdd,
  added,
  matchNote,
  canAdd = true,
  selectedForm,
}: Props) {
  return (
    <View style={styles.card}>
      <Pressable
        accessibilityLabel={`Open word detail for ${selectedForm || family.display_family}`}
        accessibilityRole="button"
        onPress={() => onOpen(family)}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <View style={styles.titleRow}>
          <Text style={styles.title}>{selectedForm || family.display_family}</Text>
          <FamilyListBadges family={family} />
        </View>
        {selectedForm ? (
          <Text style={styles.match}>Family: {family.display_family}</Text>
        ) : matchNote ? (
          <Text style={styles.match}>{matchNote}</Text>
        ) : null}
        <Text style={styles.meta}>
          {selectedForm ? "Overall family rank" : "Overall family rank"}{" "}
          {shown(family.overall_frequency_order)} · HK family rank{" "}
          {shown(family.current_hk_frequency_rank)}
        </Text>
        <View style={styles.evidence}>
          <EvidenceBadge
            label="First seen in HK textbooks"
            value={family.displayedForm.firstSeen}
            tone="textbook"
          />
          <EvidenceBadge
            label="US grade reference"
            value={family.displayedForm.external}
            tone="external"
          />
        </View>
      </Pressable>
      <ActionButton
        disabled={added || !canAdd}
        kind="secondary"
        label={added ? "Selected" : "Add to selected words"}
        onPress={() => onAdd(family)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: colors.subdued,
    borderRadius: 999,
    color: colors.primary,
    fontSize: 18,
    fontWeight: "700",
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 15,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md,
  },
  match: { color: colors.accent, fontSize: 18, fontWeight: "700" },
  evidence: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs, marginTop: spacing.sm },
  meta: { color: colors.muted, fontSize: 18, lineHeight: 26, marginTop: spacing.xs },
  pressed: { opacity: 0.72 },
  title: { color: colors.ink, flex: 1, fontSize: 22, fontWeight: "700" },
  titleRow: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
});
