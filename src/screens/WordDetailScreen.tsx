import { MultiChoiceSheet } from "../components/MultiChoiceSheet";
import { choiceReturnPosition } from "../components/choiceReturnPosition";
import { ProgressiveDisclosure } from "../components/ProgressiveDisclosure";
import { academicChoices, filterRelatedForms, formGradeChoices, type FormFilters } from "../services/relatedFormFilters";
import { TextbookExamples } from "../components/TextbookExamples";
import { DictionaryLink } from "../components/DictionaryLink";
import { FamilyListBadges } from "../components/FamilyListBadges";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import { ActionButton } from "../components/ActionButton";
import { DataModeNotice } from "../components/DataModeNotice";
import type { FeedbackRequest } from "../components/FeedbackPanel";
import { GuideHint, type GuideActions } from "../components/FirstVisitGuide";
import { MarkedContext } from "../components/MarkedContext";
import type { TextOccurrenceTools } from "../services/textReviewService";
import { WordOriginsPanel } from "../components/WordOriginsPanel";
import { type FamilyDetail, type FormRecord, type HkeleRepository } from "../domain/hkele";
import { normalizeCpbSurface } from "../services/cpbService";
import { evidenceKind, evidenceTokenValues } from "../services/evidenceTokens";
import { EvidenceTokens } from "../components/EvidenceTokens";
import { teacherLevelLabel, vocabularyListLabel } from "../services/externalLevelPresentation";
import { nextBatchSize, PROGRESSIVE_BATCH_SIZE, visibleForms } from "../services/progressiveResults";
import { teacherBandLabel } from "../services/teacherLabels";
import type { TeachingListStore } from "../services/teachingListService";
import { selectedFormEvidence, selectedWordForm, type CheckedTextEvidence } from "../services/textReaderService";
import { colors, spacing, typeScale } from "../theme/tokens";

interface Props {
  guide?: GuideActions | undefined;
  onOpenSelectedWords?: () => void;
  basewordKey: string;
  selectedForm?: string;
  repository: HkeleRepository;
  teaching: TeachingListStore;
  onBack: () => void;
  onRevealWordCard: (card: View | null) => void;
  onReadWordCard: () => void;
  backLabel?: string;
  onFeedback: (request: FeedbackRequest) => void;
  textEvidence?: CheckedTextEvidence;
  textTools?: TextOccurrenceTools;
  sourceLabel?: string;
}

function DetailField({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value == null || value === "" || value === "—") return null;
  const kind = value === "No HK English textbook record" ? null : evidenceKind(label);
  return (
    <View testID="word-record" style={[styles.field, label === "US grade reference" && {flexBasis: "100%"}]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {kind ? <EvidenceTokens value={value} kind={kind} /> : <Text selectable style={styles.fieldValue}>{value}</Text>}
    </View>
  );
}

function RelatedForms({ forms, family, teaching, sourceLabel, onView }: {
  forms: FormRecord[];
  family: FamilyDetail["family"];
  teaching: TeachingListStore;
  sourceLabel: string;
  onView: (form: FormRecord) => void;
}) {
  const [limit, setLimit] = useState(PROGRESSIVE_BATCH_SIZE);
  const [filters, setFilters] = useState<FormFilters>({grades: [], lists: []});
  const [picker, setPicker] = useState<"grades" | "lists" | null>(null);
  const triggers = useRef<Partial<Record<"grades" | "lists", View | null>>>({});
  const returnPosition = useRef<() => void>(() => {});
  useEffect(() => {setFilters({grades: [], lists: []}); setLimit(PROGRESSIVE_BATCH_SIZE);}, [family.baseword_key]);
  const filtered = filterRelatedForms(forms, filters);
  const close = () => {
    setPicker(null);
  };
  const clear = () => {setFilters({grades: [], lists: []}); setLimit(PROGRESSIVE_BATCH_SIZE);};
  if (!forms.length) return null;
  const shown = visibleForms(filtered, limit);
  const saved = new Set(teaching.items.find((item) => item.basewordKey === family.baseword_key)?.selectedForms);
  return (
    <View testID="related-forms" style={styles.card}>
      <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>
        Related word forms ({forms.length.toLocaleString("en")})
      </Text>
      <View testID="form-filters" style={styles.filterRow}>
        {(["grades", "lists"] as const).map(key => <Pressable key={key} ref={node => {triggers.current[key] = node;}}
          testID={`form-filter-${key}`} accessibilityRole="button" aria-haspopup="dialog"
          accessibilityLabel={`${key === "grades" ? "US grade reference" : "AWL / MSVL"} filter, ${filters[key].length ? filters[key].length + " selected" : "All"}`}
          onPress={() => {returnPosition.current = choiceReturnPosition(triggers.current[key]); setPicker(key);}} style={styles.filterButton}>
          <Text style={styles.fieldLabel}>{key === "grades" ? "US grade reference" : "AWL / MSVL"} ▾</Text>
          <Text style={styles.formWord}>{filters[key].length ? `${filters[key].length} selected` : "All"}</Text>
        </Pressable>)}
      </View>
      <Text accessibilityLiveRegion="polite" style={styles.formNote}>{filtered.length} of {forms.length} forms match{shown.length < filtered.length ? ` · Showing ${shown.length}` : ""}</Text>
      {filters.grades.length || filters.lists.length ? <ActionButton compact kind="secondary" label="Clear filters" onPress={clear} /> : null}
      {!filtered.length ? <Text style={styles.formNote}>No word forms match these filters.</Text> : null}
      <MultiChoiceSheet visible={picker !== null} title={picker === "grades" ? "US grade reference" : "AWL / MSVL"}
        options={picker === "grades" ? formGradeChoices(forms) : academicChoices} selected={picker ? filters[picker] : []}
        onChange={values => {if (picker) {setFilters({...filters, [picker]: values}); setLimit(PROGRESSIVE_BATCH_SIZE);}}}
        onClose={close} onAfterClose={() => returnPosition.current()} status={`${filtered.length} of ${forms.length} forms match`} />
      <View>
        {shown.map((form, index) => {
          const selected = saved.has(form.form);
          const grade = teacherLevelLabel(form.external_level_reference);
          return (
            <View key={form.form_key ?? `${form.normalized_form}-${index}`} style={styles.formRow}>
              <View style={styles.formInfo}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`View ${form.form}`}
                  onPress={() => onView(form)}
                  style={styles.wordLink}
                >
                  <Text style={styles.formWord}>{form.form}</Text>
                </Pressable>
                {grade ? (
                  <View style={styles.formEvidence}><Text style={styles.formNote}>US reference</Text><EvidenceTokens value={grade} kind="external" /></View>
                ) : null}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={selected ? `${form.form} selected` : `Add ${form.form}`}
                accessibilityState={{disabled: selected || !teaching.ready}}
                disabled={selected || !teaching.ready}
                onPress={() => teaching.add(family, form.form, sourceLabel)}
                style={({ pressed }) => [styles.add, selected && styles.added, pressed && styles.pressed]}
              >
                <Text style={[styles.addText, selected && styles.formNote]}>{selected ? "Added" : "Add"}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      {shown.length < filtered.length ? (
        <ActionButton kind="secondary"
          label={`Show ${Math.min(PROGRESSIVE_BATCH_SIZE, filtered.length - limit)} more forms`}
          onPress={() => setLimit((count) => nextBatchSize(count, filtered.length, PROGRESSIVE_BATCH_SIZE))}
        />
      ) : null}
    </View>
  );
}

export function WordDetailScreen({
  basewordKey,
  repository,
  teaching,
  onBack,
  onFeedback,
  onRevealWordCard,
  onReadWordCard,
  textEvidence,
  textTools,
  selectedForm,
  backLabel = "← Back to results",
  sourceLabel = "Find words",
  guide,
  onOpenSelectedWords,
}: Props) {
  const [detail, setDetail] = useState<FamilyDetail | null>(null);
  const [dataMode, setDataMode] = useState(() => repository.getDataMode());
  const [error, setError] = useState("");
  const [viewedForm, setViewedForm] = useState<FormRecord | null>(null);
  const cardRef = useRef<View>(null);

  useEffect(() => {
    let active = true;
    setDetail(null);
    setError("");
    setViewedForm(null);
    void repository.getFamily(basewordKey).then((value) => {
      if (!active) return;
      setDetail(value);
      setDataMode(repository.getDataMode());
    }).catch(() => {
      if (!active) return;
      setDataMode(repository.getDataMode());
      setError("We couldn't load this word. Check your connection and open it again.");
    });
    return () => { active = false; };
  }, [basewordKey, repository, selectedForm]);

  if (!detail) {
    return <View style={styles.content}>
      <View style={styles.back}><ActionButton kind="secondary" label={backLabel} onPress={onBack} /></View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text>
        : <ActivityIndicator accessibilityLabel="Loading word detail" color={colors.primary} size="large" />}
    </View>;
  }

  const { family, forms } = detail;
  const originalWord = selectedForm || family.display_family;
  const originalForm = selectedWordForm(forms, originalWord);
  const activeForm = viewedForm ?? originalForm;
  const chosenWord = viewedForm?.form ?? originalWord;
  const isOriginal = viewedForm == null;
  const hasOccurrenceContext = isOriginal && textTools && normalizeCpbSurface(chosenWord) === normalizeCpbSurface(textTools.surface);
  const inList = teaching.items.some(
    (item) => item.basewordKey === family.baseword_key && item.selectedForms.includes(chosenWord),
  );
  const evidence = selectedFormEvidence(activeForm);
  const rankBand = teacherBandLabel(family.current_hk_frequency_band);
  const hkRank = [family.current_hk_frequency_rank, rankBand].filter((value) => value != null && value !== "").join(" · ");
  const subjectNames = evidenceTokenValues(evidence.msvl, "subject");
  const msvl = subjectNames.length ? subjectNames.join(" · ") : vocabularyListLabel(evidence.msvl);
  const subjectLinks = vocabularyListLabel(evidence.subjects).split(/[;,|·]/)
    .map((value) => value.trim()).filter((value) => value && value !== "—")
    .flatMap((value) => {
      const names = evidenceTokenValues(value, "subject");
      return names.length ? names : [value];
    }).filter((value) => !subjectNames.includes(value));
  const wordParts = [
    { label: "Greek/Latin root", value: evidence.root },
    { label: "Root meaning", value: evidence.meaning },
    { label: "Prefix", value: evidence.prefix },
    { label: "Suffix", value: evidence.suffix },
  ];
  // Keep US-reference forms together after the original selected word.
  const relatedForms = [
    ...(viewedForm && originalForm ? [originalForm] : []),
    ...forms.filter((form) => form.external_level_reference),
    ...forms.filter((form) => !form.external_level_reference),
  ];
  const otherForms = [...new Set(relatedForms)].filter((form) => form !== activeForm);
  const feedback = (kind: FeedbackRequest["kind"]) => onFeedback({
    kind,
    context: {
      product: "App/PWA",
      page: "Word detail",
      family: family.display_family,
      familyKey: family.baseword_key,
      word: activeForm?.form ?? chosenWord,
      registeredForms: forms.map((form) => form.form),
    },
  });

  const selectionActions = <View style={styles.selectionActions}>
        <ActionButton disabled={inList || !teaching.ready} label={inList ? "Selected" : "Add to selected words"}
          accessibilityLabel={inList ? "Selected" : `Add ${chosenWord} to selected words`}
          onPress={() => teaching.add(family, chosenWord, sourceLabel)}
        />
        {hasOccurrenceContext ? (
          <ActionButton kind="secondary" label="View all occurrences" onPress={textTools.onShowOccurrences} />
        ) : null}
  </View>;

  return (
    <View style={styles.content}>
      <View style={styles.back}><ActionButton kind="secondary" label={backLabel} onPress={onBack} /></View>
      <View ref={cardRef} tabIndex={-1} style={styles.card}>
        <View style={styles.identity} testID="word-identity">
          <Text accessibilityRole="header" aria-level={1} style={styles.heading}>{chosenWord}</Text>
          <Text style={styles.family}>Word family · {family.display_family}</Text>
          <FamilyListBadges family={family} />
          <DictionaryLink word={activeForm?.form ?? chosenWord} />
        </View>
        {isOriginal && textEvidence?.context ? (
          <View style={styles.contextBox}>
            <Text style={styles.fieldLabel}>In your text</Text>
            <Text selectable style={styles.context}>
              {hasOccurrenceContext && textTools.excerpt ? <MarkedContext excerpt={textTools.excerpt} /> : textEvidence.context}
            </Text>
            {hasOccurrenceContext && textTools.highlights?.length ? (
              <Text style={styles.fieldLabel}>Matches {textTools.highlights.join(" · ")}</Text>
            ) : null}
          </View>
        ) : null}
        {isOriginal && textEvidence?.context ? selectionActions : null}
        <DataModeNotice mode={dataMode} />
        <View style={styles.recordsHead}>
          <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>Teaching records</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="How to read this card" onPress={onReadWordCard} style={styles.cardHelp}>
            <Text style={styles.feedbackText}>How to read this card</Text>
          </Pressable>
        </View>
        <View style={styles.fields}>
          <DetailField label="US grade reference" value={teacherLevelLabel(activeForm?.external_level_reference)} />
          <DetailField label="Academic Word List (AWL)" value={evidence.awl ? "Listed" : null} />
          <DetailField label="Middle School Vocabulary List (MSVL)" value={msvl} />
          <DetailField label="Subject links" value={subjectLinks.join(" · ")} />
          <DetailField label="HK family rank / band" value={hkRank} />
          <DetailField label="Overall family rank" value={family.overall_frequency_order} />
          {wordParts.map(({label,value}) => <DetailField key={label} label={label} value={value} />)}
        </View>
        {typeof family.overall_frequency_value === "number" && Number.isFinite(family.overall_frequency_value) ? (
          <ProgressiveDisclosure title="Frequency details"><Text selectable style={styles.formNote}>Combined frequency score: {family.overall_frequency_value.toFixed(3)}. This score determines the overall family rank.</Text></ProgressiveDisclosure>
        ) : null}
        {guide && isOriginal ? (
          <GuideHint title="Choose and keep a word" finish onFinish={guide.onFinish}
            body={inList ? "Saved. Open Selected words to add a note, copy your list or download Excel." : "Scroll to Related word forms to compare word forms, or tap Add to selected words to keep this one."}>
            {inList && onOpenSelectedWords ? <ActionButton label="Open Selected words" onPress={onOpenSelectedWords} /> : null}
          </GuideHint>
        ) : null}
        {!isOriginal || !textEvidence?.context ? selectionActions : null}
      </View>
      <TextbookExamples key={`${basewordKey}\t${activeForm?.normalized_form ?? chosenWord}`} familyKey={basewordKey} word={activeForm?.normalized_form ?? chosenWord} />
      <RelatedForms family={family} forms={otherForms} teaching={teaching} sourceLabel={sourceLabel}
        onView={(form) => {
          setViewedForm(form === originalForm ? null : form);
          onRevealWordCard(cardRef.current);
        }}
      />
      {activeForm ? (
        <WordOriginsPanel familyKey={basewordKey} word={activeForm.form} normalizedForm={activeForm.normalized_form} repository={repository} />
      ) : null}
      <View style={styles.feedback}>
        <Pressable accessibilityRole="button" style={styles.feedbackLink} onPress={() => feedback("rating")}>
          <Text style={styles.feedbackText}>Rate this word</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.feedbackLink} onPress={() => feedback("report")}>
          <Text style={styles.feedbackText}>Report a problem</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  selectionActions: {gap: 8},
  filterRow: {flexDirection: "row", flexWrap: "wrap", gap: 8},
  filterButton: {flex: 1, minWidth: 120, minHeight: 70, borderWidth: 1, borderColor: colors.border,
    borderRadius: 8, padding: 8, gap: 4, justifyContent: "space-between"},
  content: { gap: spacing.sm, padding: spacing.md, minWidth: 0 },
  back: { alignSelf: "flex-start" },
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: 14, borderWidth: 1,
    gap: spacing.sm, padding: spacing.md, minWidth: 0 },
  identity: { gap: 4, alignItems: "flex-start" },
  heading: { color: colors.ink, ...typeScale.wordTitle, fontWeight: "700", maxWidth: "100%" },
  family: { color: colors.muted, ...typeScale.support },
  listBadge: { backgroundColor: colors.primarySoft, color: colors.primary, borderRadius: 8, overflow: "hidden",
    paddingHorizontal: 9, paddingVertical: 4, fontSize: 15, lineHeight: 20, fontWeight: "700", maxWidth: "100%" },
  fields: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.sm, rowGap: 0 },
  field: { flexBasis: "46%", flexGrow: 1, minWidth: 0, paddingVertical: 7, gap: 2,
    borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
  fieldLabel: { color: colors.muted, ...typeScale.support, fontWeight: "600" },
  fieldValue: { color: colors.ink, ...typeScale.body, fontWeight: "600" },
  contextBox: { backgroundColor: colors.canvas, borderRadius: 8, padding: spacing.sm, gap: 2 },
  context: { color: colors.ink, fontSize: 17, lineHeight: 25 },
  feedback: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.md },
  recordsHead: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", columnGap: spacing.sm },
  cardHelp: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  feedbackLink: { justifyContent: "center", minHeight: 44 },
  feedbackText: { color: colors.primary, fontSize: 15, lineHeight: 22, textDecorationLine: "underline" },
  sectionTitle: { color: colors.ink, ...typeScale.section, fontWeight: "700" },
  formRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingVertical: 6,
    borderTopColor: colors.border, borderTopWidth: StyleSheet.hairlineWidth },
  formInfo: { flex: 1, minWidth: 0 },
  formEvidence: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 5, paddingVertical: 2 },
  wordLink: { justifyContent: "center", minHeight: 44, alignSelf: "stretch" },
  formWord: { color: colors.primary, fontSize: 19, lineHeight: 24, fontWeight: "800", textDecorationLine: "underline" },
  formNote: { color: colors.muted, fontSize: 15, lineHeight: 21 },
  formRecord: { color: colors.ink, fontWeight: "700" },
  add: { borderWidth: 1, borderColor: colors.primary, borderRadius: 8, alignItems: "center",
    justifyContent: "center", minHeight: 44, minWidth: 62, paddingHorizontal: 9 },
  added: { backgroundColor: colors.canvas, borderColor: colors.border },
  addText: { color: colors.primary, fontSize: 15, fontWeight: "700" },
  pressed: { backgroundColor: colors.primarySoft },
  error: { backgroundColor: colors.dangerSoft, borderRadius: 10, color: colors.danger, fontSize: 18, padding: spacing.md },
});
