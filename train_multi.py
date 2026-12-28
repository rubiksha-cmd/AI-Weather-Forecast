from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "public" / "datasets"
BACKUP_DIR = Path(r"C:\Users\rubik\Desktop\weather_datasets_backup")
OUT_DIR = BASE_DIR / "models"
OUT_DIR.mkdir(exist_ok=True)

GRID_FEATURES = ["time_index", "level_index", "latitude", "longitude", "t", "z"]
SURFACE_FEATURES = ["latitude", "longitude", "t", "z"]


def resolve_dataset(name: str) -> Path | None:
    p = DATA_DIR / name
    if p.exists():
        return p
    b = BACKUP_DIR / name
    return b if b.exists() else None


def normalize_cols(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out.columns = [str(c).strip().lower() for c in out.columns]
    out.rename(
        columns={
            "latitutude": "latitude",
            "lat": "latitude",
            "lon": "longitude",
            "level_hpa": "level_index",
            "wspd": "wind_speed",
            "wind": "wind_speed",
        },
        inplace=True,
    )
    if "wind_speed" not in out.columns and {"u", "v"}.issubset(out.columns):
        out["wind_speed"] = np.hypot(
            pd.to_numeric(out["u"], errors="coerce"),
            pd.to_numeric(out["v"], errors="coerce"),
        )
    return out


def load_grid_excel(path: Path, default_level: int = 0) -> pd.DataFrame:
    df = normalize_cols(pd.read_excel(path))
    if "time_index" not in df.columns:
        df["time_index"] = 0
    if "level_index" not in df.columns:
        df["level_index"] = default_level
    keep = [c for c in GRID_FEATURES + ["wind_speed"] if c in df.columns]
    return df[keep].copy()


def fit_and_save(df: pd.DataFrame, features: list[str], target: str, out_path: Path, label: str) -> None:
    if target not in df.columns:
        print(f"[{label}] Skipped: target '{target}' not found. Columns={list(df.columns)}")
        return
    missing_feats = [c for c in features if c not in df.columns]
    if missing_feats:
        print(f"[{label}] Skipped: missing features {missing_feats}")
        return

    X = df[features].apply(pd.to_numeric, errors="coerce")
    y = pd.to_numeric(df[target], errors="coerce")
    mask = y.notna()
    X, y = X.loc[mask], y.loc[mask]

    if len(y) < 10:
        print(f"[{label}] Skipped: only {len(y)} valid target rows in {out_path.name}")
        return

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    model = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.06, random_state=42)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    print(f"[{label}] rows={len(y)} MAE={mean_absolute_error(y_test, preds):.4f} R2={r2_score(y_test, preds):.4f}")
    joblib.dump({"model": model, "features": features, "target": target}, out_path)


def train_grid_wind_model() -> None:
    frames = []
    for name in ("ind-dataset.xlsx", "ind-dataset2.xlsx"):
        p = resolve_dataset(name)
        if p:
            frames.append(load_grid_excel(p))
    if not frames:
        print("[GRID] Skipped: no grid Excel files found")
        return
    data = pd.concat(frames, ignore_index=True)
    fit_and_save(data, GRID_FEATURES, "wind_speed", OUT_DIR / "grid_wind_model.joblib", "GRID")


def train_surface_wind_model() -> None:
    p = resolve_dataset("data4t.xlsx")
    if not p:
        print("[SURFACE] Skipped: data4t.xlsx not found")
        return
    df = normalize_cols(pd.read_excel(p))
    fit_and_save(df, SURFACE_FEATURES, "wind_speed", OUT_DIR / "surface_wind_model.joblib", "SURFACE")


def train_cyclone_model() -> None:
    p = resolve_dataset("data3.csv.xlsx")
    if not p:
        print("[CYCLONE] Skipped: data3.csv.xlsx not found")
        return
    df = pd.read_excel(p)
    df.columns = [str(c).strip() for c in df.columns]
    target = "WIND_KT_FILLED" if "WIND_KT_FILLED" in df.columns else "WIND_KT"
    features = [
        "LAT",
        "LON",
        "PRES_MB_FILLED",
        "DIST2LAND",
        "MOVE_DIR_DEG",
        "MOVE_SPEED_KMH",
        "DLAT_3H",
        "DLON_3H",
    ]
    available = [c for c in features if c in df.columns]
    fit_and_save(df, available, target, OUT_DIR / "cyclone_wind_model.joblib", "CYCLONE")


if __name__ == "__main__":
    train_grid_wind_model()
    train_surface_wind_model()
    train_cyclone_model()
