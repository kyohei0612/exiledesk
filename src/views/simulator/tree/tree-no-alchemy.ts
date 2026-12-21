/**
 * tree-no-alchemy.ts — 手の窓の「錬金術のオーブは木に無い」の 1 行 (hand A1c、要望 fb-8afe6ed4・オーナー 12-21「C 案内 1 行」)。
 * 錬金は木の棚に出さない (hand A1、use-sim-shelf の alchemyHidden)。英語の人が錬金 → カオスを探して迷わないよう、見本がノーマルで何も持っていない時だけ出す
 */
import { tr } from "../../../i18n/lang";

/** 出すか: 見本がノーマル・カレンシーを持っていない */
export const noAlchemyNoteOn = (rarity: string | null | undefined, held: string | null): boolean => !held && rarity === "normal";

/** 文 (日英) */
export const noAlchemyNote = (): string => tr("錬金術のオーブは木に無い。レアへは 変成 → 王者 (カオスはレアの箱から)", "No Orb of Alchemy in the tree: make it rare with Transmutation → Regal, then use Chaos from the rare box");
