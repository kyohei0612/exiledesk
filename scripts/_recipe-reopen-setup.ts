// _recipe-reopen-probe の前に置く仮の窓 (画面の部品を読むと location・localStorage を見るので)
const g = globalThis as Record<string, unknown>;
g.location ??= { search: process.env.OFFS ? `?off=${process.env.OFFS}` : "", hash: "", pathname: "/web.html", origin: "http://localhost:1440", href: "http://localhost:1440/web.html" };
const mem = new Map<string, string>();
g.localStorage ??= { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k), clear: () => mem.clear(), key: () => null, length: 0 };
g.sessionStorage ??= g.localStorage;
g.addEventListener ??= () => {};
g.requestAnimationFrame ??= (f: () => void) => setTimeout(f, 0);
