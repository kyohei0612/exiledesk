#!/usr/bin/env node
/**
 * admin/shortcut.mjs — デスクトップに管理画面のアイコン (ExileDesk 管理.lnk) を作り直す。
 *   node scripts/admin/shortcut.mjs
 *   ① admin/public/icon.svg を Chrome / Edge の headless で 16〜256 の PNG に焼き、scripts/admin/admin.ico にまとめる
 *   ② 管理画面の窓 (app-window.mjs) の AppUserModelID を読む (開いていなければ一度開いて読み、閉じる。控え data-cache/admin/app-aumid.txt)
 *   ③ ショートカット: wscript.exe launch.vbs <今の node.exe> (黒い窓を出さない)、絵は admin.ico、ID は窓と同じ (aumid.cs) = タスクバーで留めたアイコンの上に窓が開く
 *      タスクバーに留めた管理画面の物 (launch.vbs・窓を直に留めた物) も同じ形に直す
 * 同じ名前の物は上書き。repo を動かした時・node を入れ替えた時に打ち直す。
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { ROOT, ADMIN_DIR, ensureDir } from "./log.mjs";
import { APP_URL, PROFILE, openAppWindow } from "./app-window.mjs";

const SVG = join(ROOT, "admin", "public", "icon.svg");
const ICO = join(ROOT, "scripts", "admin", "admin.ico");
const VBS = join(ROOT, "scripts", "admin", "launch.vbs");
const CS = join(ROOT, "scripts", "admin", "aumid.cs");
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

const ps = (script) => {
  const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from("[Console]::OutputEncoding = [Text.Encoding]::UTF8\n$ErrorActionPreference = 'Stop'\n$ProgressPreference = 'SilentlyContinue'\n" + script, "utf16le").toString("base64")], { encoding: "utf8", windowsHide: true, timeout: 60000 });
  if (r.status !== 0) throw new Error((r.stderr || r.stdout).trim().slice(0, 400));
  return r.stdout.trim();
};
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;

/** 管理画面の窓の AppUserModelID を、開いている窓から読む (無ければ一度開いて読み、閉じる) */
function readAppId() {
  const find = (close) => ps(`Add-Type -Path ${q(CS)}
$p = @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like ('*' + ${q(PROFILE)} + '*') } | ForEach-Object { [int]$_.ProcessId })
if ($p.Count) { [ExileAumid]::FromWindowOf($p, $${close}) }`);
  let id = find(false);
  if (id) return id;
  const wait = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  openAppWindow();
  for (let i = 0; i < 40 && !id; i++) { wait(500); id = find(false); }
  if (!id) throw new Error("管理画面の窓の ID が読めない (窓が 20 秒で開かなかった)");
  // 読むために開いた窓を閉じる (読み込みの途中は閉じの合図が効かない事があるので、Chrome が消えるまで送り直す)
  wait(1500);
  for (let i = 0; i < 20 && find(true); i++) wait(500);
  return id;
}

/** デスクトップのショートカットを作り、タスクバーに留めた管理画面の物も同じ形に直して、窓と同じ ID を書く */
function makeLinks(id) {
  return ps(`Add-Type -Path ${q(CS)}
$sh = New-Object -ComObject WScript.Shell
function Fix($path) {
  $l = $sh.CreateShortcut($path)
  $l.TargetPath = Join-Path $env:WINDIR 'System32\\wscript.exe'
  $l.Arguments = '"' + ${q(VBS)} + '" "' + ${q(process.execPath)} + '"'
  $l.WorkingDirectory = ${q(ROOT)}
  $l.IconLocation = ${q(ICO)} + ',0'
  $l.Description = 'ExileDesk の管理画面 (手元だけ)'
  $l.Save()
  [ExileAumid]::ToFile($path, ${q(id)})
  Write-Output ($path + ' -> ' + [ExileAumid]::FromFile($path))
}
Fix (Join-Path ([Environment]::GetFolderPath('Desktop')) 'ExileDesk 管理.lnk')
$pin = Join-Path $env:APPDATA 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar'
if (Test-Path $pin) {
  Get-ChildItem $pin -Filter *.lnk | ForEach-Object {
    $a = $sh.CreateShortcut($_.FullName).Arguments
    if ($a -like '*admin\\launch.vbs*' -or $a -like '*app-profile*' -or $a -like ('*' + ${q(APP_URL)} + '*') -or [ExileAumid]::FromFile($_.FullName) -eq ${q(id)}) { Fix $_.FullName }
  }
}`);
}

try {
  if (!process.argv.includes("--keep-ico") || !existsSync(ICO)) makeIco();
  console.log(`アイコン: ${ICO}`);
  ensureDir();
  const id = readAppId();
  writeFileSync(join(ADMIN_DIR, "app-aumid.txt"), id);
  console.log(`窓の ID: ${id}`);
  console.log(`ショートカット (場所 -> 書いた ID):\n${makeLinks(id)}`);
} catch (e) {
  console.error(`止まった: ${e.message}`);
  process.exit(1);
}
