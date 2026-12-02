#!/usr/bin/env python3
"""Build public/data/outcomes.csv from WHO Global Health Observatory (GHO) CSV exports.

Usage:
    python3 scripts/build_outcomes.py file1.csv [file2.xlsx ...] [--out public/data] [--last-year 2023]

Also reads UN IGME estimate workbooks (childmortality.org, e.g. UNIGME-2025-Country-Sex-specific_U5MR-CMR-and-IMR.xlsx):
under-5 mortality is taken from the U5MR estimates sheet; when only male and female estimates are given, the
both-sexes rate is derived by weighting them by births (sex ratio at birth SRB, default 1.03 boys per girl).

Accepts both GHO export layouts (the data-portal layout with SpatialDimValueCode/Period/FactValueNumeric,
and the API layout with SpatialDim/TimeDim/NumericValue). Keeps national totals (both sexes, total
residence, total wealth), the 41 dashboard countries, and observed years up to --last-year (GHO files
can include projections). Output is long format: code, indicator, year, value, low, high.
"""
import argparse, json, sys
from pathlib import Path
import pandas as pd

# GHO code -> app indicator key. Add a line here to support another indicator.
INDICATORS = {
    "UHC_INDEX_REPORTED": "uhc_sci",
    "MDG_0000000026": "mmr",
    "MDG_0000000007": "u5mr",
    "WHOSIS_000004": "adult_mort",
    "CHILDMORT5TO14": "mort5_14",
    "FINPROTECTION_CATA_TOT_10_POP": "cata10",
    "FINPROTECTION_CATA_TOT_25_POP": "cata25",
    "CRUDE_DEATH_RATE_BOTH_SEXES_TOTAL": "cdr",
    "IGME_u5mr": "u5mr",  # UN IGME workbook, see read_igme()
}
TOTAL_LABELS = {"Total", "Both sexes", "_T", "BTSX", "SEX_BTSX", "RESIDENCEAREATYPE_TOTL", "TOTAL"}


def read_gho(path):
    d = pd.read_csv(path, low_memory=False)
    if d.empty:
        return pd.DataFrame(), f"{Path(path).name}: no data rows (header only)"
    if "SpatialDimValueCode" in d:   # data-portal export
        out = pd.DataFrame({"gho": d["IndicatorCode"], "code": d["SpatialDimValueCode"], "year": d["Period"],
                            "value": d["FactValueNumeric"], "low": d.get("FactValueNumericLow"), "high": d.get("FactValueNumericHigh")})
        dims = [c for c in ["Dim1", "Dim2", "Dim3"] if c in d]
        dimvals = d[dims] if dims else pd.DataFrame(index=d.index)
    elif "SpatialDim" in d:          # API export
        out = pd.DataFrame({"gho": d["IndicatorCode"], "code": d["SpatialDim"], "year": d["TimeDim"],
                            "value": d["NumericValue"], "low": d.get("Low"), "high": d.get("High")})
        dims = [c for c in ["SexDim", "AgeDim", "Dim1", "Dim2", "Dim3"] if c in d]
        dimvals = d[dims] if dims else pd.DataFrame(index=d.index)
    else:
        return pd.DataFrame(), f"{Path(path).name}: not a recognised GHO export"
    # keep rows whose every disaggregation is empty or a "total" label
    # a dimension is a breakdown only if it varies within an indicator (a fixed "5-14 years" age group is not)
    keep = pd.Series(True, index=d.index)
    for c in dimvals.columns:
        v = dimvals[c].astype("string")
        varies = v.groupby(out["gho"]).transform("nunique") > 1
        keep &= ~varies | v.isna() | v.isin(TOTAL_LABELS)
    dropped = int((~keep).sum())
    out = out[keep]
    msg = f"{Path(path).name}: {len(out)} national-total rows kept"
    if dropped and out.empty:
        msg += f"; {dropped} rows were disaggregated (e.g. by household type) with no national total"
    return out, msg


SRB = 1.03  # boys per girl at birth; 1.03 vs 1.05 changes the derived rates by under 0.2%


def read_igme(path, sheet_key="U5MR", key="u5mr"):
    """UN IGME estimates workbook -> rows (Median, Lower, Upper). Uses a Total/Both sexes block if present,
    otherwise derives the both-sexes rate from the Male and Female blocks."""
    book = pd.read_excel(path, sheet_name=None, header=None)
    sheet = next((n for n in book if sheet_key.lower() in n.lower() and "estimate" in n.lower()), None)
    if sheet is None:
        return pd.DataFrame(), f"{Path(path).name}: no '{sheet_key} estimates' sheet (is this the estimates file, not the input database?)"
    v = book[sheet]
    hr = next(i for i in range(min(40, len(v))) if str(v.iat[i, 0]).strip() == "ISO.Code")
    bound_col = next(j for j in range(v.shape[1]) if "Uncertainty" in str(v.iat[hr, j]))
    lab, cols = None, {}
    for j in range(bound_col + 1, v.shape[1]):
        if pd.notna(v.iat[hr, j]):
            lab = str(v.iat[hr, j]).strip()
        if pd.notna(v.iat[hr + 1, j]):
            cols[(int(v.iat[hr + 1, j]), lab)] = j
    labels = {l for _, l in cols}
    total = next((l for l in ("Total", "Both sexes", "Both Sexes") if l in labels), None)
    body = v.iloc[hr + 2:]
    body = body[body[0].notna()]
    rows = []
    for _, r in body.iterrows():
        for (y, l), j in cols.items():
            if total:
                if l != total: continue
                val = r[j]
            else:
                if l != "Male": continue
                m, f = r[j], r[cols.get((y, "Female"), j)]
                val = (SRB * m + f) / (SRB + 1) if pd.notna(m) and pd.notna(f) else None
            if val is not None and pd.notna(val):
                rows.append((r[0], str(r[bound_col]).strip(), y, float(val)))
    d = pd.DataFrame(rows, columns=["code", "bound", "year", "v"])
    w = d.pivot_table(index=["code", "year"], columns="bound", values="v").reset_index()
    out = pd.DataFrame({"gho": "IGME_" + key, "code": w["code"], "year": w["year"], "value": w.get("Median"),
                        "low": w.get("Lower"), "high": w.get("Upper")})
    how = f"the '{total}' estimates" if total else f"male and female estimates weighted by births (SRB {SRB})"
    return out, f"{Path(path).name}: {len(out)} rows of {key} from {how}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("files", nargs="+")
    ap.add_argument("--out", default=str(Path(__file__).resolve().parents[1] / "public" / "data"))
    ap.add_argument("--last-year", type=int, default=None, help="drop years after this (default: last year of the GHED panel)")
    a = ap.parse_args()
    outdir = Path(a.out)
    panel = pd.read_csv(outdir / "drc_peers_panel.csv")
    codes = set(panel.code)
    last = a.last_year or int(panel.year.max())

    frames = []
    for f in a.files:
        df, msg = read_igme(f) if str(f).lower().endswith((".xlsx", ".xls")) else read_gho(f)
        print(msg)
        if not df.empty:
            frames.append(df)
    if not frames:
        sys.exit("No usable data found.")
    d = pd.concat(frames)
    unknown = sorted(set(d.gho) - set(INDICATORS))
    if unknown:
        print("Ignored indicators (not in INDICATORS):", ", ".join(unknown))
    d = d[d.gho.isin(INDICATORS) & d.code.isin(codes)].copy()
    d["indicator"] = d.gho.map(INDICATORS)
    d["year"] = pd.to_numeric(d.year, errors="coerce").astype("Int64")
    d = d[d.year.between(2000, last) & d.value.notna()]
    d = d.drop_duplicates(["code", "indicator", "year"], keep="last")

    # merge with an existing outcomes file so indicators can be added one at a time
    path = outdir / "outcomes.csv"
    if path.exists():
        old = pd.read_csv(path)
        old = old[~old.indicator.isin(set(d.indicator))]
        d = pd.concat([old, d[["code", "indicator", "year", "value", "low", "high"]]])
    d = d[["code", "indicator", "year", "value", "low", "high"]].sort_values(["indicator", "code", "year"])
    d[["value", "low", "high"]] = d[["value", "low", "high"]].round(3)
    d.to_csv(path, index=False)
    summary = d.groupby("indicator").agg(rows=("value", "size"), countries=("code", "nunique"),
                                         first=("year", "min"), last=("year", "max"))
    print(summary.to_string())
    meta = json.loads((outdir / "meta.json").read_text()) if (outdir / "meta.json").exists() else {}
    meta["outcomes"] = {k: {"rows": int(r.rows), "countries": int(r.countries), "first": int(r["first"]), "last": int(r["last"])}
                        for k, r in summary.iterrows()}
    (outdir / "meta.json").write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    main()
