/** 目次を移る (直している欄があれば確かめる、6e) */
import { app, editing, type Section } from "./app";
import { askLeave } from "./confirm";

export async function go(s: Section) {
  if (s === app.section) return;
  if (!(await leaveOk())) return;
  app.section = s;
}

/** 直している欄を捨ててよいか (無ければそのまま true) */
export async function leaveOk(): Promise<boolean> {
  if (!editing.value) return true;
  if (!(await askLeave(editing.value))) return false;
  editing.value = null;
  return true;
}
