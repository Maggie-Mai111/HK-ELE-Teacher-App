import { GuideEntry, GuideHint, type GuideRun } from "../components/FirstVisitGuide";
import { guideTextPlan } from "../services/firstVisitGuide";
import teacherHelp from "../content/teacherHelp.json";
import { resolveTextPrimary } from "../services/textPrimaryOwner";
import { AppCard } from "../components/AppCard";
import { PassageCoverage } from "../components/PassageCoverage";
import { type CoverageTarget } from "../services/coverageLists";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { ActionButton } from "../components/ActionButton";
import { AutoGrowingTextInput } from "../components/AutoGrowingTextInput";
import { ComplexityPanel } from "../components/ComplexityPanel";
import { DataModeNotice } from "../components/DataModeNotice";
import { TextHighlightTools } from "../components/TextHighlightTools";
import policy, { type MultiSettings } from "../services/reader_highlight_policy.js";
import { TextOccurrencesModal } from "../components/TextOccurrencesModal";
import { textOccurrenceExcerpt, type TextOccurrenceTools } from "../services/textReviewService";
import { OcrInputPanel } from "../components/OcrInputPanel";
import { ScreenHeader } from "../components/ScreenHeader";
import { TextWordSheet } from "../components/TextWordSheet";
import type { DataMode, HkeleRepository, ResolvedOccurrence } from "../domain/hkele";
import { textResultsAreCurrent } from "../services/textResultPresentation";
import { textWordAction, type CheckedTextEvidence } from "../services/textReaderService";
import type { TeachingListStore } from "../services/teachingListService";
import { scanTeacherText } from "../services/tokenizer";
import { colors, spacing, typeScale } from "../theme/tokens";
import type { SessionWork } from "../services/reopenSession";

interface Props {
  guide?: GuideRun | undefined;
  onSessionWorkChange: (work: SessionWork) => void;
  onOpenGuide: () => void;
  onRevealSection: (section: View | null) => void;
  repository: HkeleRepository;
  teaching: TeachingListStore;
  onOpenFamily: (
    basewordKey: string,
    evidence?: CheckedTextEvidence,
    selectedForm?: string,
    textTools?: TextOccurrenceTools,
  ) => void;
}
export function CheckTextScreen({
  repository,
  teaching,
  onOpenFamily,
  onRevealSection,
  onSessionWorkChange,
  onOpenGuide,
  guide,
}: Props) {
  const [text, setText] = useState("");
  const [coverageTarget, setCoverageTarget] = useState<CoverageTarget>("95");
  const sourceRef = useRef("");
  const [checkedText, setCheckedText] = useState<string | null>(null);
  const [textScopeNotice, setTextScopeNotice] = useState("");
  const [results, setResults] = useState<ResolvedOccurrence[]>([]);
  const [editing, setEditing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dataMode, setDataMode] = useState<DataMode>(() => repository.getDataMode());
  const [highlights, setHighlights] = useState<MultiSettings>(policy.multiDefaults);
  const [readerGeneration, setReaderGeneration] = useState(0);
  const [wordSheet, setWordSheet] = useState<{ item: ResolvedOccurrence; highlights: string[] | undefined } | null>(null);
  const [occurrencesWord, setOccurrencesWord] = useState<string | null>(null);
  const [ocrWork, setOcrWork] = useState(false);
  const [ocrReviewing, setOcrReviewing] = useState(false);
  const editorRef = useRef<View>(null);
  const hasText = Boolean(text.trim() || checkedText?.trim());
  useEffect(
    () => onSessionWorkChange({ text: hasText, ocr: ocrWork, knowledge: false }),
    [hasText, ocrWork, onSessionWorkChange],
  );
  const readerRef = useRef<View>(null);
  const markResultRef = useRef<View>(null);
  const changeText = (value: string) => {
    sourceRef.current = value;
    setText(value);
    setWordSheet(null);
  };
  const applyPhotoText = (value: string) => {
    changeText(value);
    setOcrReviewing(false);
    setTimeout(()=>onRevealSection(editorRef.current),0);
  };
  const analyze = async () => {
    const source = sourceRef.current;
    setLoading(true);
    setError("");
    setWordSheet(null);
    try {
      const tokens = scanTeacherText(source);
      if (tokens.excludedSpans.some(span => span.mixedScripts)) {
        setError("Add spaces between English words and adjoining Chinese or other non-Latin text, then check again.");
        setEditing(true);
        return;
      }
      if (!tokens.occurrences.length) {
        setError("No English words found. Paste or type some English text to check.");
        setEditing(true);
        return;
      }
      const next = (await repository.resolveOccurrences(source, tokens.occurrences)).map(resolveTextPrimary);
      if (sourceRef.current !== source) return;
      if (!next.length) {
        setError("No words found. Paste or type some English text to check.");
        setEditing(true);
        return;
      }
      setResults(next);
      setTextScopeNotice(tokens.excludedSpans.length
        ? "Chinese and other non-Latin text stays in your passage but is not included in word counts or list comparisons."
        : "");
      setCheckedText(source);
      setEditing(false);
      setHighlights(policy.multiDefaults);
      setReaderGeneration(value => value + 1);
      setOccurrencesWord(null);
      setDataMode(repository.getDataMode());
      setTimeout(() => onRevealSection(readerRef.current), 0);
    } catch (reason) {
      setEditing(true);
      if (reason instanceof Error && reason.message.startsWith("The technical limit is")) {
        setError("Check up to 500 words at a time. Split a longer passage into sections.");
      } else setError("We couldn't check the text. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(()=>{let active=true;if(checkedText!==null){const source=checkedText;void repository.resolveOccurrences(source,scanTeacherText(source).occurrences).then(next=>{if(active)setResults(next.map(resolveTextPrimary));});}return()=>{active=false;};},[repository]);
  const uniqueFamilies = useMemo(
    () =>
      new Set(
        results
          .filter((item) => textWordAction(item) === "family")
          .map((item) => item.owners[0]?.baseword_key),
      ).size,
    [results],
  );
  const current = textResultsAreCurrent(text, checkedText);
  const showResults = results.length > 0 && current && !editing && !loading;
  const handledGuideRequest = useRef(0);
  useEffect(() => {
    if (!guide || handledGuideRequest.current === guide.request) return;
    handledGuideRequest.current = guide.request;
    const plan = guideTextPlan({ draft: text, checkedText, editing,
      photoWork: ocrWork || loading, knowledgeWork: false });
    if (plan.useExample) changeText(guide.exampleText ?? teacherHelp.workedExample.passage);
    setTimeout(() => onRevealSection(plan.stage === "explore" ? readerRef.current : editorRef.current), 0);
  }, [guide, text, checkedText, editing, ocrWork, loading, onRevealSection]);
  const familyEvidence = (key: string, surface?: string): CheckedTextEvidence => {
    const forms = new Map<string, number>();
    for (const item of results) {
      if (textWordAction(item) !== "family" || item.owners[0]?.baseword_key !== key) continue;
      forms.set(item.surface, (forms.get(item.surface) ?? 0) + 1);
    }
    const members = [...forms].map(([surface, count]) => ({ surface, count }));
    const context = results.find(
      (item) => item.owners[0]?.baseword_key === key && (!surface || item.surface === surface),
    )?.context;
    return {
      members,
      count: members.reduce((sum, member) => sum + member.count, 0),
      ...(context ? { context } : {}),
    };
  };
  const occurrenceTools = (item: ResolvedOccurrence, matches?: string[]): TextOccurrenceTools => ({
    surface: item.surface,
    excerpt: textOccurrenceExcerpt(checkedText ?? "", item),
    ...(matches?.length ? { highlights: matches } : {}),
    onShowOccurrences: () => {
      setWordSheet(null);
      setOccurrencesWord(item.surface);
    },
  });
  const openWord = (item: ResolvedOccurrence, highlights?: string[]) => {
    if (textWordAction(item) === "family")
      onOpenFamily(
        item.owners[0]!.baseword_key,
        { ...familyEvidence(item.owners[0]!.baseword_key), context: item.context },
        item.surface,
        occurrenceTools(item, highlights),
      );
    else setWordSheet({ item, highlights });
  };
  return (
    <View style={styles.content}>
      {showResults ? <View style={styles.readerHeading}>
        <Text accessibilityRole="header" aria-level={1} style={styles.title}>Your text</Text>
        <GuideEntry label="Check a text guide" onPress={onOpenGuide} />
      </View> : <>
        <ScreenHeader title="Check a text" intro="Paste a passage or scan a photo." />
        <GuideEntry label="Check a text guide" onPress={onOpenGuide} />
      </>}
      {editing || !current || !results.length ? (
        <>
          {guide && ocrReviewing ? <GuideHint title="Check the passage"
            body="Review the photo text, tap Use this text, then tap Check text." onFinish={guide.onFinish} /> : null}
            <OcrInputPanel currentText={text} onApplyText={applyPhotoText} onWorkChange={setOcrWork} onReviewChange={setOcrReviewing} />
          {!ocrReviewing?<View ref={editorRef} style={styles.editor}>
          {guide ? <GuideHint title="Check the passage" body={text.trim() ? "Tap Check text to explore these words." : "Paste a short text, then tap Check text."} onFinish={guide.onFinish} /> : null}
          <Text style={styles.editorLabel}>Text to check</Text>
          <AutoGrowingTextInput
            accessibilityLabel="Text to check"
            value={text}
            onChangeText={changeText}
            placeholder="Paste or type your text here…"
            style={styles.textarea}
            textAlignVertical="top"
          />
          <View style={styles.actions}>
            <ActionButton
              disabled={loading || !text.trim()}
              label={loading ? "Checking…" : "Check text"}
              onPress={() => void analyze()}
            />
            {checkedText !== null ? (
              <ActionButton
                disabled={loading}
                kind="secondary"
                label="Back to checked text"
                onPress={() => {
                  changeText(checkedText);
                  setError("");
                  setEditing(false);
                }}
              />
            ) : null}
          </View>
          </View>:null}
        </>
      ) : null}
      <DataModeNotice mode={dataMode} />
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
      {showResults && results.some((item) => item.expressionLayerStatus === "UNAVAILABLE") ? (
        <Text style={styles.meta}>Connect to the internet or update your offline download to check compounds.</Text>
      ) : null}
      {loading ? (
        <ActivityIndicator accessibilityLabel="Checking text" color={colors.primary} size="large" />
      ) : null}
      {checkedText !== null && results.length > 0 ? (
        <View
          style={showResults ? styles.resultContent : styles.hiddenResults}
          accessibilityElementsHidden={!showResults}
          importantForAccessibility={showResults ? "auto" : "no-hide-descendants"}
          pointerEvents={showResults ? "auto" : "none"}
        >
          <View
            ref={readerRef}
            tabIndex={-1}
            style={styles.reader}
            accessibilityLabel="Checked text"
          >
            <View style={styles.readerHeading}>
              <Text style={styles.meta}>
                {results.length} {results.length === 1 ? "word" : "words"} · {uniqueFamilies}{" "}
                {uniqueFamilies === 1 ? "family" : "families"}
              </Text>
              <ActionButton compact kind="secondary" label="Edit text" onPress={() => setEditing(true)} />
            </View>
            {textScopeNotice ? <Text accessibilityLiveRegion="polite" style={styles.meta}>{textScopeNotice}</Text> : null}
            {guide ? <GuideHint title="Explore a word"
              body={results.some(item => textWordAction(item) === "family")
                ? (results.some(item => item.surface.toLowerCase() === "stressed" && textWordAction(item) === "family") ? "Tap stressed in the passage to open its word card." : "Tap a word in your passage to see its teaching records.")
                : "No automatic matches here. Edit the text to try again, or finish the guide."}
              finish={!results.some(item => textWordAction(item) === "family")} onFinish={guide.onFinish} />
              : <Text style={styles.meta}>Tap a word to see its details.</Text>}
            <TextHighlightTools key={readerGeneration} text={checkedText} results={results} settings={highlights}
              onChange={setHighlights} coverageTarget={coverageTarget} onWordPress={openWord} resultRef={markResultRef} />
          </View>
          <PassageCoverage key={readerGeneration} results={results} target={coverageTarget} onTarget={setCoverageTarget}
            onOutside={() => {
              setHighlights(current => ({...current,lists:[...current.lists.filter(value => !value.startsWith("outside:")), `outside:${coverageTarget}`]}));
              requestAnimationFrame(()=>requestAnimationFrame(()=>onRevealSection(markResultRef.current)));
            }} />
          <AppCard title="Readability estimates">
            <ComplexityPanel text={checkedText} results={results} />
          </AppCard>
        </View>
      ) : null}
      <TextOccurrencesModal surface={occurrencesWord} results={results} text={checkedText ?? ""} onClose={() => setOccurrencesWord(null)} onOpenWord={openWord} />
      <TextWordSheet
        teaching={teaching}
        occurrenceTools={wordSheet ? occurrenceTools(wordSheet.item, wordSheet.highlights) : undefined}
        item={wordSheet?.item ?? null}
        onClose={() => setWordSheet(null)}
        onOpenFamily={(key, surface, context) =>
          onOpenFamily(key, { members: [{ surface, count: 1 }], count: 1, context }, surface, wordSheet && surface === wordSheet.item.surface ? occurrenceTools(wordSheet.item, wordSheet.highlights) : undefined)
        }
        onRetry={() => void analyze()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  editor: { gap: spacing.md },
  editorLabel: { color: colors.ink, fontSize: 19, fontWeight: "700" },
  resultContent: { gap: spacing.md },
  hiddenResults: { display: "none" },
  content: { padding: spacing.md, gap: spacing.sm },
  textarea: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    color: colors.ink,
    ...typeScale.reading,
    minHeight: 180,
    borderRadius: 12,
    padding: spacing.md,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, alignItems: "center" },
  reader: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    padding: 10,
    gap: spacing.sm,
  },
  readerHeading: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  title: { ...typeScale.section, fontWeight: "800", color: colors.ink },
  meta: { ...typeScale.support, color: colors.muted },
  highlightOptions: {
    backgroundColor: colors.canvas,
    padding: spacing.sm,
    borderRadius: 10,
    gap: spacing.sm,
  },
  rangeInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: spacing.sm,
    fontSize: 18,
    color: colors.ink,
    width: 95,
    backgroundColor: colors.surface,
    minHeight: 44,
  },
  error: { fontSize: 18, lineHeight: 26, color: colors.danger },
  groupRow: {
    backgroundColor: colors.canvas,
    padding: spacing.sm,
    borderRadius: 9,
    gap: spacing.xs,
  },
  groupTitle: { fontSize: 18, color: colors.ink, fontWeight: "700" },
});
