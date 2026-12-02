import { familiarForm } from "./wordView";
import type {
  FamilyDetail,
  FamilyRecord,
  FormRecord,
  HkeleRepository,
  SearchFamilyOwner,
  SurfaceSearchResult,
  WordFormFrequencies,
} from "../domain/hkele";

export type WordFormSort = "frequency-desc" | "frequency-asc" | "az" | "za";
export interface FamilySearchGroup extends FamilyDetail {
  frequencies: WordFormFrequencies;
  frequencyUnavailable: boolean;
  otherUse: boolean;
  useReason: string;
}
export interface SearchCandidate extends SearchFamilyOwner { searchAlternative: boolean }
export function searchCandidates(result: SurfaceSearchResult | null): SearchCandidate[] {
  const candidates = new Map<string, SearchCandidate>();
  for (const [list, alternative] of [[result?.owners ?? [], false], [result?.alternatives ?? [], true]] as const) {
    for (const owner of list) {
      if (owner.blocked || owner.display_blocked || candidates.has(owner.baseword_key)) continue;
      candidates.set(owner.baseword_key, {...owner, searchAlternative: alternative});
    }
  }
  return [...candidates.values()];
}
export function classifySearchGroup(owner: FamilyRecord, detail: FamilyDetail, query: string) {
  const evidence = (owner as Partial<SearchFamilyOwner>).matched_form_evidence;
  const matchedForm = detail.forms.find(form => evidence?.form_key && form.form_key === evidence.form_key)
    || detail.forms.find(form => form.form === evidence?.form)
    || detail.forms.find(form => normalize(form.form) === normalize(query));
  const classes = (owner as Partial<SearchFamilyOwner>).match_classes ?? [];
  const useReason = owner.searchAlternative || classes.includes("SECONDARY_RECORDED_READING")
    ? "alternative-recorded-use"
    : matchedForm?.lookup_only === 1 || classes.includes("CONDITIONAL_LOOKUP_ONLY")
      ? "lookup-only" : "primary";
  return {matchedForm, otherUse: useReason !== "primary", useReason};
}
export function compareSearchGroups(a: FamilySearchGroup, b: FamilySearchGroup) {
  return Number(a.otherUse) - Number(b.otherUse)
    || (a.family.overall_frequency_order ?? Infinity) - (b.family.overall_frequency_order ?? Infinity)
    || a.family.display_family.localeCompare(b.family.display_family, "en");
}
export function searchUseSummary(groups: FamilySearchGroup[]) {
  const main = groups.filter(group => !group.otherUse).length, other = groups.length - main;
  return `${main} main word ${main === 1 ? "family" : "families"} · ${other} other recorded ${other === 1 ? "use" : "uses"}`;
}
const normalize = (value: string) =>
  value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[’‘ʼ＇]/g, "'");
export function wordFormFrequency(
  record: [number | null, number | null] | undefined,
): number | null {
  const values: number[] = [];
  for (const value of record ?? []) {
    if (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) values.push(value);
  }
  return values.length ? values.reduce((total, value) => total + value, 0) : null;
}
export function sortWordForms(
  forms: FormRecord[],
  query: string,
  frequencies: WordFormFrequencies,
  sort: WordFormSort = "frequency-desc",
) {
  const target = normalize(query);
  return forms
    .map((form) => ({
      form,
      isSearch: normalize(form.form) === target || normalize(form.normalized_form) === target,
      frequency: wordFormFrequency(frequencies[form.normalized_form]),
    }))
    .sort((a, b) => {
      if (a.isSearch !== b.isSearch) return a.isSearch ? -1 : 1;
      if (sort === "az" || sort === "za")
        return (
          (sort === "za" ? -1 : 1) *
          normalize(a.form.form).localeCompare(normalize(b.form.form), "en")
        );
      if (a.frequency === null || b.frequency === null) {
        if (a.frequency !== b.frequency) return a.frequency === null ? 1 : -1;
      } else if (a.frequency !== b.frequency)
        return (sort === "frequency-asc" ? 1 : -1) * (a.frequency - b.frequency);
      return normalize(a.form.form).localeCompare(normalize(b.form.form), "en");
    });
}

export function previewWordForms(rows: ReturnType<typeof sortWordForms>, key: string, showAll = false) {
  if (showAll) return rows;
  const preferred = rows.filter(row => row.isSearch || familiarForm(key, row.form.normalized_form || row.form.form));
  return preferred.length ? preferred : rows.slice(0, 1);
}

export function familySearchFormSummary(groups: FamilySearchGroup[], query: string): string {
  const total = groups.reduce((sum, group) => sum + group.forms.length, 0);
  const hasSearch = groups.some((group) =>
    sortWordForms(group.forms, query, group.frequencies).some((row) => row.isSearch),
  );
  return hasSearch
    ? `${total.toLocaleString("en")} word forms · Your search stays first. Sort changes the other forms.`
    : `${total.toLocaleString("en")} related word forms`;
}
export async function loadFamilySearchGroups(
  repository: HkeleRepository,
  families: FamilyRecord[],
  query = "",
): Promise<FamilySearchGroup[]> {
  const groups = await Promise.all(
    families.map(async (family) => {
      const [detail, frequency] = await Promise.all([
        repository.getFamily(family.baseword_key),
        repository.getWordFormFrequencies
          ? repository.getWordFormFrequencies(family.baseword_key).then(
              (value) => ({ value, unavailable: false }),
              () => ({ value: {}, unavailable: true }),
            )
          : Promise.resolve({ value: {}, unavailable: true }),
      ]);
      return {
        ...detail,
        ...classifySearchGroup(family, detail, query),
        frequencies: frequency.value,
        frequencyUnavailable: frequency.unavailable,
      };
    }),
  );
  return groups.sort(compareSearchGroups);
}
