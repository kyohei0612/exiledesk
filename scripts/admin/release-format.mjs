/**
 * admin/release-format.mjs — 出しの記録の形 (設計図 system.md Y-117)。書く台本 (release-log.mjs) と読む帯 (release.mjs) がここ 1 か所から形を取る。
 *   12-11 の出しで 0.1.902 の run.log が「12-11 13:12 …」と日付つきで書かれて帯が全部落とし、deploy の出力も run.log に混ざった
 *   (オーナー「全然こことリンクしてないね」)。書く側は台本だけが時刻を付け、読む側と同じ正規表現で確かめる。
 */

/** 版 (0.1.904 の形) */
export const VER_RE = /^\d+\.\d+\.\d+$/;
/** 記録のファイルの名前 (フック release-names.cjs と同じ形) */
export const runLogName = (ver) => `release-${ver}-run.log`;
export const boardName = (ver) => `release-${ver}.md`;
export const deployName = (ver, n) => `release-${ver}-deploy${n > 1 ? n : ""}.txt`;
export const DEPLOY_NAME_RE = (ver) => new RegExp(`^release-${ver.replace(/\./g, "\\.")}-deploy(\\d*)\\.(txt|out|log)$`);

/** run.log の 1 行「HH:MM 中身」(秒つき「HH:MM:SS」も読む。前の出しの「12-11 13:12 …」の日付は読み捨てる) → [, 時, 分, 中身] */
export const RUN_LINE_RE = /^(?:\d{1,2}-\d{1,2}\s+)?(\d{1,2}):(\d{2})(?::\d{2})?\s+(.*)$/;

/**
 * run.log の中身 → { lines: run.log の行 (RUN_LINE_RE の結果), mixed: 混ざった deploy の出力 }。
 * deploy の出力が混ざっている時 (「> exiledesk@… deploy:web」の行がある、0.1.902) は、時刻の無い行と秒つきの行 (出す前の見張りの「HH:MM:SS …」) を deploy の出力に回す
 */
export function splitRunLog(text) {
  const rows = String(text).replace(/\r/g, "").split("\n").map((l) => l.trim());
  const hasMix = rows.some((l) => /^> \S+ deploy:web\b/.test(l));
  const isRun = (l) => RUN_LINE_RE.test(l) && !(hasMix && /^\d\d:\d\d:\d\d /.test(l));
  return {
    lines: rows.filter(isRun).map((l) => RUN_LINE_RE.exec(l)),
    mixed: hasMix ? rows.filter((l) => l && !isRun(l)).join("\n") : "",
  };
}

/** push の行: 済み = 締めの行か「push 済み」、今 = 「push 中・始め」(「push 待ち」は数えない) */
export const PUSH_DONE_RE = /push\s*済み|済み[:：].*push/i;
export const PUSH_RUN_RE = /push\s*(中|開始|始め)|git push/i;

/** 段の区切りの行 (帯の judge がこの形で読む) */
export const WEB_START_RE = /deploy:web.*(開始|やり直し|回し直し)/;
export const WEB_OK_RE = /deploy:web\s*済み|Web deploy 済み|server\/web deploy\s*(済み|終了\s*コード\s*0|rc=0)/;
export const DONE_RE = /^済み[:：].*push/i;

/** 書く文の形 (台本が使う。読む正規表現に合うのは release-log.mjs が書く前に確かめる) */
export const LINES = {
  webStart: (why) => `deploy:web 開始${why ? ` (${why})` : ""}`,
  webOk: () => "deploy:web 済み rc=0",
  webStop: (rc, why) => `止まり: deploy:web rc=${rc}${why ? ` ${why}` : ""}`,
  done: (commit, more) => `済み: 版確認・push (${commit}${more ? `、${more}` : ""})`,
  tidy: (more) => `後片付け 済み (印を消した${more ? `・${more}` : ""})`,
};
/** 後片付けの済みの行 (帯の release-pre.mjs の TIDY_OK に合う形。書く口 tidy が書く前に確かめる) */
export const TIDY_DONE_RE = /^後片付け 済み/;

/** 今の日本時間の HH:MM */
export const hmNow = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(11, 16);
