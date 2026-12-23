// Discord に直に書かれた要望を管理画面の要望の受け箱へ (Y-46b、12-23)。Bot は毎朝 9:03 と、管理画面を開いた時・取り直しの POST /discord/pull で読む (Y-46)、行の日は 9:30 で切る (rowDay)
import { describe, expect, it } from "vitest";
import { DC_GAP_MS, dcId, discordPull, discordThreads } from "../scripts/admin/discord-req.mjs";
import { DISCORD_CRON, pullDiscord, pullDiscordNow, rowDay } from "../server/live/src/discord";
import type { Env } from "../server/live/src/types";

const sf = (ms: number) => ((BigInt(ms) - 1420070400000n) << 22n).toString();
const T0 = Date.parse("2026-12-23T03:00:00Z"); // 12:00 JST
const msg = (ms: number, author: string, text: string, o: Record<string, unknown> = {}) => ({ id: sf(ms), at: new Date(ms).toISOString(), author, bot: false, webhook: false, text, files: [] as string[], ...o });
const row = (channels: unknown[]) => ({ day: "2026-12-23", body: JSON.stringify({ status: "ok", at: "", channels }) });

describe("管理画面: Discord の書き込みを要望の形に (discordThreads)", () => {
  const ch = (messages: unknown[], id = "111", name = "要望管理場所") => ({ id, name, messages });

  it("bot・webhook は並べず、同じ人の 30 分以内の続け書きは 1 行。id は最後の書き込みの dc-", () => {
    const a = msg(T0, "要望管理君", "サイトの要望", { bot: true, webhook: true });
    const b = msg(T0 + 60e3, "ねこ", "音を小さくしたい");
    const c = msg(T0 + 60e3 + DC_GAP_MS - 1000, "ねこ", "PC です", { files: ["a.png"] });
    const d = msg(T0 + 3 * 3600e3, "ねこ", "別の話");
    const out = discordThreads([row([ch([a, b, c, d])])], { guild: "999" });
    expect(out.map((f: { id: string }) => f.id)).toEqual([dcId(d.id), dcId(c.id)]);
    const first = out[1];
    expect(first).toMatchObject({ kind: "discord", source: "discord", title: "音を小さくしたい", root: dcId(b.id), channel: "要望管理場所", author: "ねこ", reply: null, done: false, hold: false, link: `https://discord.com/channels/999/111/${c.id}` });
    expect(first.thread.map((m: { text: string }) => m.text)).toEqual(["音を小さくしたい", "PC です\n📎 a.png"]);
    expect(dcId(sf(Date.parse("2030-01-01T00:00:00Z")))).toMatch(/^[A-Za-z0-9-]{4,16}$/); // 管理画面の ID_RE に入る
  });

  it("返信 (ref) は指した会話へ。こちらの人の書き込みは会話に入るが行の id にならず、こちらだけの物は並ばない", () => {
    const b = msg(T0, "ねこ", "フラクチャーが撃てない");
    const s = msg(T0 + 5 * 60e3, "オーナー", "見ます", { ref: b.id });
    const later = msg(T0 + 5 * 3600e3, "ねこ", "直りました", { ref: s.id });
    const notice = msg(T0 + 9 * 3600e3, "オーナー", "お知らせ");
    const other = msg(T0 + 6 * 60e3, "いぬ", "別の人の話", {});
    const out = discordThreads([row([ch([b, s, other, later, notice])])], { staff: ["オーナー"] });
    expect(out).toHaveLength(2);
    const t = out.find((f: { root: string }) => f.root === dcId(b.id));
    expect(t?.id).toBe(dcId(later.id));
    expect(t?.thread.map((m: { who: string; staff: boolean }) => [m.who, m.staff])).toEqual([["ねこ", false], ["オーナー", true], ["ねこ", false]]);
  });

  it("済み・保留は同じ id の印で。続きが来ると id が替わって返事なしへ戻る。同じ書き込みが 2 つの行にあっても 1 回", () => {
    const b = msg(T0, "ねこ", "要望");
    const id = dcId(b.id);
    const done = discordThreads([row([ch([b])]), row([ch([b])])], { dones: { [id]: 1 }, holds: {}, now: T0 });
    expect(done).toHaveLength(1);
    expect(done[0].done).toBe(true);
    const more = discordThreads([row([ch([b, msg(T0 + 60e3, "ねこ", "追記")])])], { dones: { [id]: 1 } });
    expect(more[0].done).toBe(false);
    const held = discordThreads([row([ch([b])])], { holds: { [id]: { at: T0 } }, now: T0 + 3600e3 });
    expect(held[0].hold).toBe(true);
    expect(discordThreads([row([ch([b])])], { holds: { [id]: { at: T0 } }, now: T0 + 4 * 86400e3 })[0].hold).toBe(false);
  });
});

/** discord.ts が使う 3 つの SQL だけの D1 の作り物 */
function fakeD1() {
  const cursor = new Map<string, string>();
  const daily = new Map<string, string>();
  const at = new Map<string, number>();
  const db = {
    prepare(sql: string) {
      let args: unknown[] = [];
      const st = {
        bind: (...a: unknown[]) => { args = a; return st; },
        first: async () => (sql.includes("max(at)") ? { at: [...at.values()].sort().pop() ?? null } : sql.includes("discord_cursor") ? (cursor.has(String(args[0])) ? { last_id: cursor.get(String(args[0])) } : null) : daily.has(String(args[0])) ? { body: daily.get(String(args[0])) } : null),
        run: async () => { if (sql.includes("discord_cursor")) cursor.set(String(args[0]), String(args[1])); else { daily.set(String(args[0]), String(args[2])); at.set(String(args[0]), Number(args[1])); } return {}; },
      };
      return st;
    },
  };
  return { db, daily };
}

describe("live の Bot: 毎朝 9:03 と POST /discord/pull で読み、9:30 で行の日を切る (Y-46)", () => {
  it("cron は毎朝 9:03 (wrangler.jsonc と同じ)", async () => {
    expect(DISCORD_CRON).toBe("3 0 * * *");
    const { readFileSync } = await import("node:fs");
    expect(readFileSync("server/live/wrangler.jsonc", "utf8")).toContain(`"${DISCORD_CRON}"`);
  });

  it("行の日 = 日本時間 9:30 より前はその日、後は次の日 (前と同じく 1 行 = 前の朝 9:03 の後からその朝 9:03 まで)", () => {
    expect(rowDay(new Date("2026-12-23T00:03:00Z"))).toBe("2026-12-23"); // 9:03 JST
    expect(rowDay(new Date("2026-12-23T00:29:00Z"))).toBe("2026-12-23"); // 9:29
    expect(rowDay(new Date("2026-12-23T01:03:00Z"))).toBe("2026-12-24"); // 10:03
    expect(rowDay(new Date("2026-12-23T15:03:00Z"))).toBe("2026-12-24"); // 0:03 の次の日
  });

  it("返信の印 (ref) を残し、同じ行への 2 回目は足す・前回より後だけ読む", async () => {
    const { db, daily } = fakeD1();
    const env = { LOGS: db, DISCORD_BOT_TOKEN: "t", DISCORD_CHANNELS: "123456" } as unknown as Env;
    const pages: unknown[][] = [
      [{ id: sf(T0), timestamp: new Date(T0).toISOString(), content: "要望です", author: { username: "ねこ" } }],
      [{ id: sf(T0 + 3600e3), timestamp: new Date(T0 + 3600e3).toISOString(), content: "見ます", author: { username: "おーなー" }, message_reference: { message_id: sf(T0) } }],
    ];
    const seen: string[] = [];
    const fetchFn = (async (url: string) => { seen.push(url); return new Response(JSON.stringify(pages.shift() ?? []), { status: 200 }); }) as unknown as typeof fetch;
    await pullDiscord(env, fetchFn, new Date("2026-12-23T02:03:00Z")); // 11:03 JST
    await pullDiscord(env, fetchFn, new Date("2026-12-23T03:03:00Z")); // 12:03 JST
    expect(seen[1]).toContain(`after=${sf(T0)}`);
    const body = JSON.parse(daily.get("2026-12-24")!);
    expect(body.channels[0].messages.map((m: { text: string; ref?: string }) => [m.text, m.ref ?? null])).toEqual([["要望です", null], ["見ます", sf(T0)]]);
  });
});

describe("今読む口: 全体で 2 分あける (live)、同じ管理画面から続けて頼まない (admin)", () => {
  const env = (db: unknown) => ({ LOGS: db, DISCORD_BOT_TOKEN: "t", DISCORD_CHANNELS: "123456" }) as unknown as Env;
  const ok = (async () => new Response("[]", { status: 200 })) as unknown as typeof fetch;

  it("前の読みから 2 分の内は読まずに残り秒を返す", async () => {
    const { db } = fakeD1();
    const t = Date.parse("2026-12-23T03:00:00Z");
    expect(await pullDiscordNow(env(db), ok, new Date(t))).toMatchObject({ ok: true, pulled: true });
    expect(await pullDiscordNow(env(db), ok, new Date(t + 30e3))).toMatchObject({ ok: true, pulled: false, wait: 90 });
    expect(await pullDiscordNow(env(db), ok, new Date(t + 121e3))).toMatchObject({ pulled: true });
  });

  it("管理画面は live の /discord/pull を叩くだけ (作り物は叩かない・60 秒の内は 2 回目を頼まない)", async () => {
    const urls: string[] = [];
    const f = (async (u: string, o: { method?: string }) => { urls.push(`${o.method} ${u}`); return new Response(JSON.stringify({ ok: true, pulled: true })); }) as unknown as typeof fetch;
    expect(await discordPull({ fake: true }, f)).toMatchObject({ fake: true });
    const t = Date.now() + 10 * 60e3;
    expect(await discordPull({}, f, t)).toMatchObject({ pulled: true });
    expect(await discordPull({}, f, t + 1000)).toMatchObject({ pulled: false });
    expect(urls).toEqual(["POST https://exiledesk-live.exiledesk.workers.dev/discord/pull"]);
  });
});
