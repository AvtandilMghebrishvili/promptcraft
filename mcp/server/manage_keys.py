#!/usr/bin/env python3
"""Per-person links for the PromptCraft HTTP server (keys file: one "name token" per line).

    python manage_keys.py FILE add NAME [--base https://host]   -> creates a token, prints the person's link
    python manage_keys.py FILE off NAME                          -> switches that person off (line commented out, kept)
    python manage_keys.py FILE on NAME                           -> switches them back on
    python manage_keys.py FILE list                              -> names and on/off (tokens are not printed)

The server re-reads the file when it changes, so no restart is needed.
"""
import os, re, secrets, sys

NAME = re.compile(r"^[A-Za-z0-9_.-]{1,40}$")


def read(path):
    return open(path, encoding="utf-8").read().splitlines() if os.path.exists(path) else []


def write(path, lines):
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    os.chmod(tmp, 0o640)
    os.replace(tmp, path)


def find(lines, name):
    for i, l in enumerate(lines):
        p = l.lstrip("# ").split()
        if len(p) == 2 and p[0] == name:
            return i, not l.startswith("#"), p[1]
    return None, None, None


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    path, cmd = sys.argv[1], sys.argv[2]
    lines = read(path)
    if cmd == "list":
        for l in lines:
            p = l.lstrip("# ").split()
            if len(p) == 2:
                print(f"{p[0]:<24} {'off' if l.startswith('#') else 'on'}")
        return
    if len(sys.argv) < 4 or not NAME.match(sys.argv[3]):
        sys.exit("give a NAME (letters, digits, _ . -)")
    name = sys.argv[3]
    i, on, tok = find(lines, name)
    if cmd == "add":
        if i is not None:
            sys.exit(f"{name} already exists ({'on' if on else 'off'})")
        tok = secrets.token_urlsafe(32)
        lines.append(f"{name} {tok}")
        write(path, lines)
        base = sys.argv[sys.argv.index("--base") + 1] if "--base" in sys.argv else "https://<host>"
        print(f"{base.rstrip('/')}/mcp/{tok}")
    elif cmd in ("off", "on"):
        if i is None:
            sys.exit(f"no {name}")
        lines[i] = (f"# {name} {tok}" if cmd == "off" else f"{name} {tok}")
        write(path, lines)
        print(f"{name}: {cmd}")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
