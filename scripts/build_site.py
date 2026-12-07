#!/usr/bin/env python3
"""Build the website's data file from data/prompts.csv.

Reads the CSV that scripts/build_csv.py produces and writes site/data.json, which
site/app.js loads. The site itself (site/index.html, styles.css, app.js) is static
and needs no build step.

Usage:  python3 scripts/build_csv.py && python3 scripts/build_site.py
Preview: python3 -m http.server -d site 8000   →  http://localhost:8000
"""

from __future__ import annotations

import csv
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "data" / "prompts.csv"
OUT = ROOT / "site" / "data.json"

# Display order and labels for the top-level categories (library/<folder>/).
CATEGORIES = [
    ("web", "Web & UI", "ვები და UI"),
    ("image", "Image", "სურათი"),
    ("video", "Video", "ვიდეო"),
    ("code", "Code", "კოდი"),
    ("text", "Text", "ტექსტი"),
    ("agents", "Agents", "აგენტები"),
    ("audio", "Audio", "აუდიო"),
]

# Labels for the sub-collections (library/<folder>/<file>.md).
COLLECTIONS = {
    "sections": ("Sections", "სექციები"),
    "landing-pages": ("Landing pages", "ლენდინგები"),
    "backgrounds-motion": ("Backgrounds & motion", "ფონები და მოძრაობა"),
    "midjourney": ("Midjourney", "Midjourney"),
    "nano-banana": ("Nano Banana", "Nano Banana"),
    "gpt-image": ("GPT-Image", "GPT-Image"),
    "flux-sd": ("Flux & SD", "Flux და SD"),
    "brand-product": ("Brand & product", "ბრენდი და პროდუქტი"),
    "reverse-prompting": ("Reverse prompting", "უკუპრომპტინგი"),
    "sora-veo": ("Sora & Veo", "Sora და Veo"),
    "seedance": ("Seedance", "Seedance"),
    "runway-kling": ("Runway & Kling", "Runway და Kling"),
    "shot-language": ("Shot language", "კადრის ენა"),
    "agentic": ("Agentic coding", "აგენტური კოდირება"),
    "workflow-loop": ("Workflow loop", "სამუშაო ციკლი"),
    "debugging": ("Debugging", "დებაგინგი"),
    "review-architecture": ("Review & architecture", "რევიუ და არქიტექტურა"),
    "writing": ("Writing", "წერა"),
    "business": ("Business", "ბიზნესი"),
    "education": ("Education", "განათლება"),
    "research": ("Research", "კვლევა"),
    "everyday": ("Everyday", "ყოველდღიური"),
    "automation": ("Automation", "ავტომატიზაცია"),
    "video-editing": ("Video editing agents", "ვიდეოს მონტაჟის აგენტები"),
    "voice-music": ("Voice & music", "ხმა და მუსიკა"),
}

VAR = re.compile(r"\{\{([^{}]+)\}\}")


def main() -> int:
    with CSV_PATH.open(encoding="utf-8", newline="") as fh:
        rows = list(csv.DictReader(fh))

    cat_order = {key: i for i, (key, _, _) in enumerate(CATEGORIES)}
    prompts = []
    for row in rows:
        stem = pathlib.Path(row["file"]).stem
        prompts.append(
            {
                "id": row["id"],
                "category": row["category"],
                "collection": stem,
                "file": row["file"],
                "title": {"en": row["title_en"], "ka": row["title_ka"] or row["title_en"]},
                "prompt": {"en": row["prompt_en"], "ka": row["prompt_ka"]},
                "tools": row["tools"].split(),
                "tags": [t.strip() for t in row["tags"].split(",") if t.strip()],
                "vars": {
                    # in order of first appearance, so the form reads like the prompt
                    "en": list(dict.fromkeys(VAR.findall(row["prompt_en"]))),
                    "ka": list(dict.fromkeys(VAR.findall(row["prompt_ka"]))),
                },
            }
        )

    coll_order = {key: i for i, key in enumerate(COLLECTIONS)}
    prompts.sort(
        key=lambda p: (cat_order.get(p["category"], 99), coll_order.get(p["collection"], 99), p["id"])
    )

    missing = {p["collection"] for p in prompts} - COLLECTIONS.keys()
    for stem in sorted(missing):
        print(f"  warn: no label for collection '{stem}' — add it to COLLECTIONS")

    data = {
        "categories": [{"key": k, "en": en, "ka": ka} for k, en, ka in CATEGORIES],
        "collections": {
            k: {"en": en, "ka": ka} for k, (en, ka) in COLLECTIONS.items()
        },
        "prompts": prompts,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"wrote {OUT.relative_to(ROOT)} — {len(prompts)} prompts, {OUT.stat().st_size // 1024} KB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
