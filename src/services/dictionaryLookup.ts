/** Look up the current word form, without replacing it with its family head. */
export function dictionaryUrl(word: string | null | undefined): string | null {
  const form = typeof word === "string" ? word.trim() : "";
  if (!form) return null;
  try {
    const path = encodeURIComponent(form.replace(/\s+/g, "_")).replace(/[!'()*]/g,
      c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
    return `https://en.wiktionary.org/wiki/${path}#English`;
  } catch { return null; }
}
