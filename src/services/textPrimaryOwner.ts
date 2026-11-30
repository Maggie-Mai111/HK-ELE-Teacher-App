import type { ResolvedOccurrence } from "../domain/hkele";

/** Use only the sealed unique primary; retain lookup-only source branches for tracing. */
export function resolveTextPrimary(item: ResolvedOccurrence): ResolvedOccurrence {
  const owners = item.owners;
  const candidates = owners.filter(owner => !owner.blocked && !owner.display_blocked
    && owner.matched_form_evidence?.lexical_binding_status === "CURRENT_PRIMARY_AGGREGATE_WITH_SOURCE_BRANCHES"
    && owner.matched_form_evidence?.lookup_only === 0);
  const chosen = candidates.length === 1
    && owners.every(owner => owner === candidates[0] || owner.matched_form_evidence?.lookup_only === 1)
    ? candidates[0] : undefined;
  return {...item, ...(chosen ? {
    status: "RESOLVED", bestOwnerCount: 1, sourceOwners: owners,
    owners: [{...chosen, word_view: "all"}],
  } : {owners: owners.map(owner => ({...owner, word_view: "all"}))})};
}
