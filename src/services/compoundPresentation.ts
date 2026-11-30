import type { SupplementaryExpression } from "../domain/supplementaryExpressions";

/** Show only linked components, never an unowned spelling or the whole word itself. */
export function compoundDisplayParts(expression: SupplementaryExpression) {
  const normalize = (word: string) => word.normalize("NFKC").trim().toLowerCase();
  const whole = normalize(expression.normalizedExpression);
  return (expression.parts ?? []).filter(
    (part) => Boolean(part.familyKey) && normalize(part.form) !== whole,
  );
}

/** The broad source-layer kind is not a classroom formation label. */
export function expressionLabel(expression: SupplementaryExpression | undefined): string {
  return expression?.formationCategory && !expression.formationCategory.startsWith("COMPOUND") ? "Word" : "Compound";
}
