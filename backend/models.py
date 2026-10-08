import uuid
from datetime import datetime
from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String
from database import Base


def gen_id():
    return str(uuid.uuid4())


class Worker(Base):
    __tablename__ = "workers"

    id = Column(String, primary_key=True, default=gen_id)
    name = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    occupation = Column(String, nullable=False)
    location = Column(String, nullable=False)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    daily_income = Column(Float, nullable=False)
    working_hours_start = Column(Integer, default=8)
    working_hours_end = Column(Integer, default=18)
    upi_id = Column(String, nullable=False)
    aadhaar_last4 = Column(String)
    document_type = Column(String, default="e-shram")
    verification_status = Column(String, default="pending")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    income_assessment_basis = Column(String)


class WeatherEvent(Base):
    __tablename__ = "weather_events"

    id = Column(String, primary_key=True, default=gen_id)
    location = Column(String, nullable=False)
    latitude = Column(Float)
    longitude = Column(Float)
    temperature = Column(Float)
    heat_index = Column(Float)
    humidity = Column(Float)
    rainfall_mmh = Column(Float, default=0.0)
    wind_speed_kmh = Column(Float, default=0.0)
    weather_code = Column(Integer, default=0)
    recorded_at = Column(DateTime, default=datetime.utcnow)
    is_simulated = Column(Boolean, default=False)
    risk_level = Column(String, default="safe")


class Trigger(Base):
    __tablename__ = "triggers"

    id = Column(String, primary_key=True, default=gen_id)
    event_type = Column(String, nullable=False)
    location = Column(String, nullable=False)
    trigger_value = Column(Float)
    threshold_value = Column(Float)
    duration_hours = Column(Float, default=0.0)
    affected_worker_count = Column(Integer, default=0)
    status = Column(String, default="active")
    triggered_at = Column(DateTime, default=datetime.utcnow)
    is_simulated = Column(Boolean, default=False)


class Claim(Base):
    __tablename__ = "claims"

    id = Column(String, primary_key=True)
    worker_id = Column(String, ForeignKey("workers.id"))
    trigger_id = Column(String, ForeignKey("triggers.id"))
    hazard_type = Column(String)
    trigger_value = Column(Float)
    claim_amount = Column(Float)
    fraud_score = Column(Float, default=0.0)
    fraud_flags = Column(String, default="[]")
    status = Column(String, default="pending")
    payout_status = Column(String, default="pending")
    created_at = Column(DateTime, default=datetime.utcnow)
    reviewed_at = Column(DateTime, nullable=True)
    is_simulated = Column(Boolean, default=False)


class Payout(Base):
    __tablename__ = "payouts"

    id = Column(String, primary_key=True)
    claim_id = Column(String, ForeignKey("claims.id"))
    worker_id = Column(String, ForeignKey("workers.id"))
    amount = Column(Float)
    upi_id = Column(String)
    transaction_ref = Column(String)
    status = Column(String, default="pending")
    initiated_at = Column(DateTime, default=datetime.utcnow)
    completed_at = Column(DateTime, nullable=True)
    is_simulated = Column(Boolean, default=False)
