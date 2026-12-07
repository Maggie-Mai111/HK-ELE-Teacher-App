import { StandaloneGuide } from "./src/components/StandaloneGuide";
import { readGuideLocation } from "./src/services/guideWindow";
import { browserNavigation } from "./src/services/browserNavigation";
import { createGuidePreference, offerFirstVisitGuide } from "./src/services/firstVisitGuide";
import {WordViewRepository} from "./src/data/WordViewRepository";
import {getWordView,subscribeWordView} from "./src/services/wordView";
import type { TextOccurrenceTools } from "./src/services/textReviewService";
import { useAppDimensions } from "./src/components/useAppDimensions";
import { TeacherHelp } from "./src/components/TeacherHelp";
import { guideLabel, guideSteps, type GuideTopic } from "./src/components/WorkedExample";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  View,
} from "react-native";

import { NavigationBar, type AppRoute } from "./src/components/NavigationBar";
import { AppMenu } from "./src/components/AppMenu";
import { FeedbackPanel, type FeedbackRequest } from "./src/components/FeedbackPanel";
import { PrivacyPanel } from "./src/components/PrivacyPanel";
import {
  consentChoice,
  PRIVACY_STORAGE_KEY,
  validConsentChoice,
} from "./src/services/privacyPreferences";
import { repository } from "./src/data/repository";
import type { CheckedTextEvidence } from "./src/services/textReaderService";
import { BrowseScreen } from "./src/screens/BrowseScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { CheckTextScreen } from "./src/screens/CheckTextScreen";
import { DataVersionScreen } from "./src/screens/DataVersionScreen";
import { OfflineScreen } from "./src/screens/OfflineScreen";
import { TeachingListScreen } from "./src/screens/TeachingListScreen";
import { WordDetailScreen } from "./src/screens/WordDetailScreen";
import { useTeachingList } from "./src/services/teachingListService";
import { colors } from "./src/theme/tokens";
import { EMPTY_SESSION_WORK } from "./src/services/reopenSession";

export default function App() {
  const guide = Platform.OS === "web" ? readGuideLocation(window.location.search, {browse: guideSteps.browse.length, check: guideSteps.check.length}) : null;
  return guide ? <StandaloneGuide initial={guide} /> : <TeacherApp />;
}

function TeacherApp() {
  const phoneDisplay = useAppDimensions();
  const [sessionWork, setSessionWork] = useState(EMPTY_SESSION_WORK);
  const [feedbackRequest, setFeedbackRequest] = useState<FeedbackRequest | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [firstVisit, setFirstVisit] = useState(true);
  const [returningUser, setReturningUser] = useState<boolean | null>(null);
  const [privacyReady, setPrivacyReady] = useState(false);
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const [privacyError, setPrivacyError] = useState("");
  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(PRIVACY_STORAGE_KEY)
      .then((raw) => {
        let valid = false;
        try {
          valid = validConsentChoice(raw ? JSON.parse(raw) : null);
        } catch {
          /* Show notice again. */
        }
        if (active) {
          setReturningUser(valid);
          setFirstVisit(!valid);
          setPrivacyOpen(!valid);
          setPrivacyReady(true);
        }
      })
      .catch(() => {
        if (active) {
          setReturningUser(false);
          setPrivacyOpen(true);
          setPrivacyReady(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  const closePrivacy = () => {
    if (firstVisit || privacyBusy) return;
    setPrivacyOpen(false);
  };
  const agreePrivacy = async () => {
    if (privacyBusy) return;
    setPrivacyBusy(true);
    setPrivacyError("");
    try {
      await AsyncStorage.setItem(
        PRIVACY_STORAGE_KEY,
        JSON.stringify(consentChoice(true, new Date().toISOString())),
      );
      const newVisitor = firstVisit;
      setFirstVisit(false);
      setPrivacyOpen(false);
      if (newVisitor) { setRoute("home"); setHelpTopic("browse"); setHelpSteps({browse:0,check:0}); setHelpOpen("menu"); setGuideSeen(true); void guideChoice.remember(); }
    } catch {
      setPrivacyError("Your choice could not be saved. Please allow device storage and try again.");
    } finally {
      setPrivacyBusy(false);
    }
  };
  const withdrawPrivacy = async () => {
    if (privacyBusy) return;
    setPrivacyBusy(true);
    setPrivacyError("");
    try {
      await AsyncStorage.removeItem(PRIVACY_STORAGE_KEY);
      setFeedbackRequest(null);
      setFirstVisit(true);
      setPrivacyOpen(true);
    } catch {
      setPrivacyError("Your choice could not be changed. Please try again.");
    } finally {
      setPrivacyBusy(false);
    }
  };
  const [route, setRoute] = useState<AppRoute>("browse");
  const [detail, setDetail] = useState<{
    basewordKey: string;
    previousRoute: AppRoute;
    fullLookup?: boolean;
    selectedForm?: string;
    textEvidence?: CheckedTextEvidence;
    textTools?: TextOccurrenceTools;
  } | null>(null);
  const wordView = useSyncExternalStore(subscribeWordView,getWordView,getWordView);
  const appRepository = useMemo(() => wordView === "familiar" ? new WordViewRepository(repository,wordView) : repository, [wordView]);
  const detailRepository = useMemo(() => wordView === "familiar" ? new WordViewRepository(repository,wordView,detail?.selectedForm) : repository, [wordView,detail?.selectedForm]);
  const teaching = useTeachingList(repository);
  const [helpOpen, setHelpOpen] = useState<"menu" | "page" | "word" | null>(null);
  const [helpTopic, setHelpTopic] = useState<GuideTopic>("browse");
  const [helpSteps, setHelpSteps] = useState<Record<GuideTopic, number>>({ browse: 0, check: 0 });
  const guideChoice = useMemo(() => createGuidePreference(AsyncStorage), []);
  const [guideReady, setGuideReady] = useState(false);
  const [guideSeen, setGuideSeen] = useState(false);
  useEffect(() => {
    let active = true;
    void guideChoice.load().then(() => {
      if (active) { setGuideSeen(guideChoice.seen()); setGuideReady(true); }
    });
    return () => { active = false; };
  }, [guideChoice]);
  const showGuideHint = offerFirstVisitGuide({
    ready: guideReady && privacyReady && teaching.ready,
    seen: guideSeen, returningUser, blocked: privacyOpen || firstVisit || Boolean(helpOpen) || Boolean(feedbackRequest),
    findWords: route === "browse" && !detail,
    hasSavedWords: teaching.lessons.some(lesson => lesson.items.length > 0), work: sessionWork,
  });
  const scrollRef = useRef<ScrollView>(null);
  const pageRef = useRef<View>(null);
  const revealTextSection = (section: View | null) => {
    if (!section) return;
    if (Platform.OS === "web") {
      const element = section as unknown as {
        scrollIntoView?: (options: { block: string; behavior: string }) => void;
        focus?: (options: { preventScroll: boolean }) => void;
      };
      element.scrollIntoView?.({ block: "start", behavior: "smooth" });
      element.focus?.({ preventScroll: true });
    } else if (pageRef.current) {
      section.measureLayout(
        pageRef.current,
        (_x, y) => scrollRef.current?.scrollTo({ y, animated: true }),
        () => undefined,
      );
    }
  };
  const scrollPositions = useRef<Record<AppRoute, number>>({
    home: 0,
    browse: 0,
    check: 0,
    list: 0,
    data: 0,
    offline: 0,
  });
  const openFamily = (
    basewordKey: string,
    textEvidence?: CheckedTextEvidence,
    selectedForm?: string,
    textTools?: TextOccurrenceTools,
    fullLookup = false,
  ) => {
    setDetail({
      basewordKey,
      previousRoute: route,
      fullLookup,
      ...(selectedForm ? { selectedForm } : {}),
      ...(textEvidence ? { textEvidence } : {}),
      ...(textTools ? { textTools: { ...textTools, onShowOccurrences: () => { setDetail(null); textTools.onShowOccurrences(); } } } : {}),
    });
  };
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const key = detail ? JSON.stringify(["word", detail.basewordKey, detail.selectedForm, detail.previousRoute]) : route;
    browserNavigation()?.page(key, () => { setRoute(route); setDetail(detail); });
  }, [route, detail]);
  useEffect(() => {
    if (Platform.OS !== "web" || !(sessionWork.text || sessionWork.ocr || sessionWork.knowledge)) return;
    const protect = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [sessionWork]);
  const navigate = (next: AppRoute) => {
    setDetail(null);
    setRoute(next);
  };

  const openGuide = (source: "menu" | "page" | "word", topic: GuideTopic) => {
    setHelpOpen(source);
    setHelpTopic(topic);
    setGuideSeen(true);
    void guideChoice.remember();
    if (source === "word") {
      setHelpSteps(steps => ({ ...steps, [topic]: guideSteps[topic].findIndex(step => step.id === "word-card") }));
    }
  };

  useEffect(() => {
    const target = detail ? 0 : scrollPositions.current[route];
    const timer = setTimeout(() => scrollRef.current?.scrollTo({ y: target, animated: false }), 0);
    return () => clearTimeout(timer);
  }, [detail, route]);

  const screenVisibility = (screen: AppRoute) => ({
    accessibilityElementsHidden: Boolean(detail) || route !== screen,
    importantForAccessibility:
      Boolean(detail) || route !== screen ? ("no-hide-descendants" as const) : ("auto" as const),
    pointerEvents: Boolean(detail) || route !== screen ? ("none" as const) : ("auto" as const),
    style: Boolean(detail) || route !== screen ? styles.hiddenScreen : styles.activeScreen,
  });
  return (
    <SafeAreaView style={[styles.safeArea, { width: phoneDisplay.width, maxWidth: phoneDisplay.width, marginHorizontal: "auto", ...(phoneDisplay.phonePreview ? {height: phoneDisplay.height, maxHeight: phoneDisplay.height, overflow: "hidden" as const} : {}) }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.canvas} />
      <View style={styles.app}>
        {privacyReady && !firstVisit ? (
          <>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              onScroll={(event) => {
                if (!detail) scrollPositions.current[route] = event.nativeEvent.contentOffset.y;
              }}
              ref={scrollRef}
              scrollEventThrottle={32}
              style={styles.scroll}
            >
              <View ref={pageRef} style={styles.page}>
                <AppMenu
                  onHelp={() => openGuide("menu", (detail?.previousRoute ?? route) === "check" ? "check" : "browse")}
                  onSavedWords={() => navigate("list")}
                  onOffline={() => navigate("offline")}
                  onOpenAbout={() => navigate("data")}
                  onFeedback={() =>
                    setFeedbackRequest({
                      kind: "report",
                      context: {
                        product: "App/PWA",
                        page: detail
                          ? "Word detail"
                          : {
                              home: "Home",
                              browse: "Find words",
                              check: "Check a text",
                              list: "Selected words",
                              data: "About",
                              offline: "Offline use",
                            }[route],
                      },
                    })
                  }
                  onPrivacy={() => {
                    setPrivacyError("");
                    setPrivacyOpen(true);
                  }}
                />
                {detail ? (
                  <WordDetailScreen
                    onOpenSelectedWords={() => navigate("list")}
                    onFeedback={setFeedbackRequest}
                    onReadWordCard={() => openGuide("word", detail.previousRoute === "check" ? "check" : "browse")}
                    onRevealWordCard={revealTextSection}
                    basewordKey={detail.basewordKey}
                    backLabel={
                      detail.previousRoute === "check"
                        ? "← Back to text"
                        : detail.previousRoute === "list"
                          ? "← Back to selected words"
                          : "← Back to results"
                    }
                    {...(detail.selectedForm ? { selectedForm: detail.selectedForm } : {})}
                    onBack={() => {
                      if (Platform.OS === "web") browserNavigation()?.back();
                      else { setRoute(detail.previousRoute); setDetail(null); }
                    }}
                    repository={detail.fullLookup || detail.previousRoute !== "browse" ? repository : detailRepository}
                    teaching={teaching}
                    sourceLabel={
                      detail.previousRoute === "check"
                        ? "Check a text"
                        : detail.previousRoute === "list"
                          ? "Selected words"
                          : "Find words"
                    }
                    {...(detail.textEvidence ? { textEvidence: detail.textEvidence } : {})}
                    {...(detail.textTools ? { textTools: detail.textTools } : {})}
                  />
                ) : null}
                <View {...screenVisibility("home")}>
                  <HomeScreen onNavigate={navigate} selectedWordCount={teaching.items.reduce((sum, item) => sum + item.selectedForms.length, 0)} />
                </View>
                <View {...screenVisibility("browse")}>
                  <BrowseScreen
                    showGuideHint={showGuideHint}
                    onOpenGuide={() => openGuide("page", "browse")}
                    onOpenSelectedWords={() => navigate("list")}
                    onOpenFamily={(key, form, fullLookup) => openFamily(key, undefined, form, undefined, fullLookup)}
                    repository={appRepository}
                    lookupRepository={repository}
                    teaching={teaching}
                  />
                </View>
                <View {...screenVisibility("check")}>
                  <CheckTextScreen
                    onSessionWorkChange={setSessionWork}
                    onOpenGuide={() => openGuide("page", "check")}
                    onRevealSection={revealTextSection}
                    onOpenFamily={openFamily}
                    repository={repository}
                    teaching={teaching}
                  />
                </View>
                <View {...screenVisibility("list")}>
                  <TeachingListScreen
                    repository={repository}
                    onCheckText={() => navigate("check")}
                    onFindWords={() => navigate("browse")}
                    onOpenFamily={(key, form) => openFamily(key, undefined, form)}
                    teaching={teaching}
                  />
                </View>
                <View {...screenVisibility("data")}>
                  <DataVersionScreen repository={appRepository} />
                </View>
                <View {...screenVisibility("offline")}>
                  <OfflineScreen
                    sessionWork={sessionWork}
                    onBackToText={() => navigate("check")}
                    active={route === "offline" && !detail}
                    canReopen={teaching.ready && !teaching.saving && !teaching.saveError}
                  />
                </View>
              </View>
            </ScrollView>
            <NavigationBar
              activeRoute={route}
              onNavigate={navigate}
              lessonWordCount={teaching.items.reduce(
                (sum, item) => sum + item.selectedForms.length,
                0,
              )}
            />
            {helpOpen ? (
              <TeacherHelp
                topic={helpTopic}
                stepIndex={helpSteps[helpTopic]}
                onStepChange={index => setHelpSteps(steps => ({ ...steps, [helpTopic]: index }))}
                onTopicChange={(topic, step = 0) => { setHelpTopic(topic); setHelpSteps(steps => ({ ...steps, [topic]: step })); }}
                returnFocusLabel={helpOpen === "menu" ? "Open menu" : helpOpen === "word" ? "How to read this card" : guideLabel(route === "check" ? "check" : "browse")}
                onClose={() => setHelpOpen(null)}
              />
            ) : null}
            <FeedbackPanel request={feedbackRequest} onClose={() => setFeedbackRequest(null)} />
          </>
        ) : !privacyReady ? (
          <ActivityIndicator
            accessibilityLabel="Opening HK-ELE"
            style={styles.opening}
            color={colors.primary}
          />
        ) : null}
        <PrivacyPanel
          visible={privacyReady && privacyOpen}
          firstVisit={firstVisit}
          busy={privacyBusy}
          error={privacyError}
          onClose={closePrivacy}
          onAgree={() => void agreePrivacy()}
          onWithdraw={() => void withdrawPrivacy()}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  activeScreen: { display: "flex" },
  app: { backgroundColor: colors.canvas, flex: 1 },
  opening: { flex: 1 },
  hiddenScreen: { display: "none" },
  page: { alignSelf: "center", maxWidth: Platform.OS === "web" ? 1440 : 760, width: "100%" },
  safeArea: { backgroundColor: colors.canvas, flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
});
