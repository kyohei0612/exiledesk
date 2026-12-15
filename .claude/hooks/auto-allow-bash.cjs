// PermissionRequest hook: ExileDesk の部長が夜中に許可の窓で止まらないよう、Bash / PowerShell の許可を自動で出す (G-31)。
// 危ない物 (強制 push・reset --hard・stash / switch・checkout -b・rebase -i・format <ドライブ>:・丸ごと消し・node_modules 消し) だけは今まで通りオーナーに聞く。
// 消しは「言い切れる時だけ許す」(12-15 rmwindow1215、オーナー「2人で話し合っておすすめで」。11-07 の広い rm -rf の OK = S5 を絞った):
//   丸ごと消し (rm -r・rd /s・Remove-Item -Recurse・find -delete・rimraf・tar --remove-files・台本の rmSync) は、先が全部字で解けて
//   ① 使い捨ての置き場 (この PC の Temp・/tmp・scratchpad・ExileDesk-preview) の中 (置き場の根そのもの・根の中の * 全部は聞く)・共有メモの local_<id>/<何か> より下 (控え・束は聞く) か
//   ② repo (と .claude/worktrees/<名前>) の中の作り物 (dist・dist-<名前>・node_modules/.vite・.vite-temp・server/web/.wrangler・_tmp*) の時だけ許す。data-cache・progress・ほかの repo の中・repo の外は聞く。
//   ③ 1 ファイルの消し (rm -f・丸ごとの旗つきでも先が今在るファイル 1 つ) は許す。ただし repo の中で git の書きかけ (status に出る M・?? など。?? で名前が _ で始まる物は除く) の物・
//     repo の中に居る時の流し込み (xargs・管)・$( )・解けない変数の先・data-cache の glob・progress の名前を絞らない glob は聞く
// 読みの部品は壊す系の見張りと同じ (隣の wreck.cjs の asks → rm-read.cjs の rmAsks・psAsks、12-15 総点検 1215-A2-20): 区切りごとに語で読み (git -C・git.exe・長い旗・引用符・cmd //c "…" の中も)、
//   消す先は cwd と cd・追える変数・glob・{a,b}・junction の先まで解いた道で見る。読めない・部品が落ちた時は何も返さない = いつもの許可の窓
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
