import { getWordView, type WordView } from "./wordView";
export const hkRankEnd=(view:WordView=getWordView())=>view==="familiar"?29884:29887;
export type HkFrequencyBand = "top-1k" | "next-1k" | "third-1k" | "3k-5k" | "5k-10k" | "later" | "unranked";

export interface HkFrequencyDisplay {
  band: HkFrequencyBand;
  label: string;
  symbol: string;
}

export function hkFrequencyDisplay(rank: number | null, view:WordView=getWordView()): HkFrequencyDisplay {
  if (rank === null || !Number.isInteger(rank) || rank<1) return { band: "unranked", label: "No current HK rank", symbol: "○" };
  if (rank <= 1000) return { band: "top-1k", label: "HK family ranks 1–1,000", symbol: "●" };
  if (rank <= 2000) return { band: "next-1k", label: "HK family ranks 1,001–2,000", symbol: "◆" };
  if(rank<=3000)return {band:"third-1k",label:"HK family ranks 2,001–3,000",symbol:"▨"};
  if(rank<=5000)return {band:"3k-5k",label:"HK family ranks 3,001–5,000",symbol:"▨"};
  if(rank<=10000)return {band:"5k-10k",label:"HK family ranks 5,001–10,000",symbol:"▨"};
  return {band:"later",label:`HK family ranks 10,001–${hkRankEnd(view).toLocaleString("en")}`,symbol:"▨"};
}

export function validHkRange(start: number, end: number): boolean {
  return Number.isInteger(start) && Number.isInteger(end) && start >= 1 && end >= start;
}

export function inHkRange(rank: number | null, start: number, end: number): boolean {
  return rank !== null && validHkRange(start, end) && rank >= start && rank <= end;
}
