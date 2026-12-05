import { retiredResult } from "./ai_request_guard";
import type { AiFilterResult } from "../domain/aiFilterSchema";
import type { BrowseScope } from "../domain/hkele";

function teacherText(value: string): string {
  return value
    .replace(/Candidate\s*(?:and|\+)\s*Reference/gi, "HK-ELE Word List")
    .replace(/Reference[ -]only/gi, "other database")
    .replace(/\bCandidate\b/g, "HK-ELE Word List")
    .replace(/\bregistered\s+/gi, "");
}

export function teacherAiScope(
  query: string,
  selected: BrowseScope = "full",
  intent?: Pick<AiFilterResult, "requestedScope">,
): "full" | "core" | "core95" | "core98" {
  if (intent?.requestedScope !== undefined)
    return (
      intent.requestedScope ??
      (selected === "core98" ? "core98" : selected === "core95" ? "core95" : selected === "core" ? "core" : "full")
    );
  query = query.normalize("NFKC");
  if (/98\s*%/.test(query)) return "core98";
  if (/95\s*%/.test(query)) return "core95";
  if (/90\s*%/.test(query)) return "core";
  if (/full database|entire database|whole database|完整(?:数据库|词库)|全部词库/i.test(query))
    return "full";
  if (/hk[-–]?ele\s+word\s+list|core\s+list|核心词[表库]/i.test(query)) return "core";
  return selected === "core98" ? "core98" : selected === "core95" ? "core95" : selected === "core" ? "core" : "full";
}

/** Keep the teacher's wording; the interpreter now supports the current scopes. */
export function teacherAiInterpreterQuery(query: string): string {
  return query.trim();
}

/** Scope is reviewed and executed locally; the Worker only interprets other conditions. */
export function teacherAiResult(
  result: AiFilterResult,
  scope: "full" | "core" | "core95" | "core98" = "full",
): AiFilterResult {
  if (result.filters?.earliestObservedFrom || result.filters?.earliestObservedTo) return retiredResult("");
  return {
    ...result,
    filters: result.filters
      ? { ...result.filters, scope: scope === "core" ? "candidate" : "full" }
      : null,
    summary: result.filters
      ? `${scope === "core98" ? "HK-ELE 98% list" : scope === "core95" ? "HK-ELE 95% list" : scope === "core" ? "HK-ELE 90% list" : "Full database"} words matching these filters.`
      : teacherText(result.summary),
    clarifyingQuestion: result.clarifyingQuestion ? teacherText(result.clarifyingQuestion) : null,
    warnings: result.warnings.map(teacherText),
  };
}
