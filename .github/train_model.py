import joblib
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

# 1. Load cleaned data
df = pd.read_csv("india_weather_cleaned.csv")
df.columns = [c.strip().lower() for c in df.columns]
df.rename(columns={"latitutude": "latitude"}, inplace=True)

target = "wind_speed"
if target not in df.columns:
    raise ValueError(f"Missing target column '{target}'. Found: {list(df.columns)}")

# 2. Pick numeric features (drop u and v so the model doesn't cheat on wind_speed)
drop_cols = {target, "u", "v"}
feature_cols = [
    c for c in df.select_dtypes(include="number").columns if c not in drop_cols
]

data = df[feature_cols + [target]].dropna(subset=[target])
X = data[feature_cols]
y = data[target]

# 3. Split into train (80%) and test (20%)
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

# 4. Train a fast baseline model (works on 8 GB RAM with zero extra installs)
model = HistGradientBoostingRegressor(max_iter=200, random_state=42)
model.fit(X_train, y_train)

# 5. Check accuracy
preds = model.predict(X_test)
mae = mean_absolute_error(y_test, preds)
r2 = r2_score(y_test, preds)
print(f"Features used: {feature_cols}")
print(f"Rows trained: {len(X_train)} | Rows tested: {len(X_test)}")
print(f"MAE: {mae:.4f} | R2: {r2:.4f}")

# 6. Save model for your backend / Korak Space API
joblib.dump({"model": model, "features": feature_cols}, "wind_model.joblib")
print("Saved wind_model.joblib")
