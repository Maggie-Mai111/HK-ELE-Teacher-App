import type { ResolvedOccurrence } from "../domain/hkele";
import { occurrenceInCoverage, type CoverageTarget } from "./coverageLists";
import { matchCpb100 } from "./cpbService";
import policy, { type HighlightSettings, type LayerSettings } from "./reader_highlight_policy.js";

export function readerMarks(
  item: ResolvedOccurrence,
  settings: HighlightSettings,
  target: CoverageTarget,
) {
  const candidate = item.status === "RESOLVED" && item.owners.length === 1 ? item.owners[0] : null;
  const owner = candidate && !candidate.blocked && !candidate.display_blocked ? candidate : null;
  const form = owner?.matched_form_evidence;
  return policy.marks(settings, {
    rank: owner?.current_hk_frequency_rank ?? null,
    inList: occurrenceInCoverage(item, policy.listForCoverage(settings.list, target)),
    cpb: Boolean(matchCpb100(item.surface)),
    awl: form?.awl,
    msvl: form?.msvl,
    firstSeen: form?.first_seen_hk_textbooks,
    usGrade: form?.external_level_reference,
  });
}

export function readerLayerMarks(item: ResolvedOccurrence, settings: LayerSettings) {
  const candidate = item.status === "RESOLVED" && item.owners.length === 1 ? item.owners[0] : null;
  const owner = candidate && !candidate.blocked && !candidate.display_blocked ? candidate : null;
  const form = owner?.matched_form_evidence;
  const target = policy.listForCoverage(
    settings.list === "cpb" ? "none" : settings.list,
    settings.outsideTarget ?? "95",
  );
  return policy.layerMarks(settings, {
    rank: owner?.current_hk_frequency_rank ?? null,
    inList: occurrenceInCoverage(item, target),
    cpb: Boolean(matchCpb100(item.surface)),
    awl: form?.awl,
    msvl: form?.msvl,
    firstSeen: form?.first_seen_hk_textbooks,
    usGrade: form?.external_level_reference,
  });
}
