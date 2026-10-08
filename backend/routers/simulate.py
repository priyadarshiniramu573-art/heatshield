"""Climate Event Simulator — the star of the hackathon demo."""
import json
import uuid
from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker, WeatherEvent, Trigger, Claim, Payout
from services.weather_service import override_simulated, TN_CITIES
from services.parametric_engine import evaluate_trigger
from services.upi_mock_service import initiate_payout
from agents.fraud_detection_agent import run_fraud_check

router = APIRouter(prefix="/api/simulate", tags=["simulate"])


class SimulateRequest(BaseModel):
    event_type: Literal["extreme_heat", "heavy_rain", "cyclone"] = "extreme_heat"
    location: str = "Madurai"
    intensity: Literal["moderate", "severe", "extreme"] = "extreme"


@router.post("/event")
async def simulate_event(req: SimulateRequest, db: AsyncSession = Depends(get_db)):
    """
    Full pipeline simulation:
    1. Create simulated weather event
    2. Evaluate parametric trigger
    3. Find affected workers
    4. Run fraud detection
    5. Create claims (auto-approve low-risk)
    6. Initiate UPI payouts
    7. Return summary
    """
    steps = []

    # Step 1: Simulated weather
    location = req.location.title() if req.location.title() in TN_CITIES else "Madurai"
    weather = override_simulated(location, req.event_type, req.intensity)
    steps.append({"step": 1, "name": "Weather Event Created", "status": "completed",
                  "detail": f"Simulated {req.event_type} at {location}: {weather.get('temperature')}°C, HI: {weather.get('heat_index')}°C"})

    # Persist weather event
    lat, lon = TN_CITIES[location]
    we = WeatherEvent(
        id=str(uuid.uuid4()),
        location=location,
        latitude=lat,
        longitude=lon,
        temperature=weather["temperature"],
        heat_index=weather["heat_index"],
        humidity=weather["humidity"],
        rainfall_mmh=weather["rainfall_mmh"],
        wind_speed_kmh=weather["wind_speed_kmh"],
        weather_code=weather.get("weather_code", 1),
        recorded_at=datetime.utcnow(),
        is_simulated=True,
        risk_level="extreme",
    )
    db.add(we)
    await db.flush()

    # Step 2: Evaluate trigger
    triggered_events = evaluate_trigger(weather)
    if not triggered_events:
        return {"error": "No trigger activated", "weather": weather}

    trig_info = triggered_events[0]
    steps.append({"step": 2, "name": "Parametric Trigger Evaluated", "status": "completed",
                  "detail": f"TRIGGER ACTIVATED: {trig_info['message']}"})

    # Count existing triggers for display
    trig_count_res = await db.execute(select(Trigger))
    trig_count = len(trig_count_res.scalars().all())

    trigger = Trigger(
        id=str(uuid.uuid4()),
        event_type=trig_info["event_type"],
        location=location,
        trigger_value=trig_info["trigger_value"],
        threshold_value=trig_info["threshold_value"],
        duration_hours=trig_info["duration_hours"],
        status="active",
        triggered_at=datetime.utcnow(),
        is_simulated=True,
    )
    db.add(trigger)
    await db.flush()

    # Step 3: Find affected workers (same city or within range)
    workers_res = await db.execute(
        select(Worker).where(Worker.location == location, Worker.is_active == True)
    )
    affected_workers = workers_res.scalars().all()

    # If no workers in that city, take any workers (for demo)
    if not affected_workers:
        workers_res = await db.execute(select(Worker).where(Worker.is_active == True).limit(5))
        affected_workers = workers_res.scalars().all()

    trigger.affected_worker_count = len(affected_workers)
    steps.append({"step": 3, "name": "Affected Workers Found", "status": "completed",
                  "detail": f"{len(affected_workers)} workers in {location} affected"})

    # Step 4: Fraud check + create claims
    existing_claims_res = await db.execute(select(Claim))
    existing_claims = [
        {
            "worker_id": c.worker_id,
            "trigger_id": c.trigger_id,
            "created_at": c.created_at,
            "location": location,
        }
        for c in existing_claims_res.scalars().all()
    ]

    steps.append({"step": 4, "name": "Fraud Detection Running", "status": "completed",
                  "detail": f"Checking {len(affected_workers)} workers for fraud signals"})

    # Step 5: Create claims
    claims_created = []
    claim_count_res = await db.execute(select(Claim))
    claim_base = len(claim_count_res.scalars().all())

    for i, w in enumerate(affected_workers):
        fraud_result = await run_fraud_check(
            worker={"id": w.id, "latitude": w.latitude, "longitude": w.longitude, "location": w.location},
            trigger={"id": trigger.id, "latitude": lat, "longitude": lon},
            recent_claims=existing_claims,
        )

        claim_id = f"HSC-{str(claim_base + i + 1).zfill(5)}"
        rec = fraud_result["recommendation"]
        status = "approved" if rec == "auto_approve" else ("review" if rec == "review" else "rejected")

        c = Claim(
            id=claim_id,
            worker_id=w.id,
            trigger_id=trigger.id,
            hazard_type=trig_info["event_type"],
            trigger_value=trig_info["trigger_value"],
            claim_amount=w.daily_income,
            fraud_score=fraud_result["fraud_score"],
            fraud_flags=json.dumps(fraud_result["flags"]),
            status=status,
            payout_status="pending" if status == "approved" else "cancelled",
            created_at=datetime.utcnow(),
            reviewed_at=datetime.utcnow() if status != "pending" else None,
            is_simulated=True,
        )
        db.add(c)
        claims_created.append({"claim_id": claim_id, "worker": w.name, "amount": w.daily_income,
                                "status": status, "fraud_score": fraud_result["fraud_score"]})

    await db.flush()
    steps.append({"step": 5, "name": "Claims Processed", "status": "completed",
                  "detail": f"{len(claims_created)} claims created, {sum(1 for c in claims_created if c['status'] == 'approved')} auto-approved"})

    # Step 6: Payouts for approved claims
    pay_count_res = await db.execute(select(Payout))
    pay_base = len(pay_count_res.scalars().all())

    payout_results = []
    total_payout = 0.0
    for i, (w, claim_info) in enumerate(zip(affected_workers, claims_created)):
        if claim_info["status"] != "approved":
            continue
        pay_result = await initiate_payout(w.upi_id, w.daily_income, claim_info["claim_id"])
        total_payout += w.daily_income if pay_result["success"] else 0

        p = Payout(
            id=f"PAY-{str(pay_base + len(payout_results) + 1).zfill(5)}",
            claim_id=claim_info["claim_id"],
            worker_id=w.id,
            amount=w.daily_income,
            upi_id=w.upi_id,
            transaction_ref=pay_result.get("transaction_ref"),
            status=pay_result["status"],
            initiated_at=datetime.utcnow(),
            completed_at=datetime.utcnow() if pay_result["success"] else None,
            is_simulated=True,
        )
        db.add(p)
        payout_results.append({
            "worker": w.name,
            "upi_id": w.upi_id,
            "amount": w.daily_income,
            "status": pay_result["status"],
            "ref": pay_result.get("transaction_ref"),
        })

    steps.append({"step": 6, "name": "UPI Payouts Initiated", "status": "completed",
                  "detail": f"₹{total_payout:.0f} disbursed to {len(payout_results)} workers"})

    await db.commit()

    return {
        "success": True,
        "trigger": {
            "id": trigger.id,
            "event_type": trigger.event_type,
            "location": location,
            "trigger_value": trig_info["trigger_value"],
            "threshold_value": trig_info["threshold_value"],
            "duration_hours": trig_info["duration_hours"],
            "status": "activated",
        },
        "weather": weather,
        "pipeline_steps": steps,
        "affected_workers_count": len(affected_workers),
        "claims_created": len(claims_created),
        "claims_auto_approved": sum(1 for c in claims_created if c["status"] == "approved"),
        "claims_for_review": sum(1 for c in claims_created if c["status"] == "review"),
        "payouts_initiated": len(payout_results),
        "total_payout_amount": total_payout,
        "claims": claims_created,
        "payouts": payout_results,
    }
