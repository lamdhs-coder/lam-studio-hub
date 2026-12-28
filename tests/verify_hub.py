import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_CORE_KB = 100
MAX_THUMB_KB = 100

errors = []

core_files = ["index.html", "style.css", "app.js", "apps.json"]
total_core = 0
for f in core_files:
    p = os.path.join(ROOT, f)
    if not os.path.exists(p):
        errors.append(f"Missing core file: {f}")
    else:
        total_core += os.path.getsize(p)

core_kb = total_core / 1024.0
if core_kb > MAX_CORE_KB:
    errors.append(f"Core portal payload too heavy: {core_kb:.1f} KB (limit {MAX_CORE_KB} KB)")

with open(os.path.join(ROOT, "apps.json"), encoding="utf-8") as fh:
    data = json.load(fh)

apps = data.get("apps", [])
if not isinstance(apps, list) or len(apps) == 0:
    errors.append("apps.json must contain at least 1 app")

seen_ids = set()
for app in apps:
    aid = app.get("id", "")
    if not aid or aid in seen_ids:
        errors.append(f"Invalid or duplicate app id: {aid!r}")
    seen_ids.add(aid)
    for req in ("title", "url", "category"):
        if not app.get(req):
            errors.append(f"App {aid!r} missing required field {req!r}")
    url = str(app.get("url", ""))
    if url.startswith("./"):
        local_target = os.path.join(ROOT, url[2:].replace("/", os.sep))
        if not os.path.exists(local_target):
            errors.append(f"App {aid!r} local URL target missing: {url}")
    thumb = str(app.get("thumb", ""))
    if thumb.startswith("./"):
        tp = os.path.join(ROOT, thumb[2:].replace("/", os.sep))
        if not os.path.exists(tp):
            errors.append(f"App {aid!r} missing thumb: {thumb}")
        else:
            tkb = os.path.getsize(tp) / 1024.0
            if tkb > MAX_THUMB_KB:
                errors.append(f"App {aid!r} thumb too heavy: {tkb:.1f} KB (limit {MAX_THUMB_KB} KB)")

if errors:
    print("HUB VERIFY FAILED:")
    for e in errors:
        print(" -", e)
    sys.exit(1)

print(f"HUB VERIFY PASS | apps={len(apps)} | core_payload={core_kb:.1f} KB | all thumbs & paths OK")
