// _base-row-100.mjs — クライアント 1.0.0.1 の BaseItemTypes で、英語名ごとに読む 1 行を決める (2026-12-15)
// 同じ英語名の行が 2 つ以上ある物 (1.0 で Steeltoe Boots → Studded Boots の名前替えで 2 つ、ルーンフォージ版の能力値違い 4 つ、
// ユニークからだけ作れる版 = Id に Unique など) の選び方を 1 か所に: ① Id に Unique の無い行を先に (エミュはユニークからだけの版を入れない、
// stage-runeforged.ts) ② その中でエミュのレベルと同じ DropLevel の最初の行 ③ 無ければ最初の行 (poe2db の頁の最初の品と同じ)。
// 使う所: build-base-info.mjs (札の表)・fix-runeforged-100.mjs (ルーンフォージ版のレベルと要求)
/**
 * @param bit BaseItemTypes の行の並び
 * @param lvlOf 英語名 → エミュのレベル (無ければ undefined)
 * @returns 英語名 → 読む行の番号
 */
export function pickRows(bit, lvlOf) {
  const rows = new Map();
  bit.forEach((b, i) => { if (b.Name) (rows.get(b.Name) ?? rows.set(b.Name, []).get(b.Name)).push(i); });
  const out = new Map();
  for (const [n, list] of rows) {
    const plain = list.filter((i) => !/Unique/.test(bit[i].Id ?? ""));
    const cand = plain.length ? plain : list;
    const lv = lvlOf(n);
    out.set(n, cand.find((i) => lv != null && bit[i].DropLevel === lv) ?? cand[0]);
  }
  return out;
}
