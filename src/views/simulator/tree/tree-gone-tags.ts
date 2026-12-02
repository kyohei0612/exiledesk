/**
 * tree-gone-tags.ts — 手の窓で残したい MOD を選ぶ手 (消去・カオスなど) を持った時のカードの札 (S-27h、スイッチ goneTag。TreeHandShelf の removeTags から分けた)。
 * オーナー 11-27「消去のハズレMOD表記がおかしいからな　あそこは消えるMODって表記に変えるべき　カレンシーもった時」
 * 「残したいMODをチェック付けなかったら消えるMODとしてUIにはまず表示する。MODが１つならそもそもチェックがつかないのでカオス持った瞬間その１MODは消えるMODとしてここでは表示される」
 * 「ハズレＭＯＤも消えるＭＯＤになるよね？…ＭＯＤの横に消えてもいいＭＯＤってやった方が分かりやすいかな？」。
 * ☑ の無い候補は狙いも外れも MOD の名前のまま、横に小さく「消えてもいい」。☑ した候補はふだんの表示。木の箱の札 (tree-row-tags) とは分けて作る
 */
import type { PatchData, StageItem, StageMod } from "../../../services/craft-stage/engine";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { isMissMod, missAims, type MissAims } from "../../../services/simulator/tree/tree-miss";
import { midAims, placedAims } from "../../../services/simulator/tree/tree-veil";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { eleDailyText } from "../../../services/simulator/tree/tree-ele-any";
import { modText, tr } from "../../../i18n/lang";
import { familyWhy, goneOn, goneTag, missWhy, putMiss } from "./tree-row-tags";
import { isFamilyMiss, isNamedMod } from "../../../services/simulator/tree/tree-mod-kind"; // MOD はネームド / 外れの 2 種類 (S-33n)


export interface HeldKeep {
  /** 残したい MOD を聞く手か (候補 2 つ以上) */ ask: boolean;
  /** パーフェクトエッセンス (☑ しなかった MOD も外れにしない、S-29) */ isSwap: boolean;
  /** 残したい MOD に選ばれた品の MOD か */ kept: (m: StageMod) => boolean;
  /** 消えうる候補の品の MOD か (外れも含む) */ cand: (m: StageMod) => boolean;
  /** 消えうる候補の数 */ n: number;
}

/**
 * 持った手の札。前 (スイッチ off) = 聞く手で ☑ の無い候補を全部「外れ MOD」、聞かない手 (候補 1 つ) は替えない。
 * スイッチ goneTag = ☑ の無い候補は名前 + 「消えてもいい」。候補が 1 つ (☑ が出ない) 時もその 1 つに付ける
 */
export function heldTags(d: PatchData, doc: TreeDoc, it: StageItem, tags: Map<string, RowTag>, k: HeldKeep, goals: MissAims): Map<string, RowTag> {
  const on = goneOn();
  // パーフェクトエッセンスは ☑ しなかった元の MOD も名前のまま (入れ替わって消えるだけ。S-29 のエッセンスの枝、11-07 オーナー「MODは固定だからハズレMODって出さんよね」)
  if (k.isSwap || !(k.ask || (on && k.n === 1))) return tags;
  const out = new Map(tags);
  // 名前のある MOD = 完成形の狙い・木の手で付けたエッセンスの MOD (S-33c)・置き石 (S-33h)。これ以外 (乱数で付いた外れ) は ☑ が無くても「外れ MOD」のまま
  // (S-27h2、11-28 オーナー「ハズレMODの中身はハズレMODのはず。なんでここMOD名でるの？…残すMODの消えるMOD表記はハズレMODはハズレMODのままでおｋ」)
  const named = on ? missAims(d, [...(doc.memoAims ?? []), ...midAims(d, doc), ...placedAims(d, doc)]) : null;
  for (const m of [...it.prefixes, ...it.suffixes]) {
    if (m.fractured || m.unrevealed || !k.cand(m)) continue; // 未発現の枠は元の文のまま (木の箱のカード treeRowTags と同じ。11-21 オーナー「今のルール通りで」)
    // ☑ した候補はふだんの表示。「いずれか」が取った元素耐性は ☑ しても「いずれかの元素耐性 (幅)」の札のまま (S-10h2 ④)。残したい外れも札のまま
    if (k.kept(m)) { const tg = tags.get(m.modId); if (tg?.tone === "info") continue; if (tg?.tone !== "bad" || !isMissMod(m, goals)) out.delete(m.modId); else out.set(m.modId, tg); continue; }
    const mt = eleDailyText(d, doc, m.modId, modText(m)); // デイリーの「いずれか」の木は元素の語を替える (D-06e ⑤)
    // (S-33e3、スイッチ simFamily) 人が選んだ狙いと同じ系統の外れは名前 + 「消えてもいい」(外れ MOD と書かない、数えは外れのまま)
    if (named && isFamilyMiss(d, doc, m, named, it)) out.set(m.modId, goneTag(mt, familyWhy(d, doc, m)));
    else if (named && isMissMod(m, named, it) && !isNamedMod(d, doc, m, it)) out.set(m.modId, { text: tr("外れ MOD", "Miss"), tone: "bad", replace: true, title: missWhy("この手で消えてもいい外れ MOD", "Miss mod this craft may remove", mt, ["この手で消えてもいい", "this craft may remove it"]), noTier: true });
    else if (on) out.set(m.modId, goneTag(mt)); else putMiss(d, out, doc, m, missWhy("消えてよい MOD", "May be removed", mt, ["この手で消えてもいい", "this craft may remove it"]), { evenChosen: true });
  }
  return out;
}
