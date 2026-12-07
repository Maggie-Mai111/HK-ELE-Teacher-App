export type GuideLocation = { topic: "browse" | "check"; step: number };

export function readGuideLocation(search: string, counts: Record<GuideLocation["topic"], number>): GuideLocation | null {
  const params = new URLSearchParams(search);
  if (!params.has("guide")) return null;
  const topic = params.get("guide") === "check" ? "check" : "browse";
  const step = Number(params.get("step"));
  return { topic, step: Number.isInteger(step) && step >= 1 && step <= counts[topic] ? step - 1 : 0 };
}

export function guideWindowUrl(base: string, topic: GuideLocation["topic"], step: number) {
  const url = new URL(base);
  url.search = new URLSearchParams({ guide: topic, step: String(step + 1) }).toString();
  url.hash = "";
  return url.toString();
}
