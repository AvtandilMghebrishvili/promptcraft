#!/usr/bin/env python3
"""Remove duplicates found by score.py from a PromptCraft DB, keeping an archive.

  python dedupe.py DB [--archive DB.dups.db] [--dry-run]

Rows with scores.dup_of set are copied (full row) into the archive DB, then removed from
`items` and the FTS index. Restore with:  python dedupe.py DB --restore
"""
import argparse, os, shutil, sqlite3, sys, time, zlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "..", "server")]
from store import FTS_BODY_CHARS, unz  # noqa: E402

COLS = "id,domain,kind,category,category_label,title,title_ka,summary,source,source_name,license,open,author,url,tags,lang,quality,media,extra,body_z,body_ka_z,blen,added"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("db")
    ap.add_argument("--archive")
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--restore", action="store_true")
    a = ap.parse_args()
    arch = a.archive or a.db.replace(".db", "") + ".dups.db"
    con = sqlite3.connect(a.db)
    if a.restore:
        sys.path.insert(0, os.path.join(HERE, "..", "server"))
        con.execute("attach ? as ar", (arch,))
        n = 0
        for row in con.execute(f"select {COLS} from ar.items").fetchall():
            o = dict(zip(COLS.split(","), row))
            if con.execute("select 1 from items where id=?", (o["id"],)).fetchone():
                continue
            cur = con.execute(f"insert into items({COLS}) values({','.join('?' * len(row))})", row)
            cat = " ".join(x for x in (o["category"] or "", o["category_label"] or "") if x)
            con.execute("insert into fts(rowid,title,summary,tags,category,body) values(?,?,?,?,?,?)",
                        (cur.lastrowid, (o["title"] or "") + " " + (o["title_ka"] or ""), o["summary"] or "", o["tags"] or "", cat, unz(o["body_z"])[:FTS_BODY_CHARS]))
            n += 1
        con.execute("update scores set dup_of=null, dup_sim=null where id in (select id from ar.items)")
        con.commit()
        print("restored", n)
        return
    rows = con.execute(f"select rowid,{COLS} from items where id in (select id from scores where dup_of is not null)").fetchall()
    print(f"duplicates to remove: {len(rows)}")
    if a.dry_run or not rows:
        return
    ac = sqlite3.connect(arch)
    ac.execute(f"create table if not exists items({COLS.replace(',', ' ,')} , removed text, dup_of text)")
    dmap = dict(con.execute("select id, dup_of from scores where dup_of is not null"))
    now = time.strftime("%Y-%m-%d %H:%M")
    ac.executemany(f"insert into items values({','.join('?' * (len(COLS.split(',')) + 2))})", [tuple(r[1:]) + (now, dmap.get(r[1])) for r in rows])
    ac.commit()
    ac.close()
    for r in rows:
        o = dict(zip(["rowid"] + COLS.split(","), r))
        cat = " ".join(x for x in (o["category"] or "", o["category_label"] or "") if x)
        con.execute("insert into fts(fts, rowid, title, summary, tags, category, body) values('delete',?,?,?,?,?,?)",
                    (o["rowid"], (o["title"] or "") + " " + (o["title_ka"] or ""), o["summary"] or "", o["tags"] or "", cat, unz(o["body_z"])[:FTS_BODY_CHARS]))
        con.execute("delete from items where rowid=?", (o["rowid"],))
    con.commit()
    print(f"removed {len(rows)}; archive: {arch}")


if __name__ == "__main__":
    main()
