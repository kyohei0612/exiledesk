#!/usr/bin/env node
/**
 * check-cargo-test.mjs — アプリ (Tauri、src-tauri) の Rust のテスト (`#[test]`) を回す見張り (12-21 監査部長、機械管理の抜け 案 5。オーナー 12-21「進めて」、ブラック 272)。
 * 決まり: A-40 (取引所の間隔の守り = trade2/pace.rs のテスト) ほか、app.md の Rust の所のテスト。check-all.mjs が「変わった時だけ」(src-tauri/ が変わった時と 30 日ごと) 回す。
 * check-all は台本を node で回す作りなので、cargo をここで包む。
 *   node scripts/check-cargo-test.mjs [--root <repo の写し>] [--dry]
 * - 作りの置き場は写し (tree) の中でなく、main の data-cache/cargo-test-target (git の外) に分ける = 毎回全部を作り直さず、アプリの開発の作り (src-tauri/target) の鍵とも取り合わない。
 * - Tauri の generate_context! は frontendDist (../dist) が在ることを作る時に見るので、写しには dist が無い = 空の置き場を data-cache に作り、環境の TAURI_CONFIG で差し替える (画面の中身はテストに関わらない)。
 * - cargo が無い PC は「回らなかった」で exit 1 (黙って ○ にしない)。
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const argv = process.argv.slice(2), arg = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const root = path.resolve(arg("--root") || REPO);
const manifest = path.join(root, "src-tauri", "Cargo.toml");
const target = path.join(REPO, "data-cache", "cargo-test-target");
const stub = path.join(REPO, "data-cache", "cargo-test-dist");
const args = ["test", "--manifest-path", manifest, "--locked", "--", "--color", "never"];
const env = { ...process.env, CARGO_TARGET_DIR: target, CARGO_TERM_COLOR: "never", TAURI_CONFIG: JSON.stringify({ build: { frontendDist: stub.replace(/\\/g, "/") } }) };

if (argv.includes("--dry")) { console.log(`cargo ${args.join(" ")}\nCARGO_TARGET_DIR=${target}\nTAURI_CONFIG=${env.TAURI_CONFIG}`); process.exit(0); }
if (!existsSync(manifest)) { console.log(`回らなかった: ${manifest} が無い`); process.exit(1); }
mkdirSync(stub, { recursive: true });
if (!existsSync(path.join(stub, "index.html"))) writeFileSync(path.join(stub, "index.html"), "<!doctype html><title>cargo test</title>\n");

const r = spawnSync("cargo", args, { cwd: path.join(root, "src-tauri"), env, encoding: "utf8", maxBuffer: 1 << 28, windowsHide: true });
if (r.error) { console.log(`回らなかった: cargo が呼べない (${r.error.code || r.error.message})`); process.exit(1); }
const out = `${r.stdout || ""}\n${r.stderr || ""}`.split(/\r?\n/);
const bad = out.filter((l) => /^test .+ \.\.\. FAILED$|^error(\[E\d+\])?:|panicked at/.test(l)).slice(0, 12);
const sums = out.filter((l) => /^test result: /.test(l));
for (const l of [...bad, ...sums]) console.log(l);
const passed = sums.reduce((n, l) => n + Number(l.match(/(\d+) passed/)?.[1] || 0), 0);
const failed = sums.reduce((n, l) => n + Number(l.match(/(\d+) failed/)?.[1] || 0), 0);
console.log(`cargo test: ${r.status === 0 ? "○" : "×"} 通った ${passed}・落ちた ${failed} (終わりの値 ${r.status})`);
process.exit(r.status === 0 ? 0 : 1);
