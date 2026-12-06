/**
 * admin/app-window.mjs — 管理画面の窓 (Chrome / Edge の --app) の開き方を 1 か所に (launch.mjs と shortcut.mjs が使う)。
 * 置き場 (data-cache/admin/app-profile) と URL が同じなら、窓の AppUserModelID も同じ = タスクバーで留めたアイコンとまとまる (shortcut.mjs が同じ ID を書く)。
 * 置き場か URL を変えたら node scripts/admin/shortcut.mjs を打ち直す。
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { ADMIN_DIR } from "./log.mjs";

export const PORT = Number(process.env.EXILEDESK_ADMIN_PORT || 1470);
export const APP_URL = `http://127.0.0.1:${PORT}/`;
export const PROFILE = join(ADMIN_DIR, "app-profile");

export function browser() {
  const env = process.env;
  const list = [
    join(env.ProgramFiles ?? "C:/Program Files", "Google/Chrome/Application/chrome.exe"),
    join(env["ProgramFiles(x86)"] ?? "C:/Program Files (x86)", "Google/Chrome/Application/chrome.exe"),
    join(env.LOCALAPPDATA ?? "", "Google/Chrome/Application/chrome.exe"),
    join(env["ProgramFiles(x86)"] ?? "C:/Program Files (x86)", "Microsoft/Edge/Application/msedge.exe"),
    join(env.ProgramFiles ?? "C:/Program Files", "Microsoft/Edge/Application/msedge.exe"),
  ];
  const hit = list.find((f) => existsSync(f));
  if (!hit) throw new Error("Chrome も Edge も見つかりません");
  return hit;
}

/** 窓を開く (EXILEDESK_ADMIN_DEBUG_PORT = 外から確かめる時だけ)。返り = 立てたブラウザのプロセス */
export function openAppWindow() {
  mkdirSync(PROFILE, { recursive: true });
  const dbg = process.env.EXILEDESK_ADMIN_DEBUG_PORT;
  const args = [`--app=${APP_URL}`, `--user-data-dir=${PROFILE}`, "--window-size=1440,900", "--no-first-run", "--no-default-browser-check", ...(dbg ? [`--remote-debugging-port=${dbg}`] : [])];
  const child = spawn(browser(), args, { detached: true, windowsHide: false, stdio: "ignore" });
  child.unref();
  return child;
}
