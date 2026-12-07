import { WordListPicker } from "../components/WordListPicker";
import { expressionLabel } from "../services/compoundPresentation";
import {downloadListWorkbook} from "../services/listWorkbook";
import {WordViewSelector} from "../components/WordViewSelector";
import {getWordView, setWordView, type WordView} from "../services/wordView";
import { FullDatabaseDownload } from "../components/FullDatabaseDownload";
import { ProgressiveDisclosure } from "../components/ProgressiveDisclosure";
import { useAppDimensions } from "../components/useAppDimensions";
import listDownloads from "../config/listDownloads.json";
import { createElement, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { ActionButton } from "../components/ActionButton";
import { GuideEntry, GuideHint, type GuideRun } from "../components/FirstVisitGuide";
import help from "../content/teacherHelp.json";
import { AiFilterAssistant } from "../components/AiFilterAssistant";
import { ChoiceChip } from "../components/ChoiceChip";
import { DataModeNotice } from "../components/DataModeNotice";
import { FamilySearchResults } from "../components/FamilySearchResults";
import { searchCandidates } from "../services/wordFamilySearch";
import { FamilyCard } from "../components/FamilyCard";
import { CompoundCard } from "../components/CompoundCard";
import { ScreenHeader } from "../components/ScreenHeader";
import { WebFamilyTable } from "../components/WebFamilyTable";
import type {
  BrowsePage,
  BrowseScope,
  BrowseSort,
  DataMode,
  FamilyRecord,
  HkeleRepository,
  SurfaceSearchResult,
} from "../domain/hkele";
import { browseResultState, type BrowseResultMode } from "../services/browseResultState";
import { describeAiFilterConditions, type AiFilterExecution } from "../services/aiFilterExecutor";
import type { TeachingListStore } from "../services/teachingListService";
import { colors, spacing, typeScale } from "../theme/tokens";
import { hasSelectedForm, searchSelectedForm } from "../services/lessonSelectionPresentation";
import { displayedWordEvidence, type DisplayedWordRow } from "../services/externalLevelPresentation";

interface Props {
  repository: HkeleRepository;
  lookupRepository: HkeleRepository;
  teaching: TeachingListStore;
  onOpenFamily: (basewordKey: string, selectedForm?: string, fullLookup?: boolean) => void;
  onOpenSelectedWords?: () => void;
  guide?: GuideRun | undefined;
  showGuideHint: boolean;
  onOpenGuide: () => void;
}

const scopes: Array<[BrowseScope, string]> = [
  ["full", "All entries"],
  ["core", "HK-ELE 90% list"],
  ["core95", "HK-ELE 95% list"],
  ["core98", "HK-ELE 98% list"],
];
const sorts: Array<[BrowseSort, string]> = [
  ["overall", "Overall family rank"],
  ["hk", "HK family rank"],
  ["az", "A–Z"],
];

function searchStatus(result: SurfaceSearchResult): string {
  if (result.status === "REGISTERED_EXPRESSION") return `${expressionLabel(result.expression ?? undefined)} found`;
  if (result.status === "FULL_DATABASE_CHECK_UNAVAILABLE") return "Connect to check more words";
  if (result.status === "UNMATCHED") return "No automatic match for this word form.";
  if (result.status === "AMBIGUOUS") return "Choose a word family";
  if (result.status === "REGISTERED_GRAMMATICAL_RELATION") return "Grammar word";
  return "Check the sentence";
}

function focusAndReveal(target: { readonly current: View | null }) {
  setTimeout(() => {
    const node = target.current as unknown as {
      focus?: () => void;
      scrollIntoView?: (options: { block: string; behavior: string }) => void;
    } | null;
    node?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    node?.focus?.();
  }, 0);
}

export function BrowseScreen({ repository, lookupRepository, teaching, onOpenFamily, onOpenSelectedWords, guide, showGuideHint, onOpenGuide }: Props) {
  const viewport = useAppDimensions();
  const [dataMode, setDataMode] = useState<DataMode>(() => repository.getDataMode());
  const [scope, setScope] = useState<BrowseScope>("full");
  const [sort, setSort] = useState<BrowseSort>("overall");
  const [pageNumber, setPageNumber] = useState(1);
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState<BrowsePage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const retrySearch = useRef(false);
  const [query, setQuery] = useState("");
  const currentQuery = useRef("");
  const lookupRequest = guide?.request;
  useEffect(() => {
    if (lookupRequest === undefined || currentQuery.current.length) return;
    currentQuery.current = help.lookupWord;
    setQuery(help.lookupWord);
  }, [lookupRequest]);
  const searchRequest = useRef(0);
  useEffect(
    () => () => {
      searchRequest.current += 1;
    },
    [],
  );
  const [search, setSearch] = useState<SurfaceSearchResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    setSuggestions([]);
    if (search?.status === "UNMATCHED" && !search.identityException) {
      void lookupRepository.suggestWords?.(search.submittedQuery).then(words => {
        if (active) setSuggestions(words);
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [search, lookupRepository]);
  const [aiSelection, setAiSelection] = useState<AiFilterExecution | null>(null);
  const [resultMode, setResultMode] = useState<BrowseResultMode>("browse");
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const [editRequestNonce, setEditRequestNonce] = useState(0);
  const [batchMessage, setBatchMessage] = useState("");
  const [downloadScope, setDownloadScope] = useState<BrowseScope>("full");
  const listTarget=downloadScope==="core98"?"98":downloadScope==="core95"?"95":downloadScope==="core"?"90":null;
  const [listDownloading,setListDownloading]=useState<WordView | null>(null);
  const [listDownloadMessage,setListDownloadMessage]=useState("");
  const scopeRef=useRef(downloadScope);scopeRef.current=downloadScope;
  const downloadList = async (view: WordView) => {
    if (!listTarget) return;
    const selected = downloadScope;
    setListDownloading(view);
    setListDownloadMessage("");
    try {
      await downloadListWorkbook(await repository.getDataVersion?.() ?? "", view, listTarget, () => scopeRef.current === selected);
    } catch {
      if (scopeRef.current === selected) setListDownloadMessage("We couldn't download this list. Please try again.");
    } finally {
      setListDownloading(null);
    }
  };
  const resultSummaryRef = useRef<View>(null);
  const manualFiltersRef = useRef<View>(null);
  const searchOptionsRef = useRef<View>(null);
  const focusAfterBrowseLoad = useRef(false);
  const state = browseResultState(resultMode);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    void repository
      .browse({ scope, sort, page: pageNumber, pageSize: 25 })
      .then((result) => {
        if (!active) return;
        setPage(result);
        setDataMode(result.sourceMode);
        if (focusAfterBrowseLoad.current) {
          focusAfterBrowseLoad.current = false;
          focusAndReveal(resultSummaryRef);
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setDataMode(repository.getDataMode());
          void reason;
          setPage(null);
          retrySearch.current = false;
          setError(
            scope === "full"
              ? "Connect to load the full database, or browse the saved HK-ELE Word List."
              : "We couldn't load the words. Check your connection and try again.",
          );
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [pageNumber, repository, scope, sort, reload]);

  const activateBrowse = () => {
    searchRequest.current += 1;
    setSearching(false);
    setResultMode("browse");
    setSearch(null);
    setAiSelection(null);
    setBatchMessage("");
  };
  const returnToBrowse = () => {
    activateBrowse();
    currentQuery.current = "";
    setQuery("");
  };
  const selectScope = (next: BrowseScope) => {
    returnToBrowse();
    setListDownloadMessage("");
    focusAfterBrowseLoad.current = true;
    setScope(next);
    setPageNumber(1);
  };
  const changeBrowseView = () => {
    returnToBrowse();
    setPageNumber(1);
    setWordView(getWordView() === "familiar" ? "all" : "familiar");
  };
  const selectSort = (next: BrowseSort) => {
    activateBrowse();
    focusAfterBrowseLoad.current = true;
    setSort(next);
    setPageNumber(1);
  };
  const searchNow = async (submitted = query) => {
    if (!submitted.trim()) return;
    setSuggestions([]);
    const request = ++searchRequest.current;
    setSearching(true);
    setError("");
    setBatchMessage("");
    try {
      const result = await lookupRepository.searchSurface(submitted);
      if (request !== searchRequest.current || currentQuery.current !== submitted) return;
      setSearch(result);
      setAiSelection(null);
      setResultMode("search");
      setDataMode(result.dataMode);
      focusAndReveal(resultSummaryRef);
    } catch (reason) {
      void reason;
      if (request !== searchRequest.current) return;
      retrySearch.current = true;
      setError("We couldn't complete the search. Check your connection and try again.");
    } finally {
      if (request === searchRequest.current) setSearching(false);
    }
  };
  const clearSearch = () => {
    searchRequest.current += 1;
    setSearching(false);
    currentQuery.current = "";
    setQuery("");
    setSearch(null);
    setResultMode("browse");
    focusAndReveal(resultSummaryRef);
  };
  const selectedFormFor = (family: FamilyRecord) =>
    state.aiActive && typeof family.ai_match_form === "string"
      ? family.ai_match_form
      : state.searchActive
        ? searchSelectedForm(family, search)
        : undefined;
  const sourceFamily = (family: FamilyRecord) =>
    (family.ai_source_family as FamilyRecord | undefined) ?? family;
  const isAdded = (family: FamilyRecord) =>
    hasSelectedForm(teaching.items, family, selectedFormFor(family));
  const addFamily = (family: FamilyRecord) =>
    teaching.add(sourceFamily(family), selectedFormFor(family), "Find words");
  const openFamily = (family: FamilyRecord) =>
    onOpenFamily(family.baseword_key, selectedFormFor(family));
  const useTable = Platform.OS === "web" && viewport.width >= 760;
  const searchFamilies = useMemo(() => searchCandidates(search), [search]);
  const openLookupFamily = (key: string, form?: string) => onOpenFamily(key, form, true);
  const guideResults = Boolean(guide && state.searchActive && searchFamilies.length);
  const lookupSelected = guideResults && searchFamilies.some(isAdded);
  const activeFamilies = useMemo(
    () =>
      state.aiActive
        ? (aiSelection?.families ?? [])
        : state.searchActive
          ? searchFamilies
          : (page?.families ?? []),
    [state.aiActive, state.searchActive, aiSelection, searchFamilies, page],
  );
  const [wordEvidence, setWordEvidence] = useState<{
    source: FamilyRecord[];
    families: DisplayedWordRow[];
  } | null>(null);
  const pendingRows = useMemo(() => activeFamilies.map(family => {
    const matched = family.ai_matched_form_evidence;
    const word = typeof family.ai_match_form === "string" ? family.ai_match_form : family.display_family;
    return displayedWordEvidence(family, matched ? [matched] : [], word);
  }), [activeFamilies]);
  useEffect(() => {
    if (state.searchActive) return;
    let active = true;
    void Promise.all(pendingRows.map(async (row) => {
      if (row.ai_matched_form_evidence) return row;
      try {
        const detail = await repository.getFamily(row.baseword_key);
        return displayedWordEvidence(row, detail.forms, row.browse_display_word);
      } catch {
        return row;
      }
    })).then(families => {
      if (active) setWordEvidence({ source: activeFamilies, families });
    });
    return () => { active = false; };
  }, [activeFamilies, pendingRows, repository, state.searchActive]);
  const displayedFamilies = wordEvidence?.source === activeFamilies ? wordEvidence.families : pendingRows;

  const showManualFilters = () => {
    activateBrowse();
    setMoreFiltersOpen(true);
    focusAndReveal(manualFiltersRef);
  };
  const applyAi = (execution: AiFilterExecution) => {
    searchRequest.current += 1;
    setSearching(false);
    setScope(execution.browseScope ?? (execution.filters.scope === "full" ? "full" : "core"));
    setAiSelection(execution);
    setSearch(null);
    setResultMode("ai");
    setBatchMessage("");
    focusAndReveal(resultSummaryRef);
  };

  return (
    <View style={styles.content}>
      <ScreenHeader intro="Find a word and its related forms." title="Find words" />
      <GuideEntry label="Find words guide" onPress={onOpenGuide} firstVisit={showGuideHint && !query.length} />
      <View style={styles.searchBox}>
        <TextInput
          accessibilityLabel="Search a word or form"
          autoCapitalize="none"
          onChangeText={(value) => {
            searchRequest.current += 1;
            setSearching(false);
            currentQuery.current = value;
            setQuery(value);
            if (resultMode === "search") {
              setSearch(null);
              setResultMode("browse");
            }
          }}
          onSubmitEditing={() => void searchNow()}
          placeholder="Search a word"
          returnKeyType="search"
          style={styles.input}
          value={query}
        />
        <ActionButton
          disabled={searching || !query.trim()}
          label={searching ? "Searching…" : "Search"}
          onPress={() => void searchNow()}
        />
      </View>
      {guide && !guideResults ? <GuideHint title="Look up a word" body="Tap Search. Your word appears first, with related forms below." onFinish={guide.onFinish} /> : null}
      {state.searchActive && search ? (
        <>
          <View accessibilityLiveRegion="polite" ref={resultSummaryRef} style={styles.resultSummary} tabIndex={-1}>
            <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>
              Results for “{search.submittedQuery}”
            </Text>
            {search.status !== "RESOLVED" && !searchFamilies.length ? (
              <Text style={styles.resultStatus}>{searchStatus(search)}</Text>
            ) : null}
            {suggestions.length && !searching ? <View style={styles.actions}>
              <Text style={styles.muted}>Did you mean:</Text>
              {suggestions.map(word => <ActionButton key={word} compact kind="secondary" label={word}
                accessibilityLabel={`Search suggested word ${word}`}
                onPress={() => { currentQuery.current = word; setQuery(word); void searchNow(word); }} />)}
            </View> : null}
            {search.identityException ? (
              <Text style={styles.warning}>{search.identityException.teacherDisplay}</Text>
            ) : null}
            {searchFamilies.length === 0 && !search.expression ? (
              <Text style={styles.muted}>
                {search.status === "FULL_DATABASE_CHECK_UNAVAILABLE"
                  ? "This word isn't in the saved wordlist. Connect to the internet and search again."
                  : search.status === "UNMATCHED"
                    ? "Try another spelling or word form."
                    : "Read the word in context before choosing a family."}
              </Text>
            ) : null}
            <View style={styles.actions}>
              <ActionButton kind="secondary" label="Browse options" onPress={() => focusAndReveal(searchOptionsRef)} />
              <ActionButton kind="secondary" label="Back to word list" onPress={clearSearch} />
            </View>
          </View>
          {state.searchActive && search?.expression ? (
            <CompoundCard
              expression={search.expression}
              teaching={teaching}
              onOpenFamily={openLookupFamily}
            />
          ) : null}
          {state.searchActive && search?.expressionLayerStatus === "UNAVAILABLE" ? (
            <Text style={styles.label}>Connect to the internet or update your offline download to check compounds.</Text>
          ) : null}
          {guide && guideResults ? (
            <GuideHint title={lookupSelected ? "Keep a word" : "Open the word card"} body={lookupSelected ? "Open Selected words to use this word in your lesson." : "Tap the word to open its word card. Tap Add to keep it in Selected words."}
              finish={lookupSelected} onFinish={guide.onFinish}>
              {lookupSelected && onOpenSelectedWords ? <ActionButton label="Open Selected words" onPress={onOpenSelectedWords} /> : null}
            </GuideHint>
          ) : null}
          {activeFamilies.length > 0 ? (
            <FamilySearchResults
              families={activeFamilies}
              query={search.submittedQuery}
              repository={lookupRepository}
              teaching={teaching}
              onOpenFamily={openLookupFamily}
            />
          ) : null}
        </>
      ) : null}
      <DataModeNotice mode={dataMode} />

      <AiFilterAssistant
        scope={scope}
        editRequestNonce={editRequestNonce}
        onApply={applyAi}
        onUseManualFilters={showManualFilters}
        repository={repository}
      />
      <View ref={searchOptionsRef} style={styles.filterBody} tabIndex={-1}>
        <WordViewSelector onToggle={changeBrowseView} />
        {resultMode === "browse" ? <WordListPicker value={scope} onChange={selectScope} removable /> : null}
          <ProgressiveDisclosure title="Excel downloads">
            <WordListPicker label="Download list" value={downloadScope} onChange={setDownloadScope} />
            {listTarget ? (
              <>
                <Text style={styles.label}>Download the HK-ELE {listTarget}% list</Text>
                {(["all", "familiar"] as const).map(view => {
                  const file = listDownloads.exports[`${view}-${listTarget}`];
                  const label = view === "all" ? "All forms (.xlsx)" : "Familiar forms (.xlsx)";
                  return Platform.OS === "web" ? createElement("a", {
                    key: view, href: `/HK-ELE-Teacher-App/${file.assetPath}`, download: file.filename,
                    style: { display: "flex", alignItems: "center", justifyContent: "center", minHeight: 48,
                      padding: "10px 14px", border: "1px solid #0E6550", borderRadius: 11, color: "#0E6550",
                      backgroundColor: "#FFFFFF", fontSize: 18, fontWeight: 700, textDecoration: "none", textAlign: "center" },
                  }, label) : (
                    <ActionButton key={view} kind="secondary"
                      label={listDownloading === view ? "Preparing download…" : label}
                      onPress={() => void downloadList(view)} disabled={listDownloading !== null} />
                  );
                })}
                {listDownloadMessage ? <Text accessibilityRole="alert" style={styles.muted}>{listDownloadMessage}</Text> : null}
              </>
            ) : <FullDatabaseDownload repository={lookupRepository} />}
          </ProgressiveDisclosure>

      </View>
      {!state.searchActive ? (
        <View ref={manualFiltersRef} style={styles.moreFilters} tabIndex={-1}>
          <ActionButton
            kind="secondary"
            label={moreFiltersOpen ? "Hide sort options" : "Sort"}
            onPress={() => setMoreFiltersOpen((value) => !value)}
          />
          {moreFiltersOpen ? (
            <View style={styles.filterBody}>
              <View style={styles.chips}>
                {sorts.map(([value, label]) => (
                  <ChoiceChip
                    key={value}
                    label={label}
                    onPress={() => selectSort(value)}
                    selected={sort === value}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
      {error ? (
        <View style={styles.filterBody}>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
          <View style={styles.actions}>
            <ActionButton
              kind="secondary"
              label="Try again"
              onPress={() => {
                if (retrySearch.current) void searchNow();
                else setReload((value) => value + 1);
              }}
            />
            {scope === "full" && dataMode === "bundled-reference" ? (
              <ActionButton
                kind="secondary"
                label="Browse saved HK-ELE Word List"
                onPress={() => selectScope("core")}
              />
            ) : null}
          </View>
        </View>
      ) : null}
      {loading && resultMode === "browse" ? (
        <ActivityIndicator accessibilityLabel="Loading words" color={colors.primary} size="large" />
      ) : null}
      {!state.searchActive ? (
        <View
          accessibilityLiveRegion="polite"
          ref={resultSummaryRef}
          style={styles.resultSummary}
          tabIndex={-1}
        >
          {state.aiActive && aiSelection ? (
            <>
              <Text accessibilityRole="header" aria-level={2} style={styles.sectionTitle}>
                {aiSelection.matchedBeforeLimit.toLocaleString("en")}{" "}
                {aiSelection.filters.semanticQuery ? "HK-ELE suggestions" : aiSelection.resultUnit === "word" ? "matching words" : "matching families"} · showing
                first {aiSelection.families.length.toLocaleString("en")}
              </Text>
              {aiSelection.filters.semanticQuery ? <Text style={styles.muted}>AI suggests which words fit your request. HK-ELE provides the word information. Check meanings for your lesson.</Text> : null}
              <Text style={styles.aiConditions}>
                {describeAiFilterConditions(aiSelection.filters, aiSelection.browseScope).join(" · ")}
              </Text>
              <View style={styles.actions}>
                <ActionButton
                  kind="secondary"
                  label="Clear results"
                  onPress={() => {
                    setAiSelection(null);
                    setBatchMessage("");
                    setResultMode("browse");
                  }}
                />
                <ActionButton
                  kind="secondary"
                  label="Edit AI request"
                  onPress={() => {
                    setAiSelection(null);
                    setBatchMessage("");
                    setResultMode("browse");
                    setEditRequestNonce((value) => value + 1);
                  }}
                />
                <ActionButton
                  kind="secondary"
                  label="Browse and sort words"
                  onPress={showManualFilters}
                />
                <ActionButton
                  disabled={aiSelection.families.length === 0}
                  label="Add shown words to selected words"
                  onPress={() => {
                    if (aiSelection.resultUnit === "word") {
                      const result = teaching.addSelections(
                        aiSelection.families.map((family) => ({
                          family: sourceFamily(family),
                          selectedForms: [selectedFormFor(family)!],
                          sourceLabel: "Find words",
                        })),
                      );
                      setBatchMessage(`${result.formsAdded} words added.`);
                    } else {
                      const result = teaching.addMany(aiSelection.families);
                      setBatchMessage(
                        `${result.added} added · ${result.existing} already in list · ${result.total} total`,
                      );
                    }
                  }}
                />
              </View>
              {batchMessage ? (
                <View accessibilityLiveRegion="polite" style={styles.batchNotice}>
                  <Text style={styles.batchText}>{batchMessage}</Text>
                  {teaching.undoState?.label === "Bulk addition to Teaching list" ? (
                    <ActionButton
                      kind="secondary"
                      label="Undo added words"
                      onPress={() => {
                        teaching.undo();
                        setBatchMessage("Addition undone.");
                      }}
                    />
                  ) : null}
                </View>
              ) : null}
              {aiSelection.families.length === 0 ? (
                <Text style={styles.muted}>
                  No words match all your filters. Try a broader search or remove a filter.
                </Text>
              ) : null}
            </>
          ) : page ? (
            <>
              <Text accessibilityLiveRegion="polite" style={styles.browseCount}>
                {page.availableItems.toLocaleString("en")} families · page {page.page}
              </Text>
              {getWordView() === "familiar" ? <Text style={styles.muted}>Browsing familiar forms</Text> : null}
              {page.scope !== "full" ? (
                <Text style={styles.resultStatus}>
                  {scopes.find(([value]) => value === page.scope)?.[1]}
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}
      {!state.searchActive && activeFamilies.length > 0 ? (
        useTable ? (
          <WebFamilyTable
            families={displayedFamilies}
            isAdded={isAdded}
            onAdd={addFamily}
            onOpen={openFamily}
            canAdd={teaching.ready}
          />
        ) : (
          <View style={styles.familyList}>
            {displayedFamilies.map((family) => (
              <FamilyCard
                added={isAdded(family)}
                family={family}
                key={String(family.ai_match_key ?? family.baseword_key)}
                onAdd={addFamily}
                onOpen={openFamily}
                canAdd={teaching.ready}
                selectedForm={selectedFormFor(family)}
              />
            ))}
          </View>
        )
      ) : null}
      {resultMode === "browse" && page && !loading ? (
        <View style={styles.pager}>
          <ActionButton
            disabled={pageNumber === 1}
            kind="secondary"
            label="Previous page"
            onPress={() => {
              focusAfterBrowseLoad.current = true;
              setPageNumber((value) => Math.max(1, value - 1));
            }}
          />
          <ActionButton
            disabled={pageNumber * 25 >= page.availableItems}
            kind="secondary"
            label="Next page"
            onPress={() => {
              focusAfterBrowseLoad.current = true;
              setPageNumber((value) => value + 1);
            }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  aiConditions: { color: colors.ink, fontSize: 18, lineHeight: 26 },
  batchNotice: {
    alignItems: "flex-start",
    backgroundColor: colors.surface,
    borderRadius: 10,
    gap: spacing.sm,
    padding: spacing.sm,
  },
  batchText: { color: colors.ink, fontSize: 18, fontWeight: "700", lineHeight: 26 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  content: { gap: spacing.sm, padding: spacing.md },
  error: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 10,
    color: colors.danger,
    fontSize: 18,
    lineHeight: 26,
    padding: spacing.md,
  },
  browseCount: { ...typeScale.support, color: colors.muted },
  familyList: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, overflow: "hidden" },
  filterBody: { gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 11,
    borderWidth: 1,
    color: colors.ink,
    flexBasis: 220,
    flexGrow: 1,
    flexShrink: 1,
    ...typeScale.body,
    minHeight: 44,
    minWidth: 220,
    paddingHorizontal: spacing.md,
  },
  label: { color: colors.ink, ...typeScale.control, fontWeight: "700" },
  moreFilters: {
    alignItems: "flex-start",
    backgroundColor: colors.subdued,
    borderRadius: 14,
    gap: spacing.sm,
    padding: spacing.md,
  },
  muted: { color: colors.muted, ...typeScale.support },
  pager: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between" },
  resultStatus: { color: colors.primary, ...typeScale.support, fontWeight: "700" },
  resultSummary: {
    gap: 4,
    paddingHorizontal: 2,
  },
  searchBox: {
    alignItems: "stretch",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  sectionTitle: { color: colors.ink, ...typeScale.section, fontWeight: "700" },
  warning: {
    backgroundColor: colors.warningSoft,
    borderRadius: 8,
    color: colors.ink,
    fontSize: 18,
    lineHeight: 26,
    padding: spacing.sm,
  },
});
