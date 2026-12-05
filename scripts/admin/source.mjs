/**
 * admin/source.mjs — 管理画面の読み書きの行き先 (本番 / 手元の D1 / 作り物) を 1 つの形にそろえる。
 *   読み (Y-111 並べて): d1Read・kvList・kvBulk・kvGet・bookmark = wr.mjs の非同期の wrangler
 *   書き (Y-111 1 か所から): writer(db) = D1 の形 (exiledesk-logs は _d1-shim の remoteD1()、記事は blog-post-review の postsD1())、
 *     kvWrite = _d1-shim の wrangler() の kv key put / delete (記録から返事を戻す時だけ)、reply = reply-put の replyPut()。
 *   作り物 (--fake) の形は fake.mjs の fakeSource() (同じ名前の関数を持つ)。
 *   書く時は呼ぶ側 (write.mjs の withWrite) が EXILEDESK_ADMIN_WRITE / EXILEDESK_ADMIN_NONCE を置く (Y-113、_marks.mjs の adminWrite)。
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { bookmark, d1Read, kvBulk, kvGet, kvList, where } from "./wr.mjs";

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
  };
}
