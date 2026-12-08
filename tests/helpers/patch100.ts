// 1.0 のクラフトの決まり (スイッチ patch100a、src/services/craft-stage/patch100.ts) をテストの間だけ切る / 入れる。
// 開発版の形で回る vitest ではスイッチが入るので、1.0 の前の決まりを確かめるテストは pinPatch100(false) で囲む
import { afterAll, beforeAll } from "vitest";

export function pinPatch100(on: boolean): void {
  let prev: string | undefined;
  beforeAll(() => { prev = process.env.PATCH100; process.env.PATCH100 = on ? "1" : "0"; });
  afterAll(() => { if (prev === undefined) delete process.env.PATCH100; else process.env.PATCH100 = prev; });
}
