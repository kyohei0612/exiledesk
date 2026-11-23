/**
 * vite-recipe-short.mjs — 手元の dev (vite serve) だけの短い URL の口 (Y-70b)。本番・ビルドには入らない (apply: "serve")。
 * ① 本番の短い URL を開発版で開く (GET /r/<本番の id>): 本番 https://exiledesk.com/r/<id> の HTML (location.replace("/#recipe=…")) から
 *    #recipe= の中身を抜き、/web.html#recipe=… へ送る。向きは本番 → 開発だけ (開発から本番へは送らない)
 *    2026-11-16 オーナー「本番から開発は実装してもいいでしょ。毎回用意してもらうのめんどくさいし」「開発から本番へ送ることはない」
 * ② 開発版の木の短い URL (POST /r/dev-new → { id }、GET /r/d-<…>): 中身はこの PC の ~/.exiledesk/dev-short/<id>.txt に預かる
 *    (repo の外 = git に入らない・worktree どうしで同じ所・書いても開発版は読み直さない)。id は「d-」で始まり、本番の id (8 文字の 62 進、- 無し) とぶつからない
 *    2026-11-23 オーナー「てか開発版でもURL短くできんのかね」→ 案ア (開発サーバーだけで預かる)「アで」
 * どちらも ?raw=1 (貼る欄から読む時、recipe-share の shortCodeOf) は location.replace("/#recipe=…") の HTML をそのまま返す。付けた ?off= などはそのまま渡す
 */
/** @typedef {import("vite").Plugin} Plugin */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const PROD = "https://exiledesk.com";
const ID = /^\/r\/([A-Za-z0-9_-]{4,40})\/?(\?.*)?$/;
const DEV_ID = /^d-[0-9a-f]{10}$/;
const HASH = /location\.replace\("\/?#recipe=([A-Za-z0-9_~.%-]+)"\)/;
const CODE = /^[A-Za-z0-9_-]{20,400000}$/;
const DIR = join(homedir(), ".exiledesk", "dev-short");

/** @param {import("node:http").ServerResponse} res @param {number} status @param {string} type @param {string} body */
const send = (res, status, type, body) => { res.statusCode = status; res.setHeader("Content-Type", `${type}; charset=utf-8`); res.end(body); };
/** 中身 → 開発の id (同じ中身は同じ id) */
const devIdOf = (code) => `d-${createHash("sha256").update(code).digest("hex").slice(0, 10)}`;
/** @param {import("node:http").IncomingMessage} req @returns {Promise<string>} */
const bodyOf = (req) => new Promise((ok, ng) => { let s = ""; req.setEncoding("utf8"); req.on("data", (c) => { s += c; if (s.length > 500000) req.destroy(); }); req.on("end", () => ok(s)); req.on("error", ng); });

/** @returns {Plugin} */
export function recipeShort() {
  return {
    name: "exiledesk-recipe-short",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        // ② 預ける: 本文 = #recipe= の後ろの code (本番の /r/new と同じ。{ code, card } の JSON でも code だけ使う)
        if (req.method === "POST" && (req.url ?? "").split("?")[0] === "/r/dev-new") {
          try {
            const raw = (await bodyOf(req)).trim();
            const code = raw.startsWith("{") ? String(JSON.parse(raw).code ?? "") : raw;
            if (!CODE.test(code)) return send(res, 400, "application/json", JSON.stringify({ error: "形が違う" }));
            const id = devIdOf(code);
            mkdirSync(DIR, { recursive: true });
            writeFileSync(join(DIR, `${id}.txt`), code, "utf8");
            return send(res, 200, "application/json", JSON.stringify({ id }));
          } catch (e) {
            return send(res, 500, "application/json", JSON.stringify({ error: e instanceof Error ? e.message : String(e) }));
          }
        }
        const m = req.method === "GET" ? ID.exec(req.url ?? "") : null;
        if (!m) return next();
        const q = m[2] ?? "";
        const raw = /[?&]raw=1(&|$)/.test(q);
        let code = "";
        if (DEV_ID.test(m[1])) {
          try { code = readFileSync(join(DIR, `${m[1]}.txt`), "utf8").trim(); } catch { code = ""; }
          if (!CODE.test(code)) return send(res, 404, "text/plain", "開発版の短い URL にレシピが無い (この PC で作った物ではない・違う id)");
          if (raw) return send(res, 200, "text/html", `<!doctype html><script>location.replace("/#recipe=${code}")</script>`);
        } else {
          // ① 本番の短い URL
          let html = "";
          try {
            const r = await fetch(`${PROD}/r/${m[1]}`, { signal: AbortSignal.timeout(15000) });
            if (!r.ok) throw new Error(`本番が ${r.status} を返した`);
            html = await r.text();
          } catch (e) {
            return send(res, 502, "text/plain", `本番の短い URL を取れなかった (${e instanceof Error ? e.message : String(e)})`);
          }
          // 貼る欄から読む時は本番の HTML をそのまま返す (中身は画面の側で抜く = 本番で本番の /r/ を読む時と同じ形)
          if (raw) return send(res, 200, "text/html", html);
          code = HASH.exec(html)?.[1] ?? "";
          if (!code) return send(res, 404, "text/plain", "本番の短い URL にレシピが無い (消えた・違う id)");
        }
        res.statusCode = 302;
        res.setHeader("Location", `/web.html${q}#recipe=${code}`);
        res.end();
      });
    },
  };
}
