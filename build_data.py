"""Frekwencja: pobiera Excela z SharePointa (publiczny link) i zapisuje data.json.

Zastępuje dawny skrypt Google Apps Script – ten sam format odpowiedzi.
Uruchamiane przez GitHub Actions (.github/workflows/data.yml) co 15 minut.
Lokalnie: python build_data.py [plik.xlsx]
"""
import io
import json
import re
import sys
import unicodedata
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import openpyxl

FILE_SHARE_URL = "https://vutbr-my.sharepoint.com/:x:/g/personal/258455_vutbr_cz/IQD-6xmHu9lBQINQ60dlUdjTAdEi1IEuZ8qCKLpCRTzvJdY"

NAME_COL = 1        # A = imiona
FIRST_DATE_COL = 2  # B = pierwsze wydarzenie
DATA_START_ROW = 2  # wiersz 1 = nagłówki wydarzeń

# Kolumny od takiego nagłówka dalej to sumy, nie wydarzenia
STOP_HEADER = re.compile(r"^(celek|prob celkem)", re.I)

# Każda wypełniona komórka = był ("x", "stanek", "spiywo"...), chyba że mówi, że nie był.
# Komórka zaczynająca się od "x" zawsze się liczy.
ABSENT = re.compile(r"nie\s*by[lł]|nebyl|odchodz|odesz|^-$|^0$", re.I)

# Jeden wpis na rok. femaleFrom = pierwszy wiersz dziewcząt (numer wiersza od 0 jak w Apps Script,
# wiersz 0 = nagłówek); overrides = wiersze przypisane na siłę do grupy.
SEASONS = [
    {"season": "2025",
     "rehearsals": {"name": "Proby", "femaleFrom": 14, "overrides": {44: "male", 45: "male", 46: "male"}},
     "performances": {"name": "Wystympy", "femaleFrom": 14, "overrides": {44: "male", 45: "male", 46: "male"}}},
    {"season": "2026",
     "rehearsals": {"name": "Proby 2026", "femaleFrom": 15, "overrides": {43: "male", 44: "kapela", 46: "male", 47: "mlodziez", 48: "male"}},
     "performances": {"name": "Wystympy 2026", "femaleFrom": 15, "overrides": {46: "male", 47: "male"}}},
]

# Wiersze w arkuszu występów, które są notatkami, a nie osobami
NOTE_ROWS = {"co se szło": "program", "co my dostali": "reward"}

CATEGORIES = [("male", "Mężczyźni"), ("female", "Kobiety"), ("kapela", "Kapela"), ("mlodziez", "Młodzież")]


def download():
    token = FILE_SHARE_URL.rstrip("/").split("/")[-1]
    base = FILE_SHARE_URL.split("/:x:/")[0]
    personal = re.search(r"/personal/([^/]+)/", FILE_SHARE_URL).group(1)
    url = f"{base}/personal/{personal}/_layouts/15/download.aspx?share={token}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    if not data.startswith(b"PK"):
        raise RuntimeError("SharePoint nie zwrócił pliku Excel")
    return data


def text(v):
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()


def present(v):
    t = text(v)
    if not t:
        return False
    if t.lower().startswith("x"):
        return True
    return not ABSENT.search(t)


def person_key(name):
    """„Gociek Mariusz” i „mariusz gociek” to ta sama osoba: bez wielkości liter, akcentów i kolejności słów."""
    n = unicodedata.normalize("NFD", name.replace("ł", "l").replace("Ł", "L"))
    n = "".join(c for c in n if not unicodedata.combining(c)).lower()
    return " ".join(sorted(n.split()))


def read_tab(ws, cfg, with_notes):
    rows = [list(r) for r in ws.iter_rows(values_only=True)]
    header = rows[DATA_START_ROW - 2] if rows else []
    cols = []
    for c in range(FIRST_DATE_COL - 1, len(header)):
        h = text(header[c])
        if STOP_HEADER.match(h):
            break
        if h:
            cols.append(c)
    events = [text(header[c]) for c in cols]
    notes = {}
    people = []
    for i in range(DATA_START_ROW - 1, len(rows)):
        row = rows[i]
        name = text(row[NAME_COL - 1] if row else None)
        if not name:
            continue
        key = NOTE_ROWS.get(name.lower())
        if key:
            if with_notes:
                notes[key] = [text(row[c]) if c < len(row) else "" for c in cols]
            continue
        row_no = i + 1  # numer wiersza w arkuszu (jak w Apps Script)
        group = cfg["overrides"].get(row_no) or ("male" if row_no < cfg["femaleFrom"] else "female")
        marks = "".join("1" if c < len(row) and present(row[c]) else "0" for c in cols)
        people.append({"name": name, "group": group, "marks": marks})
    return events, people, notes


def compute(xlsx):
    wb = openpyxl.load_workbook(io.BytesIO(xlsx), data_only=True)
    seasons = []
    for s in SEASONS:
        r_ev, r_people, _ = read_tab(wb[s["rehearsals"]["name"]], s["rehearsals"], False)
        p_ev, p_people, notes = read_tab(wb[s["performances"]["name"]], s["performances"], True)
        perf = [{"name": n, "program": (notes.get("program") or [""] * len(p_ev))[k],
                 "reward": (notes.get("reward") or [""] * len(p_ev))[k]} for k, n in enumerate(p_ev)]
        p_by = {person_key(p["name"]): p for p in p_people}
        people = []
        for p in r_people:
            q = p_by.pop(person_key(p["name"]), None)
            people.append({"name": p["name"], "group": p["group"], "r": p["marks"],
                           "p": q["marks"] if q else "0" * len(p_ev)})
        for q in p_by.values():  # tylko w arkuszu występów
            people.append({"name": q["name"], "group": q["group"], "r": "0" * len(r_ev), "p": q["marks"]})
        seasons.append({"season": s["season"], "rehearsals": r_ev, "performances": perf, "people": people})
    last = seasons[-1]
    cats = [{"key": k, "label": label,
             "people": [{"name": p["name"], "count": p["r"].count("1")} for p in last["people"] if p["group"] == k]}
            for k, label in CATEGORIES]
    cats = [c for c in cats if c["people"]]
    return {"seasons": seasons, **last, "categories": cats,
            "updated": datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z"), "ok": True}


def main():
    xlsx = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else download()
    out = compute(xlsx)
    target = Path(__file__).with_name("data.json")
    old = json.loads(target.read_text(encoding="utf-8")) if target.exists() else {}
    if {**old, "updated": 0} == {**out, "updated": 0}:
        print("bez zmian")  # plik zostaje nietknięty, więc workflow nic nie zapisze
        return
    target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print("OK:", ", ".join(f'{s["season"]}: {len(s["rehearsals"])} prób, {len(s["performances"])} występów, {len(s["people"])} osób' for s in out["seasons"]))


if __name__ == "__main__":
    main()
