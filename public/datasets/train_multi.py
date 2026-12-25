from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

BASE_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BASE_DIR.parent.parent
DATA_DIR = BASE_DIR
OUT_DIR = PROJECT_DIR / "models"
OUT_DIR.mkdir(exist_ok=True)

GRID_FEATURES = ["time_index", "level_index", "latitude", "longitude", "t", "z"]


def load_grid_excel(path: Path, default_level: int = 0) -> pd.DataFrame:
    df = pd.read_excel(path)
    df.columns = [str(c).strip().lower() for c in df.columns]
    df.rename(columns={"latitutude": "latitude", "level_hpa": "level_index"}, inplace=True)

    if "wind_speed" not in df.columns and {"u", "v"}.issubset(df.columns):
        df["wind_speed"] = np.hypot(df["u"], df["v"])

    if "time_index" not in df.columns:
        df["time_index"] = 0
    if "level_index" not in df.columns:
        df["level_index"] = default_level

    keep = [c for c in GRID_FEATURES + ["wind_speed"] if c in df.columns]
    return df[keep].copy()


def train_grid_wind_model() -> None:
    frames = []
    for name in ("ind-dataset.xlsx", "ind-dataset2.xlsx", "data4t.xlsx"):
        p = DATA_DIR / name
        if p.exists():
            frames.append(load_grid_excel(p))

    if not frames:
        raise FileNotFoundError("Place ind-dataset.xlsx or ind-dataset2.xlsx inside ./data/")

    data = pd.concat(frames, ignore_index=True).dropna(subset=["wind_speed"])
    X = data[GRID_FEATURES].apply(pd.to_numeric, errors="coerce")
    y = pd.to_numeric(data["wind_speed"], errors="coerce")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    model = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.06, random_state=42)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    print(f"[GRID] MAE={mean_absolute_error(y_test, preds):.4f} R2={r2_score(y_test, preds):.4f}")
    joblib.dump({"model": model, "features": GRID_FEATURES}, OUT_DIR / "grid_wind_model.joblib")


def train_cyclone_model() -> None:
    p = DATA_DIR / "data3.csv.xlsx"
    if not p.exists():
        return

    df = pd.read_excel(p)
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
    sub = df.dropna(subset=[target])

    X = sub[available].apply(pd.to_numeric, errors="coerce")
    y = pd.to_numeric(sub[target], errors="coerce")

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
    model = HistGradientBoostingRegressor(max_iter=300, learning_rate=0.06, random_state=42)
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    print(f"[CYCLONE] MAE={mean_absolute_error(y_test, preds):.4f} R2={r2_score(y_test, preds):.4f}")
    joblib.dump({"model": model, "features": available, "target": target}, OUT_DIR / "cyclone_wind_model.joblib")


if __name__ == "__main__":
    train_grid_wind_model()
    train_cyclone_model()
