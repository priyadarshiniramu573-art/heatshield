"""Triggers router."""
from fastapi import APIRouter, Depends
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import Trigger
from services.parametric_engine import get_thresholds
from services.weather_service import get_all_weather, TN_CITIES
from services.parametric_engine import evaluate_trigger

router = APIRouter(prefix="/api/triggers", tags=["triggers"])


@router.get("/")
async def list_triggers(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Trigger).order_by(desc(Trigger.triggered_at)).limit(50))
    triggers = result.scalars().all()
    return [_trigger_to_dict(t) for t in triggers]


@router.get("/active")
async def list_active_triggers(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Trigger).where(Trigger.status == "active").order_by(desc(Trigger.triggered_at))
    )
    triggers = result.scalars().all()
    return [_trigger_to_dict(t) for t in triggers]


@router.get("/thresholds")
async def get_all_thresholds():
    return get_thresholds()


@router.post("/evaluate")
async def evaluate_current_weather():
    """Evaluate current weather conditions against thresholds for all cities."""
    all_weather = await get_all_weather()
    results = []
    for w in all_weather:
        found = evaluate_trigger(w)
        results.append({
            "location": w["location"],
            "weather": w,
            "triggers": found,
            "trigger_count": len(found),
        })
    return results


def _trigger_to_dict(t: Trigger) -> dict:
    return {
        "id": t.id,
        "event_type": t.event_type,
        "location": t.location,
        "trigger_value": t.trigger_value,
        "threshold_value": t.threshold_value,
        "duration_hours": t.duration_hours,
        "affected_worker_count": t.affected_worker_count,
        "status": t.status,
        "triggered_at": t.triggered_at.isoformat() if t.triggered_at else None,
        "is_simulated": t.is_simulated,
    }
