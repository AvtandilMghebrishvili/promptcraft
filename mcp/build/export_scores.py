#!/usr/bin/env python3
"""Export the scores table for the local site (stdlib only).

  python export_scores.py DB OUTDIR

Writes OUTDIR/scores.js       window.PC_SCORES = {id: score*10}, window.PC_DUPS = {id: kept_id}
       OUTDIR/scores/NN.js    PC_SQD(NN, {id: [labels, why]})  (64 shards, loaded when a card opens)
"""
import json, os, sqlite3, sys, time, zlib

N = 64


def shard(i):
    return zlib.crc32(i.encode("utf-8")) % N


def main():
    db, out = sys.argv[1], sys.argv[2]
    con = sqlite3.connect(db)
    os.makedirs(os.path.join(out, "scores"), exist_ok=True)
    sc, dups, det = {}, {}, [dict() for _ in range(N)]
    for i, s, labels, why, dup in con.execute("select id, score, labels, why, dup_of from scores"):
        sc[i] = int(round(s * 10))
        if dup:
            dups[i] = dup
        det[shard(i)][i] = [labels, why]
    now = time.strftime("%Y-%m-%d")
    with open(os.path.join(out, "scores.js"), "w", encoding="utf-8") as f:
        f.write(f"/* PromptCraft quality scores (x10) and duplicate map. Built {now} by export_scores.py */\nwindow.PC_SCORES=")
        json.dump(sc, f, separators=(",", ":"))
        f.write(";\nwindow.PC_DUPS=")
        json.dump(dups, f, separators=(",", ":"))
        f.write(";\n")
    for n, d in enumerate(det):
        with open(os.path.join(out, "scores", f"{n:02d}.js"), "w", encoding="utf-8") as f:
            f.write(f"PC_SQD({n},")
            json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
            f.write(");\n")
    print(f"exported {len(sc)} scores, {len(dups)} duplicates -> {out}")


if __name__ == "__main__":
    main()
