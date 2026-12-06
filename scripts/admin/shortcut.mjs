#!/usr/bin/env node
/**
 * admin/shortcut.mjs — デスクトップに管理画面のアイコン (ExileDesk 管理.lnk) を作り直す。
 *   node scripts/admin/shortcut.mjs
 *   ① admin/public/icon.svg を Chrome / Edge の headless で 16〜256 の PNG に焼き、scripts/admin/admin.ico にまとめる
 *   ② ショートカット: wscript.exe launch.vbs <今の node.exe> (黒い窓を出さない)、絵は admin.ico
 * 同じ名前の物は上書き。repo を動かした時・node を入れ替えた時に打ち直す。
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { ROOT } from "./log.mjs";

const SVG = join(ROOT, "admin", "public", "icon.svg");
const ICO = join(ROOT, "scripts", "admin", "admin.ico");
const VBS = join(ROOT, "scripts", "admin", "launch.vbs");
const SIZES = [16, 24, 32, 48, 64, 128, 256];

function browser() {
  const e = process.env;
  return [join(e.ProgramFiles ?? "C:/Program Files", "Google/Chrome/Application/chrome.exe"), join(e["ProgramFiles(x86)"] ?? "C:/Program Files (x86)", "Microsoft/Edge/Application/msedge.exe")].find((f) => existsSync(f));
}

/** PNG を並べた .ico (Vista 以降は PNG のまま入れてよい) */
function packIco(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(pngs.length, 4);
  let off = head.length;
  pngs.forEach(({ size, buf }, i) => {
    const o = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, o); head.writeUInt8(size >= 256 ? 0 : size, o + 1);
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
    head.writeUInt32LE(buf.length, o + 8); head.writeUInt32LE(off, o + 12);
    off += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}

function makeIco() {
  const exe = browser();
  if (!exe) throw new Error("Chrome も Edge も見つからないので .ico を焼けない");
  const dir = mkdtempSync(join(tmpdir(), "exiledesk-ico-"));
  try {
    const svg = readFileSync(SVG, "utf8");
    const pngs = SIZES.map((size) => {
      const html = join(dir, `i${size}.html`), png = join(dir, `i${size}.png`);
      writeFileSync(html, `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
      const r = spawnSync(exe, ["--headless", "--disable-gpu", "--hide-scrollbars", "--default-background-color=00000000", `--user-data-dir=${join(dir, "prof")}`, `--window-size=${size},${size}`, `--screenshot=${png}`, pathToFileURL(html).href], { encoding: "utf8", windowsHide: true, timeout: 30000 });
      if (!existsSync(png)) throw new Error(`${size}px の PNG が焼けない: ${(r.stderr || "").trim().slice(-200)}`);
      return { size, buf: readFileSync(png) };
    });
    writeFileSync(ICO, packIco(pngs));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

function makeLink() {
  const ps = `[Console]::OutputEncoding = [Text.Encoding]::UTF8
$d = [Environment]::GetFolderPath('Desktop')
$l = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'ExileDesk 管理.lnk'))
$l.TargetPath = Join-Path $env:WINDIR 'System32\\wscript.exe'
$l.Arguments = '"${VBS}" "${process.execPath}"'
$l.WorkingDirectory = '${ROOT}'
$l.IconLocation = '${ICO},0'
$l.Description = 'ExileDesk の管理画面 (手元だけ)'
$l.Save()
Write-Output (Join-Path $d 'ExileDesk 管理.lnk')`;
  const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(ps, "utf16le").toString("base64")], { encoding: "utf8", windowsHide: true });
  if (r.status !== 0) throw new Error(`ショートカットが作れない: ${(r.stderr || r.stdout).trim().slice(0, 300)}`);
  return r.stdout.trim();
}

try {
  if (!process.argv.includes("--keep-ico") || !existsSync(ICO)) makeIco();
  console.log(`アイコン: ${ICO}`);
  console.log(`ショートカット: ${makeLink()}`);
} catch (e) {
  console.error(`止まった: ${e.message}`);
  process.exit(1);
}
