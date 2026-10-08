"""Admin dashboard stats router."""
from collections import defaultdict
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker, Claim, Payout, Trigger, WeatherEvent
from services.weather_service import TN_CITIES

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/stats")
async def get_admin_stats(db: AsyncSession = Depends(get_db)):
    # Workers
    workers_res = await db.execute(select(Worker))
    workers = workers_res.scalars().all()
    total_workers = len(workers)
    verified_workers = sum(1 for w in workers if w.verification_status == "verified")

    # Claims
    claims_res = await db.execute(select(Claim))
    claims = claims_res.scalars().all()
    total_claims = len(claims)
    approved_claims = sum(1 for c in claims if c.status == "approved")
    fraud_cases = sum(1 for c in claims if c.fraud_score and c.fraud_score > 0.3)
    pending_review = sum(1 for c in claims if c.status == "review")

    # Payouts
    payouts_res = await db.execute(select(Payout))
    payouts = payouts_res.scalars().all()
    total_payout_amount = sum(p.amount for p in payouts if p.status == "completed")

    # 7-day payouts
    seven_days_ago = datetime.utcnow() - timedelta(days=7)
    recent_payouts = [p for p in payouts if p.initiated_at and p.initiated_at >= seven_days_ago]
    recent_payout_amount = sum(p.amount for p in recent_payouts if p.status == "completed")

    # Triggers
    triggers_res = await db.execute(select(Trigger))
    triggers = triggers_res.scalars().all()
    active_triggers = sum(1 for t in triggers if t.status == "active")

    # Claims by status
    claims_by_status = defaultdict(int)
    for c in claims:
        claims_by_status[c.status] += 1

    # Claims by hazard
    claims_by_hazard = defaultdict(int)
    for c in claims:
        if c.hazard_type:
            claims_by_hazard[c.hazard_type] += 1

    # Daily payouts (last 14 days)
    daily_payouts = {}
    for i in range(14):
        day = (datetime.utcnow() - timedelta(days=13 - i)).strftime("%Y-%m-%d")
        daily_payouts[day] = {"amount": 0.0, "count": 0}
    for p in payouts:
        if p.status == "completed" and p.completed_at:
            day = p.completed_at.strftime("%Y-%m-%d")
            if day in daily_payouts:
                daily_payouts[day]["amount"] += p.amount
                daily_payouts[day]["count"] += 1

    return {
        "total_workers": total_workers,
        "verified_workers": verified_workers,
        "active_triggers": active_triggers,
        "total_claims": total_claims,
        "approved_claims": approved_claims,
        "pending_review": pending_review,
        "fraud_cases": fraud_cases,
        "total_payout_amount": total_payout_amount,
        "recent_payout_amount_7d": recent_payout_amount,
        "recent_payouts_count_7d": len(recent_payouts),
        "claims_by_status": dict(claims_by_status),
        "claims_by_hazard": dict(claims_by_hazard),
        "daily_payouts": [
            {"date": d, "amount": v["amount"], "count": v["count"]}
            for d, v in sorted(daily_payouts.items())
        ],
    }


@router.get("/map-data")
async def get_map_data(db: AsyncSession = Depends(get_db)):
    """Worker locations with current risk status for the map."""
    workers_res = await db.execute(select(Worker).where(Worker.is_active == True))
    workers = workers_res.scalars().all()

    # Get recent simulated events to determine risk
    events_res = await db.execute(
        select(WeatherEvent).where(WeatherEvent.is_simulated == True)
        .order_by(WeatherEvent.recorded_at.desc())
        .limit(10)
    )
    recent_sim = {e.location: e.risk_level for e in events_res.scalars().all()}

    result = []
    for w in workers:
        risk = recent_sim.get(w.location, "safe")
        result.append({
            "id": w.id,
            "name": w.name,
            "occupation": w.occupation,
            "location": w.location,
            "latitude": w.latitude,
            "longitude": w.longitude,
            "daily_income": w.daily_income,
            "risk_level": risk,
            "verification_status": w.verification_status,
        })

    # City-level risk summary
    city_risks = {}
    for city, (lat, lon) in TN_CITIES.items():
        city_risks[city] = {
            "latitude": lat,
            "longitude": lon,
            "risk_level": recent_sim.get(city, "safe"),
            "worker_count": sum(1 for w in workers if w.location == city),
        }

    return {"workers": result, "city_risks": city_risks}
