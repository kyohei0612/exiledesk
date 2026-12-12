// G-68 ブラックは「たてて」の無い番でセッションを立てない (オーナー 12-10「これふっくしなかったか、こっちのたててがないかぎりたてるなよ」・「たててと言え、指示くれ俺に。そしたら送るから」)。
// 見るのは題が「ブラック」で始まるセッションの start_session (proposal_id で始める物と initiation "offer" = オーナーに聞く札は除く)。
// 会話の記録の一番新しいオーナーの発言 (marks.cjs の ownerTurns = turnOrigin human・2 時間以内、ほかのセッションの送り・知らせ・自動の番は数えない) に
// 「たてて」か「立てて」が無ければ止める。Agent (ブラックの中の手伝い) には掛けない。
const path = require("path");
const marks = require(path.join(__dirname, "marks.cjs"));

const WORD = /たてて|立てて/;
const why = "オーナーの『たてて』が無い番では立てない (G-68)。立てたい物を 1 行で書き、オーナーに『たててと送ってください』と頼む";

/** 止める文か "" */
function startBlock(tool, ti, input, title) {
  if (tool !== "mcp__ccd_session__start_session" || ti.proposal_id || ti.initiation === "offer" || ti.initiation === "own_initiative") return "";
  if (!/^ブラック/.test(String(title || ""))) return "";
  const turns = marks.ownerTurns(String(input.transcript_path || "")) || [];
  const last = turns[turns.length - 1] || "";
  if (WORD.test(last)) return "";
  // 12-11 オーナー「出して　は最終チェック長がたってリリースまでの流れの言葉」: 最終チェック長を立てる時だけ「出して」でも通す (R-09 ③)
  if (/最終チェック長/.test(String(ti.title || "")) && /出して/.test(last)) return "";
  return why;
}

// G-68 の後半 (オーナー 12-12「そのたててのポップいいね」「それフックで」): ブラックが立てる前に聞く時は、次の一手の箱 (wrap_up) の
// 問い (ask) に答えのボタン「たてて」を付ける。押すとオーナーの発言として届き、上の見張りを通る (12-12 確かめ済み)。
// ask に「立て」か「たて」があって actions に「たてて」の札が無ければ止める
function buttonBlock(tool, ti, title) {
  if (tool !== "mcp__ccd_turn__wrap_up") return "";
  if (!/^ブラック/.test(String(title || ""))) return "";
  if (!/立て|たて/.test(String(ti.ask || ""))) return "";
  const acts = Array.isArray(ti.actions) ? ti.actions : [];
  if (acts.some((a) => a && !a.action && /^\s*たてて\s*$/.test(String(a.label || "")))) return "";
  return "立てる前に聞く時は、答えのボタンに「たてて」を付ける (G-68、オーナー 12-12「それフックで」)。actions の 1 つ目を {\"label\":\"たてて\"} にして打ち直す。リモートでは箱が出ない事があるので、本文の最後にも「たててと送ってください」を書く";
}

module.exports = { startBlock, buttonBlock, WORD };
