// ルーン系の 1.0 の重ね (stage-runes-100.json、src/services/craft-stage/stage-runes-data.ts の runes100On) をテストの間だけ入れる / 切る。
// ルーン系の 1.0 は金曜 12-11 の poe2db のデータで入れるまで読まない (オーナー 12-09「ルーン関係ソウルコアは実装まだでいいや」)。重ねの入口の確かめだけここで開く
import { afterAll, beforeAll } from "vitest";

export function pinRunes100(on: boolean): void {
  let prev: string | undefined;
  beforeAll(() => { prev = process.env.RUNES100; process.env.RUNES100 = on ? "1" : "0"; });
  afterAll(() => { if (prev === undefined) delete process.env.RUNES100; else process.env.RUNES100 = prev; });
}
