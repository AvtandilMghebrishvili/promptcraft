"""SQLite storage for PromptCraft (schema + insert helper). Stdlib only."""
import json, time, zlib

SCHEMA = """
create table if not exists items(
  rowid integer primary key, id text unique, domain text, kind text, category text, category_label text,
  title text, title_ka text, summary text, source text, source_name text, license text, open int,
  author text, url text, tags text, lang text, quality real, media text, extra text,
  body_z blob, body_ka_z blob, blen int, added text);
create index if not exists items_domain on items(domain, kind);
create index if not exists items_source on items(source);
create virtual table if not exists fts using fts5(title, summary, tags, category, body, content='', tokenize='unicode61 remove_diacritics 2');
create table if not exists feedback(id integer primary key, item_id text, rating int, note text, ts text);
create index if not exists feedback_item on feedback(item_id);
create table if not exists meta(k text primary key, v text);
"""

FTS_BODY_CHARS = 3000


def _z(s):
    return zlib.compress(s.encode("utf-8"), 6) if s else None


def unz(b):
    return zlib.decompress(b).decode("utf-8") if b else ""


def _open(lic):
    l = (lic or "").lower()
    if not l or any(w in l for w in ("none", "noassertion", "unlicensed", "proprietary", "unknown")):
        return 0
    if "-nc" in l or "noncommercial" in l or "non-commercial" in l:
        return 2
    return 1


def add_item(con, o, replace=False):
    body = o.get("body") or ""
    tags = o.get("tags") or ""
    if isinstance(tags, list):
        tags = " ".join(str(t) for t in tags if t)
    cat = " ".join(x for x in (o.get("category") or "", o.get("category_label") or "") if x)
    if replace:
        old = con.execute("select rowid, title, summary, tags, category, category_label, body_z from items where id=?", (o["id"],)).fetchone()
        if old:
            con.execute("insert into fts(fts, rowid, title, summary, tags, category, body) values('delete',?,?,?,?,?,?)",
                        (old[0], old[1] or "", old[2] or "", old[3] or "", " ".join(x for x in (old[4] or "", old[5] or "") if x), unz(old[6])[:FTS_BODY_CHARS]))
            con.execute("delete from items where rowid=?", (old[0],))
    media = o.get("media")
    cur = con.execute(
        "insert into items(id,domain,kind,category,category_label,title,title_ka,summary,source,source_name,license,open,author,url,tags,lang,quality,media,extra,body_z,body_ka_z,blen,added)"
        " values(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (o["id"], o.get("domain"), o.get("kind") or "prompt", o.get("category") or "", o.get("category_label") or "", o.get("title") or "",
         o.get("title_ka") or "", o.get("summary") or "", o.get("source") or "", o.get("source_name") or "", o.get("license") or "",
         o.get("open") if o.get("open") is not None else _open(o.get("license")), o.get("author") or "", o.get("url") or "", tags,
         o.get("lang") or "en", float(o.get("quality", 0.5)), json.dumps(media, ensure_ascii=False) if media else None,
         json.dumps(o.get("extra"), ensure_ascii=False) if o.get("extra") else None, _z(body), _z(o.get("body_ka") or ""),
         len(body.split()), o.get("added") or time.strftime("%Y-%m-%d")))
    con.execute("insert into fts(rowid,title,summary,tags,category,body) values(?,?,?,?,?,?)",
                (cur.lastrowid, (o.get("title") or "") + " " + (o.get("title_ka") or ""), o.get("summary") or "", tags, cat, body[:FTS_BODY_CHARS]))
    return cur.lastrowid
