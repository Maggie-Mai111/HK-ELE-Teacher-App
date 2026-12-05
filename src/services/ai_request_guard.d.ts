import type { AiFilterResult } from "../domain/aiFilterSchema";
export function guard(query: string, result: AiFilterResult): AiFilterResult;

export function retired(query: string): boolean;
export function retiredResult(query: string): AiFilterResult;
