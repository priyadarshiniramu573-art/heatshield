"""Parametric trigger rule engine."""

THRESHOLDS = {
    "extreme_heat": {
        "metric": "heat_index",
        "value": 41.0,
        "duration_hours": 3.0,
        "label": "Heat Index",
        "unit": "°C",
    },
    "heavy_rain": {
        "metric": "rainfall_mmh",
        "value": 50.0,
        "duration_hours": 1.0,
        "label": "Rainfall",
        "unit": "mm/hr",
    },
    "cyclone": {
        "metric": "wind_speed_kmh",
        "value": 90.0,
        "duration_hours": 0.5,
        "label": "Wind Speed",
        "unit": "km/h",
    },
}


def evaluate_trigger(weather: dict) -> list[dict]:
    """
    Returns list of triggered events for given weather snapshot.
    Each item: {event_type, trigger_value, threshold_value, duration_hours, message}
    """
    triggers = []

    hi = weather.get("heat_index", 0)
    rain = weather.get("rainfall_mmh", 0)
    wind = weather.get("wind_speed_kmh", 0)

    if hi >= THRESHOLDS["extreme_heat"]["value"]:
        excess = hi - THRESHOLDS["extreme_heat"]["value"]
        duration = round(THRESHOLDS["extreme_heat"]["duration_hours"] + excess * 0.1, 1)
        triggers.append({
            "event_type": "extreme_heat",
            "trigger_value": hi,
            "threshold_value": THRESHOLDS["extreme_heat"]["value"],
            "duration_hours": duration,
            "message": f"Heat Index {hi}°C exceeds threshold of {THRESHOLDS['extreme_heat']['value']}°C",
        })

    if rain >= THRESHOLDS["heavy_rain"]["value"]:
        triggers.append({
            "event_type": "heavy_rain",
            "trigger_value": rain,
            "threshold_value": THRESHOLDS["heavy_rain"]["value"],
            "duration_hours": 1.5,
            "message": f"Rainfall {rain}mm/hr exceeds threshold of {THRESHOLDS['heavy_rain']['value']}mm/hr",
        })

    if wind >= THRESHOLDS["cyclone"]["value"]:
        triggers.append({
            "event_type": "cyclone",
            "trigger_value": wind,
            "threshold_value": THRESHOLDS["cyclone"]["value"],
            "duration_hours": 1.0,
            "message": f"Wind speed {wind}km/h exceeds threshold of {THRESHOLDS['cyclone']['value']}km/h",
        })

    return triggers


def get_thresholds():
    return THRESHOLDS
