"""PromptCraft toolbox for MCP: catalogue search + Python versions of the pure browser tools.

The browser site has ~200 tools (site/toolbox.js + tbx-*.js). Their catalogue is exported to
toolbox_catalog.json (id, category, names, description, fields). Tools that are pure text/number
logic are re-implemented here so an MCP client can run them; the rest (files, camera, canvas,
audio) return a link to the local site where they run in the browser.
Stdlib only. Georgian rules match the site: VAT 18%, income tax 20%, pension 2%.
"""
import ast, base64, binascii, calendar, datetime as dt, hashlib, hmac as _hmac, html, ipaddress, json, math, os, re, secrets, statistics, unicodedata, urllib.parse, uuid as _uuid

HERE = os.path.dirname(os.path.abspath(__file__))
SITE_URL = os.environ.get("PROMPTCRAFT_SITE_URL", "http://127.0.0.1:45925/GitHub-Prompt-DB/promptcraft/index.html")

KA = "აბგდევზთიკლმნოპჟრსტუფქღყშჩცძწჭხჯჰ"
KB = "abgdevzTiklmnopJrstufqRySCcZwWxjh"
TR = ["a", "b", "g", "d", "e", "v", "z", "t", "i", "k'", "l", "m", "n", "o", "p'", "zh", "r", "s", "t'", "u", "p", "k", "gh", "q'", "sh", "ch", "ts", "dz", "ts'", "ch'", "kh", "j", "h"]


def kb_to_ka(s):
    out = []
    for c in s:
        i = KB.find(c)
        if i < 0 and c.isalpha() and c.isascii():
            i = KB.find(c.lower())
        out.append(KA[i] if i >= 0 else c)
    return "".join(out)


def ka_to_kb(s):
    return "".join(KB[KA.index(c)] if c in KA else c for c in s)


def ka_to_lat(s, strict=True):
    return "".join((TR[KA.index(c)] if strict else TR[KA.index(c)].replace("'", "")) if c in KA else c for c in s)


ONES = ["", "ერთი", "ორი", "სამი", "ოთხი", "ხუთი", "ექვსი", "შვიდი", "რვა", "ცხრა", "ათი", "თერთმეტი", "თორმეტი", "ცამეტი", "თოთხმეტი", "თხუთმეტი", "თექვსმეტი", "ჩვიდმეტი", "თვრამეტი", "ცხრამეტი"]
TW, TWS = ["", "ოცი", "ორმოცი", "სამოცი", "ოთხმოცი"], ["", "ოცდა", "ორმოცდა", "სამოცდა", "ოთხმოცდა"]
HUN = ["", "ას", "ორას", "სამას", "ოთხას", "ხუთას", "ექვსას", "შვიდას", "რვაას", "ცხრაას"]


def _u100(n):
    if n < 20:
        return ONES[n]
    t, r = divmod(n, 20)
    return TWS[t] + ONES[r] if r else TW[t]


def _u1000(n):
    h, r = divmod(n, 100)
    if not h:
        return _u100(r)
    return HUN[h] + " " + _u100(r) if r else HUN[h] + "ი"


def ka_words(n):
    n = int(abs(n))
    if n == 0:
        return "ნული"
    out, rest = [], n
    for v, w in [(10**12, "ტრილიონ"), (10**9, "მილიარდ"), (10**6, "მილიონ"), (10**3, "ათას")]:
        q, rest = divmod(rest, v)
        if q:
            out.append(("" if v == 1000 and q == 1 else _u1000(q) + " ") + w + ("" if rest else "ი"))
    if rest:
        out.append(_u1000(rest))
    return re.sub(r"\s+", " ", " ".join(out)).strip()


def orthodox_easter(y):
    a, b, c = y % 4, y % 7, y % 19
    d = (19 * c + 15) % 30
    e = (2 * a + 4 * b - d + 34) % 7
    mo, da = divmod(d + e + 114, 31)
    return dt.date(y, mo, da + 1) + dt.timedelta(days=13)


def ge_holidays(y):
    fx = [("01-01", "ახალი წელი"), ("01-02", "ბედობა"), ("01-07", "შობა"), ("01-19", "ნათლისღება"), ("03-03", "დედის დღე"), ("03-08", "ქალთა საერთაშორისო დღე"),
          ("04-09", "ეროვნული ერთიანობის დღე"), ("05-09", "ფაშიზმზე გამარჯვების დღე"), ("05-12", "წმ. ანდრია პირველწოდებულის დღე"), ("05-17", "ოჯახის სიწმინდის დღე"),
          ("05-26", "დამოუკიდებლობის დღე"), ("08-28", "მარიამობა"), ("10-14", "სვეტიცხოვლობა"), ("11-23", "გიორგობა")]
    E = orthodox_easter(y)
    r = [(f"{y}-{d}", n) for d, n in fx] + [((E + dt.timedelta(days=o)).isoformat(), n) for o, n in [(-2, "დიდი პარასკევი"), (-1, "დიდი შაბათი"), (0, "აღდგომა"), (1, "აღდგომის ორშაბათი")]]
    return sorted(r)


def _num(v, name="value"):
    if isinstance(v, (int, float)):
        return float(v)
    try:
        return float(str(v).replace(" ", "").replace(",", "."))
    except Exception:
        raise ValueError(f"'{name}' must be a number")


def _r(x, d=2):
    return round(x, d) if isinstance(x, float) and math.isfinite(x) else x


# ---------- safe calculator ----------
_FUN = {k: getattr(math, k) for k in ["sin", "cos", "tan", "asin", "acos", "atan", "sqrt", "exp", "floor", "ceil", "log2"]}
_FUN.update(abs=abs, round=round, min=min, max=max, pow=pow, log=math.log10, ln=math.log, cbrt=lambda x: math.copysign(abs(x) ** (1 / 3), x), fact=math.factorial, deg=math.degrees, rad=math.radians)
_CONST = {"pi": math.pi, "PI": math.pi, "e": math.e, "E": math.e}


def calc(expr):
    src = expr.replace("×", "*").replace("÷", "/").replace("^", "**").replace("√", "sqrt").replace(",", ".")
    src = re.sub(r"(\d+(?:\.\d+)?)%", r"(\1/100)", src)
    tree = ast.parse(src, mode="eval")

    def ev(n):
        if isinstance(n, ast.Expression):
            return ev(n.body)
        if isinstance(n, ast.Constant) and isinstance(n.value, (int, float)):
            return n.value
        if isinstance(n, ast.BinOp):
            a, b = ev(n.left), ev(n.right)
            ops = {ast.Add: lambda: a + b, ast.Sub: lambda: a - b, ast.Mult: lambda: a * b, ast.Div: lambda: a / b, ast.Pow: lambda: a ** b if abs(b) < 1000 else math.inf, ast.Mod: lambda: a % b, ast.FloorDiv: lambda: a // b}
            return ops[type(n.op)]()
        if isinstance(n, ast.UnaryOp) and isinstance(n.op, (ast.USub, ast.UAdd)):
            return -ev(n.operand) if isinstance(n.op, ast.USub) else ev(n.operand)
        if isinstance(n, ast.Name) and n.id in _CONST:
            return _CONST[n.id]
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id in _FUN:
            return _FUN[n.func.id](*[ev(x) for x in n.args])
        raise ValueError("not allowed: " + ast.dump(n)[:40])
    return ev(tree)


# ---------- implementations ----------
def _words(s):
    return re.findall(r"[\w'’-]+", s, re.U)


def t_word_count(a):
    t = a.get("text", "")
    w = _words(t)
    return {"words": len(w), "characters": len(t), "characters_no_spaces": len(re.sub(r"\s", "", t)), "sentences": len(re.findall(r"[^.!?…]+[.!?…]+", t)) or (1 if t.strip() else 0),
            "paragraphs": len([p for p in re.split(r"\n\s*\n", t) if p.strip()]), "lines": len(t.splitlines()) if t else 0, "georgian_letters": sum(1 for c in t if c in KA),
            "unique_words": len({x.lower() for x in w}), "reading_time_min": math.ceil(len(w) / 200), "speaking_time_min": math.ceil(len(w) / 130), "bytes_utf8": len(t.encode())}


def t_case(a):
    t, m = a.get("text", ""), a.get("mode", "upper")
    ws = [x for x in re.split(r"[^\w]+", re.sub(r"([a-z])([A-Z])", r"\1 \2", t)) if x]
    cap = lambda w: w[:1].upper() + w[1:].lower()
    return {"upper": t.upper, "lower": t.lower, "title": lambda: t.title(), "sentence": lambda: re.sub(r"(^\s*|[.!?]\s+)(\w)", lambda m_: m_.group(1) + m_.group(2).upper(), t.lower()),
            "camel": lambda: "".join(w.lower() if i == 0 else cap(w) for i, w in enumerate(ws)), "pascal": lambda: "".join(cap(w) for w in ws), "snake": lambda: "_".join(w.lower() for w in ws),
            "kebab": lambda: "-".join(w.lower() for w in ws), "const": lambda: "_".join(w.upper() for w in ws)}[m]()


def t_dedupe(a):
    seen, out = set(), []
    for l in a.get("text", "").splitlines():
        v = l.strip() if a.get("trim", True) else l
        if a.get("drop_empty", True) and not v:
            continue
        k = v.lower() if a.get("ignore_case", True) else v
        if k not in seen:
            seen.add(k); out.append(v)
    return "\n".join(out)


def t_sort(a):
    import functools
    L = a.get("text", "").splitlines()
    m = a.get("mode", "az")
    order = {c: i for i, c in enumerate(KA)}
    key = lambda s: [(0, order[c]) if c in order else (1, ord(c.lower())) for c in s]
    if m in ("az", "za"):
        L.sort(key=key, reverse=m == "za")
    elif m == "num":
        L.sort(key=lambda s: float(re.match(r"-?\d+(\.\d+)?", s.strip()).group()) if re.match(r"-?\d+(\.\d+)?", s.strip()) else 0)
    elif m == "len":
        L.sort(key=len)
    elif m == "rev":
        L.reverse()
    elif m == "rnd":
        secrets.SystemRandom().shuffle(L)
    return "\n".join(L)


def t_find_replace(a):
    t, f, r = a.get("text", ""), a.get("find", ""), a.get("replace", "")
    if not f:
        return t
    pat = f if a.get("regex") else re.escape(f)
    flags = re.I if a.get("ignore_case", True) else 0
    return re.sub(pat, (lambda m: m.expand(r.replace("$", "\\"))) if a.get("regex") else (lambda m: r), t, flags=flags)


def t_slug(a):
    s = unicodedata.normalize("NFKD", ka_to_lat(a.get("text", ""), False)).encode("ascii", "ignore").decode().lower()
    sep = a.get("separator", "-")
    return re.sub(r"[^a-z0-9]+", sep, s).strip(sep)


def t_extract(a):
    t, m = a.get("text", ""), a.get("what", "email")
    rx = {"email": r"[\w.+-]+@[\w-]+\.[\w.-]+", "url": r"https?://[^\s<>\"')]+|www\.[^\s<>\"')]+", "phone": r"(?:\+?995[\s-]?)?\(?5\d{2}\)?[\s-]?\d{2}[\s-]?\d{2}[\s-]?\d{2}",
          "tag": r"#\w+", "at": r"@[\w.]+", "num": r"-?\d+(?:[.,]\d+)?"}[m]
    r = re.findall(rx, t, re.U)
    return list(dict.fromkeys(r)) if a.get("unique", True) else r


def t_word_freq(a):
    w = [x for x in _words(a.get("text", "").lower()) if len(x) >= int(a.get("min_length", 3))]
    from collections import Counter
    return [{"word": k, "count": v, "pct": round(v / len(w) * 100, 2)} for k, v in Counter(w).most_common(int(a.get("top", 30)))]


def t_diff(a):
    import difflib
    return "\n".join(l for l in difflib.unified_diff(a.get("a", "").splitlines(), a.get("b", "").splitlines(), "original", "changed", lineterm=""))


def t_strip_html(a):
    s = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", "", a.get("text", ""))
    s = re.sub(r"(?i)<(br|/p|/div|/li|/h\d|/tr)\s*/?>", "\n", s)
    return re.sub(r"\n{3,}", "\n\n", html.unescape(re.sub(r"<[^>]+>", "", s))).strip()


def t_entities(a):
    return html.unescape(a.get("text", "")) if a.get("direction") == "decode" else html.escape(a.get("text", ""))


MORSE = dict(a=".-", b="-...", c="-.-.", d="-..", e=".", f="..-.", g="--.", h="....", i="..", j=".---", k="-.-", l=".-..", m="--", n="-.", o="---", p=".--.", q="--.-", r=".-.", s="...", t="-", u="..-", v="...-", w=".--", x="-..-", y="-.--", z="--..")
MORSE.update({str(i): v for i, v in enumerate(["-----", ".----", "..---", "...--", "....-", ".....", "-....", "--...", "---..", "----."])})


def t_morse(a):
    t = a.get("text", "")
    if a.get("direction") == "decode":
        R = {v: k for k, v in MORSE.items()}
        return "".join(" " if x == "/" else R.get(x, "?") for x in t.split()).upper()
    return " ".join("/" if c == " " else MORSE.get(c, "") for c in t.lower() if c == " " or c in MORSE)


def t_nato(a):
    N = "Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu".split()
    D = "Zero One Two Three Four Five Six Seven Eight Nine".split()
    return " ".join(N[ord(c) - 65] if "A" <= c <= "Z" else D[int(c)] if c.isdigit() else c for c in a.get("text", "").upper())


def t_rot(a):
    n = int(a.get("shift", 13))
    def sh(c):
        if "A" <= c <= "Z":
            return chr((ord(c) - 65 + n) % 26 + 65)
        if "a" <= c <= "z":
            return chr((ord(c) - 97 + n) % 26 + 97)
        if c in KA:
            return KA[(KA.index(c) + n) % 33]
        return c
    return "".join(sh(c) for c in a.get("text", ""))


def _shift(s, base):
    return "".join(chr(ord(c) - 0x10D0 + base) if 0x10D0 <= ord(c) <= 0x10F5 else c for c in s)


def _unshift(s):
    out = []
    for c in s:
        k = ord(c)
        if 0x1C90 <= k <= 0x1CBA:
            k = k - 0x1C90 + 0x10D0
        elif 0x10A0 <= k <= 0x10C5:
            k = k - 0x10A0 + 0x10D0
        elif 0x2D00 <= k <= 0x2D25:
            k = k - 0x2D00 + 0x10D0
        out.append(chr(k))
    return "".join(out)


def t_num_words(a):
    x = _num(a.get("number", 0), "number")
    i, f = int(abs(x)), round((abs(x) - int(abs(x))) * 100)
    neg = "მინუს " if x < 0 else ""
    m = a.get("form", "num")
    if m == "num":
        return neg + ka_words(i) + (f" მთელი {ka_words(f)} მეასედი" if f else "")
    if m == "ord":
        return "პირველი" if i == 1 else "მე" + ka_words(i).rstrip("ი") + "ე"
    cur, sub = {"gel": ("ლარი", "თეთრი"), "usd": ("აშშ დოლარი", "ცენტი"), "eur": ("ევრო", "ცენტი")}[m]
    return f"{neg}{ka_words(i)} {cur} და {ka_words(f)} {sub}"


def t_ka_numerals(a):
    n = int(_num(a.get("number", 1)))
    if not 1 <= n <= 10000:
        raise ValueError("1-10000")
    M = [(10000, "ჵ"), (9000, "ჯ"), (8000, "ჴ"), (7000, "ხ"), (6000, "ჭ"), (5000, "წ"), (4000, "ძ"), (3000, "ც"), (2000, "ჩ"), (1000, "შ"), (900, "ყ"), (800, "ღ"), (700, "ქ"), (600, "ფ"), (500, "უ"), (400, "ჳ"), (300, "ტ"), (200, "ს"), (100, "რ"),
         (90, "ჟ"), (80, "პ"), (70, "ო"), (60, "ჲ"), (50, "ნ"), (40, "მ"), (30, "ლ"), (20, "კ"), (10, "ი"), (9, "თ"), (8, "ჱ"), (7, "ზ"), (6, "ვ"), (5, "ე"), (4, "დ"), (3, "გ"), (2, "ბ"), (1, "ა")]
    s = ""
    for v, c in M:
        while n >= v:
            s += c; n -= v
    return _shift(s, 0x10A0) if a.get("asomtavruli") else s


def t_syllables(a):
    V = "აეიოუ"
    def split(w):
        parts, cur, i = [], "", 0
        while i < len(w):
            cur += w[i]
            if w[i] in V:
                j = i + 1
                while j < len(w) and w[j] not in V:
                    j += 1
                cons = j - i - 1
                if j >= len(w):
                    cur += w[i + 1:]; i = len(w)
                elif cons > 1:
                    cur += w[i + 1:j - 1]; i = j - 2
                parts.append(cur); cur = ""
            i += 1
        if cur:
            if parts:
                parts[-1] += cur
            else:
                parts.append(cur)
        return "-".join(parts)
    return re.sub(r"[ა-ჰ]+", lambda m: split(m.group()), a.get("text", ""))


MONTHS = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"]
WDAYS = ["ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი", "კვირა"]


def _date(s):
    return dt.date.fromisoformat(s) if s else dt.date.today()


def t_ka_date(a):
    d = _date(a.get("date"))
    return {"official": f"{d.year} წლის {d.day} {MONTHS[d.month - 1]}", "with_weekday": f"{d.year} წლის {d.day} {MONTHS[d.month - 1]}, {WDAYS[d.weekday()]}",
            "in_words": f"{ka_words(d.year).rstrip('ი')} წლის {ka_words(d.day)} {MONTHS[d.month - 1]}", "short": d.strftime("%d.%m.%Y")}


def t_percent(a):
    A, B = _num(a.get("a")), _num(a.get("b"))
    return {"b_pct_of_a": A * B / 100, "b_is_pct_of_a": B / A * 100 if A else None, "change_a_to_b_pct": (B - A) / A * 100 if A else None,
            "a_minus_b_pct": A * (1 - B / 100), "a_plus_b_pct": A * (1 + B / 100), "number_whose_b_pct_is_a": A * 100 / B if B else None}


def t_fraction(a):
    from fractions import Fraction as F
    x, y = F(a.get("a", "1/2")), F(a.get("b", "1/3"))
    r = {"+": x + y, "-": x - y, "−": x - y, "*": x * y, "×": x * y, "/": x / y, "÷": x / y}[a.get("op", "+")]
    return {"result": str(r), "decimal": float(r)}


def t_average(a):
    xs = [float(v.replace(",", ".")) for v in re.findall(r"-?\d+(?:[.,]\d+)?", str(a.get("numbers", "")))]
    if not xs:
        raise ValueError("no numbers")
    r = {"count": len(xs), "sum": sum(xs), "mean": statistics.fmean(xs), "median": statistics.median(xs), "min": min(xs), "max": max(xs)}
    if len(xs) > 1:
        r.update(stdev_sample=statistics.stdev(xs), stdev_population=statistics.pstdev(xs))
    modes = statistics.multimode(xs)
    r["mode"] = modes if len(modes) < len(xs) else None
    return r


def t_prime(a):
    n = int(_num(a.get("a", 2)))
    f, m, p = [], n, 2
    while p * p <= m:
        while m % p == 0:
            f.append(p); m //= p
        p += 1
    if m > 1:
        f.append(m)
    r = {"is_prime": len(f) == 1 and n > 1, "factors": f}
    if a.get("b"):
        b = int(_num(a["b"]))
        r.update(gcd=math.gcd(n, b), lcm=n * b // math.gcd(n, b))
    return r


def t_roman(a):
    s = str(a.get("value", "")).strip().upper()
    M = [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]
    if s.isdigit():
        n, r = int(s), ""
        for v, c in M:
            while n >= v:
                r += c; n -= v
        return r
    V = dict(M=1000, D=500, C=100, L=50, X=10, V=5, I=1)
    return sum(-V[c] if i + 1 < len(s) and V[c] < V[s[i + 1]] else V[c] for i, c in enumerate(s))


def t_base(a):
    v = int(str(a.get("value", "0")).strip().lower().replace("0x", "").replace("0b", ""), int(a.get("from", 10)))
    to = int(a.get("to", 16))
    dg = "0123456789abcdefghijklmnopqrstuvwxyz"
    def conv(n, b):
        if n == 0:
            return "0"
        s, neg = "", n < 0
        n = abs(n)
        while n:
            n, r = divmod(n, b); s = dg[r] + s
        return ("-" if neg else "") + s.upper()
    return {f"base{to}": conv(v, to), "bin": bin(v)[2:], "oct": oct(v)[2:], "dec": str(v), "hex": hex(v)[2:].upper()}


def t_equation(a):
    A, B, C = _num(a.get("a", 1)), _num(a.get("b", 0)), _num(a.get("c", 0))
    if A == 0:
        return {"x": -C / B}
    D = B * B - 4 * A * C
    if D >= 0:
        return {"D": D, "x1": (-B + math.sqrt(D)) / (2 * A), "x2": (-B - math.sqrt(D)) / (2 * A)}
    re_, im = -B / (2 * A), math.sqrt(-D) / (2 * A)
    return {"D": D, "x1": f"{re_:.6g} + {abs(im):.6g}i", "x2": f"{re_:.6g} - {abs(im):.6g}i"}


def t_vat(a):
    x, r = _num(a.get("amount")), _num(a.get("rate", 18))
    net = x if a.get("mode", "add") == "add" else x / (1 + r / 100)
    return {"net": round(net, 2), "vat": round(net * r / 100, 2), "gross": round(net * (1 + r / 100), 2), "rate_pct": r}


def t_salary(a):
    x, given, pen = _num(a.get("amount")), a.get("given", "gross"), a.get("pension", True)
    k = (0.98 if pen else 1) * 0.8
    g = x if given == "gross" else x / k
    p = g * 0.02 if pen else 0
    tax = (g - p) * 0.2
    return {"gross": round(g, 2), "pension_2pct": round(p, 2), "income_tax_20pct": round(tax, 2), "net": round(g - p - tax, 2), "employer_2pct": round(p, 2), "employer_total_cost": round(g + p, 2)}


def t_loan(a):
    P, r, n = _num(a.get("amount")), _num(a.get("rate")), int(_num(a.get("months")))
    typ = a.get("type", "annuity")
    i = r / 1200
    pay = (P * i / (1 - (1 + i) ** -n)) if i else P / n
    bal, tot, rows = P, 0.0, []
    for k in range(1, n + 1):
        it = bal * i
        pr = pay - it if typ == "annuity" else P / n
        bal -= pr; tot += pr + it
        rows.append([k, round(pr + it, 2), round(pr, 2), round(it, 2), round(max(bal, 0), 2)])
    return {"monthly_payment": round(pay, 2) if typ == "annuity" else f"{rows[0][1]} -> {rows[-1][1]}", "total_paid": round(tot, 2), "total_interest": round(tot - P, 2),
            "schedule_head": ["#", "payment", "principal", "interest", "balance"], "schedule_first_12": rows[:12]}


def t_deposit(a):
    P, r, n = _num(a.get("amount")), _num(a.get("rate")), int(_num(a.get("months")))
    add, comp, tax = _num(a.get("monthly_topup", 0)), a.get("compound", True), a.get("tax", True)
    bal, inter, acc = P, 0.0, 0.0
    for _ in range(n):
        it = bal * r / 1200 * (0.95 if tax else 1)
        inter += it
        if comp:
            bal += it
        else:
            acc += it
        bal += add
    return {"final": round(bal + acc, 2), "net_interest": round(inter, 2), "contributions": round(P + add * n, 2), "tax_note": "5% tax on interest in Georgia" if tax else "no tax"}


def t_compound(a):
    P, m, r, y = _num(a.get("initial")), _num(a.get("monthly", 0)), _num(a.get("rate")), int(_num(a.get("years")))
    b, inv, rows = P, P, []
    for k in range(1, y + 1):
        for _ in range(12):
            b = b * (1 + r / 1200) + m; inv += m
        rows.append([k, round(inv), round(b), round(b - inv)])
    return {"final": round(b, 2), "invested": round(inv, 2), "growth": round(b - inv, 2), "yearly": rows}


def t_margin(a):
    c, p = _num(a.get("cost")), _num(a.get("price"))
    pr = p - c
    return {"profit": round(pr, 2), "margin_pct": round(pr / p * 100, 2), "markup_pct": round(pr / c * 100, 2)}


def t_break_even(a):
    fc, p, vc = _num(a.get("fixed")), _num(a.get("price")), _num(a.get("variable"))
    u = fc / (p - vc)
    return {"units": math.ceil(u), "revenue": round(math.ceil(u) * p, 2), "contribution_margin_pct": round((p - vc) / p * 100, 2)}


def t_roi(a):
    s, im, cl, cv, rev = (_num(a.get(k, 0)) for k in ["spend", "impressions", "clicks", "conversions", "revenue"])
    d = lambda x, y: round(x / y, 4) if y else None
    return {"CPM": d(s * 1000, im), "CPC": d(s, cl), "CTR_pct": d(cl * 100, im), "conversion_pct": d(cv * 100, cl), "CPA": d(s, cv), "ROAS": d(rev, s), "ROI_pct": d((rev - s) * 100, s)}


def t_discount(a):
    p, d1, d2 = _num(a.get("price")), _num(a.get("discount")), _num(a.get("extra", 0))
    f = p * (1 - d1 / 100) * (1 - d2 / 100)
    return {"final": round(f, 2), "saved": round(p - f, 2), "total_discount_pct": round((1 - f / p) * 100, 2)}


BANKS = {"NB": "ეროვნული ბანკი", "BG": "საქართველოს ბანკი", "TB": "თიბისი ბანკი", "LB": "ლიბერთი ბანკი", "BS": "ბაზისბანკი", "CD": "კრედო ბანკი", "PC": "პროკრედიტ ბანკი", "VT": "VTB ბანკი", "HB": "ჰალიკ ბანკი", "TR": "ტერაბანკი", "IS": "ისბანკი", "ZB": "ზირაათ ბანკი", "PB": "პაშა ბანკი"}


def t_iban(a):
    s = re.sub(r"\s+", "", str(a.get("iban", ""))).upper()
    if not re.match(r"^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$", s):
        return {"valid": False, "reason": "bad format"}
    n = int("".join(str(int(c, 36)) for c in s[4:] + s[:4]))
    return {"valid": n % 97 == 1, "country": s[:2], "bank": BANKS.get(s[4:6], s[4:6]) if s.startswith("GE") else None, "formatted": " ".join(s[i:i + 4] for i in range(0, len(s), 4))}


def t_tax_ge(a):
    x = _num(a.get("amount"))
    r = {"small_business": 1, "small_business_above_limit": 3, "dividend": 5, "entrepreneur_profit": 20, "rental": 5}[a.get("type", "small_business")]
    return {"tax": round(x * r / 100, 2), "after_tax": round(x * (1 - r / 100), 2), "rate_pct": r, "note": "verify on rs.ge"}


def t_inflation(a):
    x, i, y = _num(a.get("amount")), _num(a.get("rate")), _num(a.get("years"))
    return {"future_cost": round(x * (1 + i / 100) ** y, 2), "real_value_today_money": round(x / (1 + i / 100) ** y, 2), "cumulative_pct": round(((1 + i / 100) ** y - 1) * 100, 2)}


def t_bmi(a):
    w, h = _num(a.get("weight_kg")), _num(a.get("height_cm")) / 100
    b = w / h / h
    return {"bmi": round(b, 1), "category": "underweight" if b < 18.5 else "normal" if b < 25 else "overweight" if b < 30 else "obesity", "healthy_weight_kg": [round(18.5 * h * h, 1), round(24.9 * h * h, 1)], "note": "not medical advice"}


def t_calories(a):
    w, h, age = _num(a.get("weight_kg")), _num(a.get("height_cm")), _num(a.get("age"))
    bmr = 10 * w + 6.25 * h - 5 * age + (5 if a.get("sex", "f") == "m" else -161)
    t = bmr * _num(a.get("activity", 1.375))
    return {"bmr": round(bmr), "maintenance": round(t), "lose_0_5kg_week": round(t - 500), "gain_0_5kg_week": round(t + 500), "protein_g": round(w * 1.6)}


def t_age(a):
    b, t = _date(a.get("birth")), _date(a.get("as_of"))
    y = t.year - b.year - ((t.month, t.day) < (b.month, b.day))
    m = (t.month - b.month - (t.day < b.day)) % 12
    nb = dt.date(t.year, b.month, min(b.day, 28 if b.month == 2 else b.day))
    if nb < t:
        nb = nb.replace(year=t.year + 1)
    return {"years": y, "months": m, "days_lived": (t - b).days, "days_to_birthday": (nb - t).days}


def t_date_diff(a):
    A, B = _date(a.get("start")), _date(a.get("end"))
    days = (B - A).days + (1 if a.get("include_end") else 0)
    hol = {d for y in range(min(A.year, B.year), max(A.year, B.year) + 1) for d, _ in ge_holidays(y)}
    lo, hi = min(A, B), max(A, B)
    wd, d = 0, lo
    while d < hi or (a.get("include_end") and d == hi):
        if d.weekday() < 5 and d.isoformat() not in hol:
            wd += 1
        d += dt.timedelta(days=1)
    return {"days": days, "weeks": round(days / 7, 2), "months_avg": round(days / 30.4375, 2), "years": round(days / 365.2425, 3), "working_days_georgia": wd if days >= 0 else -wd}


def t_date_add(a):
    d, n, u = _date(a.get("date")), int(_num(a.get("amount"))), a.get("unit", "d")
    if u == "d":
        d += dt.timedelta(days=n)
    elif u == "w":
        d += dt.timedelta(weeks=n)
    elif u in ("m", "y"):
        mm = d.month - 1 + (n if u == "m" else 12 * n)
        y, mo = d.year + mm // 12, mm % 12 + 1
        d = d.replace(year=y, month=mo, day=min(d.day, calendar.monthrange(y, mo)[1]))
    elif u == "wd":
        hol = {x for y in (d.year, d.year + 1) for x, _ in ge_holidays(y)}
        k, s = abs(n), 1 if n >= 0 else -1
        while k:
            d += dt.timedelta(days=s)
            if d.weekday() < 5 and d.isoformat() not in hol:
                k -= 1
    return {"result": d.isoformat(), "weekday": WDAYS[d.weekday()]}


def t_holidays(a):
    y = int(_num(a.get("year", dt.date.today().year)))
    return {"year": y, "orthodox_easter": orthodox_easter(y).isoformat(), "holidays": [{"date": d, "weekday": WDAYS[dt.date.fromisoformat(d).weekday()], "name": n} for d, n in ge_holidays(y)]}


def t_easter(a):
    y = int(_num(a.get("year")))
    a_, b, c = y % 19, y // 100, y % 100
    d, e = b // 4, b % 4
    g = (8 * b + 13) // 25
    h = (19 * a_ + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a_ + 11 * h + 19 * l) // 433
    mo = (h + l - 7 * m + 90) // 25
    da = (h + l - 7 * m + 33 * mo + 19) % 32
    return {"orthodox": orthodox_easter(y).isoformat(), "western": dt.date(y, mo, da).isoformat()}


def t_unix(a):
    s = str(a.get("value", "")).strip()
    if re.fullmatch(r"-?\d+(\.\d+)?", s):
        v = float(s)
        d = dt.datetime.fromtimestamp(v / 1000 if abs(v) > 1e11 else v, dt.timezone.utc)
    else:
        d = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
        if d.tzinfo is None:
            d = d.replace(tzinfo=dt.timezone(dt.timedelta(hours=4)))
    return {"unix_s": int(d.timestamp()), "unix_ms": int(d.timestamp() * 1000), "iso_utc": d.astimezone(dt.timezone.utc).isoformat(), "tbilisi": d.astimezone(dt.timezone(dt.timedelta(hours=4))).isoformat()}


def t_week(a):
    d = _date(a.get("date"))
    return {"iso_week": d.isocalendar()[1], "day_of_year": d.timetuple().tm_yday, "quarter": (d.month - 1) // 3 + 1, "leap_year": calendar.isleap(d.year)}


UNITS = {
    "length": {"mm": 0.001, "cm": 0.01, "m": 1, "km": 1000, "in": 0.0254, "ft": 0.3048, "yd": 0.9144, "mi": 1609.344, "nmi": 1852},
    "mass": {"mg": 1e-6, "g": 0.001, "kg": 1, "t": 1000, "oz": 0.028349523125, "lb": 0.45359237, "st": 6.35029318, "ct": 0.0002},
    "area": {"mm2": 1e-6, "cm2": 1e-4, "m2": 1, "ha": 1e4, "km2": 1e6, "in2": 0.00064516, "ft2": 0.09290304, "acre": 4046.8564224, "sotka": 100},
    "volume": {"ml": 0.001, "l": 1, "m3": 1000, "cm3": 0.001, "tsp": 0.00492892, "tbsp": 0.0147868, "cup": 0.2365882365, "floz": 0.0295735, "gal": 3.785411784, "ukgal": 4.54609},
    "speed": {"m/s": 1, "km/h": 1 / 3.6, "mph": 0.44704, "kn": 0.514444, "ft/s": 0.3048, "mach": 343},
    "time": {"ms": 0.001, "s": 1, "min": 60, "h": 3600, "d": 86400, "wk": 604800, "mo": 2629746, "yr": 31556952},
    "data": {"bit": 0.125, "B": 1, "KB": 1e3, "MB": 1e6, "GB": 1e9, "TB": 1e12, "KiB": 1024, "MiB": 1048576, "GiB": 1073741824, "TiB": 1099511627776},
    "pressure": {"Pa": 1, "kPa": 1000, "bar": 1e5, "atm": 101325, "psi": 6894.757, "mmHg": 133.322, "MPa": 1e6},
    "energy": {"J": 1, "kJ": 1000, "cal": 4.184, "kcal": 4184, "Wh": 3600, "kWh": 3.6e6, "BTU": 1055.06},
    "power": {"W": 1, "kW": 1000, "MW": 1e6, "hp": 745.7, "PS": 735.49875, "BTU/h": 0.29307107},
    "angle": {"deg": math.pi / 180, "rad": 1, "grad": math.pi / 200, "turn": 2 * math.pi},
}


def t_unit(family):
    def run(a):
        v, f, to = _num(a.get("value", 1)), a.get("from"), a.get("to")
        if family == "temp":
            k = {"C": v + 273.15, "F": (v - 32) * 5 / 9 + 273.15, "K": v}[f.strip("°")]
            return {u: round(x, 6) for u, x in {"C": k - 273.15, "F": (k - 273.15) * 9 / 5 + 32, "K": k}.items()}
        if family == "fuel":
            l100 = {"L/100km": v, "km/L": 100 / v, "mpg_us": 235.214583 / v, "mpg_uk": 282.480936 / v}[f]
            return {"L/100km": round(l100, 4), "km/L": round(100 / l100, 4), "mpg_us": round(235.214583 / l100, 4), "mpg_uk": round(282.480936 / l100, 4)}
        T = UNITS[family]
        base = v * T[f]
        res = {u: float(f"{base / x:.10g}") for u, x in T.items()}
        return {"result": res.get(to), "all": res} if to else res
    return run


def t_b64(a):
    t = a.get("text", "")
    if a.get("direction") == "decode":
        s = t.strip().replace("-", "+").replace("_", "/")
        return base64.b64decode(s + "=" * (-len(s) % 4)).decode("utf-8", "replace")
    r = base64.b64encode(t.encode()).decode()
    return r.replace("+", "-").replace("/", "_").rstrip("=") if a.get("url_safe") else r


def t_url_enc(a):
    t = a.get("text", "")
    return urllib.parse.unquote_plus(t) if a.get("direction") == "decode" else urllib.parse.quote(t, safe=":/?&=#%+@" if a.get("whole_url", True) else "")


def t_url_parse(a):
    u = urllib.parse.urlsplit(a.get("url", ""))
    return {"scheme": u.scheme, "host": u.hostname, "port": u.port, "path": urllib.parse.unquote(u.path), "query": dict(urllib.parse.parse_qsl(u.query)), "fragment": u.fragment}


def t_hash(a):
    d = a.get("text", "").encode()
    return {k: hashlib.new(k.replace("-", "").lower(), d).hexdigest() for k in ["MD5", "SHA-1", "SHA-256", "SHA-384", "SHA-512"]}


def t_uuid(a):
    n = min(int(a.get("count", 5)), 1000)
    m = a.get("type", "uuid")
    A64 = "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict"
    if m == "uuid":
        return [str(_uuid.uuid4()) for _ in range(n)]
    return ["".join(A64[b & 63] for b in secrets.token_bytes(21 if m == "nano" else 8)) for _ in range(n)]


def t_jwt(a):
    h, p, *_ = a.get("token", "").strip().split(".")
    dec = lambda s: json.loads(base64.urlsafe_b64decode(s + "=" * (-len(s) % 4)))
    P = dec(p)
    out = {"header": dec(h), "payload": P}
    for k in ("iat", "exp", "nbf"):
        if k in P:
            out[k + "_iso"] = dt.datetime.fromtimestamp(P[k], dt.timezone.utc).isoformat()
    if "exp" in P:
        out["expired"] = P["exp"] < dt.datetime.now().timestamp()
    out["note"] = "signature not verified"
    return out


def t_regex(a):
    flags = (re.I if "i" in a.get("flags", "") else 0) | (re.M if "m" in a.get("flags", "") else 0) | (re.S if "s" in a.get("flags", "") else 0)
    ms = list(re.finditer(a.get("pattern", ""), a.get("text", ""), flags))
    return {"count": len(ms), "matches": [{"match": m.group(), "index": m.start(), "groups": list(m.groups())} for m in ms[:200]]}


def t_subnet(a):
    n = ipaddress.ip_network(a.get("cidr", "192.168.1.0/24"), strict=False)
    hosts = n.num_addresses - 2 if n.prefixlen < 31 else n.num_addresses
    return {"network": str(n), "netmask": str(n.netmask), "wildcard": str(n.hostmask), "broadcast": str(n.broadcast_address),
            "first_host": str(n.network_address + (1 if n.prefixlen < 31 else 0)), "last_host": str(n.broadcast_address - (1 if n.prefixlen < 31 else 0)), "hosts": hosts, "private": n.is_private}


WORDS_KA = "მზე მთვარე ვარსკვლავი ზღვა მდინარე ტყე მთა ქვა ქარი ღრუბელი წვიმა თოვლი ყვავილი ვაშლი ატამი ყურძენი ღვინო პური ყველი თაფლი სახლი კარი ფანჯარა სკამი მაგიდა წიგნი კალამი ქაღალდი ფერი მწვანე ლურჯი წითელი ყვითელი თეთრი შავი ლომი ირემი არწივი თევზი კატა ძაღლი ცხენი ფრინველი გზა ხიდი ქალაქი სოფელი ბაღი ველი ცეცხლი წყალი მიწა ჰაერი დილა საღამო ღამე დღე ზამთარი ზაფხული გაზაფხული შემოდგომა სიმღერა ცეკვა ფიქრი სიზმარი იმედი გული სიყვარული მეგობარი ოჯახი ბავშვი მოხუცი ოსტატი რაინდი მეფე დედოფალი ფარი ხმალი ციხე კოშკი ნავი გემი მატარებელი ველოსიპედი ბურთი სათამაშო საათი ზარი ლამპა სანთელი".split()


def t_password(a):
    L, n = int(a.get("length", 20)), min(int(a.get("count", 5)), 100)
    pool = ("abcdefghijklmnopqrstuvwxyz" if a.get("lower", True) else "") + ("ABCDEFGHIJKLMNOPQRSTUVWXYZ" if a.get("upper", True) else "") + ("0123456789" if a.get("digits", True) else "") + ("!@#$%^&*()-_=+[]{};:,.?/" if a.get("symbols", True) else "")
    if a.get("no_lookalikes", True):
        pool = re.sub(r"[O0Il1|]", "", pool)
    return {"passwords": ["".join(secrets.choice(pool) for _ in range(L)) for _ in range(n)], "entropy_bits": round(L * math.log2(len(pool)))}


def t_passphrase(a):
    w, lang, sep = int(a.get("words", 4)), a.get("lang", "kalat"), a.get("separator", "-")
    def one():
        ws = [secrets.choice(WORDS_KA) for _ in range(w)]
        if lang == "kalat":
            ws = [ka_to_lat(x, False) for x in ws]
        if a.get("digit", True):
            ws.append(str(secrets.randbelow(100)))
        return sep.join(ws)
    return {"passphrases": [one() for _ in range(5)], "entropy_bits": round(w * math.log2(len(WORDS_KA)) + (math.log2(100) if a.get("digit", True) else 0))}


def t_pw_strength(a):
    t = a.get("password", "")
    pool = sum(n for rx, n in [(r"[a-z]", 26), (r"[A-Z]", 26), (r"\d", 10), (r"[^a-zA-Z0-9ა-ჰ]", 33), (r"[ა-ჰ]", 33)] if re.search(rx, t))
    iss = []
    if len(t) < 12: iss.append("shorter than 12")
    if any(c in t.lower() for c in ["123456", "password", "qwerty", "gamarjoba", "tbilisi", "georgia", "sakartvelo", "admin"]): iss.append("contains a common word/password")
    if re.search(r"(.)\1{2,}", t): iss.append("repeated characters")
    if re.search(r"(012|123|234|345|456|567|678|789|abc|qwe|asd|zxc)", t, re.I): iss.append("sequence or keyboard run")
    if re.search(r"(19|20)\d{2}", t): iss.append("contains a year")
    bits = max(0, len(t) * math.log2(pool or 1) - 8 * len(iss))
    return {"entropy_bits": round(bits), "level": "weak" if bits < 35 else "fair" if bits < 60 else "good" if bits < 80 else "very strong", "issues": iss}


def t_pii(a):
    t, m, cnt = a.get("text", ""), a.get("mode", "tag"), [0]
    rules = [("IBAN", r"\b[A-Z]{2}\d{2}[A-Z0-9]{2}\d{14,30}\b"), ("CARD", r"\b(?:\d[ -]?){13,19}\b"), ("EMAIL", r"[\w.+-]+@[\w-]+\.[\w.-]+"), ("PERSONAL_ID", r"\b\d{11}\b"), ("PHONE", r"(?:\+?995[\s-]?)?\b5\d{2}[\s-]?\d{2}[\s-]?\d{2}[\s-]?\d{2}\b")]
    def rep(name):
        def f(mo):
            cnt[0] += 1
            x = mo.group()
            return f"[{name}]" if m == "tag" else "*" * min(len(x), 12) if m == "star" else "•••• " + re.sub(r"\D", "", x)[-4:]
        return f
    for name, rx in rules:
        t = re.sub(rx, rep(name), t)
    return {"text": t, "masked": cnt[0]}


def t_token(a):
    b = secrets.token_bytes(int(a.get("bytes", 32)))
    f = a.get("format", "hex")
    return b.hex() if f == "hex" else base64.b64encode(b).decode() if f == "base64" else base64.urlsafe_b64encode(b).decode().rstrip("=")


def t_hmac(a):
    alg = a.get("algorithm", "SHA-256").replace("-", "").lower()
    d = _hmac.new(a.get("key", "").encode(), a.get("message", "").encode(), alg).digest()
    return {"hex": d.hex(), "base64": base64.b64encode(d).decode()}


def t_json_format(a):
    o = json.loads(a.get("json", ""))
    m = a.get("mode", "2")
    return json.dumps(o, ensure_ascii=False, sort_keys=bool(a.get("sort_keys")), separators=(",", ":") if m == "min" else None, indent=None if m == "min" else "\t" if m == "tab" else int(m))


def _csv_rows(s, sep=None):
    import csv, io
    if not sep:
        first = s.splitlines()[0] if s else ""
        sep = max([",", ";", "\t", "|"], key=first.count)
    return list(csv.reader(io.StringIO(s), delimiter=sep))


def _typed(v):
    if re.fullmatch(r"-?\d+", v) and not re.match(r"^-?0\d", v):
        return int(v)
    if re.fullmatch(r"-?\d+\.\d+", v):
        return float(v)
    return {"true": True, "false": False, "null": None}.get(v, v)


def t_json_csv(a):
    import csv, io
    if a.get("direction", "csv2json") == "csv2json":
        r = _csv_rows(a.get("data", "").strip(), a.get("separator"))
        return json.dumps([{k: _typed(x[i] if i < len(x) else "") for i, k in enumerate(r[0])} for x in r[1:]], ensure_ascii=False, indent=2)
    arr = json.loads(a.get("data", "[]"))
    arr = arr if isinstance(arr, list) else [arr]
    def flat(o, p=""):
        out = {}
        for k, v in (o or {}).items():
            kk = f"{p}.{k}" if p else k
            out.update(flat(v, kk) if isinstance(v, dict) else {kk: json.dumps(v, ensure_ascii=False) if isinstance(v, list) else v})
        return out
    rows = [flat(x) for x in arr]
    head = list(dict.fromkeys(k for r in rows for k in r))
    buf = io.StringIO()
    w = csv.writer(buf, delimiter=a.get("separator") or ",", lineterminator="\n")
    w.writerow(head)
    for r in rows:
        w.writerow(["" if r.get(k) is None else r.get(k) for k in head])
    return buf.getvalue()


def t_csv_sql(a):
    r = _csv_rows(a.get("csv", "").strip())
    tb = a.get("table", "data")
    h = [re.sub(r"\W+", "_", x.strip()) or "col" for x in r[0]]
    body = r[1:]
    ty = ["INTEGER" if all(re.fullmatch(r"-?\d+", x[i] or "0") for x in body) else "REAL" if all(re.fullmatch(r"-?\d+(\.\d+)?", x[i] or "0") for x in body) else "TEXT" for i in range(len(h))]
    q = lambda v, t: "'" + v.replace("'", "''") + "'" if t == "TEXT" else (v or "NULL")
    return f"CREATE TABLE {tb} (\n" + ",\n".join(f"  {c} {t}" for c, t in zip(h, ty)) + "\n);\n\n" + "\n".join(f"INSERT INTO {tb} ({', '.join(h)}) VALUES ({', '.join(q(x[i] if i < len(x) else '', ty[i]) for i in range(len(h)))});" for x in body)


def _rgb(s):
    s = s.strip()
    m = re.fullmatch(r"#?([\da-fA-F]{3}|[\da-fA-F]{6})", s)
    if m:
        h = m.group(1)
        h = "".join(c * 2 for c in h) if len(h) == 3 else h
        return [int(h[i:i + 2], 16) for i in (0, 2, 4)]
    m = re.search(r"(\d+)[\s,]+(\d+)[\s,]+(\d+)", s)
    if m:
        return [int(x) for x in m.groups()]
    raise ValueError("colour: use #hex or rgb()")


def _lum(c):
    v = [(x / 255) / 12.92 if x / 255 <= 0.03928 else ((x / 255 + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]


def _contrast(a, b):
    x, y = _lum(a), _lum(b)
    return (max(x, y) + 0.05) / (min(x, y) + 0.05)


def t_color(a):
    import colorsys
    r, g, b = _rgb(a.get("color", "#c8ff5a"))
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    hv, sv, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    k = 1 - max(r, g, b) / 255
    cmyk = [round((1 - x / 255 - k) / (1 - k) * 100) if k < 1 else 0 for x in (r, g, b)] + [round(k * 100)]
    return {"hex": "#%02X%02X%02X" % (r, g, b), "rgb": f"rgb({r}, {g}, {b})", "hsl": f"hsl({round(h * 360)}, {round(s * 100)}%, {round(l * 100)}%)", "hsv": f"hsv({round(hv * 360)}, {round(sv * 100)}%, {round(vv * 100)}%)",
            "cmyk": "cmyk(%d%%, %d%%, %d%%, %d%%)" % tuple(cmyk), "contrast_on_white": round(_contrast([r, g, b], [255, 255, 255]), 2), "contrast_on_black": round(_contrast([r, g, b], [0, 0, 0]), 2)}


def t_contrast(a):
    c = _contrast(_rgb(a.get("fg", "#ffffff")), _rgb(a.get("bg", "#000000")))
    return {"ratio": round(c, 2), "AA_normal": c >= 4.5, "AA_large": c >= 3, "AAA_normal": c >= 7, "AAA_large": c >= 4.5}


def t_palette(a):
    import colorsys
    r, g, b = _rgb(a.get("color", "#c8ff5a"))
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    def H(dh, dl=0):
        rr, gg, bb = colorsys.hls_to_rgb(((h * 360 + dh) % 360) / 360, min(1, max(0, l + dl / 100)), s)
        return "#%02x%02x%02x" % (round(rr * 255), round(gg * 255), round(bb * 255))
    return {"complementary": [H(0), H(180), H(0, -20), H(180, 20)], "analogous": [H(d) for d in (-30, -15, 0, 15, 30)], "triadic": [H(0), H(120), H(240)], "tetradic": [H(0), H(90), H(180), H(270)],
            "monochrome": [H(0, d) for d in (-30, -15, 0, 15, 30)], "tints_100_1000": [H(0, (i - 5) * 9) for i in range(10)]}


def t_utm(a):
    u = urllib.parse.urlsplit(a.get("url", ""))
    q = dict(urllib.parse.parse_qsl(u.query))
    for k in ("source", "medium", "campaign", "content", "term"):
        if a.get(k):
            q["utm_" + k] = re.sub(r"\s+", "_", a[k].strip())
    return urllib.parse.urlunsplit(u._replace(query=urllib.parse.urlencode(q)))


def t_chat_link(a):
    n = re.sub(r"\D", "", a.get("phone", ""))
    n = "995" + n if n.startswith("5") and len(n) == 9 else n
    t = a.get("message", "")
    return {"whatsapp": f"https://wa.me/{n}" + (f"?text={urllib.parse.quote(t)}" if t else ""), "viber": f"viber://chat?number=%2B{n}", "telegram": f"https://t.me/+{n}", "call": f"tel:+{n}"}


def t_post_limits(a):
    n = len(a.get("text", ""))
    L = {"X": 280, "Threads": 500, "Instagram caption": 2200, "TikTok caption": 4000, "LinkedIn": 3000, "Facebook": 63206, "YouTube title": 100, "YouTube description": 5000, "Pinterest": 500, "SMS unicode": 70}
    return {"characters": n, "hashtags": len(re.findall(r"#\w+", a.get("text", ""))), "fits": {k: n <= v for k, v in L.items()}, "limits": L}


def t_ean(a):
    d = re.sub(r"\D", "", str(a.get("code", "")))
    body = d[:-1] if len(d) in (8, 13, 14) else d
    s = sum(int(x) * (3 if i % 2 == 0 else 1) for i, x in enumerate(reversed(body)))
    c = (10 - s % 10) % 10
    r = {"check_digit": c, "full_code": body + str(c), "prefix_486_is_georgia": body.startswith("486")}
    if len(d) in (8, 13, 14):
        r["entered_valid"] = int(d[-1]) == c
    return r


def t_mock(a):
    import csv, io, random
    R = random.SystemRandom()
    FN = ["ანა", "ნინო", "მარიამი", "თამარი", "ელენე", "ნათია", "სალომე", "გიორგი", "დავითი", "ლუკა", "ნიკა", "ლევანი", "ირაკლი", "საბა"]
    LN = ["ბერიძე", "კაპანაძე", "გელაშვილი", "მაისურაძე", "ლომიძე", "ჯავახიშვილი", "ხარაიშვილი", "წიკლაური", "ნოზაძე", "დოლიძე"]
    CT = ["თბილისი", "ქუთაისი", "ბათუმი", "რუსთავი", "ზუგდიდი", "გორი", "ფოთი", "თელავი"]
    cols = [c.strip() for c in a.get("columns", "id,name,email,phone,city,birth,amount,active").split(",") if c.strip()]
    rows = []
    for i in range(min(int(a.get("rows", 10)), 5000)):
        fn, ln = R.choice(FN), R.choice(LN)
        v = {"id": i + 1, "name": f"{fn} {ln}", "first_name": fn, "last_name": ln, "email": f"{ka_to_lat(fn, False)}.{ka_to_lat(ln, False)}{R.randrange(100)}@example.ge",
             "phone": f"+995 5{R.randrange(10)}{R.randrange(10)} {R.randrange(100):02d} {R.randrange(100):02d} {R.randrange(100):02d}", "city": R.choice(CT),
             "birth": dt.date(1960 + R.randrange(45), 1 + R.randrange(12), 1 + R.randrange(28)).isoformat(), "amount": round(R.random() * 1000, 2), "active": R.random() < 0.5, "uuid": str(_uuid.uuid4())}
        rows.append({c: v.get(c, "") for c in cols})
    f = a.get("format", "JSON")
    if f == "JSON":
        return json.dumps(rows, ensure_ascii=False, indent=2)
    if f == "CSV":
        buf = io.StringIO(); w = csv.DictWriter(buf, cols, lineterminator="\n"); w.writeheader(); w.writerows(rows); return buf.getvalue()
    q = lambda x: str(x).lower() if isinstance(x, bool) else str(x) if isinstance(x, (int, float)) else "'" + str(x).replace("'", "''") + "'"
    return "\n".join(f"INSERT INTO people ({', '.join(cols)}) VALUES ({', '.join(q(r[c]) for c in cols)});" for r in rows)


def t_char_info(a):
    return [{"char": c, "code_point": "U+%04X" % ord(c), "html": f"&#{ord(c)};", "utf8": c.encode().hex(" "), "name": unicodedata.name(c, "?")} for c in a.get("text", "")[:500]]


RUNNERS = {
    "word-count": t_word_count, "case-convert": t_case, "dedupe-lines": t_dedupe, "sort-lines": t_sort, "find-replace": t_find_replace,
    "reverse-text": lambda a: a.get("text", "")[::-1] if a.get("mode", "c") == "c" else "\n".join(" ".join(l.split()[::-1]) for l in a.get("text", "").splitlines()) if a.get("mode") == "w" else "\n".join(a.get("text", "").splitlines()[::-1]),
    "whitespace": lambda a: re.sub(r"\n{2,}", "\n", "\n".join(re.sub(r" {2,}", " ", l.replace("\t", " ")).strip() for l in re.sub(r"[\u200b-\u200f\u2060\ufeff\u00ad]", "", a.get("text", "")).splitlines())).strip(),
    "slugify": t_slug, "extract": t_extract, "word-freq": t_word_freq, "text-diff": t_diff, "strip-html": t_strip_html, "html-entities": t_entities,
    "morse": t_morse, "nato": t_nato, "rot13": t_rot, "char-info": t_char_info,
    "lat-to-ka": lambda a: kb_to_ka(a.get("text", "")), "ka-to-lat": lambda a: ka_to_kb(a.get("text", "")) if a.get("system") == "kb" else ka_to_lat(a.get("text", ""), a.get("system") == "sci"),
    "ka-to-kb": lambda a: ka_to_kb(a.get("text", "")), "acadnusx": lambda a: kb_to_ka(a.get("text", "")),
    "num-words-ka": t_num_words, "mtavruli": lambda a: _unshift(a.get("text", "")) if a.get("direction") == "down" else _shift(a.get("text", ""), 0x1C90),
    "old-scripts": lambda a: {"aso": lambda t: _shift(t, 0x10A0), "nus": lambda t: _shift(t, 0x2D00), "back": _unshift}[a.get("script", "aso")](a.get("text", "")),
    "ka-numerals": t_ka_numerals, "ka-syllables": t_syllables, "ka-date-words": t_ka_date,
    "calculator": lambda a: [{"expression": e, "result": calc(e)} for e in a.get("expressions", "").splitlines() if e.strip()],
    "percent": t_percent, "fraction": t_fraction, "average": t_average, "prime": t_prime, "roman": t_roman, "base-convert": t_base, "equation": t_equation,
    "vat": t_vat, "salary": t_salary, "loan": t_loan, "deposit": t_deposit, "compound": t_compound, "profit-margin": t_margin, "break-even": t_break_even, "roi": t_roi,
    "discount": t_discount, "iban": t_iban, "tax-ge": t_tax_ge, "inflation": t_inflation,
    "bmi": t_bmi, "calories": t_calories, "age-calc": t_age,
    "date-diff": t_date_diff, "date-add": t_date_add, "ge-holidays": t_holidays, "easter": t_easter, "unix-time": t_unix, "week-number": t_week,
    **{f"unit-{k}": t_unit(k) for k in list(UNITS) + ["temp", "fuel"]},
    "base64": t_b64, "url-encode": t_url_enc, "url-parse": t_url_parse, "hash": t_hash, "uuid": t_uuid, "jwt": t_jwt, "regex": t_regex, "subnet": t_subnet,
    "password": t_password, "passphrase": t_passphrase, "password-strength": t_pw_strength, "pii-mask": t_pii, "random-token": t_token, "hmac": t_hmac,
    "json-format": t_json_format, "json-csv": t_json_csv, "csv-sql": t_csv_sql, "mock-data": t_mock,
    "color-code": t_color, "contrast": t_contrast, "palette": t_palette, "utm": t_utm, "whatsapp-link": t_chat_link, "post-limits": t_post_limits, "ean-check": t_ean,
}

# Argument names for the MCP runner (the site uses short field keys; these are the documented MCP names).
ARGS = {
    "word-count": "text", "case-convert": "text, mode(upper|lower|title|sentence|camel|pascal|snake|kebab|const)", "dedupe-lines": "text, ignore_case, trim, drop_empty",
    "sort-lines": "text, mode(az|za|num|len|rev|rnd)", "find-replace": "text, find, replace, regex, ignore_case", "reverse-text": "text, mode(c|w|l)", "whitespace": "text",
    "slugify": "text, separator", "extract": "text, what(email|url|phone|tag|at|num), unique", "word-freq": "text, min_length, top", "text-diff": "a, b", "strip-html": "text",
    "html-entities": "text, direction(encode|decode)", "morse": "text, direction(encode|decode)", "nato": "text", "rot13": "text, shift", "char-info": "text",
    "lat-to-ka": "text", "ka-to-lat": "text, system(nat|sci|kb)", "ka-to-kb": "text", "acadnusx": "text", "num-words-ka": "number, form(num|gel|usd|eur|ord)",
    "mtavruli": "text, direction(up|down)", "old-scripts": "text, script(aso|nus|back)", "ka-numerals": "number, asomtavruli", "ka-syllables": "text", "ka-date-words": "date(YYYY-MM-DD)",
    "calculator": "expressions (one per line)", "percent": "a, b", "fraction": "a, op(+|-|*|/), b", "average": "numbers", "prime": "a, b", "roman": "value", "base-convert": "value, from, to",
    "equation": "a, b, c", "vat": "amount, mode(add|extract), rate", "salary": "amount, given(gross|net), pension", "loan": "amount, rate, months, type(annuity|diff)",
    "deposit": "amount, rate, months, monthly_topup, compound, tax", "compound": "initial, monthly, rate, years", "profit-margin": "cost, price", "break-even": "fixed, price, variable",
    "roi": "spend, impressions, clicks, conversions, revenue", "discount": "price, discount, extra", "iban": "iban", "tax-ge": "amount, type(small_business|small_business_above_limit|dividend|entrepreneur_profit|rental)",
    "inflation": "amount, rate, years", "bmi": "weight_kg, height_cm", "calories": "sex(f|m), age, weight_kg, height_cm, activity", "age-calc": "birth, as_of",
    "date-diff": "start, end, include_end", "date-add": "date, amount, unit(d|wd|w|m|y)", "ge-holidays": "year", "easter": "year", "unix-time": "value", "week-number": "date",
    "base64": "text, direction(encode|decode), url_safe", "url-encode": "text, direction(encode|decode), whole_url", "url-parse": "url", "hash": "text", "uuid": "type(uuid|nano|short), count",
    "jwt": "token", "regex": "pattern, flags, text", "subnet": "cidr", "password": "length, count, lower, upper, digits, symbols, no_lookalikes", "passphrase": "words, lang(kalat|ka), separator, digit",
    "password-strength": "password", "pii-mask": "text, mode(tag|star|part)", "random-token": "bytes, format(hex|base64|base64url)", "hmac": "message, key, algorithm",
    "json-format": "json, mode(2|4|tab|min), sort_keys", "json-csv": "data, direction(csv2json|json2csv), separator", "csv-sql": "csv, table", "mock-data": "rows, format(JSON|CSV|SQL), columns",
    "color-code": "color", "contrast": "fg, bg", "palette": "color", "utm": "url, source, medium, campaign, content, term", "whatsapp-link": "phone, message", "post-limits": "text", "ean-check": "code",
}
for k in list(UNITS) + ["temp", "fuel"]:
    ARGS[f"unit-{k}"] = "value, from, to (units: " + (", ".join(UNITS[k]) if k in UNITS else "C, F, K" if k == "temp" else "L/100km, km/L, mpg_us, mpg_uk") + ")"


_CAT = None


def catalog():
    global _CAT
    if _CAT is None:
        p = os.path.join(HERE, "toolbox_catalog.json")
        _CAT = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {"tools": [], "categories": {}}
    return _CAT


def _fold(s):
    return re.sub(r"[^a-z0-9ა-ჰ]+", " ", (ka_to_lat(s.lower(), False) + " " + s.lower()))


def site_link(tid):
    return f"{SITE_URL}?tab=tools#tool={tid}"


def list_tools(query="", category="", limit=30):
    C = catalog()
    q = _fold(query or "").split()
    qka = _fold(kb_to_ka(query or "")).split()
    # a Georgian query folds to "latin + georgian" words; match either form alone (e.g. იპოთეკა -> ipoteka)
    qlat = re.sub(r"[^a-z0-9]+", " ", ka_to_lat((query or "").lower(), False)).split()
    out = []
    for t in C["tools"]:
        if category and t["cat"] != category:
            continue
        hay = _fold(" ".join([t["id"], t["name_ka"], t["name_en"], t.get("keywords", ""), t.get("desc_en", "")]))
        if q and not (all(w in hay for w in q) or (qlat and all(w in hay for w in qlat)) or (qka and all(w in hay for w in qka))):
            continue
        name = _fold(t["name_en"] + " " + t["name_ka"])
        score = (2 if q and all(w in name for w in q) else 1)
        out.append((score, t))
    out.sort(key=lambda x: -x[0])
    res = [{"id": t["id"], "category": t["cat"], "name_ka": t["name_ka"], "name_en": t["name_en"], "what_it_does": t.get("desc_en", "")[:240],
            "runs_in_mcp": t["id"] in RUNNERS, "args": ARGS.get(t["id"]) if t["id"] in RUNNERS else None, "site": site_link(t["id"])} for _, t in out[:limit]]
    cats = {}
    for t in C["tools"]:
        cats[t["cat"]] = cats.get(t["cat"], 0) + 1
    return {"total_tools": len(C["tools"]), "runnable_in_mcp": len([t for t in C["tools"] if t["id"] in RUNNERS]), "categories": {k: {"name": C.get("categories", {}).get(k, k), "count": v} for k, v in cats.items()},
            "matches": len(out), "tools": res}


def run_tool(tid, args=None):
    args = args or {}
    C = catalog()
    meta = next((t for t in C["tools"] if t["id"] == tid), None)
    if tid not in RUNNERS:
        if not meta:
            raise KeyError(f"unknown tool '{tid}'. Use pc_tools to search.")
        return {"tool": tid, "runs_in_mcp": False, "name": meta["name_en"], "why": "this tool needs the browser (files, canvas, camera, audio or a live UI)", "open": site_link(tid)}
    res = RUNNERS[tid](args)
    return {"tool": tid, "name": meta["name_en"] if meta else tid, "result": _clean(res), "site": site_link(tid)}


def _clean(x):
    if isinstance(x, float):
        return round(x, 6) if math.isfinite(x) else None
    if isinstance(x, dict):
        return {k: _clean(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_clean(v) for v in x]
    return x
