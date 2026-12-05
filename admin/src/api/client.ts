/**
 * 口を叩く所 (1 か所)。書く口 (POST) は x-admin-token に <meta name="admin-token"> の中身を付ける (Y-112 ⑤)。
 * ?fake か開発 (import.meta.env.DEV) の時は、サーバーへ行かず admin/src/fake/ の作り物が答える (画面だけで見た目を作る用)。
 */
import { fakeFetch } from "../fake/server";

export const isFake = import.meta.env.DEV || new URLSearchParams(location.search).has("fake");

function token(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="admin-token"]')?.content ?? "";
}

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** サーバーの断りを人の読める 1 行に */
function explain(status: number, msg: string | undefined): string {
  if (status === 403) return "サーバーが立て直されました。読み直してください (合言葉が古い)";
  if (status === 423) return "出しの最中です — 書く手は出しの後に";
  if (status === 0) return "管理画面のサーバーにつながりません (node scripts/admin/server.mjs)";
  return msg || `失敗しました (${status})`;
}

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  if (isFake) {
    const r = await fakeFetch(method, path, body);
    if (r.status >= 400) throw new ApiError(r.status, explain(r.status, (r.json as { error?: string })?.error));
    return r.json as T;
  }
  let res: Response;
  try {
    res = await fetch(path, {
      method,
      headers: method === "POST" ? { "content-type": "application/json", "x-admin-token": token() } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, explain(0, undefined));
  }
  let json: unknown = null;
  try { json = await res.json(); } catch { /* 空の返り */ }
  if (!res.ok) throw new ApiError(res.status, explain(res.status, (json as { error?: string } | null)?.error));
  return json as T;
}

export const api = {
  get: <T>(path: string) => call<T>("GET", path),
  post: <T>(path: string, body: unknown = {}) => call<T>("POST", path, body),
};

/** 画像などの URL (作り物の時は置き換えの絵) */
export function assetUrl(path: string): string {
  if (!isFake) return path;
  const label = path.split("/").slice(-2).join(" ");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><rect width="100%" height="100%" fill="#16120d"/><text x="50%" y="50%" fill="#9A8A6A" font-size="16" text-anchor="middle" font-family="sans-serif">作り物 ${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
