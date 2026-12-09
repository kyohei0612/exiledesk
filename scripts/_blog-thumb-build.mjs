/**
 * _blog-thumb-build.mjs — 人の記事の自動のサムネ (post.md P-27) の部品 src/views/post/post-thumb.ts を、ブログの一覧の素の JS 用に書き出す。
 * build-blog-pages.mjs が /blog/u-thumb.js に置く (window.exiledeskThumb = { svg, kind })。画面 (Vue) と同じファイルなので同じ絵になる。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";

/** post-thumb.ts → 素の JS (export を外し、即時の関数で包む) */
export function thumbJs(root) {
  const src = readFileSync(resolve(root, "src/views/post/post-thumb.ts"), "utf8");
  const js = ts.transpileModule(src, { compilerOptions: { target: ts.ScriptTarget.ES2019, module: ts.ModuleKind.ESNext } }).outputText
    .replace(/^export\s+/gm, "");
  return `/* u-thumb.js — post-thumb.ts から作った (scripts/_blog-thumb-build.mjs、post.md P-27) */\n(function () {\n${js}\nwindow.exiledeskThumb = { svg: thumbSvg, kind: thumbKind, choices: THUMB_CHOICES };\n})();\n`;
}
