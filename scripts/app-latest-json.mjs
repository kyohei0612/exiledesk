// app-latest-json.mjs — アプリ (Tauri) の自動更新の札 latest.json を、作りの出力 (.sig) と版から作る (R-43、12-21 アプリ部長)。
//   外へは何も送らない (置くのは R-44 の gh release create)。12-21 の v1.0.28 はブラックが手で作った物と同じ形。
// 使い方: node scripts/app-latest-json.mjs [--notes <文>] [--out <道>]
//   版は src-tauri/tauri.conf.json の version、.sig は src-tauri/target/release/bundle/nsis/ExileDesk_<版>_x64-setup.exe.sig。
//   出力の既定は src-tauri/target/release/bundle/nsis/latest.json。
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : undefined; };
const REPO = "kyohei0612/exiledesk";

const conf = JSON.parse(readFileSync(path.join(root, "src-tauri/tauri.conf.json"), "utf8"));
const version = conf.version;
const cargo = readFileSync(path.join(root, "src-tauri/Cargo.toml"), "utf8").match(/^version\s*=\s*"([^"]+)"/m)?.[1];
if (cargo !== version) throw new Error(`版が合わない: tauri.conf.json ${version} / Cargo.toml ${cargo} (R-40)`);

const dir = path.join(root, "src-tauri/target/release/bundle/nsis");
const exe = `ExileDesk_${version}_x64-setup.exe`;
const sigPath = path.join(dir, `${exe}.sig`);
if (!existsSync(path.join(dir, exe)) || !existsSync(sigPath)) throw new Error(`作りの出力が無い: ${exe} と .sig (R-41 の署名付きの作りを先に)`);

const notes = arg("--notes") ?? [
  `## ExileDesk v${version}`,
  "",
  "自動更新は次回起動時に反映されます。",
  "",
  "初回インストール時のみ Windows SmartScreen の警告が出ますが、",
  "「詳細情報」→「実行」で進めてください（証明書なし配布のため）。",
].join("\n");

const out = {
  version,
  notes,
  pub_date: new Date().toISOString(),
  platforms: {
    "windows-x86_64": {
      signature: readFileSync(sigPath, "utf8").trim(),
      url: `https://github.com/${REPO}/releases/download/v${version}/${exe}`,
    },
  },
};
const outPath = path.resolve(arg("--out") ?? path.join(dir, "latest.json"));
writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
console.log(`latest.json を書いた: ${outPath} (v${version})`);
