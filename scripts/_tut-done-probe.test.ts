/**
 * _tut-done-probe.test.ts — シミュのチュートリアルの「済み」の判定 (stepDone) の前後の比べ (12-04、決まりの機械管理を tutorial.md へ広げる段 4)。自動テストではない (tests/ に入れない)。
 * 前 = HEAD の use-sim-tutorial.ts (git show で読み、相対の import を src の絶対パスに直して progress/.tut-old/ へ写す)、今 = 作業ツリーの物。
 * 入力: 本番の保存済みの木 (data-cache の tree-drift-guard・tree-reopen-guard・tree-open-speed) とチュートリアルの始めの木。
 *   役は rolesOf と「全部の役を同じ箱に」(箱ごと)。手順は JSON の steps と種類ごとの作り物 (foldTo・fail・unset・note・end)。
 *   窓 (document) は「何も無い / 全部ある」の 2 通り、押した印 (帯・最終チェック) は押す前・後の 2 通り。
 * 比べる物: 手順ごとの済み (真偽) と、JSON の並びで最初の済んでいない手順 (どの手で次へ進むか)。結果は TD_OUT の JSON へ
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { it } from "vitest";

const ROOT = path.resolve(__dirname, "..");
let domOn = false;
const fakeEl = { closest: () => fakeEl, querySelector: () => null, disabled: false };
// 仮の document は import の後に置く (vue の runtime-dom が読み込みの時に document があると createElement を呼ぶ)
const fakeDoc = () => {
  (globalThis as Record<string, unknown>).document = {
    querySelector: () => (domOn ? fakeEl : null),
    querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    documentElement: { style: {} }, body: { style: {} },
  };
};
(globalThis as { requestAnimationFrame?: (f: () => void) => unknown }).requestAnimationFrame ??= (f) => setTimeout(f, 0);

function oldCopy(): string {
  const rel = "src/views/simulator/tutorial/use-sim-tutorial.ts";
  const src = execFileSync("git", ["-C", ROOT, "show", `HEAD:${rel}`], { encoding: "utf8" });
  const dir = path.join(ROOT, path.dirname(rel));
  const fixed = src.replace(/from "(\.{1,2}\/[^"]+)"/g, (_m, p: string) => `from "${path.resolve(dir, p).replace(/\\/g, "/")}"`);
  const outDir = path.join(ROOT, "progress/.tut-old");
  mkdirSync(outDir, { recursive: true });
  const out = path.join(outDir, "use-sim-tutorial.ts");
  writeFileSync(out, fixed);
  return out;
}

async function savedOf(p: string, unpackJson: (s: string) => Promise<unknown>, migrate: (x: unknown) => { doc: unknown } | null): Promise<unknown | null> {
  const t = readFileSync(p, "utf8").trim();
  let code: string | null = null;
  if (t.startsWith("{")) {
    const j = JSON.parse(t) as { recipe?: unknown; context?: { treeDraft?: { code?: unknown } } };
    if (typeof j.recipe === "string") return migrate(JSON.parse(j.recipe))?.doc ?? null;
    if (typeof j.context?.treeDraft?.code === "string") code = j.context.treeDraft.code;
  } else code = /#recipe=([A-Za-z0-9_-]+)/.exec(t)?.[1] ?? t;
  if (!code) return null;
  return migrate(((await unpackJson(code)) as { t: unknown }).t)?.doc ?? null;
}

it("チュートリアルの済みの判定の前後", async () => {
  const { loadPatch } = await import("../tests/helpers/patch");
  const { craftStage } = await import("../src/state/craft-stage");
  craftStage.data.value = loadPatch();
  const { unpackJson } = await import("../src/services/craft-stage/share");
  const { migrateTreeDoc } = await import("../src/services/simulator/tree/tree-migrate");
  const { rebuildTree } = await import("../src/views/simulator/tree/tree-rebuild");
  const skipped: string[] = [];
  const route = await import("../src/views/simulator/tutorial/tut-route");
  const NEW = await import("../src/views/simulator/tutorial/use-sim-tutorial");
  const OLD = await import(/* @vite-ignore */ pathToFileURL(oldCopy()).href);
  fakeDoc();
  const steps = JSON.parse(readFileSync(path.join(ROOT, "src/data/sim-tutorial.json"), "utf8")).steps as Array<Record<string, unknown>>;

  // 木
  const docs: Array<{ name: string; d: Record<string, unknown> }> = [];
  const cache = path.join(ROOT, "data-cache");
  for (const sub of ["tree-drift-guard", "tree-reopen-guard", "tree-open-speed"]) {
    const dir = path.join(cache, sub);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((x) => /\.(txt|json)$/.test(x) && x !== "history.log")) {
      try {
        const saved = await savedOf(path.join(dir, f), unpackJson as never, migrateTreeDoc as never) as Record<string, unknown> | null;
        if (!saved) continue;
        // 保存の形は箱を持たないので、共有 URL と同じ組み直しの道で開く (tree-drift-guard.probe と同じ)
        const { built: _b, oldBuilt: _o, builtZ: _z, dailyPast: _p, ...src } = saved;
        const d = rebuildTree(craftStage.data.value!, src as never) as unknown as Record<string, unknown>;
        await new Promise((ok) => setTimeout(ok, 0));
        docs.push({ name: `${sub}/${f}`, d });
      } catch (e) { skipped.push(`${sub}/${f}: ${String(e).slice(0, 80)}`); }
    }
  }
  const t0 = route.tutorialDoc() as unknown as Record<string, unknown>;
  docs.push({ name: "tutorial-start", d: t0 }, { name: "tutorial-start+asked", d: { ...t0, fracAsked: true, start: { from: "fractured" } } });

  // 手順 (JSON + 作り物)
  const roles = ["start", "p", "q", "sp", "c", "cj", "f", "w", "wl", "ce", "ch"];
  const extra: Array<Record<string, unknown>> = [];
  for (const s of steps.filter((x) => x.kind === "hand")) for (const fo of roles) extra.push({ ...s, id: `${s.id}~fold-${fo}`, foldTo: fo });
  for (const b of roles) extra.push({ id: `fail-${b}`, kind: "fail", box: b }, { id: `done-${b}`, kind: "done", box: b });
  extra.push({ id: "u", kind: "unset" }, { id: "n", kind: "note" }, { id: "e", kind: "end" });
  const all = [...steps, ...extra];

  let compared = 0;
  const diffs: unknown[] = [];
  const perDoc: unknown[] = [];
  for (const phase of ["前", "押した後"]) {
    if (phase === "押した後") {
      for (const M of [NEW, OLD]) {
        M.tutOn.value = true;
        M.noteClick({ target: { closest: (s: string) => (s === "[data-tree-unset-bar]" || s === "[data-tree-test]" || s === "[data-tree-run]" ? {} : null) } } as unknown as Event);
      }
    }
    for (const dom of [false, true]) {
      domOn = dom;
      for (const { name, d } of docs) {
        const boxes = Object.keys((d.boxes as Record<string, unknown>) ?? {});
        const roleSets: Array<Record<string, string>> = [route.rolesOf(d as never) as Record<string, string>, ...boxes.map((b) => Object.fromEntries(roles.map((r) => [r, b])))];
        let firstSame = 0, firstDiff = 0;
        for (const r of roleSets) {
          for (const st of all) {
            const a = OLD.stepDone(d, r, st), b = NEW.stepDone(d as never, r, st as never);
            compared++;
            if (a !== b) diffs.push({ phase, dom, name, st: st.id, old: a, now: b });
          }
          const fa = steps.findIndex((st) => !OLD.stepDone(d, r, st)), fb = steps.findIndex((st) => !NEW.stepDone(d as never, r, st as never));
          if (fa === fb) firstSame++; else { firstDiff++; diffs.push({ phase, dom, name, first: [fa, fb] }); }
        }
        perDoc.push({ phase, dom, name, boxes: boxes.length, roleSets: roleSets.length, firstSame, firstDiff });
      }
    }
  }
  writeFileSync(process.env.TD_OUT ?? path.join(ROOT, "progress/rules-spread-tutorial-compare.json"), JSON.stringify({ skipped, docs: docs.length, steps: all.length, compared, diffs: diffs.length, diffList: diffs.slice(0, 50), perDoc }, null, 1));
}, 1_800_000);
