/**
 * admin/source.mjs — 管理画面の読み書きの行き先 (本番 / 手元の D1 / 作り物) を 1 つの形にそろえる。
 *   読み (Y-111 並べて): d1Read・kvList・kvBulk・kvGet・bookmark = wr.mjs の非同期の wrangler
 *   書き (Y-111 1 か所から): writer(db) = D1 の形 (exiledesk-logs は _d1-shim の remoteD1()、記事は blog-post-review の postsD1())、
 *     kvWrite = _d1-shim の wrangler() の kv key put / delete (記録から返事を戻す時だけ)、reply = reply-put の replyPut()、redo = daily-roll.mjs --d1 --redo (次のお題の差し替え)。
 *   作り物 (--fake) の形は fake.mjs の fakeSource() (同じ名前の関数を持つ)。
 *   書く時は呼ぶ側 (write.mjs の withWrite) が EXILEDESK_ADMIN_WRITE / EXILEDESK_ADMIN_NONCE を置く (Y-113、_marks.mjs の adminWrite)。
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { bookmark, d1Read, kvBulk, kvGet, kvList, where } from "./wr.mjs";
import { ROOT } from "./log.mjs";
import * as SW from "./switch.mjs";
import * as AN from "./announce.mjs";

export const REPLY_TTL = "15552000"; // 180 日 (R-20 の形と同じ)

export function realSource() {
  return {
    fake: false,
    d1Read, kvList, kvBulk, kvGet, bookmark,
    async writer(db) {
      if (db === "exiledesk-posts") return (await import("../blog-post-review.mjs")).postsD1().then((x) => x.db);
      return (await import("../_d1-shim.mjs")).remoteD1();
    },
    /** fbr:<id> を前の値に戻す (値 null = 消す)。_d1-shim の wrangler() を通す (Y-96 の関所 → Y-113 の例外) */
    async kvWrite(key, value) {
      const { wrangler } = await import("../_d1-shim.mjs");
      if (value == null) return void wrangler(["kv", "key", "delete", key, "--binding", "LIVE", ...where()]);
      const dir = mkdtempSync(join(tmpdir(), "exiledesk-admin-"));
      try {
        const f = join(dir, "v.json");
        writeFileSync(f, value);
        wrangler(["kv", "key", "put", key, "--path", f, "--ttl", REPLY_TTL, "--binding", "LIVE", ...where()]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
    /** 返事 (R-20 の台本そのもの。記録 logBefore / logDone は台本の中) */
    async reply(o, say) {
      const { replyPut } = await import("../reply-put.mjs");
      return replyPut(o, say);
    },
    /** 止めるスイッチ (Y-116): 手元の maint.txt・書いて置き直す・合図のサイトから読む (switch.mjs) */
    maintLocal: () => SW.realMaintLocal(),
    maintWrite: (text) => SW.realMaintWrite(text),
    maintLive: () => SW.realMaintLive(),
    /** 全体アナウンス (Y-118): 手元の announce.json・書いて置き直す・合図のサイトから読む・英語の訳 (announce.mjs) */
    annLocal: () => AN.realAnnLocal(),
    annWrite: (text) => AN.realAnnWrite(text),
    annLive: () => AN.realAnnLive(),
    translate: (ja) => AN.realTranslate(ja),
    /** 次のお題の差し替え (Y-113 ④): D-59 の直す口の台本そのもの (daily-roll.mjs --d1 --redo …)。黒い窓を出さず、画面を止めないよう別のプロセスで。返り = 台本の出力 */
    redo(args) {
      return new Promise((ok, ng) => {
        const p = spawn(process.execPath, [join(ROOT, "scripts", "daily-roll.mjs"), "--d1", "--redo", ...args], { cwd: ROOT, windowsHide: true, env: process.env });
        let out = "";
        p.stdout.on("data", (c) => { out += c; });
        p.stderr.on("data", (c) => { out += c; });
        const t = setTimeout(() => p.kill(), 10 * 60e3);
        p.on("error", (e) => { clearTimeout(t); ng(e); });
        p.on("close", (code) => {
          clearTimeout(t);
          if (code === 0) return ok(out);
          const last = out.trim().split("\n").filter((l) => /直す口|止ま|Error|error/.test(l)).slice(-2).join(" / ") || out.trim().split("\n").slice(-2).join(" / ");
          ng(new Error(`お題を変えられなかった: ${last.slice(0, 400)}`));
        });
      });
    },
  };
}
