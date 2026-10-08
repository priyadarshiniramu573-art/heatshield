"""Claims router."""
import json
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Claim, Worker, Trigger, Payout
from services.upi_mock_service import initiate_payout

router = APIRouter(prefix="/api/claims", tags=["claims"])


@router.get("/")
async def list_claims(skip: int = 0, limit: int = 100, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Claim).order_by(desc(Claim.created_at)).offset(skip).limit(limit)
    )
    claims = result.scalars().all()

    enriched = []
    for c in claims:
        cd = _claim_to_dict(c)
        # Attach worker name
        w_res = await db.execute(select(Worker).where(Worker.id == c.worker_id))
        w = w_res.scalar_one_or_none()
        if w:
            cd["worker_name"] = w.name
            cd["worker_occupation"] = w.occupation
            cd["worker_location"] = w.location
            cd["worker_upi_id"] = w.upi_id
        enriched.append(cd)
    return enriched


@router.get("/{claim_id}")
async def get_claim(claim_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Claim).where(Claim.id == claim_id))
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(404, "Claim not found")
    return _claim_to_dict(c)


@router.patch("/{claim_id}/approve")
async def approve_claim(claim_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Claim).where(Claim.id == claim_id))
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(404, "Claim not found")

    c.status = "approved"
    c.reviewed_at = datetime.utcnow()

    # Get worker UPI
    w_res = await db.execute(select(Worker).where(Worker.id == c.worker_id))
    w = w_res.scalar_one_or_none()

    payout_result = None
    if w:
        payout_result = await initiate_payout(w.upi_id, c.claim_amount, claim_id)
        c.payout_status = payout_result["status"]

        # Count existing payouts for ID
        pay_count_res = await db.execute(select(Payout))
        pay_count = len(pay_count_res.scalars().all())

        p = Payout(
            id=f"PAY-{str(pay_count + 1).zfill(5)}",
            claim_id=claim_id,
            worker_id=w.id,
            amount=c.claim_amount,
            upi_id=w.upi_id,
            transaction_ref=payout_result.get("transaction_ref"),
            status=payout_result["status"],
            initiated_at=datetime.utcnow(),
            completed_at=datetime.utcnow() if payout_result["success"] else None,
        )
        db.add(p)

    await db.commit()
    return {"status": "approved", "payout": payout_result}


@router.patch("/{claim_id}/reject")
async def reject_claim(claim_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Claim).where(Claim.id == claim_id))
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(404, "Claim not found")

    c.status = "rejected"
    c.payout_status = "cancelled"
    c.reviewed_at = datetime.utcnow()
    await db.commit()
    return {"status": "rejected"}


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
        "reviewed_at": c.reviewed_at.isoformat() if c.reviewed_at else None,
        "is_simulated": c.is_simulated,
    }
