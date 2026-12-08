/**
 * patch100.ts — 1.0.0 (2026-12-11) のクラフトの決まりのスイッチ patch100a を読む 1 か所 (ジン部長 12-09、紙 docs/org/emulator/notes/2026-12-09-patch100-plan.md)。
 * エンジンの中でこのスイッチを見る所は、ここの `patch100On()` だけを呼ぶ (E-40・E-42・E-70a・E-73・E-77a)。
 * 台本・テストは環境変数 PATCH100=0 / 1 で前後を比べられる (検算の束ね = scripts/_bundle-ts.mjs はスイッチが切れたまま、vitest は入ったままなので)。
 */
import { flag, type Flag } from "../../web/release-flags";

/** スイッチの名前 (名前の表 web/release-flags-list.ts はデザインの持ち物。表に 1 行入るまでは名前を渡して読む = 開発版で入り本番で切れる、outsByCard と同じ形) */
const FLAG = "patch100a" as Flag;

/** 環境変数 PATCH100 (node の台本・テストだけ。画面では無い) */
const envOf = (): string | undefined => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.PATCH100;

/** 1.0.0 の決まりで打つか */
export function patch100On(): boolean {
  const env = envOf();
  if (env === "0") return false;
  if (env === "1") return true;
  return flag(FLAG);
}
