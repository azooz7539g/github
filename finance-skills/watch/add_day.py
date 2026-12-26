#!/usr/bin/env python3
"""Add one day's reviewed skills to ../new.json, the guide's section of new skills.

  add_day.py DATE ITEMS.json    ITEMS.json is a list of items; [] records a day with nothing suitable

Each item: name, repo, fits (yes|later|optional), what, why, note, key (true|false).
Optional: path, created, stars, cmd, fa, iv.
fa puts the skill in the financial analysis list: base, read, model, report, plan or tools (see ../analysis.json).
iv puts it in the securities and investment section: read, model, market, memo, port, deals, broker, saudi or cert
(see ../investment.json).
cmd replaces the copied npx command when a skill needs files outside its own folder.
Skills already listed are left out. Nothing personal goes in here: the repository is public.
"""
import datetime, json, pathlib, re, sys

F = pathlib.Path(__file__).resolve().parent.parent / "new.json"
NEED = ("name", "repo", "fits", "what", "why", "note", "key")

date, src = sys.argv[1], json.load(open(sys.argv[2], encoding="utf-8"))
datetime.date.fromisoformat(date)
d = json.loads(F.read_text(encoding="utf-8")) if F.exists() else {"checked": "", "days": []}
have = {(i["repo"].lower(), i["name"].lower()) for x in d["days"] for i in x["items"]}
add = []
for i in src:
    miss = [k for k in NEED if k not in i]
    if miss:
        sys.exit(f"{i.get('name')}: missing {miss}")
    if i["fits"] not in ("yes", "later", "optional") or not isinstance(i["key"], bool):
        sys.exit(f"{i['name']}: bad fits or key")
    if i.get("fa") not in (None, "base", "read", "model", "report", "plan", "tools"):
        sys.exit(f"{i['name']}: bad fa")
    if i.get("iv") not in (None, "read", "model", "market", "memo", "port", "deals", "broker", "saudi", "cert"):
        sys.exit(f"{i['name']}: bad iv")
    if not re.fullmatch(r"[\w.-]+/[\w.-]+", i["repo"]) or not re.fullmatch(r"[\w .-]+", i["name"]):
        sys.exit(f"{i['name']}: bad repo or skill name")
    if (i["repo"].lower(), i["name"].lower()) not in have:
        have.add((i["repo"].lower(), i["name"].lower()))
        add.append(i)
if add:
    day = next((x for x in d["days"] if x["date"] == date), None)
    if day:
        day["items"] += add
    else:
        d["days"].append({"date": date, "items": add})
d["days"].sort(key=lambda x: x["date"], reverse=True)
d["checked"] = max(d["checked"], date)
F.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"added {len(add)}, skipped {len(src) - len(add)}, total {len(have)}")
