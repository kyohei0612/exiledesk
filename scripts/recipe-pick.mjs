/**
 * recipe-pick.mjs — 出しのレシピ回し (R-06c・R-06d) で回す木を選ぶ (R-06e、12-08 オーナー「マックス5レシピで、保存してあるレシピから箱が多い順で試す。100人回しはマックス5回まで」)。
 * 置き場の木 (data-cache/tree-drift-guard/・tree-reopen-guard/ (hold/ は除く)・tree-open-speed/・tree-shown-guard/) を合わせ、中身が同じ木は 1 本にし、
 * 箱が MAX_BOXES (250) 以下の木を箱の多い順に上から MAX 本 (5) 返す (オーナー 12-08「250箱上限にしてそっから多い箱順に5本で」)。箱の数は R-06d の版の控え (versions/<版>.json) のうち、その木が載っている一番新しい物。
 * 控えに無い新しい木はファイルの大きさを控えのある木の「1 箱あたりの大きさ」の真ん中で割って箱の数の見当にする。
 * 済んだ時の確かめ (G-66、tree-checks.mjs) は RECIPE_PICK=lightest で、その 5 本のうち一番軽い 1 本だけ (12-08 オーナー「チェックに関しては1本一番軽いの選ぼうかその中で5本」)。
 * 名前を渡した時 (台本を木の名前で回す時) はその名前を含む木だけで、5 本の線は掛けない。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const MAX_RECIPES = 5;
/** これより箱の多い木は回さない (12-08 オーナー「250箱上限にしてそっから多い箱順に5本」。555・544 箱の木は 1 本で 2 分半かかり重すぎた) */
export const MAX_BOXES = 250;

export function pickRecipes(cache, only = []) {
  const pick = (dir, pre, re = /\.(txt|json)$/) => (existsSync(dir) ? readdirSync(dir).filter((f) => re.test(f)).map((f) => ({ name: `${pre}${f}`, path: join(dir, f) })) : []);
  // E20 の置き場 tree-shown-guard は .txt の木だけ (デイリーの json d2026-11-13 は開き直しの見張りで回した事が無く、12-08 の出しで置けた手 27/46・違う箱 28 で止まった)
  const all = [...pick(join(cache, "tree-drift-guard"), ""), ...pick(join(cache, "tree-reopen-guard"), ""), ...pick(join(cache, "tree-open-speed"), "open-"), ...pick(join(cache, "tree-shown-guard"), "shown-", /\.txt$/)];
  const body = new Map(all.map((t) => [t.path, readFileSync(t.path, "utf8").trim()]));
  const trees = all
    .filter((t) => !only.length || only.some((o) => t.name.includes(o)))
    .filter((t, i, a) => a.findIndex((u) => body.get(u.path) === body.get(t.path)) === i); // 置き場どうしの写しは 1 回だけ
  if (only.length) return trees;

  // 木ごとの箱の数 = その木が載っている一番新しい版の控え
  const vdir = join(cache, "tree-drift-guard", "versions");
  const vnum = (v) => v.split(".").map(Number).reduce((s, n) => s * 10000 + n, 0);
  const boxes = new Map();
  if (existsSync(vdir)) {
    for (const f of readdirSync(vdir).filter((f) => f.endsWith(".json")).sort((a, b) => vnum(b.replace(/\.json$/, "")) - vnum(a.replace(/\.json$/, "")))) {
      for (const r of JSON.parse(readFileSync(join(vdir, f), "utf8"))) if (!boxes.has(r.name) && Number.isFinite(r.boxes)) boxes.set(r.name, r.boxes);
    }
  }
  const per = trees.filter((t) => boxes.get(t.name) > 0).map((t) => statSync(t.path).size / boxes.get(t.name)).sort((a, b) => a - b);
  const mid = per.length ? per[Math.floor(per.length / 2)] : 1;
  const est = (t) => boxes.get(t.name) ?? statSync(t.path).size / mid;
  return trees.map((t) => ({ ...t, boxes: Math.round(est(t)), known: boxes.has(t.name) }))
    .filter((t) => t.boxes <= MAX_BOXES)
    .sort((a, b) => b.boxes - a.boxes || a.name.localeCompare(b.name))
    .slice(0, MAX_RECIPES)
    // 済んだ時の確かめ (G-66、tree-checks が RECIPE_PICK=lightest を渡す) は 5 本のうち一番軽い 1 本だけ
    .filter((t, _i, a) => !lightest() || t === a.at(-1));
}
/** 済んだ時の確かめの 1 本だけの回しか (この時 R-06d は版の控えを書かない) */
export const lightest = () => process.env.RECIPE_PICK === "lightest";
