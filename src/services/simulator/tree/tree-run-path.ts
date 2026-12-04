/**
 * tree-run-path.ts — 100 人回しの箱ごとの運の列の鍵を、箱の名前でなく「スタートからその箱までの手と結果の並び」にする (D-58d、スイッチ pathRng = 開発版だけ)。
 * 打ち方 (exiledesk-recipe/1) には箱の名前が無く、組み直すと名前が振り直されるので、名前で列を引くと画面の木と組み直しの木 (16:00 の検算・順位から開く) で運が別になった。
 * 各段 = 「親の手の中身 > 結果の形 #左から何番目」。手の中身から見本で決まる品質・カタリストの数は外す。スタートと木に無い箱は名前のまま。
 * オーナー 11-25「乱数が同じってのがだぶることになるからその手によって乱数を同じにするものは。修正して」(ブラック 166 経由。下書きはデイリー部長)
 */
import type { Aim, Hand, TreeBox, TreeDoc } from "./tree-model";

/** 手の中身 (欄を名前の順に。見本で決まる quality・catalystCount は外す) */
export function handSig(h: Hand | null): string {
  if (!h) return "-";
  const o = h as unknown as Record<string, unknown>;
  return JSON.stringify(Object.keys(o).filter((k) => k !== "quality" && k !== "catalystCount" && o[k] !== undefined).sort().map((k) => [k, o[k]]));
}
const aimSig = (a: Aim | null | undefined): string => (a ? `${a.modId}~${a.tier ?? ""}` : "");
/** 結果の形 (結果の種類・当たりの狙い・どれか・外れの鍵・まとめた結果) */
const stepSig = (b: TreeBox): string => [b.out, aimSig(b.aim), (b.anyOf ?? []).map(aimSig).join("+"), b.junkKey ?? "", (b.mergedOuts ?? []).join("+")].join("|");

/** 箱 id の道筋の鍵。同じ親の同じ手から同じ形の結果が 2 つあれば、左から何番目 (#n) で分ける */
export function pathKeyOf(doc: TreeDoc, id: string): string {
  const parts: string[] = [];
  let b: TreeBox | undefined = doc.boxes[id];
  for (let guard = 0; b && b.parent && guard < 10000; guard++) {
    const p: TreeBox | undefined = doc.boxes[b.parent];
    if (!p) break;
    const s = stepSig(b);
    let nth = 0;
    for (const o of p.outs) { if (o === b.id) break; const ob = doc.boxes[o]; if (ob && stepSig(ob) === s) nth++; }
    parts.push(`${handSig(p.hand)}>${s}#${nth}`);
    b = p;
  }
  if (!b || b.parent) return id;
  return parts.length ? `P/${parts.reverse().join("/")}` : id;
}
