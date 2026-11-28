/**
 * vite-tree-build.mjs — 開発の画面 (vite serve) の木の組み方の版 (S-104b ⑦、11-29 オーナー「Aでその対策した方が良いね。」)。
 * 本番の作りは今どおり vite.web.config.ts が __TREE_BUILD__ に埋める。開発の画面は HTML を返す時に、木の組み直しに効くファイルの中身の指紋
 * (scripts/tree-build-hash.mjs、スイッチは開発版の作り = 全部) を window.__EXILEDESK_TREE_BUILD__ に入れる (tree-built.ts が読む)。
 * 効くファイル (ROOTS の下で SKIP 以外・スイッチの表) を保存したら指紋を作り直し、開いている画面へ "exiledesk:tree-build" で知らせる
 * = その画面は読み直すまで写しを作らず使わない (直す前の決まりで組んだ木に新しい版を付けない)。読み直すと新しい版で組み直す
 */
import { relative } from "node:path";
import { EXT, ROOTS, SKIP, treeBuildHash } from "./tree-build-hash.mjs";

/** スイッチの表 (版に名前が入る) */
const FLAG_FILES = ["src/web/release-flags.ts", "src/web/release-flags-list.ts"];

/** @returns {import("vite").Plugin} */
export function treeBuildDev() {
  /** 今の指紋 (作り直しの間は前の物の約束) */
  let hash = null;
  const root = process.cwd();
  const make = () => (hash = treeBuildHash(root, true).catch((e) => { console.warn("tree-build:", e.message); return ""; }));
  const affects = (file) => {
    const p = relative(root, file).replace(/\\/g, "/");
    if (FLAG_FILES.includes(p)) return true;
    return EXT.test(p) && !/\.test\.ts$/.test(p) && !SKIP.test(p) && ROOTS.some((r) => p.startsWith(`${r}/`));
  };
  return {
    name: "exiledesk-tree-build-dev",
    apply: "serve",
    configureServer(server) {
      void make();
      // 保存を受けたらすぐ作り直しの約束に替える (vite の読み直しが先に HTML を取りに来ても、新しい指紋ができるまで待つ = 古い版を返さない)
      let sent = null;
      const changed = async (file) => {
        if (!affects(file)) return;
        const prev = hash, next = make();
        const before = sent ?? (await prev), now = await next;
        // 続けての保存で後の作り直しが先に済んでいたら、古い方では知らせない
        if (hash !== next) return;
        sent = now;
        if (now !== before) server.ws.send({ type: "custom", event: "exiledesk:tree-build", data: now });
      };
      server.watcher.on("change", changed).on("add", changed).on("unlink", changed);
    },
    async transformIndexHtml() {
      const v = (await (hash ?? make())) || "";
      return [{ tag: "script", attrs: {}, children: `window.__EXILEDESK_TREE_BUILD__=${JSON.stringify(v)};`, injectTo: "head-prepend" }];
    },
  };
}
