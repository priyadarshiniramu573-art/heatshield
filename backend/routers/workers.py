"""Workers router."""
import json
import uuid
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Worker, Claim, Payout
from agents.income_assessment_agent import assess_income
from agents.worker_verification_agent import verify_worker

router = APIRouter(prefix="/api/workers", tags=["workers"])


class WorkerRegisterRequest(BaseModel):
    name: str
    phone: str
    occupation: str
    location: str
    daily_income: Optional[float] = None
    working_hours_start: int = 8
    working_hours_end: int = 18
    upi_id: str
    aadhaar_last4: Optional[str] = None
    document_type: str = "e-shram"


@router.post("/register")
async def register_worker(req: WorkerRegisterRequest, db: AsyncSession = Depends(get_db)):
    # Get existing phones for duplicate check
    result = await db.execute(select(Worker.phone))
    existing_phones = [r[0] for r in result.fetchall()]

    # Run verification agent
    verification = verify_worker(req.model_dump(), existing_phones)

    # Run income assessment
    income_result = assess_income(req.occupation, req.location, req.daily_income)

    from services.weather_service import TN_CITIES
    city_coords = TN_CITIES.get(req.location, (10.5, 78.5))

    # Count existing workers for ID
    count_result = await db.execute(select(Worker))
    count = len(count_result.scalars().all())
    worker_id = f"HSW-{str(count + 1).zfill(5)}"

    worker = Worker(
        id=worker_id,
        name=req.name,
        phone=req.phone,
        occupation=req.occupation,
        location=req.location,
        latitude=city_coords[0],
        longitude=city_coords[1],
        daily_income=income_result["estimated_daily_income"],
        working_hours_start=req.working_hours_start,
        working_hours_end=req.working_hours_end,
        upi_id=req.upi_id,
        aadhaar_last4=req.aadhaar_last4,
        document_type=req.document_type,
        verification_status=verification["status"],
        income_assessment_basis=json.dumps(income_result),
    )
    db.add(worker)
    await db.commit()
    await db.refresh(worker)

    return {
        "worker_id": worker.id,
        "name": worker.name,
        "verification": verification,
        "income_assessment": income_result,
        "estimated_daily_income": income_result["estimated_daily_income"],
        "verification_status": worker.verification_status,
    }


@router.get("/")
async def list_workers(skip: int = 0, limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Worker).offset(skip).limit(limit))
    workers = result.scalars().all()
    return [_worker_to_dict(w) for w in workers]


@router.get("/{worker_id}")
async def get_worker(worker_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Worker).where(Worker.id == worker_id))
    w = result.scalar_one_or_none()
    if not w:
        raise HTTPException(404, "Worker not found")
    return _worker_to_dict(w)


@router.get("/{worker_id}/claims")
async def get_worker_claims(worker_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Claim).where(Claim.worker_id == worker_id))
    claims = result.scalars().all()
    return [_claim_to_dict(c) for c in claims]


@router.get("/{worker_id}/payouts")
async def get_worker_payouts(worker_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Payout).where(Payout.worker_id == worker_id))
    payouts = result.scalars().all()
    return [_payout_to_dict(p) for p in payouts]


@router.patch("/{worker_id}/verify")
async def verify_worker_manual(worker_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Worker).where(Worker.id == worker_id))
    w = result.scalar_one_or_none()
    if not w:
        raise HTTPException(404, "Worker not found")
    w.verification_status = "verified"
    await db.commit()
    return {"status": "verified", "worker_id": worker_id}


def _worker_to_dict(w: Worker) -> dict:
    return {
        "id": w.id,
        "name": w.name,
        "phone": w.phone,
        "occupation": w.occupation,
        "location": w.location,
        "latitude": w.latitude,
        "longitude": w.longitude,
        "daily_income": w.daily_income,
        "working_hours_start": w.working_hours_start,
        "working_hours_end": w.working_hours_end,
        "upi_id": w.upi_id,
        "aadhaar_last4": w.aadhaar_last4,
        "document_type": w.document_type,
        "verification_status": w.verification_status,
        "is_active": w.is_active,
        "created_at": w.created_at.isoformat() if w.created_at else None,
        "income_assessment_basis": json.loads(w.income_assessment_basis) if w.income_assessment_basis else None,
    }


def _claim_to_dict(c: Claim) -> dict:
    return {
        "id": c.id,
        "worker_id": c.worker_id,
        "trigger_id": c.trigger_id,
        "hazard_type": c.hazard_type,
        "trigger_value": c.trigger_value,
        "claim_amount": c.claim_amount,
        "fraud_score": c.fraud_score,
        "fraud_flags": json.loads(c.fraud_flags) if c.fraud_flags else [],
        "status": c.status,
        "payout_status": c.payout_status,
        "created_at": c.created_at.isoformat() if c.created_at else None,
        "is_simulated": c.is_simulated,
    }


def _payout_to_dict(p: Payout) -> dict:
    return {
        "id": p.id,
        "claim_id": p.claim_id,
        "worker_id": p.worker_id,
        "amount": p.amount,
        "upi_id": p.upi_id,
        "transaction_ref": p.transaction_ref,
        "status": p.status,
        "initiated_at": p.initiated_at.isoformat() if p.initiated_at else None,
        "completed_at": p.completed_at.isoformat() if p.completed_at else None,
        "is_simulated": p.is_simulated,
    }
