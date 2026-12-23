/**
 * edit-above.ts — アプリの収支の「上で直す」(A-35 12-23、オーナー「アプリもウェブに合わせて同じ仕組みで」)
 *
 * 値段 (素材の単価・ジェムの値段・売値) は上の 1 か所 (① 売値 = SalePanel・② 素材 = MaterialsPanel) だけに持ち、
 * 収支 (LedgerPanel) は上の値段を映すだけ。収支の「上で直す」は上のその欄を開いて移り、印を付ける
 * (Web の use-vaal-web.ts の editAbove・StepPrices / StepInputs の vw-jumped と同じ形)。
 * 「その他」は上に欄が無いので呼ばない。n は同じ欄を 2 度押しても動くように数える
 */
import { nextTick, ref, type Ref } from "vue";
import { saleKeyOf, type EachKey, type RowKey } from "./ledger-book";
import type { SaleKey } from "./gem-list";

export type EditAbove = { sale: SaleKey | null; mat: RowKey | null; n: number };

export function useEditAbove() {
  const editAbove: Ref<EditAbove | null> = ref(null);
  function goEditAbove(key: RowKey | EachKey): void {
    const sk = saleKeyOf(key);
    editAbove.value = { sale: sk ?? null, mat: sk ? null : (key as RowKey), n: (editAbove.value?.n ?? 0) + 1 };
  }
  return { editAbove, goEditAbove };
}
export type EditAboveApi = ReturnType<typeof useEditAbove>;

/**
 * 上の欄の側: 来たらその行 (data 属性で探す) へ移って欄に入り、数秒だけ印を付ける。
 * open は欄を開く (直す口を出す) 側の処理
 */
export function useJumpMark<K extends string>(attr: string, open: (k: K) => void) {
  const jumped = ref<K | null>(null) as Ref<K | null>;
  let timer: ReturnType<typeof setTimeout> | null = null;
  async function jump(k: K): Promise<void> {
    open(k);
    jumped.value = k;
    await nextTick();
    const row = document.querySelector<HTMLElement>(`[${attr}="${k}"]`);
    row?.scrollIntoView({ block: "center", behavior: "smooth" });
    row?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => (jumped.value = null), 4000);
  }
  return { jumped, jump };
}

/** 上の欄に付ける印 (Web の vw-jumped と同じ破線の縁) */
export const JUMPED_CLASS = "outline-2 outline-dashed outline-offset-2 outline-[var(--exile-color-accent-focus)] rounded";
