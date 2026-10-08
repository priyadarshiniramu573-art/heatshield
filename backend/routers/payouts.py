"""Payouts router."""
from datetime import datetime, timedelta
from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Payout, Claim, Worker
from services.upi_mock_service import initiate_payout

router = APIRouter(prefix="/api/payouts", tags=["payouts"])


@router.get("/")
async def list_payouts(limit: int = 50, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Payout).order_by(desc(Payout.initiated_at)).limit(limit)
    )
    payouts = result.scalars().all()
    enriched = []
    for p in payouts:
        pd = _payout_to_dict(p)
        w_res = await db.execute(select(Worker).where(Worker.id == p.worker_id))
        w = w_res.scalar_one_or_none()
        if w:
            pd["worker_name"] = w.name
            pd["worker_occupation"] = w.occupation
        enriched.append(pd)
    return enriched


@router.get("/summary")
async def get_payout_summary(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Payout))
    payouts = result.scalars().all()
    total = sum(p.amount for p in payouts if p.status == "completed")
    by_status = defaultdict(int)
    for p in payouts:
        by_status[p.status] += 1

    # Last 14 days daily totals
    daily = {}
    for i in range(14):
        day = (datetime.utcnow() - timedelta(days=13 - i)).strftime("%Y-%m-%d")
        daily[day] = 0.0
    for p in payouts:
        if p.status == "completed" and p.completed_at:
            day = p.completed_at.strftime("%Y-%m-%d")
            if day in daily:
                daily[day] += p.amount

    return {
        "total_amount": total,
        "total_count": len(payouts),
        "completed_count": by_status.get("completed", 0),
        "failed_count": by_status.get("failed", 0),
        "by_status": dict(by_status),
        "daily_totals": [{"date": d, "amount": v} for d, v in sorted(daily.items())],
    }


@router.post("/{claim_id}/retry")
async def retry_payout(claim_id: str, db: AsyncSession = Depends(get_db)):
    from models import Claim
    c_res = await db.execute(select(Claim).where(Claim.id == claim_id))
    c = c_res.scalar_one_or_none()
    if not c:
        from fastapi import HTTPException
        raise HTTPException(404, "Claim not found")

    w_res = await db.execute(select(Worker).where(Worker.id == c.worker_id))
    w = w_res.scalar_one_or_none()

    result = await initiate_payout(w.upi_id if w else "unknown@upi", c.claim_amount, claim_id)
    c.payout_status = result["status"]
    await db.commit()
    return result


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
