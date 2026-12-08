/**
 * recipe-pick.mjs — 出しのレシピ回し (R-06c・R-06d) で回す木を選ぶ (R-06e、12-08 オーナー「マックス5レシピで、保存してあるレシピから箱が多い順で試す。100人回しはマックス5回まで」)。
 * 置き場の木 (data-cache/tree-drift-guard/・tree-reopen-guard/ (hold/ は除く)・tree-open-speed/) を合わせ、中身が同じ木は 1 本にし、
 * 箱の多い順に上から MAX 本 (5) を返す。箱の数は R-06d の版の控え (versions/<版>.json) のうち、その木が載っている一番新しい物。
 * 控えに無い新しい木はファイルの大きさを控えのある木の「1 箱あたりの大きさ」の真ん中で割って箱の数の見当にする。
 * 名前を渡した時 (台本を木の名前で回す時) はその名前を含む木だけで、5 本の線は掛けない。
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

export const MAX_RECIPES = 5;

export function pickRecipes(cache, only = []) {
  const pick = (dir, pre) => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(txt|json)$/.test(f)).map((f) => ({ name: `${pre}${f}`, path: join(dir, f) })) : []);
  const all = [...pick(join(cache, "tree-drift-guard"), ""), ...pick(join(cache, "tree-reopen-guard"), ""), ...pick(join(cache, "tree-open-speed"), "open-")];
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
    .sort((a, b) => b.boxes - a.boxes || a.name.localeCompare(b.name))
    .slice(0, MAX_RECIPES);
}
