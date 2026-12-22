## AI Weather Forecast

**AI-Powered Weather Prediction, Disaster Detection & Maritime Safety System**

An AI-driven weather forecasting and disaster monitoring platform designed to predict severe weather events, detect environmental anomalies, and improve maritime safety through intelligent alerts and dynamic ship route optimization.

---

## Overview

Extreme weather events such as cyclones, rapid atmospheric changes, and unpredictable ocean conditions pose serious threats to coastal communities, fishermen, and maritime transportation.

**AI Weather Forecast** aims to address these challenges by leveraging Machine Learning, weather data analysis, and geospatial technologies to provide predictive insights and actionable information.

The system focuses on identifying potential threats early, monitoring their progression, and helping maritime users make safer navigation decisions.

## Version 1 

Version 1 focuses on five major capabilities:

### 1.Cyclone Path Prediction
- Predict the potential movement and trajectory of cyclones.
- Analyze weather patterns and historical meteorological data.
- Provide visual representations of predicted cyclone paths.

### 2.Rapid Intensification & Anomaly Detection
- Detect unusual changes in atmospheric and oceanic conditions.
- Identify potential rapid cyclone intensification.
- Monitor anomalies across two domains:
  - **Ocean:** Unusual sea conditions and oceanic variations.
  - **Sky:** Abnormal atmospheric and weather patterns.

### 3.Location-Based Alerts
- Provide alerts based on geographical location.
- Identify regions potentially affected by approaching weather threats.
- Help coastal communities, fishermen, and other users stay informed about potential risks.

### 4.Sea State Prediction
- Predict ocean conditions and sea-state variations.
- Provide insights into potentially dangerous sea conditions.
- Support safer maritime operations and navigation decisions.

### 5.Dynamic Ship Route Optimization
- Identify potentially hazardous weather conditions along maritime routes.
- Optimize ship routes based on predicted weather and ocean conditions.
- Help vessels avoid dangerous regions and navigate through safer alternative routes.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Machine Learning | Scikit-learn, NumPy, Pandas |
| Data Visualization | Recharts |
| Geospatial Mapping | Leaflet, React Leaflet |
| Database / Services | Supabase |
| Model Serialization | Joblib |

## Machine Learning

The repository includes an initial weather-data processing and model-training pipeline.

Current ML components include:

- Weather dataset preprocessing.
- Feature selection and data preparation.
- Model training using `HistGradientBoostingRegressor`.
- Model evaluation using Mean Absolute Error (MAE) and R² score.
- Model serialization using Joblib.

The initial training pipeline focuses on wind-speed prediction using the available weather dataset.

Further predictive models will be developed and integrated as the project evolves.

## Project Structure

```text
AI-Weather-Forecast/
│
├── backend/                  # Backend application
│
├── data/                     # Weather datasets
│
├── public/                   # Static assets
│
├── src/                      # Frontend source code
│
├── supabase/                 # Database migrations
│
├── clean_india_weather.py    # Weather data preprocessing
├── train_model.py            # ML model training
├── wind_model.joblib         # Trained wind prediction model
│
├── requirements.txt          # Python dependencies
├── package.json              # Frontend dependencies
└── README.md
```

## Project Objective

To develop an intelligent weather and disaster prediction platform that goes beyond conventional forecasting by combining predictive analytics, anomaly detection, location-aware alerts, and maritime route optimization.

Our ultimate goal is to help reduce weather-related risks, improve disaster preparedness, and make maritime navigation safer.

---


