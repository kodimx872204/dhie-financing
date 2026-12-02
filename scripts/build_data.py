#!/usr/bin/env python3
"""Rebuild the app's data from a WHO GHED Excel export.

Usage:
    python3 scripts/build_data.py path/to/GHED_data.XLSX [--out public/data]

Writes:
    public/data/drc_peers_panel.csv   one row per country-year, 2010-2023, 41 African countries
    public/data/meta.json             release label, build date, input checksum

Requires: pandas, openpyxl  (pip install pandas openpyxl)
"""
import argparse, datetime as dt, hashlib, json, re
from pathlib import Path
import pandas as pd

FIRST_YEAR = 2010  # the last year is the latest non-preliminary year in the release
GROUPS = {
    "sadc": "AGO BWA COM COD SWZ LSO MDG MWI MUS MOZ NAM SYC ZAF TZA ZMB ZWE".split(),
    "eac": "BDI COD KEN RWA SOM SSD TZA UGA".split(),
    "eccas": "AGO BDI CMR CAF TCD COG COD GNQ GAB RWA STP".split(),
    "fcs": "COD ETH NGA SDN SSD CAF MLI NER TCD MOZ BFA SOM CMR BDI".split(),
    # "lic" is derived: WHO AFRO region x World Bank low-income (income group as published in GHED)
}
# Output columns; *_pc_const are per-person values in constant US$ of the release's base year
COLS = ["pop", "che_gdp", "che_pc_const", "gghed_pc_const", "gghed_gge", "gghed_che",
        "oops_che", "ext_che", "gdp_pc_const", "pvtd_che"]


def documented_years(meta: pd.DataFrame) -> pd.DataFrame:
    """Parse 'Data type' strings ('2000 - 2009: Estimated; 2010 - 2023: Documented') for CHE (var 'hf')."""
    rows = []
    for code, s in meta.loc[meta["variable code"] == "hf", ["code", "Data type"]].itertuples(index=False):
        if not isinstance(s, str):
            continue
        for part in s.split(";"):
            m = re.match(r"\s*(\d{4})(?:\s*-\s*(\d{4}))?\s*:\s*(.+)", part)
            if m:
                a, b = int(m.group(1)), int(m.group(2) or m.group(1))
                rows += [(code, y, m.group(3).strip()) for y in range(a, b + 1)]
    df = pd.DataFrame(rows, columns=["code", "year", "data_type"])
    df["documented"] = df.data_type.str.startswith(("Documented", "Partially")).astype(int)
    return df[["code", "year", "documented"]]


def blank_flat_runs(df: pd.DataFrame, col: str, min_len: int = 4) -> pd.DataFrame:
    """Values repeated exactly for >= min_len consecutive years are WHO carry-forwards: set to missing."""
    df = df.sort_values(["code", "year"]).copy()
    for code, s in df.groupby("code")[col]:
        r = s.round(4)
        grp = (r != r.shift()).cumsum()
        for _, run in r.groupby(grp):
            if len(run) >= min_len and run.notna().all() and run.iloc[0] != 0:
                df.loc[run.index, col] = None
    return df


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("xlsx")
    ap.add_argument("--out", default=str(Path(__file__).resolve().parents[1] / "public" / "data"))
    a = ap.parse_args()
    src = Path(a.xlsx)
    sheets = pd.read_excel(src, sheet_name=None)
    data, meta = sheets["Data"], sheets["Metadata"]
    version = sheets.get("Version")
    release, prelim = None, None
    if version is not None:
        txt = " ".join([str(c) for c in version.columns] + [str(v) for v in version.astype(str).values.ravel()])
        m = re.search(r"Last updated:\s*([^.]+?\d{4})", txt)
        release = m.group(1).strip() if m else None
        p = re.search(r"Data for (\d{4}) (?:are|is) preliminary", txt, re.I)
        prelim = int(p.group(1)) if p else None

    const_year = next(int(m.group(1)) for c in data.columns if (m := re.match(r"^che_usd(\d{4})_pc$", str(c))))
    data = data.rename(columns={f"{k}_usd{const_year}_pc": f"{k}_pc_const" for k in ("che", "gghed", "gdp")})
    last_year = min(prelim - 1, int(data.year.max())) if prelim else int(data.year.max())

    # Flat-run cleaning is done on the full 2000+ series so runs starting before 2010 are caught
    full = blank_flat_runs(data[["code", "year", "gghed_gge"]], "gghed_gge")
    d = data.drop(columns=["gghed_gge"]).merge(full, on=["code", "year"])
    d = d[d.year.between(FIRST_YEAR, last_year)]
    d["ext_che"] = d["ext_che"].fillna(0)  # missing external = none reported; CHE identity holds without it

    lic = d.loc[(d.region == "AFR") & (d.income == "Low"), "code"].unique().tolist()
    groups = dict(GROUPS, lic=lic)
    codes = sorted(set(sum(groups.values(), [])))
    d = d[d.code.isin(codes)].copy()
    for g, members in groups.items():
        d[g] = d.code.isin(members).astype(int)
    d = d.merge(documented_years(meta), on=["code", "year"], how="left")
    d["documented"] = d["documented"].fillna(0).astype(int)

    out = d[["code", "location", "year"] + COLS + ["documented", "sadc", "eac", "eccas", "lic", "fcs"]].round(3)
    out = out.sort_values(["code", "year"])
    outdir = Path(a.out); outdir.mkdir(parents=True, exist_ok=True)
    out.to_csv(outdir / "drc_peers_panel.csv", index=False)
    json.dump({
        "release": f"WHO GHED, {release}" if release else "WHO GHED",
        "built": dt.date.today().isoformat(),
        "constant_year": const_year,
        "first_year": FIRST_YEAR,
        "last_year": last_year,
        "preliminary_year": prelim,
        "country_count": int(out.code.nunique()),
        "row_count": int(len(out)),
        "source_file": src.name,
        "source_sha256": hashlib.sha256(src.read_bytes()).hexdigest(),
    }, open(outdir / "meta.json", "w"), indent=2)
    print(f"Wrote {len(out)} rows for {out.code.nunique()} countries to {outdir}")


if __name__ == "__main__":
    main()
