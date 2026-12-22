"""Clean and report India weather data exported from GRIB as CSV or Excel."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Iterable

import numpy as np
import pandas as pd


DEFAULT_INPUT = "india_weather_t0_l0.csv"
DEFAULT_OUTPUT = "india_weather_cleaned.csv"
DEFAULT_SUMMARY = "india_weather_cleaning_summary.json"

NUMERIC_COLUMNS = (
    "latitude",
    "longitude",
    "wind_speed",
    "t",
    "z",
    "time_index",
    "level_index",
    "u",
    "v",
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Clean a GRIB-exported India weather dataset."
    )
    parser.add_argument(
        "input",
        nargs="?",
        default=DEFAULT_INPUT,
        help="Input .csv, .xlsx, or .xls file",
    )
    parser.add_argument(
        "-o",
        "--output",
        default=DEFAULT_OUTPUT,
        help="Cleaned CSV output path",
    )
    parser.add_argument(
        "-r",
        "--report",
        default=DEFAULT_SUMMARY,
        help="JSON cleaning summary output path",
    )
    parser.add_argument(
        "--chunksize",
        type=int,
        default=250_000,
        help="CSV rows per chunk (default: 250000)",
    )
    return parser.parse_args()


def normalize_headers(frame: pd.DataFrame) -> pd.DataFrame:
    frame = frame.copy()
    frame.columns = [
        str(column).strip().lower().replace("-", "_").replace(" ", "_")
        for column in frame.columns
    ]
    if "latitutude" in frame.columns:
        frame = frame.rename(columns={"latitutude": "latitude"})
    return frame


def read_csv_chunks(path: Path, chunksize: int) -> pd.DataFrame:
    chunks: list[pd.DataFrame] = []
    for chunk in pd.read_csv(path, chunksize=chunksize, low_memory=True):
        chunks.append(normalize_headers(chunk))
    if not chunks:
        raise ValueError("The CSV file contains no data rows.")
    return pd.concat(chunks, ignore_index=True)


def read_dataset(path: Path, chunksize: int) -> pd.DataFrame:
    suffix = path.suffix.lower()
    if suffix == ".csv":
        return read_csv_chunks(path, chunksize)
    if suffix in {".xlsx", ".xls"}:
        return normalize_headers(pd.read_excel(path))
    raise ValueError("Unsupported input format. Use CSV or Excel (.csv, .xlsx, .xls).")


def count_missing(frame: pd.DataFrame, columns: Iterable[str]) -> dict[str, int]:
    return {
        column: int(frame[column].isna().sum())
        for column in columns
        if column in frame.columns
    }


def clean_dataset(frame: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    input_rows = len(frame)
    frame = normalize_headers(frame)

    core_columns = ["latitude", "time_index", "level_index"]
    if "longitude" in frame.columns:
        core_columns.append("longitude")

    missing_core_names = [column for column in core_columns if column not in frame.columns]
    if missing_core_names:
        raise ValueError(
            "Missing required core columns: " + ", ".join(missing_core_names)
        )

    frame = frame.drop_duplicates()
    duplicate_rows = input_rows - len(frame)

    for column in NUMERIC_COLUMNS:
        if column in frame.columns:
            frame[column] = pd.to_numeric(frame[column], errors="coerce")

    missing_core = frame[core_columns].isna().any(axis=1)
    core_rows_dropped = int(missing_core.sum())
    frame = frame.loc[~missing_core].copy()

    if "u" in frame.columns and "v" in frame.columns:
        u = frame["u"].to_numpy(dtype="float64", na_value=np.nan)
        v = frame["v"].to_numpy(dtype="float64", na_value=np.nan)
        frame["wind_speed"] = np.hypot(u, v)

    missing_before_fill = count_missing(
        frame, ("u", "v", "t", "z", "wind_speed")
    )

    outlier_columns: dict[str, pd.Series] = {}
    if "latitude" in frame.columns:
        outlier_columns["outlier_latitude"] = (
            frame["latitude"].notna()
            & ~frame["latitude"].between(6.0, 38.0)
        )
    if "longitude" in frame.columns:
        outlier_columns["outlier_longitude"] = (
            frame["longitude"].notna()
            & ~frame["longitude"].between(68.0, 98.0)
        )
    if "t" in frame.columns:
        outlier_columns["outlier_temperature"] = (
            frame["t"].notna()
            & ~frame["t"].between(180.0, 330.0)
        )
    if "wind_speed" in frame.columns:
        outlier_columns["outlier_negative_wind"] = (
            frame["wind_speed"].notna()
            & (frame["wind_speed"] < 0)
        )

    for column, mask in outlier_columns.items():
        frame[column] = mask

    frame["quality_flag"] = False
    for column in outlier_columns:
        frame["quality_flag"] |= frame[column]

    outlier_counts = {
        column: int(frame[column].sum())
        for column in outlier_columns
    }
    outlier_counts["total_quality_flagged_rows"] = int(frame["quality_flag"].sum())

    report = {
        "input_rows": input_rows,
        "duplicate_rows_dropped": duplicate_rows,
        "rows_dropped_missing_core": core_rows_dropped,
        "output_rows": len(frame),
        "core_columns_checked": core_columns,
        "missing_optional_values": missing_before_fill,
        "missing_optional_values_action": "Reported only; no values were fabricated.",
        "outliers": outlier_counts,
        "outlier_action": "Flagged only; no outlier rows were deleted.",
        "columns": list(frame.columns),
    }
    return frame, report


def main() -> int:
    args = parse_args()
    input_path = Path(args.input).expanduser().resolve()
    output_path = Path(args.output).expanduser().resolve()
    report_path = Path(args.report).expanduser().resolve()

    if not input_path.exists():
        raise FileNotFoundError(
            f"Input file not found: {input_path}\n"
            "Put india_weather_t0_l0.csv in the project folder or pass a file path."
        )
    if args.chunksize < 1:
        raise ValueError("--chunksize must be greater than zero.")

    frame = read_dataset(input_path, args.chunksize)
    cleaned, report = clean_dataset(frame)

    output_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.parent.mkdir(parents=True, exist_ok=True)

    cleaned.to_csv(output_path, index=False)
    report["input_file"] = str(input_path)
    report["output_file"] = str(output_path)
    report["summary_file"] = str(report_path)
    report_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False),
        encoding="utf-8",
    )

    print(
        f"Cleaned {len(cleaned):,} rows; "
        f"dropped {report['duplicate_rows_dropped']:,} duplicates and "
        f"{report['rows_dropped_missing_core']:,} rows missing core fields."
    )
    print(f"CSV: {output_path}")
    print(f"Summary: {report_path}")
    return 0
if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (FileNotFoundError, ValueError) as exc:
        raise SystemExit(f"Error: {exc}")
