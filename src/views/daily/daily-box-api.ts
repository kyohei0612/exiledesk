/**
 * daily-box-api.ts — クラフトボックスへの投稿の口 (D-11〜D-15・D-20、POST /daily/box)。daily-api.ts から分けた (500 行を超えたので、11-26)
 */
import type { PatchData } from "../../services/craft-stage/engine";
import { floorAims } from "./daily-gen";
import { boxCheck } from "./daily-check";
import type { PostSrc } from "./daily-post-src";
import type { PostCard } from "./daily-post-card";
import { auth, call, daily, save, type DailyBoxItem } from "./daily-api";
import { rememberBoxes, rememberSent } from "../../state/feedback-replies";


/** 投稿の断りの訳。item・large = 形が悪い、busy = 1 時間 5 件を越えた、net = つながらない */
export type BoxError = "item" | "large" | "busy" | "net";
/**
 * POST /daily/box。段の下限は D-04 (TIER_RULE.floor) に揃え、先にこの端末で機械の確かめ (D-20) をする。
 * 落ちた物は送らずに訳を付けて残し、通った物は送る (サーバーは wait で受け、16:00 の台本がもう一度確かめて ok / no にする)
 */
export async function postBox(data: PatchData, item: Omit<DailyBoxItem, "id" | "at" | "status" | "why">, src?: PostSrc, card?: PostCard): Promise<DailyBoxItem | BoxError> {
  const aims = floorAims(data, item.base, item.ilvl, item.aims);
  const why = boxCheck(data, { ...item, aims }, daily.local.nick?.name ?? "");
  let b: DailyBoxItem;
  if (why) b = { ...item, aims, id: `x${Date.now().toString(36)}`, at: Date.now(), status: "no", why };
  else {
    const r = await call<DailyBoxItem | { error: BoxError }>("/daily/box", { ...(auth() ?? {}), ...item, aims, ...(src ? { src } : {}), ...(card ? { card } : {}) }); // src = 貼った元の文と読んだ結果かエミュから来た印 (D-14c)、card = 確かめのカードの字 = Discord の知らせの絵の元 (D-20c)。サーバーが品の欄の中に残す
    if (!r) return "net";
    if ("error" in r) return r.error;
    b = r;
    rememberSent(r.id, boxAsked(r), true); // 返事を聞く id に足す (D-20d、要望と同じ道)
  }
  daily.local.box.push(b);
  save();
  return b;
}
export const myBox = (): DailyBoxItem[] => daily.local.box;

/** 返事の窓に出す投稿の名前 (品の名前と MOD の数) */
const boxAsked = (b: DailyBoxItem): string => `${b.baseJa || b.base} (MOD ${b.aims.length})`;
/** サーバーが受けた投稿 (id が p で始まる。端末で落とした物は x) を返事を聞く id に足す。この仕組みより前の投稿のため、デイリーを開いた時に 1 回 */
rememberBoxes(daily.local.box.filter((b) => b.id.startsWith("p")).map((b) => ({ id: b.id, at: b.at, text: boxAsked(b) })));
