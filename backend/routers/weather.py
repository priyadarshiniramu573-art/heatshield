"""Weather router."""
from fastapi import APIRouter, Depends
from sqlalchemy import select, desc
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models import WeatherEvent
from services.weather_service import get_all_weather, get_weather, TN_CITIES

router = APIRouter(prefix="/api/weather", tags=["weather"])


@router.get("/current")
async def get_current_weather():
    data = await get_all_weather()
    return data


@router.get("/history")
async def get_weather_history(limit: int = 20, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(WeatherEvent).order_by(desc(WeatherEvent.recorded_at)).limit(limit)
    )
    events = result.scalars().all()
    return [_event_to_dict(e) for e in events]


@router.get("/{location}")
async def get_location_weather(location: str):
    city = location.title()
    if city not in TN_CITIES:
        # default to Chennai
        city = "Chennai"
    lat, lon = TN_CITIES[city]
    return await get_weather(lat, lon, city)


def _event_to_dict(e: WeatherEvent) -> dict:
    return {
        "id": e.id,
        "location": e.location,
        "latitude": e.latitude,
        "longitude": e.longitude,
        "temperature": e.temperature,
        "heat_index": e.heat_index,
        "humidity": e.humidity,
        "rainfall_mmh": e.rainfall_mmh,
        "wind_speed_kmh": e.wind_speed_kmh,
        "risk_level": e.risk_level,
        "recorded_at": e.recorded_at.isoformat() if e.recorded_at else None,
        "is_simulated": e.is_simulated,
    }
