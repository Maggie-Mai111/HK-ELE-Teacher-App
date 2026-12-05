import type { CoverageTarget } from "./coverageLists";

export type HighlightList = "none" | CoverageTarget | "outside" | "awl" | "msvl";
export type RankBandKey = "rank1" | "rank2" | "rank3" | "rank4" | "rank5" | "rank6";
export type HighlightRank = "all" | "off" | RankBandKey;
export type ClassYear = `${"P" | "S"}${1 | 2 | 3 | 4 | 5 | 6}`;
export interface HighlightSettings {
  list: HighlightList;
  rank: HighlightRank;
  cpb: boolean;
  classYear?: ClassYear | undefined;
  yearMatch?: "only" | "later" | undefined;
  usGrade?: string | undefined;
}
export interface LayerSettings {
  rank: HighlightRank;
  list: HighlightList | "cpb";
  yearSource: "none" | "hk" | "us";
  hkYear: ClassYear | "";
  yearMatch: "only" | "later";
  usGrade: string;
  outsideTarget?: CoverageTarget;
}
export interface LayerFacts {
  rank: number | null;
  inList: boolean;
  cpb: boolean;
  awl: unknown;
  msvl: unknown;
  firstSeen?: string | null | undefined;
  usGrade?: string | null | undefined;
}
export interface HighlightBand {
  value: RankBandKey;
  start: number;
  end: number;
  label: string;
  background: string;
  foreground: string;
}
interface Option<T> {
  value: T;
  label: string;
}

export interface MultiSettings { ranks: readonly string[]; lists: readonly string[]; grades: readonly string[] }
export interface ListMark { value: string; label: string; short: string; colour: string }
declare const policy: {
  multiDefaults: MultiSettings;
  multiPlain: MultiSettings;
  multiLists: readonly ListMark[];
  gradeLabel(grade: string): string;
  underlineStyle(lists: readonly ListMark[]): string;
  multiMarks(settings: MultiSettings, facts: Omit<LayerFacts, "inList"> & {membership: Record<CoverageTarget, boolean>}):
    {rank: HighlightBand | null; lists: ListMark[]; year: boolean};
  layerDefaults: Readonly<LayerSettings>;
  layerPlain: Readonly<LayerSettings>;
  layerListOptions: readonly Option<LayerSettings["list"]>[];
  layerMarks(
    settings: LayerSettings,
    facts: LayerFacts,
  ): { rank: HighlightBand | null; list: boolean; year: boolean };
  layerYearLabel(settings: LayerSettings): string;
  layerListLabel(settings: LayerSettings): string;
  defaults: Readonly<HighlightSettings>;
  plain: Readonly<HighlightSettings>;
  rankBands: readonly HighlightBand[];
  listOptions: readonly Option<HighlightList>[];
  rankOptions: readonly Option<HighlightRank>[];
  classYears: readonly Option<ClassYear | "">[];
  classYearAction(year: ClassYear | "", active: boolean): string;
  cpbLabel: string;
  listForCoverage(list: HighlightList, selected: CoverageTarget): CoverageTarget;
  listLabel(list: HighlightList, target: CoverageTarget): string | undefined;
  markLabel(settings: HighlightSettings, target: CoverageTarget): string | undefined;
  marks(
    settings: HighlightSettings,
    facts: {
      rank: number | null;
      inList: boolean;
      cpb: boolean;
      awl: unknown;
      msvl: unknown;
      firstSeen?: string | null | undefined;
      usGrade?: string | null | undefined;
    },
  ): { rank: HighlightBand | null; list: boolean; cpb: boolean };
  comparison(included: number, total: number): { value: string; outsideLabel: string };
  includesUsGrade(record: unknown, selected: string, matchMode?: "only" | "later"): boolean;
};
export default policy;
