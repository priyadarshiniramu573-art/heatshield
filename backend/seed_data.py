"""Seed 20 synthetic Tamil Nadu workers and historical data."""
import json
import random
import uuid
from datetime import datetime, timedelta

from database import get_db, init_db
from services.weather_service import TN_CITIES

OCCUPATIONS = {
    "construction_worker":  (550, 750),
    "street_vendor":        (400, 600),
    "delivery_rider":       (500, 700),
    "fisherfolk":           (600, 900),
    "auto_rickshaw_driver": (450, 650),
    "daily_wage_farmer":    (400, 550),
    "domestic_worker":      (350, 500),
    "brick_kiln_worker":    (500, 700),
}

NAMES = [
    "Murugan Rajan", "Kavitha Selvam", "Suresh Pandian", "Anitha Krishnan",
    "Ramesh Natarajan", "Priya Venkatesh", "Karthik Subramanian", "Lakshmi Moorthy",
    "Vijayakumar Pillai", "Saranya Durai", "Senthil Kumar", "Meenakshi Arumugam",
    "Balasubramanian R", "Geetha Chandrasekaran", "Arun Murugesan", "Parvathi Ramasamy",
    "Manikandan Srinivasan", "Rekha Thilagam", "Perumal Veerasamy", "Usha Govindarajan",
]

def rand_income(occ):
    lo, hi = OCCUPATIONS[occ]
    return float(round(random.uniform(lo, hi), -1))

def rand_upi(name):
    first = name.split()[0].lower()
    return f"{first}{random.randint(100, 999)}@upi"

def rand_phone():
    return f"9{random.randint(100000000, 999999999)}"

def seed():
    init_db()
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) as count FROM workers")
        row = cursor.fetchone()
        if row and row["count"] > 0:
            print(f"Database already seeded ({row['count']} workers), skipping.")
            return

        cities = list(TN_CITIES.keys())
        occs = list(OCCUPATIONS.keys())
        workers = []

        for i, name in enumerate(NAMES):
            city = cities[i % len(cities)]
            lat, lon = TN_CITIES[city]
            occ = occs[i % len(occs)]
            income = rand_income(occ)
            w_id = f"HSW-{str(i+1).zfill(5)}"
            now_iso = datetime.utcnow().isoformat()
            
            basis = json.dumps({
                "method": "occupation_location_model",
                "confidence": round(random.uniform(0.78, 0.95), 2),
                "factors": ["occupation_baseline", "location_multiplier", "seasonal_adjustment"],
            })

            cursor.execute("""
            INSERT INTO workers (
                id, name, phone, occupation, location, latitude, longitude,
                daily_income, working_hours_start, working_hours_end, upi_id,
                aadhaar_last4, document_type, verification_status, is_active,
                created_at, income_assessment_basis
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                w_id, name, rand_phone(), occ, city,
                lat + random.uniform(-0.03, 0.03),
                lon + random.uniform(-0.03, 0.03),
                income,
                7 if occ in ["fisherfolk", "daily_wage_farmer"] else 8,
                17 if occ == "fisherfolk" else 18,
                rand_upi(name),
                str(random.randint(1000, 9999)),
                "e-shram",
                "verified",
                1,
                now_iso,
                basis
            ))
            workers.append({"id": w_id, "name": name, "daily_income": income, "upi_id": rand_upi(name), "city": city})

        # Historical weather events
        historical_weather = [
            ("Madurai", 43.2, 44.1, 62.0, 0.0, 15.0, "extreme", 7),
            ("Chennai", 28.5, 31.0, 94.0, 65.0, 42.0, "extreme", 5),
            ("Trichy",  42.1, 43.5, 60.0, 0.0, 18.0, "extreme", 3),
        ]
        for city, temp, hi, rh, rain, wind, risk, days_ago in historical_weather:
            lat, lon = TN_CITIES[city]
            ts = (datetime.utcnow() - timedelta(days=days_ago)).isoformat()
            cursor.execute("""
            INSERT INTO weather_events (
                id, location, latitude, longitude, temperature, heat_index,
                humidity, rainfall_mmh, wind_speed_kmh, weather_code,
                recorded_at, is_simulated, risk_level
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                str(uuid.uuid4()), city, lat, lon, temp, hi, rh, rain, wind, 1, ts, 0, risk
            ))

        # Historical triggers
        historical_triggers = [
            (str(uuid.uuid4()), "extreme_heat", "Madurai", 43.2, 41.0, 3.5, 4, "resolved", 7),
            (str(uuid.uuid4()), "heavy_rain",   "Chennai", 65.0, 50.0, 2.0, 5, "resolved", 5),
            (str(uuid.uuid4()), "extreme_heat", "Trichy",  42.1, 41.0, 3.1, 3, "resolved", 3),
        ]
        for t_id, etype, city, tval, thval, dur, wcount, stat, days_ago in historical_triggers:
            ts = (datetime.utcnow() - timedelta(days=days_ago)).isoformat()
            cursor.execute("""
            INSERT INTO triggers (
                id, event_type, location, trigger_value, threshold_value,
                duration_hours, affected_worker_count, status, triggered_at, is_simulated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                t_id, etype, city, tval, thval, dur, wcount, stat, ts, 0
            ))

        # Historical claims & payouts
        for idx in range(8):
            w = workers[idx]
            t_id, etype, city, tval, _, _, _, _, days_ago = historical_triggers[idx % len(historical_triggers)]
            c_id = f"HSC-{str(idx+1).zfill(5)}"
            p_id = f"PAY-{str(idx+1).zfill(5)}"
            created_ts = (datetime.utcnow() - timedelta(days=days_ago, minutes=30)).isoformat()
            paid_ts = (datetime.utcnow() - timedelta(days=days_ago, minutes=15)).isoformat()

            cursor.execute("""
            INSERT INTO claims (
                id, worker_id, trigger_id, hazard_type, trigger_value,
                claim_amount, fraud_score, fraud_flags, status, payout_status,
                created_at, reviewed_at, is_simulated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                c_id, w["id"], t_id, etype, tval, w["daily_income"],
                round(random.uniform(0.04, 0.16), 2),
                "[]", "approved", "completed", created_ts, paid_ts, 0
            ))

            cursor.execute("""
            INSERT INTO payouts (
                id, claim_id, worker_id, amount, upi_id, transaction_ref,
                status, initiated_at, completed_at, is_simulated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                p_id, c_id, w["id"], w["daily_income"], w["upi_id"],
                f"UPI{random.randint(1000000000, 9999999999)}",
                "completed", created_ts, paid_ts, 0
            ))

        print(f"Seeded 20 workers, 3 historical triggers, and 8 completed claims/payouts.")

if __name__ == "__main__":
    seed()
