import { hasFlag, type FormRecord } from "../domain/hkele";
import { evidenceTokenValues, subjectTokens } from "./evidenceTokens";
import { teacherLevelLabel, vocabularyListLabel } from "./externalLevelPresentation";
export interface FormFilters { grades: string[]; lists: string[] }
export const academicChoices = [
  {value: "awl", label: "AWL"}, {value: "msvl", label: "MSVL — Any subject"},
  ...subjectTokens.map(([label]) => ({value: label, label: `MSVL — ${label}`})),
];
export function formGradeChoices(forms: readonly FormRecord[]) {
  return [...new Set(forms.map(f => teacherLevelLabel(f.external_level_reference)).filter((s): s is string => Boolean(s)))]
    .sort((a, b) => (a.startsWith("Kindergarten") ? 0 : Number(a.match(/\d+/)?.[0] ?? 99)) - (b.startsWith("Kindergarten") ? 0 : Number(b.match(/\d+/)?.[0] ?? 99)) || a.localeCompare(b))
    .map(value => ({value, label: value}));
}
export function filterRelatedForms(forms: readonly FormRecord[], filters: FormFilters): FormRecord[] {
  return forms.filter(form => (!filters.grades.length || filters.grades.includes(teacherLevelLabel(form.external_level_reference) ?? "")) &&
    (!filters.lists.length || filters.lists.some(value => value === "awl" ? hasFlag(form.awl)
      : value === "msvl" ? vocabularyListLabel(form.msvl) !== "—"
      : evidenceTokenValues(form.msvl, "subject").includes(value))));
}
