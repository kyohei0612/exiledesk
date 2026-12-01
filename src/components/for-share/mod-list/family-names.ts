/**
 * family-names.ts — MOD 一覧のホバーに出す系統 (family) の正式名 (2026-12-01、U-12o。オーナー「MOD一覧でホバーすると MOD 名が出るけど
 * 加えてファミリーの正式名も表示して欲しい」「ジンの中になければ poe2db から取得するように」「MOD一覧ページ全部」)
 *
 * 系統の名前はエンジンの MOD データ (PatchData の Mod.family / families = familiesOf、ゲームの正式名 Strength など) が正。
 * クライアントから足したルーンの特殊 MOD だけは系統の鍵が作った物 (`Rune_<タグ>_<系統>`、普通の MOD と塞ぎ合わないため) なので、
 * poe2db の ModFamilyList から取った正式名 (family-names.json、scripts/build-family-names.mjs) に引き直す。鍵は変えない (塞ぐ決まりはエンジンのまま)。
 */
import namesFile from "./family-names.json";
import { familiesOf, type ListRow, type PatchData } from "../../../services/craft-stage/engine";
import { tr } from "../../../i18n/lang";

const NAMES = (namesFile as { names: Record<string, string[]> }).names;

/** 系統の鍵 → 正式名 (足しに無い鍵はそのまま = エンジンのデータの名前) */
const namesOfKey = (key: string): string[] => NAMES[key] ?? [key];

/** MOD 一覧の 1 行 (同じ系統をまとめた行は段ごとの MOD を全部) の系統の正式名。重なりは 1 つ */
export function rowFamilyNames(data: PatchData | null | undefined, r: Pick<ListRow, "id" | "tiers">): string[] {
  const ids = new Set([r.id, ...r.tiers.map((t) => t.modId ?? r.id)]);
  const out = new Set<string>();
  for (const id of ids) {
    const m = data?.mods.get(id);
    if (m) for (const k of familiesOf(m)) for (const n of namesOfKey(k)) out.add(n);
  }
  return [...out];
}

/** ホバーの文: MOD 名の下に「ファミリー: A / B」(英語は Family:)。系統が引けなければ MOD 名だけ */
export function nameWithFamily(text: string, families: readonly string[]): string {
  return families.length ? `${text}\n${tr("ファミリー", "Family")}: ${families.join(" / ")}` : text;
}
