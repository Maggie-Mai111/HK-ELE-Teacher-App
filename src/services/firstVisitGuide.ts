import type { SessionWork } from "./reopenSession";

export const APP_GUIDE_STORAGE_KEY = "hkele.app.first-visit-guide.v1";

interface GuideStorage {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
}

export function createGuidePreference(storage: GuideStorage) {
  let seen = false;
  return {
    seen: () => seen,
    async load() {
      try { const saved = await storage.getItem(APP_GUIDE_STORAGE_KEY); seen = seen || saved === "seen"; }
      catch { /* A replay remains available if device storage cannot be read. */ }
    },
    async remember() {
      seen = true;
      try { await storage.setItem(APP_GUIDE_STORAGE_KEY, "seen"); }
      catch { /* Keep this page's choice without changing any saved words. */ }
    },
  };
}

export function offerFirstVisitGuide(input: {
  ready: boolean;
  seen: boolean;
  returningUser: boolean | null;
  blocked: boolean;
  findWords: boolean;
  hasSavedWords: boolean;
  work: SessionWork;
}) {
  return input.ready && !input.seen && input.returningUser === false && !input.blocked &&
    input.findWords && !input.hasSavedWords && !Object.values(input.work).some(Boolean);
}

export function guideTextPlan(input: {
  draft: string;
  checkedText: string | null;
  editing: boolean;
  photoWork: boolean;
  knowledgeWork: boolean;
}) {
  return {
    useExample: input.draft.length === 0 && input.checkedText === null &&
      !input.photoWork && !input.knowledgeWork,
    stage: !input.editing && input.checkedText !== null && input.draft === input.checkedText
      ? "explore" as const : "check" as const,
  };
}
