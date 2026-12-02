/**
 * tree-gone-tags.ts — 手の窓で残したい MOD を選ぶ手 (消去・カオスなど) を持った時のカードの札 (S-27h、スイッチ goneTag。TreeHandShelf の removeTags から分けた)。
 * オーナー 11-27「消去のハズレMOD表記がおかしいからな　あそこは消えるMODって表記に変えるべき　カレンシーもった時」
 * 「残したいMODをチェック付けなかったら消えるMODとしてUIにはまず表示する。MODが１つならそもそもチェックがつかないのでカオス持った瞬間その１MODは消えるMODとしてここでは表示される」
 * 「ハズレＭＯＤも消えるＭＯＤになるよね？…ＭＯＤの横に消えてもいいＭＯＤってやった方が分かりやすいかな？」。
 * ☑ の無い候補のネームドは名前のまま、横に小さく「消えてもいい」。ネームレスは「外れ MOD」。☑ した候補はふだんの表示。どれも表 1 枚 (S-33n9) の答え
 */
import type { PatchData, StageItem, StageMod } from "../../../services/craft-stage/engine";
import type { RowTag } from "../../../components/for-share/item/stage-item-row-tag";
import { isMissMod, type MissAims } from "../../../services/simulator/tree/tree-miss";
import type { TreeDoc } from "../../../services/simulator/tree/tree-model";
import { eleDailyText } from "../../../services/simulator/tree/tree-ele-any";
import { modText } from "../../../i18n/lang";
import { goneOn, missTag, missWhy, putMiss } from "./tree-row-tags"; // 札は表 1 枚 (tree-row-verdict の rowVerdictOf、S-33n9) の列「消える手を持った時」


export interface HeldKeep {
  /** 残したい MOD を聞く手か (候補 2 つ以上) */ ask: boolean;
  /** 残したい MOD に選ばれた品の MOD か */ kept: (m: StageMod) => boolean;
  /** 消えうる候補の品の MOD か (外れも含む) */ cand: (m: StageMod) => boolean;
  /** 消えうる候補の数 */ n: number;
  /** 光のお告げの消去か (tree-keep の isLightAnnul = エンジンのお告げの決まりで冒涜だけ消す手) */ light?: boolean;
}

/**
 * 持った手の札。前 (スイッチ off) = 聞く手で ☑ の無い候補を全部「外れ MOD」、聞かない手 (候補 1 つ) は替えない。
 * スイッチ goneTag = 表 (S-33n9) の列「窓ありの消える手を持った時」(held) と「窓の出ない消える手」(lone、候補 1 つ = 窓でネームドを全部 ☑ と同じ、S-27i)。
 * ☑ した候補 (lone はネームド全部) は印ありと同じふつうの表示 (完成形の狙いもエッセンス / 合金の MOD・置き石・同じ系統もみな同じ、S-33n3 ② の例外なし)。
 * 光のお告げの消去 (light) は残したい MOD を見ず、消える冒涜 MOD (候補) だけ名前 + 外れの色 (橙、「消えてもいい」なし) で終わり。候補の外の MOD は替えない (S-27d、オーナー 12-02 夜)
 */
export function heldTags(d: PatchData, doc: TreeDoc, it: StageItem, tags: Map<string, RowTag>, k: HeldKeep, goals: MissAims, at?: string): Map<string, RowTag> {
  const on = goneOn(), light = on && !!k.light;
  // パーフェクトエッセンスもほかの消える手と同じ (例外なし、S-33n5 ①・⑦ R3)
  if (!(light || k.ask || (on && k.n === 1))) return tags;
  const out = new Map(tags), scene = light ? "light" : k.ask ? "held" : "lone";
  // ネームド / ネームレスは表 1 枚 (S-33n9)。ネームレス (乱数で付いた外れ) は ☑ が無くても「外れ MOD」のまま (S-27h2、11-28 オーナー「ハズレMODの中身はハズレMODのはず」)
  for (const m of [...it.prefixes, ...it.suffixes]) {
    if (m.fractured || m.unrevealed || !k.cand(m)) continue; // 未発現の枠は元の文のまま (木の箱のカード treeRowTags と同じ。11-21 オーナー「今のルール通りで」)
    // ☑ した候補は表の答え (ネームドは印ありのふつうの表示、ネームレスは箱の札のまま)。「いずれか」が取った元素耐性は ☑ しても「いずれかの元素耐性 (幅)」の札のまま (S-10h2 ④)。
    // 前は完成形の狙いだけふつうに戻し、☑ したエッセンス / 合金の MOD・置き石・同じ系統は名前 + 外れの色のままだった (段 4 の洗い)
    if (!light && k.kept(m)) { const tg = tags.get(m.modId); if (tg?.tone === "info") continue; const stay = on ? !!missTag(d, doc, m, "", { it, at, scene, kept: k.kept }) : tg?.tone === "bad" && isMissMod(m, goals); if (stay && tg) out.set(m.modId, tg); else out.delete(m.modId); continue; }
    const mt = eleDailyText(d, doc, m.modId, modText(m)); // デイリーの「いずれか」の木は元素の語を替える (D-06e ⑤)
    // 表 (S-33n9) の列「窓ありの消える手を持った時」/「窓の出ない消える手」: ☑ の無いネームド (同じ系統も) は held で名前 + 「消えてもいい」、ネームレスは「外れ MOD」。at = 手を置く箱 (エッセンスの同系統はその道だけ、S-33n ②)
    if (light) putMiss(d, out, doc, m, missWhy("この手で消える冒涜 MOD", "Desecrated mod this craft removes", mt, ["この手で消える", "this craft removes it"]), { it, at, scene });
    else if (on) putMiss(d, out, doc, m, missWhy("この手で消えてもいい外れ MOD", "Miss mod this craft may remove", mt, ["この手で消えてもいい", "this craft may remove it"]), { it, at, scene, kept: k.kept });
    else putMiss(d, out, doc, m, missWhy("消えてよい MOD", "May be removed", mt, ["この手で消えてもいい", "this craft may remove it"]), { it, at });
  }
  return out;
}
