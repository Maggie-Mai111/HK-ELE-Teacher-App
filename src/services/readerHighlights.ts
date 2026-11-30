import type { ResolvedOccurrence } from "../domain/hkele";
import { occurrenceInCoverage, type CoverageTarget } from "./coverageLists";
import { matchCpb100 } from "./cpbService";
import policy, { type HighlightSettings } from "./reader_highlight_policy.js";

export function readerMarks(item: ResolvedOccurrence, settings: HighlightSettings, target: CoverageTarget) {
  const candidate = item.status === "RESOLVED" && item.owners.length === 1 ? item.owners[0] : null;
  const owner = candidate && !candidate.blocked && !candidate.display_blocked ? candidate : null;
  const form = owner?.matched_form_evidence;
  return policy.marks(settings, {
    rank: owner?.current_hk_frequency_rank ?? null,
    inList: occurrenceInCoverage(item, policy.listForCoverage(settings.list,target)),
    cpb: Boolean(matchCpb100(item.surface)),
    awl: form?.awl,
    msvl: form?.msvl,
    firstSeen: form?.first_seen_hk_textbooks,
  });
}
