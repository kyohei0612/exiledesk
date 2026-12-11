/**
 * client-100-on.ts — クライアント 1.0.0.1 の差 (スイッチ client100) を読むか。MOD の値 (client-100.ts) とカレンシーの説明文 (currency-hover.ts) が同じ答えを見る
 * 開発版だけ (release-flags の client100、本番はゲームの 1.0 の後にブラックの合図で RELEASED へ)。vitest の中は環境変数 CLIENT100=1 の時だけ (golden を 0.4 の値のままにする)
 */
import { flag } from "../../web/release-flags";

const env = (): Record<string, string | undefined> | undefined => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
export const client100On = (): boolean => {
  const e = env();
  if (e?.VITEST) return e.CLIENT100 === "1";
  return flag("client100") || e?.CLIENT100 === "1";
};
