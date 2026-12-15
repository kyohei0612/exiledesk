// PermissionRequest hook: ExileDesk の部長が夜中に許可の窓で止まらないよう、Bash / PowerShell の許可を自動で出す (G-31)。
// 危ない物 (強制 push・reset --hard・stash / switch・checkout -b・rebase -i・format <ドライブ>:・広い rm -rf・node_modules 消し) だけは今まで通りオーナーに聞く。
// 広い rm -rf (11-07 オーナー OK = S5) = 消す先がドライブの根・~・..・ユーザーの家 (C:/Users/<名前>) とその 1 段下 (ExileDesk の根など)・それらの中の * 全部
// 「聞く物」の読みは壊す系の見張りと同じ部品 (隣の wreck.cjs の asks、12-15 総点検 1215-A2-20): 区切りごとに語で読み (git -C・git.exe・長い旗・引用符・cmd //c "…" の中も)、
//   消す先は cwd と cd から解いた道で見る (rm --recursive・find -delete・rd /s・$HOME・../.. も)。読めない・部品が落ちた時は何も返さない = いつもの許可の窓
const path = require('path');
let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input = {};
  try { input = JSON.parse(raw); } catch { return; }
  const tool = input.tool_name;
  if (tool !== 'Bash' && tool !== 'PowerShell') return;
  let ask = true;
  try {
    const cr = require(path.join(__dirname, 'cmd-read.cjs'));
    const ps = tool === 'PowerShell';
    const cmd = cr.tidy(String((input.tool_input && input.tool_input.command) || ''), ps);
    const { asks, expandSeq } = require(path.join(__dirname, 'wreck.cjs'));
    // 1215-R2-5: 同じコマンドの中で字に追える変数は、上から順に開いた形で見分ける (S=<一時の置き場>; rm -rf "$S" は聞かない)。
    //   追えない変数 (後ろで決める・かっこ / if の中で決める・$(cat …)) は形のまま残る = 変数だけの先は聞く。残りは順を問わず開いた形でも見る (R=…; rm -rf $R)
    const seq = expandSeq(cmd, ps);
    ask = asks(seq, input.cwd || '', ps) || asks(cr.expandVars(seq), input.cwd || '', ps);
  } catch { ask = true; }
  if (ask) return; // 何も返さない = いつもの許可の窓
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PermissionRequest', decision: { behavior: 'allow' } },
  }));
});
