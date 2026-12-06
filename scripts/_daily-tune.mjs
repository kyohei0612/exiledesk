/**
 * 次のお題を直す口 (D-59 の --tune、D-80g。12-06 管理画面の「次のお題」、Y-113 ⑥)。daily-roll.mjs の --redo の中から呼ぶ。
 * 直せるのは狙いの段・聖別あり難易度の印 (noFrac、1 つまで)・品質だけ。MOD を足す・外す・品を替えるのは無し (品の差し替えは --pick)。
 * お題の出元に合わせて材料を直して組み直す: 箱から = 投稿の item の aims と quality → --pick <箱の id> / 予定から = 予定の行 (pinned = 1) → --pick plan。
 * 材料の直しは組み直しの読み込みの中 (D1 にはまだ書かない) で行い、お題を書けた後に persist で投稿・予定の行へ書く (落ちたら --redo の控えから戻るだけ)。
 * 知らせ (D-85b) は流さない: 台本の口を叩かず、お題の写しに quiet を付けて Worker の見回りも流し直さない (topic-notify.ts)。
 * 中身 = {aims: [{modId, tier, noFrac?}], quality: {tag, value} | null}。今のお題の狙いと同じ MOD を全部、1 回ずつ。
 */
import { readFileSync } from "node:fs";

/** 15:50 (出る 10 分前) を過ぎたら直さない (D-59・D-20d)。day = お題の日 (その日の 16:00 に出る) */
export const tuneClosed = (now, day) => now >= Date.parse(`${day}T15:50:00+09:00`);

/** 引数 (JSON の字かファイルの道) を読む。形が違えば { why } */
export function readTune(arg) {
  let t;
  try { t = JSON.parse(String(arg ?? "").trim().startsWith("{") ? arg : readFileSync(arg, "utf8")); } catch (e) { return { why: `中身が読めない (${String(e).slice(0, 80)})` }; }
  if (!t || !Array.isArray(t.aims) || !t.aims.length) return { why: "aims が無い" };
  const aims = [];
  for (const a of t.aims) {
    if (!a || typeof a.modId !== "string" || !Number.isInteger(a.tier) || a.tier < 1 || a.tier > 40) return { why: `狙いの形が違う (${JSON.stringify(a).slice(0, 80)})` };
    aims.push({ modId: a.modId, tier: a.tier, noFrac: a.noFrac ? 1 : 0 });
  }
  if (new Set(aims.map((a) => a.modId)).size !== aims.length) return { why: "同じ MOD が 2 回ある" };
  if (aims.filter((a) => a.noFrac).length > 1) return { why: "聖別の印 (noFrac) は 1 つまで (D-14f)" };
  const q = t.quality;
  if (q != null && !(q && typeof q.tag === "string" && Number.isFinite(q.value) && q.value > 0 && q.value <= 40)) return { why: "品質の形が違う ({tag, value}、1〜40)" };
  return { aims, quality: q == null ? null : { tag: q.tag, value: Math.round(q.value) } };
}

/**
 * 読み込んだ材料 (inp) を直す。row = 消した今のお題の行 (--redo の控え)。返り = { pick, persist(db), note } か { why }
 * 段の字は品とアイテムレベルから引き直す (aimTextsOf)。「いずれかの元素耐性」(anyEle) の狙いは段を替えられない (字が元素ごとでない)
 */
export function tuneApply(M, data, inp, row, tune, day) {
  const now = JSON.parse(row.aims ?? "[]");
  const ids = now.map((a) => a.modId);
  if (ids.length !== tune.aims.length || !tune.aims.every((a) => ids.includes(a.modId))) return { why: `MOD が今のお題と違う (足す・外すは無し。今 = ${ids.join(",")})` };
  const by = new Map(tune.aims.map((a) => [a.modId, a]));
  const texts = M.aimTextsOf(data, row.base, row.ilvl ?? 82);
  let bad = null;
  const edit = (aims) => aims.map((a) => {
    const t = by.get(a.modId);
    if (!t) return a;
    const o = { ...a };
    if (t.tier !== a.tier) {
      if (a.anyEle) { bad ??= `${a.modId} は「いずれかの元素耐性」なので段を替えられない`; return a; }
      const tx = texts(a.modId, t.tier);
      if (!tx) { bad ??= `${a.modId} に T${t.tier} が無い (${row.base}、アイテムレベル ${row.ilvl ?? 82})`; return a; }
      Object.assign(o, { tier: t.tier, ja: tx.ja, en: tx.en });
    }
    if (t.noFrac) o.noFrac = 1; else delete o.noFrac;
    // 上書きの印 (D-04): 既定の段 (floorAims が印なしで揃える段) と違う時だけ tierPin。既定と同じ段に戻したら印を外す (= 触らない時と同じ)
    delete o.tierPin;
    const d = M.floorAims(data, row.base, row.ilvl ?? 82, [o])[0];
    if (d && (d.tier !== o.tier || d.modId !== o.modId)) o.tierPin = 1;
    return o;
  });
  if (row.box_id) {
    const b = inp.box.find((x) => x.id === row.box_id);
    if (!b) return { why: `お題の箱の投稿 ${row.box_id} が材料に無い` };
    const item = JSON.parse(b.item);
    if (!Array.isArray(item.aims) || item.aims.length !== ids.length || !item.aims.every((a) => by.has(a.modId))) return { why: `箱の投稿 ${row.box_id} の狙いがお題と合わない` };
    item.aims = edit(item.aims);
    if (tune.quality) item.quality = tune.quality; else delete item.quality;
    if (bad) return { why: bad };
    b.item = JSON.stringify(item);
    return { pick: row.box_id, note: `箱 ${row.box_id} の投稿を直して組み直す`, persist: (db) => db.prepare("UPDATE daily_box SET item = ? WHERE id = ?").bind(b.item, row.box_id).run() };
  }
  const p = inp.plan.find((x) => x.day === day);
  if (!p) return { why: `${day} の予定の行が無い (予定から出たお題でない)` };
  const aims = JSON.stringify(edit(now));
  if (bad) return { why: bad };
  Object.assign(p, { base: row.base, ilvl: row.ilvl ?? 82, sample_id: row.sample_id ?? p.sample_id, aims, quality: tune.quality ? JSON.stringify(tune.quality) : null, pinned: 1 });
  return {
    pick: "plan",
    note: `${day} の予定の行を直して (pinned、D-80g) 組み直す`,
    persist: (db) => db.prepare("UPDATE daily_plan SET base = ?, ilvl = ?, sample_id = ?, aims = ?, quality = ?, pinned = 1 WHERE day = ?").bind(p.base, p.ilvl, p.sample_id, aims, p.quality, day).run(),
  };
}
