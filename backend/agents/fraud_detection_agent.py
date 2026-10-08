"""Fraud Detection Agent — multi-signal risk scoring for claims."""
import math
from datetime import datetime, timedelta

def haversine_km(lat1, lon1, lat2, lon2) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlam = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlam / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

def parse_iso(dt_val):
    if isinstance(dt_val, datetime):
        return dt_val
    if isinstance(dt_val, str):
        try:
            return datetime.fromisoformat(dt_val)
        except Exception:
            return None
    return None

async def run_fraud_check(
    worker: dict,
    trigger: dict,
    recent_claims: list,
) -> dict:
    """
    Multi-signal fraud detection.
    Returns: {fraud_score (0-1), flags, recommendation}
    """
    flags = []
    score = 0.0

    # 1. Location proximity check
    w_lat = worker.get("latitude", 0)
    w_lon = worker.get("longitude", 0)
    t_lat = trigger.get("latitude", 0)
    t_lon = trigger.get("longitude", 0)

    from services.weather_service import TN_CITIES
    city = worker.get("location", "Chennai")
    if (not t_lat or not t_lon) and city in TN_CITIES:
        t_lat, t_lon = TN_CITIES[city]

    if t_lat and t_lon and w_lat and w_lon:
        dist_km = haversine_km(w_lat, w_lon, t_lat, t_lon)
        if dist_km > 100:
            flags.append("location_mismatch")
            score += 0.4
        elif dist_km > 50:
            flags.append("location_borderline")
            score += 0.15

    # 2. Claim frequency check (last 30 days)
    now = datetime.utcnow()
    recent_30d = []
    for c in recent_claims:
        if c.get("worker_id") == worker.get("id"):
            dt = parse_iso(c.get("created_at"))
            if dt and (now - dt).days <= 30:
                recent_30d.append(c)

    if len(recent_30d) > 3:
        flags.append("high_claim_frequency")
        score += 0.3
    elif len(recent_30d) > 1:
        score += 0.05

    # 3. Duplicate claim for same event
    same_event = [
        c for c in recent_claims
        if c.get("worker_id") == worker.get("id")
        and c.get("trigger_id") == trigger.get("id")
    ]
    if same_event:
        flags.append("duplicate_claim_same_event")
        score += 0.5

    # 4. Suspicious cluster (many claims from same city in same hour)
    same_city_hour = []
    for c in recent_claims:
        if c.get("location") == worker.get("location"):
            dt = parse_iso(c.get("created_at"))
            if dt and abs((now - dt).total_seconds()) < 3600:
                same_city_hour.append(c)

    if len(same_city_hour) > 10:
        flags.append("suspicious_cluster")
        score += 0.2

    score = min(round(score, 2), 1.0)

    if score < 0.25:
        recommendation = "auto_approve"
    elif score < 0.55:
        recommendation = "review"
    else:
        recommendation = "reject"

    return {
        "fraud_score": score,
        "flags": flags,
        "recommendation": recommendation,
        "checks_run": ["location_proximity", "claim_frequency", "duplicate_detection", "cluster_analysis"],
    }
