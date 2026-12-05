/**
 * 管理画面のビルド (設計図 Y-110)。本体の vite.web.config.ts と別。出力は admin/dist (git の外) で、
 * scripts/admin/server.mjs が 127.0.0.1:1470 で配る (HTML を返す時に <meta name="admin-token"> を埋める)。
 *   pnpm build      … dist を作る
 *   pnpm watch      … 作り直しの一瞬に 404 を返さないよう dist を空にしない (案の紙 6d)
 *   pnpm dev:fake   … 1471 で作り物の中身だけで見る (import.meta.env.DEV = 作り物)
 * 色は本体の src/style.css の --exile-color-* だけを、ビルドの時に読んで <head> に差す (写さない・本体のリセットを入れない)。
 */
import { defineConfig, type Plugin } from "vite";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

const HERE = dirname(fileURLToPath(import.meta.url));
const MAIN_STYLE = resolve(HERE, "../src/style.css");

/** 本体の色の決まり (--exile-color-*) だけを抜き出して :root に置く */
function exileColors(): Plugin {
  return {
    name: "exile-colors",
    transformIndexHtml() {
      const css = readFileSync(MAIN_STYLE, "utf8");
      const vars = [...css.matchAll(/(--exile-color-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => `${m[1]}:${m[2].trim()};`);
      if (!vars.length) throw new Error("src/style.css から --exile-color-* が読めません");
      return [{ tag: "style", attrs: { "data-from": "src/style.css" }, children: `:root{${vars.join("")}}`, injectTo: "head-prepend" }];
    },
  };
}

const watching = process.argv.includes("--watch");

export default defineConfig({
  root: HERE,
  base: "./",
  plugins: [exileColors(), vue(), tailwindcss()],
  build: { outDir: resolve(HERE, "dist"), emptyOutDir: !watching, target: "es2022", chunkSizeWarningLimit: 900 },
  server: { host: "127.0.0.1" },
});
