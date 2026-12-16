"""prepare_data.py : how the raw public files were turned into the ones this site uses.

python prepare_data.py RAW_FOLDER
RAW_FOLDER holds sms.tsv (label, tab, message), bike.csv (UCI day.csv) and wholesale.csv (UCI file).
student-por.csv is used exactly as published.
"""
import csv
import re
import sys
from pathlib import Path

raw = Path(sys.argv[1])
seen, kept = set(), []
for line in (raw / "sms.tsv").read_text(encoding="utf-8", errors="replace").splitlines():
    label, _, text = line.partition("\t")
    text = re.sub(r"\d(?:[\s-]?\d){4,}", "#####", text)      # phone numbers and long codes are masked
    text = re.sub(r"\S+@\S+", "email", re.sub(r"\s+", " ", text)).strip()
    if label in ("ham", "spam") and text and (label, text.lower()) not in seen:   # exact repeats would leak from training to test
        seen.add((label, text.lower()))
        kept.append(f"{label}\t{text}")
Path("sms-spam.tsv").write_text("\n".join(kept) + "\n", encoding="utf-8")

with open(raw / "bike.csv") as f, open("bike-days.csv", "w", newline="") as g:
    out = csv.writer(g, lineterminator="\n")
    out.writerow("date season holiday workingday weather temp humidity wind rentals".split())
    for r in csv.DictReader(f):                              # UCI: temp = (t + 8) / 47, humidity / 100, wind / 67
        out.writerow([r["dteday"], r["season"], r["holiday"], r["workingday"], r["weathersit"], round(float(r["temp"]) * 47 - 8, 1), round(float(r["hum"]) * 100, 1), round(float(r["windspeed"]) * 67, 1), r["cnt"]])
Path("wholesale.csv").write_text((raw / "wholesale.csv").read_text().replace("\r", ""))
print(len(kept), "messages,", sum(k.startswith("spam") for k in kept), "spam")
