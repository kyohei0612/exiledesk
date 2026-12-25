/**
 * spam-pick.ts (画面の状態) — スパムシミュレーターの道ごとの入り切りと人数 (M-61。オーナー 12-26「30、100、500で頼むわ。これもここでオンオフできるようにと
 * それぞれ回す回数変えれるようにデフォは30とする」「ようは増強はやらないけどカオスだけめっちゃ回したいとかあるからな」)。
 * PC だけ。スマホは両方入り・SPAM_PEOPLE.phone 人のまま。ブラウザに覚える (読めない時は既定、StageSettings の覚え方と同じ)。
 */
import { ref, watch } from "vue";
import type { RouteKind } from "../../services/craft-stage/engine";
import { isPhoneWidth } from "../../utils/use-phone";
import { SPAM_PEOPLE } from "./emu-rule-table";

/** 画面に出す道 (高貴スパムは 12-26 に外した、オーナー「ここでいう高貴スパムはいらんわ」) */
export const SPAM_ROUTES = ["augment", "chaos"] as const satisfies readonly RouteKind[];
export type SpamRoute = (typeof SPAM_ROUTES)[number];
export const isSpamRoute = (r: RouteKind): r is SpamRoute => (SPAM_ROUTES as readonly RouteKind[]).includes(r);
export type SpamPick = { on: boolean; n: number };

const KEY = "exiledesk.spam.pick.v1";
const fresh = (): Record<SpamRoute, SpamPick> => ({ augment: { on: true, n: SPAM_PEOPLE.pcDefault }, chaos: { on: true, n: SPAM_PEOPLE.pcDefault } });
function load(): Record<SpamRoute, SpamPick> {
  const out = fresh();
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, { on?: unknown; n?: unknown }>;
    for (const r of SPAM_ROUTES) {
      const x = v[r];
      if (!x) continue;
      if (typeof x.on === "boolean") out[r].on = x.on;
      if ((SPAM_PEOPLE.pcChoices as readonly number[]).includes(Number(x.n))) out[r].n = Number(x.n);
    }
  } catch { /* 既定のまま */ }
  // 両方切れていたら (手で消した時など) 両方入りに戻す
  if (!SPAM_ROUTES.some((r) => out[r].on)) for (const r of SPAM_ROUTES) out[r].on = true;
  return out;
}

/** PC だけ選べる (スマホは 10 人固定。M-61) */
export const spamPickable = !isPhoneWidth();
/** 選んだ入り切りと人数 (PC)。スマホは見ない */
export const spamPick = ref(load());
watch(spamPick, (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* 覚えられなくても動く */ } }, { deep: true });

/** 実際に回す形 (スマホは両方入り・10 人) */
export const pickOf = (r: SpamRoute): SpamPick => (spamPickable ? spamPick.value[r] : { on: true, n: SPAM_PEOPLE.phone });
/** 入り切りを変える (最後の 1 つは切らない) */
export function setPickOn(r: SpamRoute, on: boolean): void {
  if (!on && !SPAM_ROUTES.some((x) => x !== r && spamPick.value[x].on)) return;
  spamPick.value = { ...spamPick.value, [r]: { ...spamPick.value[r], on } };
}
export function setPickN(r: SpamRoute, n: number): void {
  spamPick.value = { ...spamPick.value, [r]: { ...spamPick.value[r], n } };
}
