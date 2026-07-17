import pandas as pd
import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.ensemble import IsolationForest
from fastapi import FastAPI
from pydantic import BaseModel
from typing import List, Optional
import uvicorn
from datetime import datetime, timezone

app = FastAPI()

SEVERITY_MAP = {
    "harassment": 2.0,
    "theft": 2.0,
    "suspicious_activity": 1.3,
    "unsafe_zone": 1.0,
}

class Incident(BaseModel):
    lat: float
    lng: float
    category: str
    timestamp: str
    weight: Optional[float] = 1.0

class ClusterResult(BaseModel):
    lat: float
    lng: float
    incidentCount: int
    dominantCategory: str
    recencyScore: float
    riskScore: float

class ClusterResponse(BaseModel):
    clusters: List[ClusterResult]
    anomalyIds: List[int]


def _parse_ts(ts_str: str) -> datetime:
    """Parse ISO timestamp, return naive UTC datetime."""
    try:
        s = ts_str.replace("Z", "+00:00")
        dt = datetime.fromisoformat(s)
        if dt.tzinfo is not None:
            dt = dt.replace(tzinfo=None) - dt.utcoffset()  # type: ignore[operator]
        return dt
    except Exception:
        return datetime.utcnow()


@app.post("/cluster", response_model=ClusterResponse)
async def cluster_incidents(incidents: List[Incident]):
    if not incidents:
        return ClusterResponse(clusters=[], anomalyIds=[])

    now = datetime.utcnow()
    rows = []

    for idx, inc in enumerate(incidents):
        dt = _parse_ts(inc.timestamp)
        hours_ago = max(0, (now - dt).total_seconds() / 3600)
        days_ago = hours_ago / 24

        # Recency score 0-1 (1 = just happened)
        recency = max(0.0, 1.0 - (days_ago / 30))

        # Severity multiplier
        sev = SEVERITY_MAP.get(inc.category.lower(), 1.0)

        # ── Combined weight ──────────────────────────────────────────
        # Incidents from last 48h → 2× recency boost
        recency_boost = 2.0 if hours_ago <= 48 else 1.0
        combined_weight = sev * recency_boost

        rows.append({
            "orig_id": idx,
            "lat": inc.lat,
            "lng": inc.lng,
            "category": inc.category.lower(),
            "recency": recency,
            "severity": sev,
            "combined_weight": combined_weight,
        })

    df = pd.DataFrame(rows)

    # ── Weighted coordinate array (replicate rows by rounded weight) ──
    # Each row is duplicated round(combined_weight) times so that
    # high-severity / recent points pull cluster centroids more.
    weighted_rows = []
    for _, r in df.iterrows():
        copies = max(1, round(r["combined_weight"]))
        for _ in range(copies):
            weighted_rows.append({"lat": r["lat"], "lng": r["lng"]})

    w_df = pd.DataFrame(weighted_rows)
    w_coords = w_df[["lat", "lng"]].values

    # ── DBSCAN — wider eps (0.02 ≈ 2 km at most latitudes) ──────────
    labels = DBSCAN(eps=0.02, min_samples=3).fit_predict(w_coords)

    # Map weighted labels back to original df (best effort — use nearest)
    orig_coords = df[["lat", "lng"]].values
    clustering = DBSCAN(eps=0.02, min_samples=3).fit(orig_coords)
    df["cluster"] = clustering.labels_

    # ── IsolationForest on original coords ───────────────────────────
    iso = IsolationForest(contamination=0.1, random_state=42)
    df["anomaly"] = iso.fit_predict(orig_coords)
    anomaly_ids = df.loc[df["anomaly"] == -1, "orig_id"].tolist()

    # ── Build cluster results ─────────────────────────────────────────
    results: List[ClusterResult] = []
    unique_clusters = [c for c in df["cluster"].unique() if c != -1]

    if not unique_clusters:
        return ClusterResponse(clusters=[], anomalyIds=anomaly_ids)

    max_count = 0
    raw_clusters = []

    for c in unique_clusters:
        c_df = df[df["cluster"] == c]
        count = len(c_df)
        max_count = max(max_count, count)

        # Weighted centroid — high-weight incidents pull centre
        weights = c_df["combined_weight"].values
        centroid_lat = float(np.average(c_df["lat"].values, weights=weights))
        centroid_lng = float(np.average(c_df["lng"].values, weights=weights))

        dominant_cat = c_df["category"].mode()[0]
        avg_recency = float(c_df["recency"].mean())
        avg_severity = float(c_df["severity"].mean())

        raw_clusters.append({
            "lat": centroid_lat,
            "lng": centroid_lng,
            "count": count,
            "dominantCategory": dominant_cat,
            "recencyScore": avg_recency,
            "severityScore": avg_severity,
        })

    for rc in raw_clusters:
        count_score = (rc["count"] / max_count) * 100 if max_count > 0 else 0
        # Risk: frequency 50% + recency 30% + severity 20%
        risk_score = (count_score * 0.5) + (rc["recencyScore"] * 30) + (rc["severityScore"] * 20)
        results.append(ClusterResult(
            lat=rc["lat"],
            lng=rc["lng"],
            incidentCount=rc["count"],
            dominantCategory=rc["dominantCategory"],
            recencyScore=rc["recencyScore"],
            riskScore=min(100.0, risk_score),
        ))

    return ClusterResponse(clusters=results, anomalyIds=anomaly_ids)


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
