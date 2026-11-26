// _tree-field-probe の仮の画面 (数え直しの台本 _daily-recount-veil.mjs と同じ置き方 + localStorage)
const g = globalThis as unknown as Record<string, unknown>;
g.location ??= { hostname: "", href: "", search: "", hash: "", pathname: "/" };
g.history ??= { state: null, replaceState() {}, pushState() {}, back() {} };
if (!g.localStorage) {
  const m = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } };
}
