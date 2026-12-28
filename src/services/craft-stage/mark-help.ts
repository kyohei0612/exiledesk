/**
 * mark-help.ts — 1.0 の印の素材 17 品 (フォージマーク・ブラッドマーク) の「このステージでの動き」の行 (E-43・E-43a、オーナー 12-09)。
 * 上の「効果」はクライアント 1.0 の説明 (currency-hover.ts が currency-hover-100-*.json から出す)。ここは打ち方。決まりの本体は apply-mark.ts。
 * カードへは craft-stage-help.ts の stageHelp が isMark(key) の時に呼ぶ
 */
import { markRow, markRules } from "./apply-mark";
import { tr } from "../../i18n/lang";

/**
 * 「このステージでの動き」の行 (印の素材でなければ空)。poe2db 1.0 の表 (E-43): 印の数の上限無し・グレーターは MOD レベル 35 以上・
 * パーフェクトは 50 以上・アップグレードは段を 1 つ上げて固定にする。対象はクライアントの説明の 1 行目 (「武器または矢筒の」)
 */
export function markHelp(key: string): string[] {
  const r = markRow(key);
  if (!r) return [];
  const rules = markRules();
  const where = (r.textJa.split("\n")[0] ?? "").replace(/の$/, "").replace(/^レアの/, "");
  // 英語も部位 (右クリックの文) から。説明の行は小瓶 3 品で部位と食い違う (差の紙の 0 節)
  const whereEn = (/left click (?:an? )?(.+?) to apply/i.exec(r.text)?.[1] ?? "").replace(/^rare /i, "");
  const per = rules.markMaxPerReforge;
  const lim = per == null ? tr("印の数に上限は無い", "No limit on the number of marks") : tr(`印は ${per} つまで`, `Up to ${per} marks`);
  // アイテムレベルの上限 (フォージマークの 3 品 = 64、poe2db 12-28 の品の頁。止めは apply-mark.ts の markBlock と同じ表の値)
  const maxLv = r.maxItemLevel != null ? tr(`・アイテムレベル ${r.maxItemLevel} まで`, ` / Item Level up to ${r.maxItemLevel}`) : "";
  const use = tr(`使える時: レアの${where}${rules.markOnFractured ? "" : "・固定 (フラクチャー) の MOD が無い品"}${r.mark === "bloodmark" && r.minModLevel != null ? `・アイテムレベル ${r.minModLevel} 以上` : ""}${maxLv}`,
    `Usable: Rare ${whereEn}${rules.markOnFractured ? "" : " / no Fractured mod yet"}${r.mark === "bloodmark" && r.minModLevel != null ? ` / Item Level ${r.minModLevel}+` : ""}${maxLv}`);
  if (r.mark === "upgrade") return [use, tr(`MOD を選び印を付ける (エッセンス・クラフトで付いた MOD は除く)。${lim}`, `Pick a modifier to mark (not essence / crafted ones). ${lim}`),
    tr("リフォージベンチで印の MOD の**段が 1 つ上がり、固定 (フラクチャー) になる** (アイテムレベルまで)", "At the Reforging Bench the marked mod's **tier goes up by one and it becomes Fractured** (up to the item level)")];
  const floor = r.minModLevel != null ? tr(`**MOD レベル ${r.minModLevel} 以上**の段から`, `from tiers of **Modifier Level ${r.minModLevel}+**`) : "";
  return [use,
    r.mark === "bloodmark" ? tr(`サフィックスを選び印を付ける。${lim}`, `Pick a suffix to mark. ${lim}`) : tr(`MOD を選び印を付ける (プレフィックス・サフィックスどちらでも)。${lim}`, `Pick a modifier to mark (prefix or suffix). ${lim}`),
    r.mark === "bloodmark"
      ? tr("リフォージベンチで印のサフィックスが**その部位のブラッド MOD の中から**ランダムに変わり、**固定 (フラクチャー)** になる (一般のサフィックスは混ぜない)", "At the Reforging Bench the marked suffix becomes a random **Blood mod of this item class** (normal suffixes are not mixed in) and is **Fractured**")
      : tr(`リフォージベンチで印の MOD がこの品に普通に付く MOD の中から${floor}ランダムに変わり、**固定 (フラクチャー)** になる`, `At the Reforging Bench the marked mod becomes a random mod that can normally appear on the item ${floor} and is **Fractured**`),
    ...(r.mark === "bloodmark" ? [tr("※ブラッド MOD は poe2db の部位ごとの表。重みは未公開なので、表の中はどれも同じ出やすさの仮", "* Blood mods follow poe2db's per-item-class tables. Their weights are not public, so every mod in the table is equally likely for now")] : []),
  ];
}
