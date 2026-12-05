import {getWordView,viewCounts,type WordView} from "./wordView";
import accepted98 from "../config/coverage98.json";
import type { FamilyRecord, ResolvedOccurrence, SearchFamilyOwner } from "../domain/hkele";
export type CoverageTarget = "90" | "95" | "98";
const members98=accepted98.members as Record<WordView,Record<string,string[]>>;
export const COVERAGE_LISTS = {
 get "90"(){return {label:"HK-ELE 90% list",families:viewCounts()["90"]};},
 get "95"(){return {label:"HK-ELE 95% list",families:viewCounts()["95"]};},
 get "98"(){return {label:"HK-ELE 98% list",families:viewCounts()["98"]};},
} as const;
export function inCoverageFamily(family:(Pick<FamilyRecord,"overall_frequency_order"|"candidate_member"> & {baseword_key?:string})|undefined|null,target:CoverageTarget,view:WordView=getWordView()):boolean {
 if(!family)return false;
 if(target==="98")return Boolean(family.baseword_key&&Object.hasOwn(members98[view],family.baseword_key));
 if(target==="90")return family.candidate_member===true||family.candidate_member===1;
 const rank=family.overall_frequency_order;
 return typeof rank==="number"&&Number.isInteger(rank)&&rank>=1&&rank<=viewCounts(view)["95"];
}
export function inCoverageForm(owner:SearchFamilyOwner|undefined|null,target:CoverageTarget):boolean {
 const view:WordView=owner?.word_view==="familiar"?"familiar":"all";
 return inCoverageFamily(owner,target,view)&&owner?.matched_form_evidence?.coverage_member===1&&(target!=="98"||(members98[view][owner.baseword_key]||[]).includes(String(owner.matched_form_evidence?.normalized_form||owner.matched_form_evidence?.form||"").normalize("NFKC").trim().toLowerCase()));
}
export function occurrenceInCoverage(item:ResolvedOccurrence,target:CoverageTarget):boolean{return item.status==="RESOLVED"&&item.owners.length===1&&inCoverageForm(item.owners[0],target);}
/** Keep every original occurrence in the denominator, including unmatched forms. */
export function passageCoverage(items:ResolvedOccurrence[],target:CoverageTarget){const included=items.filter(item=>occurrenceInCoverage(item,target)).length;return {total:items.length,included,outside:items.length-included,percent:items.length?100*included/items.length:null};}
