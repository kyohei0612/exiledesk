# 分析用の記録の動向 (2026-10-10、2026-10-19 に来た・PV・流れ・チュートリアル・スパムシミュレーターを足した)
#   python scripts/analyze-logs.py data-cache/logs/2026-10-15.jsonl data-cache/logs/2026-10-16.jsonl ...   (data-cache/logs/*.jsonl でも可)
# 記録の取り出し: node scripts/pull-logs.mjs <日付> ... (鍵が無ければ wrangler で D1 を読む)。1 行 = 届いた 1 まとまり {at, country, b: {app, v, uid, sid, dev, recs}}
# 記録の中身はメモ analytics-logs (visit (lang・langFrom・w)・lang (押して替えた from → to)・screen・emu_use・aim_odds / aim_roll・emu_spam / emu_spam_share・routes_calc / routes_shared・tutorial・pwa・gem_corrupt・ブログの screen "blog:<slug>:<言語>"・blog_share・ui_tally (押した数、Y-67))
import collections, glob, json, statistics, sys
from datetime import datetime, timedelta, timezone

sys.stdout.reconfigure(encoding="utf-8")
AS_JSON = "--json" in sys.argv  # 数字だけを JSON で (日ごとに比べる時に。2026-10-21)
if AS_JSON: print = lambda *a, **k: None
paths = [p for a in ([a for a in sys.argv[1:] if a != "--json"] or ["data-cache/logs/*.jsonl"]) for p in sorted(glob.glob(a))]
JST = timezone(timedelta(hours=9))
rows = []
for p in paths:
    for l in open(p, encoding="utf-8"):
        l = l.strip()
        if l:
            rows.append(json.loads(l))

def top(c, n=12): return ", ".join(f"{k} {v}" for k, v in c.most_common(n))
def pct(a, b): return f"{a / b * 100:.0f}%" if b else "—"
def avg(xs): return f"{statistics.mean(xs):.2f}" if xs else "—"
def med(xs): return statistics.median(xs) if xs else "—"
def ver(v):
    try: return int(str(v).split(".")[2])
    except Exception: return 0
cls = lambda m: m.split("/")[0]

# ---- 訪問 (sid) ごとにまとめる (同じ訪問が何回かに分けて届く) ----
recs = collections.defaultdict(list)  # 記録の種類 → [記録 + uid/sid/dev/v]
sess = {}
for x in rows:
    b = x["b"]
    if b.get("app") not in (None, "web"):
        continue
    sid = b.get("sid") or f"{b.get('uid')}:{x.get('at')}"
    s = sess.setdefault(sid, {"uid": b.get("uid"), "dev": b.get("dev"), "v": b.get("v"), "country": x.get("country"), "visit": None, "visits": 0, "screens": [], "uses": 0, "rare": False, "t0": None})
    for r in b.get("recs", []):
        r = {**r, "uid": b.get("uid"), "sid": sid, "dev": b.get("dev"), "v": b.get("v")}
        recs[r["k"]].append(r)
        s["t0"] = min(s["t0"] or r["t"], r["t"])
        if r["k"] == "visit": s["visit"] = r["d"]; s["visits"] += 1
        elif r["k"] == "screen": s["screens"].append(r["d"].get("to", ""))
        elif r["k"] == "emu_use":
            s["uses"] += 1
            if r["d"].get("rarity") == "rare" or "rare" in str(r["d"].get("useJa", "")): s["rare"] = s["rare"] or r["d"].get("rarity") == "rare"
sessions = [s for s in sess.values() if s["visit"] or s["screens"] or s["uses"]]
days = sorted({datetime.fromtimestamp(s["t0"] / 1000, JST).strftime("%m-%d") for s in sessions if s["t0"]})
print(f"読んだ: {len(paths)} ファイル・{len(rows)} まとまり / 訪問 {len(sessions)}・人 {len({s['uid'] for s in sessions})} / 日 {', '.join(days)}")

# ---- 来た (入口・どこから・初めてか・また来たか) ----
print("\n== 来た")
vis = [s["visit"] for s in sessions if s["visit"]]
print(f"訪問の記録 {len(vis)} / 初めて {pct(sum(1 for v in vis if v.get('first')), len(vis))}")
print("入口:", top(collections.Counter(v.get("entry") for v in vis), 10))
print("どこから (ref):", top(collections.Counter(v.get("ref") for v in vis), 10))
print("国:", top(collections.Counter(s["country"] for s in sessions), 8))
print("端末:", dict(collections.Counter(s["dev"] for s in sessions)))
uid_days = collections.defaultdict(set)
for s in sessions:
    if s["t0"]: uid_days[s["uid"]].add(datetime.fromtimestamp(s["t0"] / 1000, JST).date())
multi = sum(1 for d in uid_days.values() if len(d) >= 2)
print(f"また来た (2 日以上来た人): {multi} / {len(uid_days)} ({pct(multi, len(uid_days))})")

# ---- PV (広告の枠を出し直すページ。来た 1 回 + ページを移った回数) ----
print("\n== PV (来た 1 回 + ページを移った回数)")
# 静的なページ (ブログ・コスメティック) は 1 ページ開くたびに visit + screen (scripts/_blog-client.js・_pv-client.js)
STATIC = ("blog:", "cosmetics:")
PAGE = lambda to: to in ("picker", "guide", "feedback", "routes", "craft", "spam") or to.startswith(("course:",) + STATIC)
# 静的なページは 1 ページ開くたびに visit + screen "blog:<slug>:<言語>" / "cosmetics:<まとめ>:<言語>"、溜めて送るので 1 つの sid に何ページも入る。その visit は screen の側で数える (2026-10-21、コスメは 10-25)
def pv(s):
    blog = sum(1 for t in s["screens"] if t.startswith(STATIC))
    return (1 if s["visits"] > blog or not blog else 0) + sum(1 for t in s["screens"] if PAGE(t))
for name, lo, hi in (("〜0.1.572 (ページの作りの前。参考: 前はページを移っても広告を出し直さない)", 0, 573), ("0.1.573〜579 (クラフトへ戻るは数えていない)", 573, 580), ("0.1.580〜", 580, 10**6)):
    xs = [s for s in sessions if lo <= ver(s["v"]) < hi]
    if not xs: continue
    per_user = collections.defaultdict(int)
    for s in xs: per_user[s["uid"]] += pv(s)
    print(f"{name}: 訪問 {len(xs)} / PV / 訪問 平均 {avg([pv(s) for s in xs])}・真ん中 {med([pv(s) for s in xs])} / PV / 人 {avg(list(per_user.values()))}"
          f" (PC {avg([pv(s) for s in xs if s['dev'] == 'pc'])}・スマホ {avg([pv(s) for s in xs if s['dev'] == 'mobile'])})")
print("画面の切り替え:", top(collections.Counter("course" if t.startswith("course:") else "blog" if t.startswith("blog:") else "cosmetics" if t.startswith("cosmetics:") else t for s in sessions for t in s["screens"]), 15))

# ---- コスメティックの静的なページ (2026-10-25〜。画面名 cosmetics:<まとめ>:<言語>、一覧は cosmetics:index:<言語>。アプリの一覧 ?page=skins は "skins") ----
cosm = [r for r in recs["screen"] if str(r["d"].get("to", "")).startswith("cosmetics:")]
if cosm:
    print(f"\n== コスメティック: PV {len(cosm)} / 人 {len({r['uid'] for r in cosm})}", top(collections.Counter(r["d"]["to"][10:] for r in cosm), 20))

# ---- シミュレーターで回した数 (2026-10-25〜、シミュ部長 29 の 64fe0a3d。「100 人回す」= screen "sim:run"、テストラン = "sim:test"。1 押し 1 回) ----
simrun = {k: [r for r in recs["screen"] if r["d"].get("to") == f"sim:{k}"] for k in ("run", "test")}
SIM = {k: {"n": len(v), "people": len({r["uid"] for r in v})} for k, v in simrun.items()}
if any(x["n"] for x in SIM.values()):
    print(f"\n== シミュで回した: 100 人回す {SIM['run']['n']} 回 / {SIM['run']['people']} 人・テストラン {SIM['test']['n']} 回 / {SIM['test']['people']} 人")

# ---- シミュの足取り (2026-10-26 オーナー「どこで躓いたか全く分からん、全てにおいて監視」。デザイン 9 の track.ts)。
# 画面の screen "tree" / "sim-base" / "sim-mods" / "recipes" (古い工程は "sim-<工程>")、操作は kind "sim_trail" {v, from, ops: [[秒, 画面, 操作, 詳しく?]], last, end: leave|page|full} (デザイン 9 の c6328eb5)。
# 画面 "-" はシミュの外。自動の操作 enter・exit / hide (詳しく = その画面にいた秒) は「最後の操作」から外す。手を足した・保存・コピーは sim_act {a: hand|save|copy} にも 1 訪問 1 回
# 1 訪問の中で何便かに分かれて届く (シミュから出るたび・隠すたび・300 件ごと) ので、訪問 (sid) ごとに ops を繋いで見る ----
SIM_SCR = ("sim-base", "sim-mods", "tree", "recipes")
AUTO_OPS = {"enter", "exit", "hide"}
is_sim = lambda t: t in SIM_SCR or str(t).startswith("sim-")
trails = collections.defaultdict(list)
for r in recs["sim_trail"]:
    trails[r["sid"]] += [op for op in r["d"].get("ops", []) if isinstance(op, list) and len(op) >= 3 and op[1] != "-"]
sim_sess = [(sid, s) for sid, s in sess.items() if trails.get(sid) or any(is_sim(t) for t in s["screens"])]
SIM_TRAIL = {"visits": len(sim_sess), "people": len({s["uid"] for _, s in sim_sess})}
if sim_sess:
    print(f"\n== シミュの足取り: 開いた訪問 {len(sim_sess)} ({SIM_TRAIL['people']} 人、端末 {dict(collections.Counter(s['dev'] for _, s in sim_sess))})")
    # どの画面まで行ったか (訪問ごとに、その画面を 1 度でも見たか) と、最後にいた画面 (= そこで抜けた)
    reach = collections.Counter(t for sid, s in sim_sess for t in set(s["screens"]) | {op[1] for op in trails.get(sid, [])} if is_sim(t))
    print("行った画面 (訪問):", " → ".join(f"{t} {reach.get(t, 0)}" for t in SIM_SCR), "/ 古い工程", sum(v for t, v in reach.items() if t not in SIM_SCR))
    lastscr = collections.Counter((trails[sid][-1][1] if trails.get(sid) else next((t for t in reversed(s["screens"]) if is_sim(t)), "?")) for sid, s in sim_sess)
    print("最後にいたシミュの画面 (そこで抜けた):", top(lastscr, 6))
    ops = [(sid, op) for sid, o in trails.items() for op in o]
    print(f"操作 {len(ops)} 件:", top(collections.Counter(op[2] for _, op in ops), 15))
    print("最後の操作 (訪問ごと) の上位:", top(collections.Counter(next((f"{op[1]}:{op[2]}" for op in reversed(o) if op[2] not in AUTO_OPS), "(操作なし)") for o in trails.values() if o), 10))
    dwell = collections.defaultdict(list)
    for _, op in ops:
        if op[2] in ("exit", "hide") and len(op) > 3 and isinstance(op[3], (int, float)): dwell[op[1]].append(op[3])
    print("画面にいた秒 (exit・hide の中央):", ", ".join(f"{t} {med(v)} 秒 ({len(v)})" for t, v in sorted(dwell.items())) or "—")
    act = collections.defaultdict(set)
    for r in recs["sim_act"]: act[r["d"].get("a")].add(r["uid"])
    print("手を足した / 保存 / コピーした人:", " / ".join(f"{a} {len(act.get(a, ()))}" for a in ("hand", "save", "copy")))
    cancel = collections.Counter(f"{op[1]}:{op[3] if len(op) > 3 else ''}" for _, op in ops if op[2] == "cancel")
    print(f"キャンセル {sum(cancel.values())} 件 (画面:何を):", top(cancel, 10))
    errs = collections.Counter(f"{op[1]}:{str(op[3] if len(op) > 3 else '')[:40]}" for _, op in ops if op[2] == "error")
    print(f"エラー {sum(errs.values())} 件:", top(errs, 10))
    print("便の切れ目 (end):", top(collections.Counter(r["d"].get("end") for r in recs["sim_trail"]), 4), "/ 入った画面 (from):", top(collections.Counter(r["d"].get("from") for r in recs["sim_trail"]), 5))
    SIM_TRAIL.update(reach=dict(reach), last_screen=dict(lastscr), cancels=sum(cancel.values()), errors=sum(errs.values()), acts={a: len(v) for a, v in act.items()})

# ---- ブログ (2026-10-21〜。画面名 blog:<slug>:<言語>、一覧は blog:index:<言語>) ----
blog = [r for r in recs["screen"] if str(r["d"].get("to", "")).startswith("blog:")]
if blog:
    print(f"\n== ブログ: PV {len(blog)} / 人 {len({r['uid'] for r in blog})} / 日本語 {sum(1 for r in blog if r['d']['to'].endswith(':ja'))}・英語 {sum(1 for r in blog if r['d']['to'].endswith(':en'))}")
    arts = collections.defaultdict(lambda: collections.Counter())
    for r in blog:
        slug, _, lang = r["d"]["to"][5:].rpartition(":")
        arts[slug][lang] += 1
    for slug, c in sorted(arts.items(), key=lambda kv: -sum(kv[1].values())):
        print(f"  {slug}: {sum(c.values())} (" + "・".join(f"{l} {n}" for l, n in sorted(c.items())) + ")")
    bv = [r["d"] for r in recs["visit"] if str(r["d"].get("entry", "")).startswith("path:/") and "/blog" in str(r["d"].get("path", ""))]
    print("ブログへどこから (ref):", top(collections.Counter(v.get("ref") for v in bv), 8))
    print(f"シェアを押した: {len(recs['blog_share'])}", top(collections.Counter(r["d"].get("to") for r in recs["blog_share"]), 5))

# ---- 流れ (訪問のうち、どこまで進んだか) ----
print("\n== 流れ (訪問のうち。段はそれぞれ別に数える: 少ない手でレアになる人もいる)")
n = len(sessions)
steps = [
    ("来た", n),
    ("1 手打った", sum(1 for s in sessions if s["uses"] >= 1)),
    ("レアまで", sum(1 for s in sessions if s["rare"])),
    ("10 手以上", sum(1 for s in sessions if s["uses"] >= 10)),
    ("50 手以上", sum(1 for s in sessions if s["uses"] >= 50)),
]
print(" → ".join(f"{k} {v} ({pct(v, n)})" for k, v in steps))
for dev in ("pc", "mobile"):
    xs = [s for s in sessions if s["dev"] == dev]
    print(f"  {dev}: 訪問 {len(xs)} / 1 手打った {pct(sum(1 for s in xs if s['uses'] >= 1), len(xs))} / 1 訪問の手 (真ん中) {med([s['uses'] for s in xs])}")
nouse = [s for s in sessions if s["uses"] == 0]
print("打たずに帰った訪問の画面:", top(collections.Counter("(なし)" if not s["screens"] else ">".join(s["screens"][:3]) for s in nouse), 8))

# ---- 1 手 (エミュレーター) ----
uses = recs["emu_use"]
print(f"\n== 1 手 (エミュレーター): {len(uses)} 手 / 人 {len({u['uid'] for u in uses})} / 訪問 {len({u['sid'] for u in uses})}")
if uses:
    per_uid = collections.Counter(u["uid"] for u in uses)
    v = sorted(collections.Counter(u["sid"] for u in uses).values())
    print(f"1 訪問あたりの手: 中央値 {statistics.median(v)}・上位 1 割 {v[int(len(v) * .9)]}・最大 {v[-1]}")
    print("1 人あたりの手の分布:", {k: sum(1 for x in per_uid.values() if lo <= x < hi) for k, (lo, hi) in {"1-9": (1, 10), "10-49": (10, 50), "50-199": (50, 200), "200-999": (200, 1000), "1000+": (1000, 10**9)}.items()})
    print("端末 (手の数):", dict(collections.Counter(u["dev"] for u in uses)))
    hours = collections.Counter(datetime.fromtimestamp(u["t"] / 1000, JST).hour for u in uses)
    print("時間帯 (JST):", " ".join(f"{h}時{hours.get(h, 0)}" for h in range(24) if hours.get(h)))
    base_cls = collections.Counter()
    for u in uses:
        mods = (u["d"].get("before") or []) + (u["d"].get("added") or [])
        base_cls[cls(mods[0]) if mods else "?"] += 1
    print("部位 (手の数):", top(base_cls))
    print("ベース (人数):", top(collections.Counter(b for b, _ in {(u['d'].get('base'), u['uid']) for u in uses})))
    print("アイテムレベル:", top(collections.Counter(u["d"].get("ilvl") for u in uses), 6))
    print("打った物 (手):", top(collections.Counter(u["d"].get("use") for u in uses), 20))
    print("打った物 (人数):", top(collections.Counter(k for k, _ in {(u["d"].get("use"), u["uid"]) for u in uses}), 20))
    print("お告げ (手):", top(collections.Counter(o for u in uses for o in (u["d"].get("omens") or [])), 15))
    print(f"お告げを使った手: {pct(sum(1 for u in uses if u['d'].get('omens')), len(uses))}")
    fail = [u for u in uses if not u["d"].get("ok")]
    print(f"打てなかった手: {len(fail)} ({pct(len(fail), len(uses))})", top(collections.Counter(u["d"].get("use") for u in fail), 8))
    # 理由は 2026-10-19 の朝の出し直し (v0.1.581、版は上げていない) から記録に入る。前は空
    print("打てなかった理由 (10-19 の朝〜):", top(collections.Counter(str(u["d"].get("reason"))[:40] for u in fail if u["d"].get("reason")), 8) or "(まだ無い)")
    first = {}
    for u in sorted(uses, key=lambda u: u["t"]): first.setdefault(u["sid"], u["d"].get("use"))
    print("訪問の最初の 1 手:", top(collections.Counter(first.values()), 10))
    last = {}
    for u in sorted(uses, key=lambda u: u["t"]): last[u["sid"]] = u["d"]
    print("訪問の最後のレアリティ:", dict(collections.Counter(d.get("rarity") for d in last.values())))
    print("訪問の最後の MOD の数:", dict(sorted(collections.Counter(len((d.get("before") or [])) + len(d.get("added") or []) - len(d.get("removed") or []) for d in last.values()).items())))
    per_sid_cost = collections.defaultdict(float)
    for u in uses: per_sid_cost[u["sid"]] += u["d"].get("cost") or 0
    c = sorted(per_sid_cost.values())
    print(f"1 訪問で使った額 (高貴): 中央値 {statistics.median(c):.0f}・上位 1 割 {c[int(len(c) * .9)]:.0f}・最大 {c[-1]:.0f}")

# ---- 次の手で狙う ----
aims_o, aims_r = recs["aim_odds"], recs["aim_roll"]
print(f"\n== 次の手で狙う: 確率を見た {len(aims_o)} 回 ({len({a['uid'] for a in aims_o})} 人)、そのまま回した {len(aims_r)} 回 ({len({a['uid'] for a in aims_r})} 人)")
if aims_r: print("狙った打ち方:", top(collections.Counter(a["d"].get("combo") for a in aims_r), 6))

# ---- スパムシミュレーター (0.1.578〜。旧カオススパム計算機の記録は route が無い) ----
print("\n== スパムシミュレーター")
opened = [s for s in sessions if "routes" in s["screens"]]
print(f"開いた訪問 {len(opened)} ({len({s['uid'] for s in opened})} 人)")
calc = recs["routes_calc"]
if calc:
    print(f"計算: {len(calc)} 回 (最後まで {sum(1 for c in calc if c['d'].get('done'))}・中止 {sum(1 for c in calc if not c['d'].get('done'))})、人数 {top(collections.Counter(str(c['d'].get('n')) for c in calc), 3)}")
    print("一番安かった道:", top(collections.Counter(c["d"].get("best") for c in calc), 9))
    print("ルーンを嵌めた計算:", sum(1 for c in calc if c["d"].get("runes")))
spam = recs["emu_spam"]
new = [x for x in spam if x["d"].get("route")]
print(f"運試しで付いた / 止めた: {len(new)} 回 ({len({x['uid'] for x in new})} 人)、道 {top(collections.Counter(x['d'].get('route') for x in new), 3)} (旧計算機 {len(spam) - len(new)} 回)")
print(f"シェアを押した: {len(recs['emu_spam_share'])} / シェアから開いた: {len(recs['routes_shared'])}")

# ---- チュートリアル・そのほか ----
tut = recs["tutorial"]
if tut:
    st = collections.Counter(t["d"].get("c") for t in tut if t["d"].get("e") == "start")
    # 終えたの記録は "topic:<id>"、始めたは "<id>" (craft-lesson.ts と craft-topic.ts で付け方が違う)。頭を外して合わせる
    cl = collections.Counter(str(t["d"].get("c")).removeprefix("topic:") for t in tut if t["d"].get("e") == "clear")
    print("\n== チュートリアル (始めた / 終えた):", ", ".join(f"{c} {st[c]}/{cl.get(c, 0)}" for c, _ in st.most_common(12)))
    # 手まで進んだ (e: step) の一番奥と、やり直した手 (e: retry)。2026-11-02 から
    deep = {}
    for t in tut:
        if t["d"].get("e") == "step": k = (t["sid"], t["d"].get("c")); deep[k] = max(deep.get(k, 0), t["d"].get("i", 0))
    if deep: print("止まった手 (コース:一番奥の手):", top(collections.Counter(f"{c}:{i}" for (_, c), i in deep.items()), 12))
    retry = collections.Counter(f"{t['d'].get('c')}:{t['d'].get('i')}" for t in tut if t["d"].get("e") == "retry")
    if retry: print("やり直した手:", top(retry, 12))

# ---- D1 に写した印・見ていた秒・ブログの深さ (2026-11-02 から) ----
if recs["ui"]:
    print("\n== 印 (D1):", top(collections.Counter(r["d"].get("n") for r in recs["ui"]), 20))
    print("外へのリンク:", top(collections.Counter(r["d"].get("x") for r in recs["ui"] if r["d"].get("n") == "link"), 12))
    print("画面のエラー:", top(collections.Counter(str(r["d"].get("x"))[:60] for r in recs["ui"] if r["d"].get("n") == "error"), 8))
if recs["stay"]:
    sec = collections.defaultdict(int)
    for r in recs["stay"]: sec[r["sid"]] = max(sec[r["sid"]], r["d"].get("s", 0))
    load = [r["d"]["load"] for r in recs["stay"] if r["d"].get("load")]
    emu = collections.Counter()
    for r in recs["stay"]: emu.update(r["d"].get("ops") or {})
    print(f"見ていた秒 (訪問の中央): {med(list(sec.values()))} 秒 ({len(sec)} 訪問) / 開くまで (中央): {med(load)} ms / エミュの戻し: {dict(emu)}")
if recs["visit"] and any("lang" in r["d"] for r in recs["visit"]):
    print("言語 (訪問):", top(collections.Counter(r["d"].get("lang") for r in recs["visit"] if "lang" in r["d"]), 4))
    lv = [r["d"] for r in recs["visit"] if "lang" in r["d"]]
    print("言語の出どころ (訪問, url / saved / browser):", top(collections.Counter(f'{d.get("lang")}:{d.get("langFrom")}' for d in lv), 6))
    print("初めての人の言語:", top(collections.Counter(d.get("lang") for d in lv if d.get("first")), 4))
if recs["lang"]:
    print("言語を押して替えた:", top(collections.Counter(f'{r["d"].get("from")}→{r["d"].get("to")}' for r in recs["lang"]), 4), f'/ 開いてから (中央) {med([r["d"].get("s", 0) for r in recs["lang"]])} 秒')
if recs["tree_stop"]:  # サイトの不具合の止まり (Y-60b、シミュの run D14b)
    ts = recs["tree_stop"]
    print("ツリーの不具合の止まり (件 / 端末 / 木):", len(ts), "/", len({r["uid"] for r in ts}), "/", len({r["d"].get("t") for r in ts}))
    cs = [(r, c) for r in ts for c in r["d"].get("cards", [])]
    print("  止まり方:", top(collections.Counter(c.get("kind") for _, c in cs), 6))
    print("  段と手:", top(collections.Counter(f'{c.get("step")}段 {"+".join([c.get("hand", "-"), *c.get("omens", [])])}' for _, c in cs), 8))
    print("  ベース:", top(collections.Counter(r["d"].get("base") for r in ts), 6))
    for r, c in cs[:5]: print(f'  例 v{r.get("v")} {r["d"].get("base")} t={r["d"].get("t")} {c.get("step")}段: {c.get("s")} ({c.get("n")}/{r["d"].get("n")} 人)')
if recs["tree_recipe_open"]:
    print("共有のレシピを開いた:", top(collections.Counter(r["d"].get("ok") for r in recs["tree_recipe_open"]), 2))
if recs["blog_read"]:
    best = {}
    for r in recs["blog_read"]: k = (r["sid"], r["d"].get("slug")); best[k] = max(best.get(k, 0), r["d"].get("p", 0))
    by = collections.defaultdict(list)
    for (_, slug), p in best.items(): by[slug].append(p)
    print("ブログの読んだ深さ (中央 % / 人):", ", ".join(f"{slug} {med(v)}% / {len(v)}" for slug, v in sorted(by.items(), key=lambda kv: -len(kv[1]))[:10]))
# ---- 押した数 (ui_tally、2026-11-14 Y-67。端末で名前ごとに数えて 1 便に 1 件) ----
if recs["ui_tally"]:
    import re
    tally, who = collections.Counter(), collections.defaultdict(set)
    for r in recs["ui_tally"]:
        for k, v in (r["d"].get("t") or {}).items(): tally[k] += v; who[k].add(r["uid"])
    print(f"\n== 押した数 (ui_tally {len(recs['ui_tally'])} 件・{len(tally)} 名前、少ない順。数 / 人)")
    print(", ".join(f"{k} {v}/{len(who[k])}" for k, v in sorted(tally.items(), key=lambda kv: (kv[1], kv[0]))[:40]))
    print("多い順:", top(tally, 15))
    # 分母 = ソースの付け札 (Web の画面の .vue の button・input・select の data-ui か最初の data-*)。0 回 = 押された記録が 1 つも無い
    # アプリだけの画面は外す。開発版だけのスイッチの裏・出ていない画面の物も 0 に出るので、消すかを決める前にスイッチを見る
    WEB_DIRS = ("views/simulator", "views/craft-stage", "views/daily", "views/tutorial", "views/skins", "components/for-share", "components/craft-v2", "web")
    seen = {k.split("=")[0].lstrip("?") for k in tally}
    known = collections.defaultdict(set)
    for f in glob.glob("src/**/*.vue", recursive=True):
        rel = f.replace("\\", "/")
        if not any(f"src/{d}/" in rel for d in WEB_DIRS): continue
        for tag in re.findall(r"<(?:button|input|select)\b[^>]*>", open(f, encoding="utf-8").read(), re.S):
            ui = re.search(r'(?<![\w:@-])data-ui="([^"]+)"', tag)
            m = ui or re.search(r'(?<![\w@-]):?data-((?!v-|ui\b)[a-z0-9-]+)', tag)
            if m: known[m.group(1)].add(rel.split("/")[-1])
    zero = sorted(k for k in known if k not in seen)
    print(f"付け札があるのに 0 回 ({len(zero)} / {len(known)}):", ", ".join(f"{k} ({'・'.join(sorted(known[k]))[:40]})" for k in zero[:60]))
print(f"\nPWA の記録 {len(recs['pwa'])} / ジェムコラプト {len(recs['gem_corrupt'])} / シミュレーション (開発版だけ) {len(recs['sim_run'])}")

if AS_JSON:
    UT = collections.Counter()
    for r in recs["ui_tally"]: UT.update(r["d"].get("t") or {})
    scr = collections.Counter("course" if t.startswith("course:") else t for s in sessions for t in s["screens"] if not t.startswith(STATIC))
    sys.stdout.write(json.dumps({
        "visits": len(sessions), "people": len({s["uid"] for s in sessions}),
        "pv": sum(pv(s) for s in sessions), "pv_pc": sum(pv(s) for s in sessions if s["dev"] == "pc"), "pv_mobile": sum(pv(s) for s in sessions if s["dev"] == "mobile"),
        "first": sum(1 for s in sessions if (s["visit"] or {}).get("first")), "ref": dict(collections.Counter(v.get("ref") for v in vis).most_common(8)),
        "screens": dict(scr.most_common()), "ui_tally": dict(UT.most_common()), "blog": dict(collections.Counter(r["d"]["to"][5:] for r in blog).most_common()),
        "cosmetics": dict(collections.Counter(r["d"]["to"][10:] for r in cosm).most_common()),
        "sim": SIM, "sim_trail": SIM_TRAIL,
        "uses": len(uses), "users": len({u["uid"] for u in uses}), "used_visits": sum(1 for s in sessions if s["uses"]),
    }, ensure_ascii=False) + "\n")
