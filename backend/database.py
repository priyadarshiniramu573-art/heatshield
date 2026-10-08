"""SQLite database manager using Python standard library sqlite3.
Thread-safe and fully compatible with Windows WDAC / AppLocker policies.
"""
import sqlite3
import os
import json
from contextlib import contextmanager

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "heatshield.db")

def dict_factory(cursor, row):
    d = {}
    for idx, col in enumerate(cursor.description):
        d[col[0]] = row[idx]
    return d

@contextmanager
def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = dict_factory
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def init_db():
    with get_db() as conn:
        cursor = conn.cursor()
        
        # Workers table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS workers (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            occupation TEXT NOT NULL,
            location TEXT NOT NULL,
            latitude REAL NOT NULL,
            longitude REAL NOT NULL,
            daily_income REAL NOT NULL,
            working_hours_start INTEGER DEFAULT 8,
            working_hours_end INTEGER DEFAULT 18,
            upi_id TEXT NOT NULL,
            aadhaar_last4 TEXT,
            document_type TEXT DEFAULT 'e-shram',
            verification_status TEXT DEFAULT 'pending',
            is_active INTEGER DEFAULT 1,
            created_at TEXT NOT NULL,
            income_assessment_basis TEXT,
            document_image TEXT,
            ocr_data TEXT
        )
        """)

        # Add columns if migrating from earlier schema
        for col, col_type in [("document_image", "TEXT"), ("ocr_data", "TEXT")]:
            try:
                cursor.execute(f"ALTER TABLE workers ADD COLUMN {col} {col_type}")
            except Exception:
                pass

        # Weather events table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS weather_events (
            id TEXT PRIMARY KEY,
            location TEXT NOT NULL,
            latitude REAL,
            longitude REAL,
            temperature REAL,
            heat_index REAL,
            humidity REAL,
            rainfall_mmh REAL DEFAULT 0.0,
            wind_speed_kmh REAL DEFAULT 0.0,
            weather_code INTEGER DEFAULT 0,
            recorded_at TEXT NOT NULL,
            is_simulated INTEGER DEFAULT 0,
            risk_level TEXT DEFAULT 'safe'
        )
        """)

        # Triggers table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS triggers (
            id TEXT PRIMARY KEY,
            event_type TEXT NOT NULL,
            location TEXT NOT NULL,
            trigger_value REAL,
            threshold_value REAL,
            duration_hours REAL DEFAULT 0.0,
            affected_worker_count INTEGER DEFAULT 0,
            status TEXT DEFAULT 'active',
            triggered_at TEXT NOT NULL,
            is_simulated INTEGER DEFAULT 0
        )
        """)

        # Claims table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS claims (
            id TEXT PRIMARY KEY,
            worker_id TEXT NOT NULL,
            trigger_id TEXT NOT NULL,
            hazard_type TEXT,
            trigger_value REAL,
            claim_amount REAL,
            fraud_score REAL DEFAULT 0.0,
            fraud_flags TEXT DEFAULT '[]',
            status TEXT DEFAULT 'pending',
            payout_status TEXT DEFAULT 'pending',
            created_at TEXT NOT NULL,
            reviewed_at TEXT,
            is_simulated INTEGER DEFAULT 0
        )
        """)

        # Payouts table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS payouts (
            id TEXT PRIMARY KEY,
            claim_id TEXT NOT NULL,
            worker_id TEXT NOT NULL,
            amount REAL,
            upi_id TEXT,
            transaction_ref TEXT,
            status TEXT DEFAULT 'pending',
            initiated_at TEXT NOT NULL,
            completed_at TEXT,
            is_simulated INTEGER DEFAULT 0
        )
        """)
