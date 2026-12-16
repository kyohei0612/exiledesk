// G-68 ブラックは「たてて」の無い番でセッションを立てない (オーナー 12-10「これふっくしなかったか、こっちのたててがないかぎりたてるなよ」・「たててと言え、指示くれ俺に。そしたら送るから」)。
// 見るのは題が「ブラック」で始まるセッションの start_session (proposal_id で始める物と initiation "offer"・"own_initiative" = オーナーに聞く札は除く) と、
// 今の作業を別のセッションへ渡す hand_off_to_session。
// 会話の記録の一番新しいオーナーの発言 (marks.cjs の ownerTurns = turnOrigin human・2 時間以内、ほかのセッションの送り・知らせ・自動の番は数えない) に
// 「たてて」か「立てて」が無ければ止める。打ち消しの形 (立ててはだめ・立ててない・まだ立てて…待って) は「たてて」と数えない。Agent (ブラックの中の手伝い) には掛けない。
// 先回り (オーナー 12-16「何回やるんソのミス　フックで修正しといて」): 止めるだけでは呼ぶ前に気づけないので、ブラックの番の始め (UserPromptSubmit、
// exiledesk-habits.cjs) に startNotice で「この番は立てられない」を文脈に足し、止めた時は番ごとの回数を書く (countBlock)。
const fs = require("fs");
const os = require("os");
const path = require("path");
const marks = require(path.join(__dirname, "marks.cjs"));

const WORD = /たてて|立てて/;
// 「たてて」のすぐ後ろの打ち消し (立ててはだめ・立ててもだめ・立ててない・立ててほしくない)
const NEG_AFTER = /^(?:は|も|ちゃ)?\s*(?:だめ|ダメ|駄目|いけない|いけません|いかん|あかん|ならない|なりません|困る|ほしくない|欲しくない|くれるな|ない|ません|なくて|いない)/;
/** 発言に、打ち消しでない「たてて」「立てて」があるか (1215-B-15) */
function saysStart(text) {
  const t = String(text || "");
  for (const m of t.matchAll(/たてて|立てて/g)) {
    const end = m.index + m[0].length;
    if (NEG_AFTER.test(t.slice(end, end + 12))) continue;
    // 同じ文の中の「まだ … 立てて … 待って」
    const from = Math.max(t.lastIndexOf("。", m.index), t.lastIndexOf("\n", m.index)) + 1;
    if (/まだ/.test(t.slice(from, m.index)) && /待って|まって|待て|待ち/.test(t.slice(end).split(/[。\n]/)[0])) continue;
    return true;
  }
  return false;
}
const why = "オーナーの『たてて』が無い番では立てない (G-68)。立てたい物を 1 行で書き、オーナーに『たててと送ってください』と頼む";

/** 止める文か "" */
function startBlock(tool, ti, input, title) {
  const hand = tool === "mcp__ccd_session__hand_off_to_session";
  if (!hand && (tool !== "mcp__ccd_session__start_session" || ti.proposal_id || ti.initiation === "offer" || ti.initiation === "own_initiative")) return "";
  if (!/^ブラック/.test(String(title || ""))) return "";
  const turns = marks.ownerTurns(String(input.transcript_path || "")) || [];
  const last = turns[turns.length - 1] || "";
  if (saysStart(last)) return "";
  // 12-11 オーナー「出して　は最終チェック長がたってリリースまでの流れの言葉」: 最終チェック長を立てる時だけ「出して」でも通す (R-09 ③)
  if (/最終チェック長/.test(String(ti.title || "")) && /出して/.test(last)) return "";
  const c = countBlock(input.session_id, last);
  const times = `。止めたのはこの番で ${c.n} 回目 (このセッションで ${c.total} 回目)。この番はもう呼ばず、wrap_up の ask で聞いて actions の 1 つ目を {"label":"たてて"} にする`;
  return (hand ? `${why}。今の作業を別のセッションへ渡す (hand_off_to_session) のも立てるのと同じ` : why) + times;
}

// 止めた回数。番 = 一番新しいオーナーの発言 (中身が変われば数え直す)。覚えは os.tmpdir()/exiledesk-notices/<sid>-start-block.json
function countBlock(sid, last) {
  const f = path.join(os.tmpdir(), "exiledesk-notices", `${String(sid || "nosid").replace(/[^\w-]/g, "_")}-start-block.json`);
  let st = {};
  try { st = JSON.parse(fs.readFileSync(f, "utf8")) || {}; } catch {}
  const key = require("crypto").createHash("sha1").update(String(last || "")).digest("hex").slice(0, 12);
  if (st.key !== key) { st.key = key; st.n = 0; }
  st.n = (st.n || 0) + 1;
  st.total = (st.total || 0) + 1;
  try { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(st)); } catch {}
  return st;
}

// 番の始めの知らせ (ブラックの番だけ、exiledesk-habits.cjs の UserPromptSubmit から)。オーナーの番は今の言葉 (prompt)、
// ほかの番 (送り・知らせ・自動) は記録の一番新しいオーナーの発言 (startBlock と同じ読み) で見て、「たてて」が無ければ 1 行、あれば ""
function startNotice(tp, prompt) {
  const last = prompt != null ? String(prompt).replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, "") : ((marks.ownerTurns(String(tp || "")) || []).slice(-1)[0] || "");
  if (saysStart(last)) return "";
  return "【立てる】この番はオーナーの言葉に「たてて」が無い = start_session・hand_off_to_session は止まる (G-68)。立てたい物があれば呼ばずに、wrap_up の ask で聞いて actions の 1 つ目を {\"label\":\"たてて\"} にする (本文の最後にも「たててと送ってください」)。札だけ (initiation \"offer\"・\"own_initiative\") は出せる。";
}

// G-68 の後半 (オーナー 12-12「そのたててのポップいいね」「それフックで」): ブラックが立てる前に聞く時は、次の一手の箱 (wrap_up) の
// 問い (ask) に答えのボタン「たてて」を付ける。押すとオーナーの発言として届き、上の見張りを通る (12-12 確かめ済み)。
// ask が立てる話 (「立て」「たて」か、セッション・係・部長・控えを 起こす・作る・始める・開く) で actions に「たてて」の札が無ければ止める
const ASK = /立て|たて|(?:セッション|係|部長|控え)[^。、\n]{0,12}(?:起こ|起動|作[っりるろ]|始め|開[いくけ])/;
function buttonBlock(tool, ti, title) {
  if (tool !== "mcp__ccd_turn__wrap_up") return "";
  if (!/^ブラック/.test(String(title || ""))) return "";
  if (!ASK.test(String(ti.ask || ""))) return "";
  const acts = Array.isArray(ti.actions) ? ti.actions : [];
  if (acts.some((a) => a && !a.action && /^\s*たてて\s*$/.test(String(a.label || "")))) return "";
  return "立てる前に聞く時は、答えのボタンに「たてて」を付ける (G-68、オーナー 12-12「それフックで」)。actions の 1 つ目を {\"label\":\"たてて\"} にして打ち直す。リモートでは箱が出ない事があるので、本文の最後にも「たててと送ってください」を書く";
}

module.exports = { startBlock, buttonBlock, saysStart, startNotice, WORD };
