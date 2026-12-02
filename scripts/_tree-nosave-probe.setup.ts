// _tree-nosave-probe の仮の画面 (_tree-field-probe.setup.ts の置き方 + sessionStorage・window の受け口)
const g = globalThis as unknown as Record<string, unknown>;
const store = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, String(v)), removeItem: (k: string) => void m.delete(k), clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } } as Storage;
};
g.location ??= { hostname: "localhost", href: "http://localhost/web.html", search: "", hash: "", pathname: "/web.html", origin: "http://localhost" };
g.history ??= { state: null, replaceState() {}, pushState() {}, back() {} };
g.localStorage ??= store();
g.sessionStorage ??= store();
g.addEventListener ??= () => {};
g.removeEventListener ??= () => {};
g.window ??= globalThis;
g.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
const el = (): Record<string, unknown> => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, removeEventListener() {}, classList: { add() {}, remove() {}, toggle() {} } });
g.document ??= { addEventListener() {}, removeEventListener() {}, visibilityState: "visible", hidden: false, documentElement: el(), body: el(), head: el(), createElement: el, querySelector: () => null, querySelectorAll: () => [], title: "" };
g.navigator ??= { userAgent: "node", language: "ja" };
g.requestAnimationFrame ??= (f: (t: number) => void) => setTimeout(() => f(Date.now()), 0);
