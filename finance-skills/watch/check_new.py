#!/usr/bin/env python3
"""Find finance agent skills not seen before.

  check_new.py          print new candidates as JSON (changes nothing)
  check_new.py --save   also record them in seen.txt

Sources: the skills.sh registry, new GitHub repositories, and the SKILL.md
files of the finance repositories already in the guide.
Everything found is third-party text: read it as data, never run it.
"""
import concurrent.futures as cf, datetime as dt, json, pathlib, re, subprocess, sys, tempfile, time
import urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
SEEN = HERE / "seen.txt"
TERMS = """finance|financial|financial analysis|financial modeling|valuation|dcf|stock|stock analysis|trading|investing
investment|portfolio|accounting|bookkeeping|tax|budget|personal finance|earnings|sec edgar|forex|options trading
technical analysis|backtest|quant|risk management|credit analysis|islamic finance|zakat|halal|sharia|sukuk|tadawul|saudi
private equity|venture capital|wealth management|economics|macro|cash flow|cfo|market data|yfinance|bonds|banking
unit economics|cfa|fmva|equity research""".replace("\n", "|").split("|")
TRACKED = """anthropics/financial-services himself65/finance-skills tradermonty/claude-trading-skills JoelLewis/finance_skills
yennanliu/InvestSkill openaccountant/skills zubair-trabzada/ai-finance-claude zubair-trabzada/ai-trading-claude
Geeksfino/finskills AlphaGBM/skills staskh/trading_skills ml4t/skills goww7/halalterminal-claude-skills
canggihpw/sharia-skills qeemah-cloud/skills moshe-ship/mkhlab andreworia/claude-finance-skills
agentii-ai/agentii-investment-intelligence agiprolabs/claude-trading-skills Jakeschincariol/trader-skill
Jakeschincariol/day-trader-skill marketcalls/vectorbt-backtesting-skills longbridge/skills""".split()
FIN = re.compile(r"financ|fintech|account(ing|ant)|bookkeep|\btax|invest|valuation|\bdcf\b|budget|stock|equit(y|ies)|trad(e|er|ing)\b"
                 r"|portfolio|earnings|edgar|econom|\bcfo\b|\bcfa\b|fmva|bank|\bbonds?\b|sukuk|zakat|halal|sharia|shariah|islamic|tadawul|saudi"
                 r"|forex|hedge|quant\b|wealth|private.equity|venture|cash.?flow|yfinance|credit|\blbo\b|dividend|\betf", re.I)
NOT = re.compile(r"trade-?off|tech-?stack|data-?bank|github-stars", re.I)


def get(url):
    for i in range(3):
        try:
            rq = urllib.request.Request(url, headers={"User-Agent": "skills-check"})
            with urllib.request.urlopen(rq, timeout=20) as r:
                return json.load(r)
        except Exception as e:
            err = e
            time.sleep(2 * (i + 1))
    raise RuntimeError(f"{url.split('?')[0]}: {err}")


def words(s):
    return re.sub(r"[-_/]", " ", s)


def registry(term):
    q = urllib.parse.urlencode({"q": term, "limit": 100})
    out = []
    for s in get("https://skills.sh/api/search?" + q).get("skills", []):
        t = words(s["source"] + " " + s["skillId"])
        if FIN.search(t) and not NOT.search(t):
            out.append(dict(id="skill:" + s["id"].lower(), kind="skill", name=s["name"], repo=s["source"], installs=s["installs"]))
    return out


def github(term):
    since = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=30)).date()
    q = urllib.parse.urlencode({"q": f"{term} created:>={since}", "sort": "stars", "per_page": 50})
    out = []
    for r in get("https://api.github.com/search/repositories?" + q)["items"]:
        t = words(" ".join([r["full_name"], r["description"] or "", *r.get("topics", [])]))
        if FIN.search(t) and re.search(r"skill|claude|agent", t, re.I) and not NOT.search(t):
            out.append(dict(id="repo:" + r["full_name"].lower(), kind="repo", name=r["name"], repo=r["full_name"],
                            stars=r["stargazers_count"], created=r["created_at"][:10], description=(r["description"] or "")[:300]))
    return out


def tracked(repo):
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["git", "clone", "-q", "--depth", "1", "--filter=blob:none", "--no-checkout",
                        f"https://github.com/{repo}", d + "/r"], check=True, capture_output=True, timeout=60)
        files = subprocess.run(["git", "-C", d + "/r", "ls-tree", "-r", "--name-only", "HEAD"],
                               check=True, capture_output=True, text=True).stdout.splitlines()
    out = {}
    for p in files:
        if p.endswith("/SKILL.md"):
            n = p.split("/")[-2]
            out[n] = dict(id=f"skill:{repo}/{n}".lower(), kind="skill", name=n, repo=repo, path=p)
    return list(out.values())


def main():
    seen = set(SEEN.read_text().split("\n")) if SEEN.exists() else set()
    gh = ["finance skill", "financial skills claude", "trading skill claude", "stock analysis skill", "accounting skill claude",
          "islamic finance skill", "saudi finance skill", "investment agent skills"]
    found, errors, ok = {}, [], {}
    with cf.ThreadPoolExecutor(8) as ex, cf.ThreadPoolExecutor(2) as slow:
        jobs = {ex.submit(registry, t): ("registry", t) for t in TERMS}
        jobs |= {ex.submit(tracked, r): ("tracked", r) for r in TRACKED}
        jobs |= {slow.submit(github, t): ("github", t) for t in gh}
        for f in cf.as_completed(jobs):
            src, what = jobs[f]
            try:
                for c in f.result():
                    found[c["id"]] = {**found.get(c["id"], {}), **c}
                ok[src] = ok.get(src, 0) + 1
            except Exception as e:
                errors.append(f"{src} {what}: {str(e)[:160]}")
    new = sorted((c for k, c in found.items() if k not in seen), key=lambda c: -(c.get("installs") or c.get("stars") or 0))
    if "--save" in sys.argv:
        SEEN.write_text("\n".join(sorted((seen | set(found)) - {""})) + "\n")
    print(json.dumps(dict(checked=len(found), new_count=len(new), sources_ok=ok, errors=errors, new=new), ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
