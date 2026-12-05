import { FamilyListBadges } from "./FamilyListBadges";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  type FamilyRecord,
  type HkeleRepository,
} from "../domain/hkele";
import { hasSelectedForm } from "../services/lessonSelectionPresentation";
import type { TeachingListStore } from "../services/teachingListService";
import {
  loadFamilySearchGroups,
  familySearchFormSummary,
  searchUseSummary,
  sortWordForms,
  previewWordForms,
  type FamilySearchGroup,
  type WordFormSort,
} from "../services/wordFamilySearch";
import { colors, spacing, typeScale } from "../theme/tokens";
import { ActionButton } from "./ActionButton";
import { ChoiceChip } from "./ChoiceChip";
import { ProgressiveDisclosure } from "./ProgressiveDisclosure";

interface Props {
  families: FamilyRecord[];
  query: string;
  repository: HkeleRepository;
  teaching: TeachingListStore;
  onOpenFamily: (key: string, form?: string) => void;
}
const shown = (value: unknown) =>
  value === null || value === undefined || value === "" ? "—" : String(value);

export function FamilySearchResults({
  families,
  query,
  repository,
  teaching,
  onOpenFamily,
}: Props) {
  const [groups, setGroups] = useState<FamilySearchGroup[]>([]);
  const [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [retry, setRetry] = useState(0),
    [sort, setSort] = useState<WordFormSort>("frequency-desc");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [expandedUses, setExpandedUses] = useState<Set<string>>(new Set());
  useEffect(() => {
    setSort("frequency-desc");
    setExpandedGroups(new Set());
    setExpandedUses(new Set());
  }, [query]);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setGroups([]);
    void loadFamilySearchGroups(repository, families, query)
      .then((value) => {
        if (active) setGroups(value);
      })
      .catch(() => {
        if (active) setError("We couldn't load the related words. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [repository, families, query, retry]);
  if (loading)
    return <ActivityIndicator accessibilityLabel="Loading related words" color={colors.primary} />;
  if (error)
    return (
      <View style={styles.stack}>
        <Text accessibilityRole="alert">{error}</Text>
        <ActionButton label="Try again" onPress={() => setRetry((value) => value + 1)} />
      </View>
    );
  return (
    <View style={styles.stack}>
      {groups.some(group => group.otherUse)
        ? <Text style={styles.note}>{searchUseSummary(groups)}</Text>
        : groups.length !== 1 ? <Text style={styles.note}>{familySearchFormSummary(groups, query)}</Text> : null}
      {groups.length > 0 && groups.every(group => group.otherUse) ? <Text style={styles.note}>
        No main word family is recorded for this word form. Open Other recorded use to check the available matches.
      </Text> : null}
      <ProgressiveDisclosure title="Sort words">
        <View style={styles.chips}>
          {(
            [
              ["frequency-desc", "Most frequent forms"],
              ["frequency-asc", "Least frequent forms"],
              ["az", "A–Z"],
              ["za", "Z–A"],
            ] as const
          ).map(([value, label]) => (
            <ChoiceChip
              key={value}
              label={label}
              selected={sort === value}
              onPress={() => setSort(value)}
            />
          ))}
        </View>
      </ProgressiveDisclosure>
      {groups.some((group) => group.frequencyUnavailable) ? (
        <View style={styles.stack}>
          <Text style={styles.note}>
            Frequency sorting is temporarily unavailable. You can still view and choose words.
          </Text>
          <ActionButton
            kind="secondary"
            label="Retry sorting"
            onPress={() => setRetry((value) => value + 1)}
          />
        </View>
      ) : null}
      {groups.map((group) => {
        const allRows = sortWordForms(group.forms, query, group.frequencies, sort);
        const expanded = expandedGroups.has(group.family.baseword_key);
        const preview = previewWordForms(allRows, group.family.baseword_key);
        const rows = expanded ? allRows : preview;
        const remaining = allRows.length - preview.length;
        const toggleLabel = expanded ? "Show fewer forms" : `Show ${remaining} more ${remaining === 1 ? "form" : "forms"}`;
        const content = (
          <View key={group.family.baseword_key} style={[styles.group, group.otherUse && styles.otherGroup]}>
            {group.otherUse ? <Text style={styles.note}>This word form has a separate recorded use in this family. Check its meaning before using it in your lesson.</Text> : null}
            <View style={styles.familyHeader}>
              <Text style={styles.familyLabel}>Word family</Text>
              <Text accessibilityRole="header" style={styles.heading}>{group.family.display_family}</Text>
              <FamilyListBadges family={group.family} />
            </View>
            <View style={styles.ranks}>
              <View style={styles.rankField}>
                <Text style={styles.familyLabel}>Overall family rank</Text>
                <Text style={styles.rankValue}>{shown(group.family.overall_frequency_order)}</Text>
              </View>
              <View style={styles.rankField}>
                <Text style={styles.familyLabel}>HK family rank</Text>
                <Text style={styles.rankValue}>{shown(group.family.current_hk_frequency_rank)}</Text>
              </View>
            </View>
            <View style={styles.toolbar}>
              <Text style={styles.formsCount}>{rows.length < allRows.length
                ? `${rows.length} of ${allRows.length} forms shown`
                : `${rows.length} word ${rows.length === 1 ? "form" : "forms"}`}</Text>
              {remaining > 0 ? <Pressable accessibilityRole="button"
                accessibilityLabel={toggleLabel}
                accessibilityState={{ expanded }} aria-expanded={expanded} style={styles.toggleForms}
                onPress={() => setExpandedGroups(previous => {
                  const next = new Set(previous);
                  if (next.has(group.family.baseword_key)) next.delete(group.family.baseword_key);
                  else next.add(group.family.baseword_key);
                  return next;
                })}>
                <Text style={styles.toggleLabel}>{toggleLabel}</Text>
              </Pressable> : null}
            </View>
            <View>
              {rows.map(({ form, isSearch }, index) => {
                const added = hasSelectedForm(teaching.items, group.family, form.form);
                return (
                  <View
                    key={form.form_key ?? form.normalized_form}
                    style={[styles.wordRow, index > 0 && styles.wordDivider, isSearch && styles.searchHit]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`View ${form.form}`}
                      onPress={() => onOpenFamily(group.family.baseword_key, form.form)}
                      style={styles.wordButton}
                    >
                      <Text style={styles.word}>{form.form}</Text>
                      {isSearch ? <Text style={styles.marker}>Your search</Text> : null}
                    </Pressable>
                    <ActionButton
                      kind="secondary"
                      label={added ? "Added" : "Add"}
                      accessibilityLabel={added ? `${form.form} added to selected words` : `Add ${form.form} to selected words`}
                      disabled={added || !teaching.ready}
                      onPress={() => teaching.add(group.family, form.form, "Find words")}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        );
        return group.otherUse ? <ProgressiveDisclosure
          key={group.family.baseword_key}
          title={`Other recorded use · Family: ${group.family.display_family}`}
          open={expandedUses.has(group.family.baseword_key)}
          onOpenChange={open => setExpandedUses(previous => {
            const next = new Set(previous);
            if (open) next.add(group.family.baseword_key); else next.delete(group.family.baseword_key);
            return next;
          })}
        >{content}</ProgressiveDisclosure> : content;
      })}
    </View>
  );
}
const styles = StyleSheet.create({
  stack: { gap: spacing.sm },
  otherGroup: { borderWidth: 0, padding: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  group: {
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.md,
  },
  familyHeader: { gap: 3, alignItems: "flex-start" },
  heading: { ...typeScale.pageTitle, fontWeight: "800", color: colors.ink },
  familyLabel: { ...typeScale.support, color: colors.muted },
  ranks: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, borderRadius: 9,
    backgroundColor: colors.canvas, paddingHorizontal: spacing.sm, paddingVertical: 7 },
  rankField: { flexGrow: 1, flexBasis: 90, gap: 2 },
  rankValue: { ...typeScale.section, color: colors.ink, fontWeight: "800" },
  toolbar: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: spacing.xs,
    borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 2 },
  formsCount: { ...typeScale.support, color: colors.muted },
  toggleForms: { minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  toggleLabel: { fontSize: 16, lineHeight: 22, color: colors.primary, fontWeight: "700", textDecorationLine: "underline" },
  note: { ...typeScale.body, color: colors.muted },
  wordRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  wordDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  searchHit: {
    backgroundColor: colors.primarySoft,
    borderLeftColor: colors.primary,
    borderLeftWidth: 4,
    borderRadius: 8,
  },
  wordButton: { flex: 1, minWidth: 0, minHeight: 44, justifyContent: "center" },
  word: { color: colors.primary, ...typeScale.section, fontWeight: "800", textDecorationLine: "underline" },
  marker: { color: colors.muted, fontSize: 14, lineHeight: 20 },
});
