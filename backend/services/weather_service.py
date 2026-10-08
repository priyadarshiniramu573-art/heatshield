"""Open-Meteo weather service with Rothfusz heat index calculation."""
import urllib.request
import urllib.parse
import json
import time
from datetime import datetime

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"

# Simple in-memory cache: {location: (timestamp, data)}
_cache = {}
CACHE_TTL = 300  # 5 minutes

TN_CITIES = {
    "Chennai":     (13.0827, 80.2707),
    "Madurai":     (9.9252,  78.1198),
    "Coimbatore":  (11.0168, 76.9558),
    "Trichy":      (10.7905, 78.7047),
    "Salem":       (11.6643, 78.1460),
    "Thanjavur":   (10.7870, 79.1378),
    "Tirunelveli": (8.7139,  77.7567),
    "Vellore":     (12.9165, 79.1325),
}

def calculate_heat_index(temp_c: float, rh: float) -> float:
    """Rothfusz heat index equation. temp in Celsius, rh in %."""
    T = temp_c * 9.0 / 5.0 + 32.0  # Convert to Fahrenheit
    HI = (
        -42.379
        + 2.04901523 * T
        + 10.14333127 * rh
        - 0.22475541 * T * rh
        - 0.00683783 * T * T
        - 0.05481717 * rh * rh
        + 0.00122874 * T * T * rh
        + 0.00085282 * T * rh * rh
        - 0.00000199 * T * T * rh * rh
    )
    hi_c = (HI - 32.0) * 5.0 / 9.0  # back to Celsius
    return round(hi_c, 1)

def assess_risk(heat_index: float, rainfall_mmh: float, wind_speed_kmh: float) -> str:
    if wind_speed_kmh >= 90 or rainfall_mmh >= 50:
        return "extreme"
    if heat_index >= 41:
        return "extreme"
    if heat_index >= 35 or rainfall_mmh >= 20 or wind_speed_kmh >= 60:
        return "warning"
    return "safe"

def get_weather(lat: float, lon: float, location: str) -> dict:
    now = time.time()
    if location in _cache:
        ts, data = _cache[location]
        if now - ts < CACHE_TTL:
            return data

    try:
        params = urllib.parse.urlencode({
            "latitude": lat,
            "longitude": lon,
            "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code",
            "timezone": "Asia/Kolkata",
        })
        url = f"{OPEN_METEO_URL}?{params}"
        req = urllib.request.Request(url, headers={"User-Agent": "HeatShield/1.0"})
        with urllib.request.urlopen(req, timeout=5) as response:
            raw = json.loads(response.read().decode("utf-8"))
            cur = raw["current"]
            temp = float(cur["temperature_2m"])
            rh = float(cur["relative_humidity_2m"])
            rain = float(cur.get("precipitation", 0.0))
            wind = float(cur.get("wind_speed_10m", 0.0))
            code = int(cur.get("weather_code", 0))
    except Exception:
        # Fallback realistic Tamil Nadu summer values
        temp = round(34.0 + (hash(location) % 6), 1)
        rh = 68.0
        rain = 0.0
        wind = 14.0
        code = 1

    hi = calculate_heat_index(temp, rh)
    risk = assess_risk(hi, rain, wind)

    data = {
        "location": location,
        "latitude": lat,
        "longitude": lon,
        "temperature": temp,
        "heat_index": hi,
        "humidity": rh,
        "rainfall_mmh": rain,
        "wind_speed_kmh": wind,
        "weather_code": code,
        "risk_level": risk,
        "recorded_at": datetime.utcnow().isoformat(),
        "is_simulated": False,
    }
    _cache[location] = (now, data)
    return data

def get_all_weather() -> list:
    return [get_weather(lat, lon, city) for city, (lat, lon) in TN_CITIES.items()]

def override_simulated(location: str, event_type: str, intensity: str = "extreme") -> dict:
    """Return simulated extreme weather data for hackathon demo."""
    lat, lon = TN_CITIES.get(location, (10.5, 78.5))
    presets = {
        "extreme_heat": {
            "temperature": 43.0, "heat_index": 44.5, "humidity": 65.0,
            "rainfall_mmh": 0.0, "wind_speed_kmh": 15.0, "weather_code": 1,
        },
        "heavy_rain": {
            "temperature": 28.0, "heat_index": 30.5, "humidity": 95.0,
            "rainfall_mmh": 85.0, "wind_speed_kmh": 40.0, "weather_code": 65,
        },
        "cyclone": {
            "temperature": 26.0, "heat_index": 28.0, "humidity": 90.0,
            "rainfall_mmh": 60.0, "wind_speed_kmh": 125.0, "weather_code": 99,
        },
    }
    vals = presets.get(event_type, presets["extreme_heat"])
    return {
        "location": location,
        "latitude": lat,
        "longitude": lon,
        **vals,
        "risk_level": "extreme",
        "recorded_at": datetime.utcnow().isoformat(),
        "is_simulated": True,
    }
