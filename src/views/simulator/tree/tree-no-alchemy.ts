/**
 * tree-no-alchemy.ts — 手の窓の「錬金はツリーに無い」の案内 (hand A1c、要望 fb-8afe6ed4・オーナー 12-21「C 案内 1 行」「色々と教えてあげて」)。
 * 錬金は木の棚に出さない (hand A1、use-sim-shelf の alchemyHidden)。英語の人が錬金 → カオスを探して迷わないよう、見本がノーマルで何も持っていない時だけ出す。
 * カレンシーの名前は直に書かず、呼ぶ側がデータから引いた名前 (tree-names の handName) を渡す (G-05)
 */
import { tr } from "../../../i18n/lang";

/** 出すか: 見本がノーマル・カレンシーを持っていない */
export const noAlchemyNoteOn = (rarity: string | null | undefined, held: string | null): boolean => !held && rarity === "normal";

/** 2 行目のリンクを出すか: 1 行目が出る時で、デイリーの木の中でない (押すと挑戦の途中で木を離れるため) */
export const spamLinkOn = (noteOn: boolean, inDaily: boolean): boolean => noteOn && !inDaily;

/** 1 行目 (日英): 錬金が無い訳とレアへの道。alchemy = データから引いた錬金のカレンシーの名前 */
export const noAlchemyNote = (alchemy: string): string => tr(`${alchemy}はツリーに無い。レアへは 変成 → 王者 (カオスはレアの箱から)`, `No ${alchemy} in the tree: make it rare with Transmutation → Regal, then use Chaos from the rare box`);
/** 2 行目 (日英): カオスを打ち続けて何回で当たるかはスパムシミュレーター。lead の後ろに押せるリンク link */
export const spamNote = (): { lead: string; link: string } => ({
  lead: tr("カオスを打ち続けて何回で当たるかは", "How many Chaos Orbs until a mod hits?"),
  link: tr("スパムシミュレーターへ →", "Open the Spam simulator →"),
});
