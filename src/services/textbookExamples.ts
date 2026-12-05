export interface TextbookExample { title: string; location?: string; }
export interface TextbookSentence extends TextbookExample { sentence: string; }
export interface TextbookRecord { records: TextbookExample[]; more: boolean; examples?: TextbookSentence[]; }
const cache = new Map<string, Promise<Record<string, TextbookRecord>>>();
export async function loadTextbookExamples(family: string, word: string): Promise<TextbookRecord | null> {
  const normalized = word.normalize('NFKC').trim().toLowerCase();
  const letter = /^[a-z]/.test(normalized) ? normalized[0]! : '_';
  if (!cache.has(letter)) cache.set(letter, fetch(`/HK-ELE-Teacher-App/assets/textbook-examples/v1/${letter}.json`)
    .then(async response => { if (!response.ok) throw Error('unavailable'); return await response.json() as Record<string, TextbookRecord>; })
    .catch(error => { cache.delete(letter); throw error; }));
  return (await cache.get(letter)!)[`${family}\t${normalized}`] ?? null;
}
