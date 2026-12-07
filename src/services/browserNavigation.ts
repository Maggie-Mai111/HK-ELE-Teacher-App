// Keep passage data and callbacks in memory, never in the URL or browser storage.
interface Page { key: string; restore: () => void }
interface Entry { page: Page; layers: number[] }
interface HistoryPort {
  state: unknown;
  pushState(state: unknown, title: string): void;
  replaceState(state: unknown, title: string): void;
  go(delta: number): void;
}
export class BrowserNavigation {
  private entries = new Map<number, Entry>();
  private layers = new Map<number, () => void>();
  private current = 0;
  private serial = 0;
  private layerSerial = 0;
  private token = `hkele-${Date.now()}-${Math.random()}`;
  constructor(private history: HistoryPort) {}
  private save(entry: Entry, replace = false) {
    const id = replace ? this.current : ++this.serial;
    this.current = id;
    this.entries.set(id, entry);
    this.history[replace ? "replaceState" : "pushState"]({ hkele: this.token, id }, "");
  }
  page(key: string, restore: () => void) {
    const entry = this.entries.get(this.current);
    if (!entry) this.save({page: {key, restore}, layers: []}, true);
    else if (entry.page.key === key) entry.page = {key, restore};
    else this.save({page: {key, restore}, layers: []});
  }
  openLayer(close: () => void) {
    const entry = this.entries.get(this.current);
    if (!entry) return () => {};
    const id = ++this.layerSerial;
    this.layers.set(id, close);
    this.save({page: entry.page, layers: [...entry.layers.filter(n => this.layers.has(n)), id]});
    return () => {
      this.layers.delete(id);
      const active = this.entries.get(this.current);
      if (active) this.save({...active, layers: active.layers.filter(n => this.layers.has(n))}, true);
    };
  }
  pop(state: unknown) {
    const marker = state as {hkele?: string; id?: number} | null;
    if (marker?.hkele !== this.token || typeof marker.id !== "number") return;
    const target = this.entries.get(marker.id), previous = this.entries.get(this.current);
    if (!target || !previous) return;
    const direction = marker.id < this.current ? -1 : 1;
    this.current = marker.id;
    const live = target.layers.filter(n => this.layers.has(n));
    const before = previous.layers.filter(n => this.layers.has(n));
    if (target.page.key === previous.page.key && live.join() === before.join()) {
      // Closed dialogs leave harmless history entries; skip them rather than trapping Back.
      const next = [...this.entries.keys()].some(id => direction < 0 ? id < this.current : id > this.current);
      if (next) { this.history.go(direction); return; }
    }
    for (const id of before.reverse()) if (!live.includes(id)) {
      const close = this.layers.get(id); this.layers.delete(id); close?.();
    }
    target.page.restore();
  }
  back() { this.history.go(-1); }
}

let browser: BrowserNavigation | undefined;
export function browserNavigation() {
  if (typeof window === "undefined" || !window.history) return undefined;
  if (!browser) {
    browser = new BrowserNavigation(window.history);
    window.addEventListener("popstate", event => browser?.pop(event.state));
  }
  return browser;
}
