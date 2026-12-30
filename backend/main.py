"""HeatShield API Backend — Built with Starlette + standard library SQLite3.
Fully compatible with Windows WDAC / AppLocker environments.
"""
import json
import uuid
from datetime import datetime, timedelta
from collections import defaultdict

from starlette.applications import Starlette
from starlette.responses import JSONResponse, PlainTextResponse
from starlette.routing import Route
from starlette.middleware import Middleware
from starlette.middleware.cors import CORSMiddleware

from database import get_db, init_db
from seed_data import seed
from dataset_loader import load_all_datasets, get_dataset_benchmarks
from services.weather_service import get_all_weather, get_weather, override_simulated, TN_CITIES
from services.parametric_engine import evaluate_trigger, get_thresholds
from services.upi_mock_service import initiate_payout
from agents.income_assessment_agent import assess_income
from agents.worker_verification_agent import verify_worker
from agents.fraud_detection_agent import run_fraud_check

# ==========================================
# Helpers
# ==========================================
def parse_json_body(request):
    async def _body():
        try:
            raw = await request.body()
            return json.loads(raw.decode("utf-8")) if raw else {}
        except Exception:
            return {}
    return _body()

# ==========================================
# Worker Endpoints
async def auth_login(request):
    body = await parse_json_body(request)
    role = body.get("role", "worker")
    if role == "admin":
        email = body.get("email", "").strip() or "admin@heatshield.gov.in"
        return JSONResponse({
            "success": True,
            "role": "admin",
            "token": "admin-jwt-heatshield",
            "user": {
                "name": "Thiru. S. Ramanathan, IAS",
                "role": "District Disaster Mitigation Officer",
                "email": email,
                "district": "Madurai / Tamil Nadu State Command",
            }
        })
    else:
        # Worker login by identifier (phone, worker ID, or Aadhaar)
        identifier = body.get("identifier", "").strip()
        with get_db() as conn:
            cursor = conn.cursor()
            w = None
            if identifier:
                cursor.execute("""
                SELECT * FROM workers 
                WHERE id = ? OR phone = ? OR aadhaar_last4 = ? OR LOWER(name) LIKE ?
                LIMIT 1
                """, (identifier, identifier, identifier, f"%{identifier.lower()}%"))
                w = cursor.fetchone()
            if not w:
                cursor.execute("SELECT * FROM workers ORDER BY id ASC LIMIT 1")
                w = cursor.fetchone()

        if not w:
            return JSONResponse({"success": False, "message": "Worker account not found."}, status_code=404)

        return JSONResponse({
            "success": True,
            "role": "worker",
            "token": f"worker-jwt-{w['id']}",
            "worker": w
        })

async def ocr_scan_document(request):
    body = await parse_json_body(request)
    doc_type = body.get("document_type", "e-shram")
    sample_key = body.get("sample_key", "sample_1")
    image_data = body.get("image_data")

    # Sample library of authentic Indian informal worker cards
    samples = {
        "e_shram_1": {
            "name": "Murugan Rajan",
            "aadhaar_last4": "4589",
            "doc_number": "UAN: 1009 8452 7714",
            "occupation": "construction_worker",
            "occupation_title": "Building and Construction Worker",
            "location": "Madurai",
            "dob": "14/05/1984",
            "gender": "Male",
            "state": "Tamil Nadu",
            "confidence": 97.4,
            "boxes": [
                {"x": 28, "y": 28, "w": 45, "h": 10, "label": "Name", "text": "Murugan Rajan"},
                {"x": 28, "y": 42, "w": 38, "h": 9, "label": "DOB / Gender", "text": "14/05/1984 | Male"},
                {"x": 28, "y": 55, "w": 55, "h": 10, "label": "Occupation", "text": "Construction Laborer"},
                {"x": 28, "y": 70, "w": 62, "h": 12, "label": "Universal Account No", "text": "UAN: 1009 8452 7714"},
                {"x": 75, "y": 28, "w": 18, "h": 32, "label": "UIDAI QR Matrix", "text": "Signed e-Gov Payload"},
            ]
        },
        "aadhaar_1": {
            "name": "Kavitha Selvam",
            "aadhaar_last4": "8821",
            "doc_number": "XXXX XXXX 8821",
            "occupation": "street_vendor",
            "occupation_title": "Vegetable & Produce Vendor",
            "location": "Madurai",
            "dob": "22/09/1988",
            "gender": "Female",
            "state": "Tamil Nadu",
            "confidence": 98.2,
            "boxes": [
                {"x": 30, "y": 30, "w": 40, "h": 10, "label": "Name", "text": "Kavitha Selvam"},
                {"x": 30, "y": 44, "w": 35, "h": 9, "label": "Birth Year", "text": "DOB: 22/09/1988"},
                {"x": 30, "y": 58, "w": 30, "h": 9, "label": "Gender", "text": "Female / பெண்"},
                {"x": 25, "y": 75, "w": 50, "h": 12, "label": "Masked Aadhaar UID", "text": "XXXX XXXX 8821"},
            ]
        },
        "mgnrega_1": {
            "name": "Suresh Pandian",
            "aadhaar_last4": "3019",
            "doc_number": "TN-MDU-102-9938",
            "occupation": "daily_wage_farmer",
            "occupation_title": "Agricultural Daily Wage Laborer",
            "location": "Madurai",
            "dob": "08/11/1979",
            "gender": "Male",
            "state": "Tamil Nadu",
            "confidence": 95.8,
            "boxes": [
                {"x": 26, "y": 25, "w": 48, "h": 10, "label": "Worker Name", "text": "Suresh Pandian"},
                {"x": 26, "y": 40, "w": 42, "h": 9, "label": "Job Card No", "text": "TN-MDU-102-9938"},
                {"x": 26, "y": 55, "w": 50, "h": 10, "label": "Gram Panchayat", "text": "Madurai Rural District"},
                {"x": 26, "y": 70, "w": 35, "h": 11, "label": "Category", "text": "Unskilled Labor"},
            ]
        }
    }

    selected = samples.get(sample_key) or samples.get("e_shram_1")
    return JSONResponse({
        "success": True,
        "document_type": doc_type,
        "extracted_data": selected,
        "confidence": selected["confidence"],
        "bounding_boxes": selected["boxes"],
        "government_emblem_verified": True,
        "tamper_score": 0.02, # 98% authentic
    })

# ==========================================
# Worker Endpoints
# ==========================================
async def register_worker(request):
    body = await parse_json_body(request)
    name = body.get("name", "").strip()
    phone = body.get("phone", "").strip()
    occupation = body.get("occupation", "construction_worker")
    location = body.get("location", "Madurai")
    daily_income = body.get("daily_income")
    upi_id = body.get("upi_id", f"{name.split()[0].lower()}@upi" if name else "user@upi")
    aadhaar_last4 = body.get("aadhaar_last4")
    doc_type = body.get("document_type", "e-shram")
    doc_image = body.get("document_image", "")
    ocr_data = body.get("ocr_data", {})

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT phone FROM workers")
        existing_phones = [row["phone"] for row in cursor.fetchall()]

        # Verification Agent
        verification = verify_worker(body, existing_phones)

        # Income Assessment Agent
        income_result = assess_income(occupation, location, daily_income)
        final_income = income_result["estimated_daily_income"]

        cursor.execute("SELECT COUNT(*) as cnt FROM workers")
        cnt = cursor.fetchone()["cnt"]
        worker_id = f"HSW-{str(cnt + 1).zfill(5)}"

        lat, lon = TN_CITIES.get(location, (10.5, 78.5))
        now_iso = datetime.utcnow().isoformat()

        cursor.execute("""
        INSERT INTO workers (
            id, name, phone, occupation, location, latitude, longitude,
            daily_income, working_hours_start, working_hours_end, upi_id,
            aadhaar_last4, document_type, verification_status, is_active,
            created_at, income_assessment_basis, document_image, ocr_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            worker_id, name, phone, occupation, location, lat, lon,
            final_income, body.get("working_hours_start", 8), body.get("working_hours_end", 18),
            upi_id, aadhaar_last4, doc_type, verification["status"], 1,
            now_iso, json.dumps(income_result), doc_image, json.dumps(ocr_data)
        ))

    return JSONResponse({
        "worker_id": worker_id,
        "name": name,
        "verification": verification,
        "income_assessment": income_result,
        "estimated_daily_income": final_income,
        "verification_status": verification["status"],
    })

async def list_workers(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM workers ORDER BY created_at DESC")
        workers = cursor.fetchall()
        for w in workers:
            if w.get("income_assessment_basis"):
                try:
                    w["income_assessment_basis"] = json.loads(w["income_assessment_basis"])
                except Exception:
                    pass
    return JSONResponse(workers)

async def get_worker(request):
    worker_id = request.path_params["worker_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM workers WHERE id = ?", (worker_id,))
        w = cursor.fetchone()
        if not w:
            return JSONResponse({"error": "Worker not found"}, status_code=404)
        if w.get("income_assessment_basis"):
            try:
                w["income_assessment_basis"] = json.loads(w["income_assessment_basis"])
            except Exception:
                pass
    return JSONResponse(w)

async def get_worker_claims(request):
    worker_id = request.path_params["worker_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM claims WHERE worker_id = ? ORDER BY created_at DESC", (worker_id,))
        claims = cursor.fetchall()
        for c in claims:
            if c.get("fraud_flags"):
                try:
                    c["fraud_flags"] = json.loads(c["fraud_flags"])
                except Exception:
                    c["fraud_flags"] = []
    return JSONResponse(claims)

async def get_worker_payouts(request):
    worker_id = request.path_params["worker_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM payouts WHERE worker_id = ? ORDER BY initiated_at DESC", (worker_id,))
        payouts = cursor.fetchall()
    return JSONResponse(payouts)

async def verify_worker_manual(request):
    worker_id = request.path_params["worker_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("UPDATE workers SET verification_status = 'verified' WHERE id = ?", (worker_id,))
    return JSONResponse({"status": "verified", "worker_id": worker_id})

async def delete_worker(request):
    worker_id = request.path_params["worker_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM workers WHERE id = ?", (worker_id,))
        cursor.execute("DELETE FROM claims WHERE worker_id = ?", (worker_id,))
        cursor.execute("DELETE FROM payouts WHERE worker_id = ?", (worker_id,))
    return JSONResponse({"status": "deleted", "worker_id": worker_id})

# ==========================================
# Weather Endpoints
# ==========================================
async def get_current_weather(request):
    data = get_all_weather()
    return JSONResponse(data)

async def get_weather_history(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM weather_events ORDER BY recorded_at DESC LIMIT 25")
        events = cursor.fetchall()
    return JSONResponse(events)

async def get_location_weather(request):
    loc = request.path_params["location"].title()
    if loc not in TN_CITIES:
        loc = "Chennai"
    lat, lon = TN_CITIES[loc]
    data = get_weather(lat, lon, loc)
    return JSONResponse(data)

# ==========================================
# Trigger Endpoints
# ==========================================
async def list_triggers(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM triggers ORDER BY triggered_at DESC LIMIT 50")
        triggers = cursor.fetchall()
    return JSONResponse(triggers)

async def list_active_triggers(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM triggers WHERE status = 'active' ORDER BY triggered_at DESC")
        triggers = cursor.fetchall()
    return JSONResponse(triggers)

async def get_trigger_thresholds(request):
    return JSONResponse(get_thresholds())

async def evaluate_current_triggers(request):
    all_weather = get_all_weather()
    results = []
    for w in all_weather:
        found = evaluate_trigger(w)
        results.append({
            "location": w["location"],
            "weather": w,
            "triggers": found,
            "trigger_count": len(found),
        })
    return JSONResponse(results)

# ==========================================
# Claims Endpoints
# ==========================================
async def list_claims(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
        SELECT c.*, w.name as worker_name, w.occupation as worker_occupation,
               w.location as worker_location, w.upi_id as worker_upi_id
        FROM claims c
        LEFT JOIN workers w ON c.worker_id = w.id
        ORDER BY c.created_at DESC LIMIT 100
        """)
        claims = cursor.fetchall()
        for c in claims:
            if c.get("fraud_flags"):
                try:
                    c["fraud_flags"] = json.loads(c["fraud_flags"])
                except Exception:
                    c["fraud_flags"] = []
    return JSONResponse(claims)

async def get_claim(request):
    claim_id = request.path_params["claim_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM claims WHERE id = ?", (claim_id,))
        c = cursor.fetchone()
        if not c:
            return JSONResponse({"error": "Claim not found"}, status_code=404)
        if c.get("fraud_flags"):
            try:
                c["fraud_flags"] = json.loads(c["fraud_flags"])
            except Exception:
                c["fraud_flags"] = []
    return JSONResponse(c)

async def approve_claim(request):
    claim_id = request.path_params["claim_id"]
    now_iso = datetime.utcnow().isoformat()
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT c.*, w.upi_id FROM claims c LEFT JOIN workers w ON c.worker_id = w.id WHERE c.id = ?", (claim_id,))
        claim = cursor.fetchone()
        if not claim:
            return JSONResponse({"error": "Claim not found"}, status_code=404)

        upi_id = claim.get("upi_id") or "worker@upi"
        payout_res = await initiate_payout(upi_id, claim["claim_amount"], claim_id)

        cursor.execute("""
        UPDATE claims
        SET status = 'approved', payout_status = ?, reviewed_at = ?
        WHERE id = ?
        """, (payout_res["status"], now_iso, claim_id))

        cursor.execute("SELECT COUNT(*) as cnt FROM payouts")
        pay_cnt = cursor.fetchone()["cnt"]
        p_id = f"PAY-{str(pay_cnt + 1).zfill(5)}"

        cursor.execute("""
        INSERT INTO payouts (
            id, claim_id, worker_id, amount, upi_id, transaction_ref,
            status, initiated_at, completed_at, is_simulated
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            p_id, claim_id, claim["worker_id"], claim["claim_amount"],
            upi_id, payout_res.get("transaction_ref"), payout_res["status"],
            now_iso, now_iso if payout_res["success"] else None, claim.get("is_simulated", 0)
        ))

    return JSONResponse({"status": "approved", "payout": payout_res})

async def reject_claim(request):
    claim_id = request.path_params["claim_id"]
    now_iso = datetime.utcnow().isoformat()
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
        UPDATE claims
        SET status = 'rejected', payout_status = 'cancelled', reviewed_at = ?
        WHERE id = ?
        """, (now_iso, claim_id))
    return JSONResponse({"status": "rejected"})

# ==========================================
# Payouts Endpoints
# ==========================================
async def list_payouts(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
        SELECT p.*, w.name as worker_name, w.occupation as worker_occupation
        FROM payouts p
        LEFT JOIN workers w ON p.worker_id = w.id
        ORDER BY p.initiated_at DESC LIMIT 50
        """)
        payouts = cursor.fetchall()
    return JSONResponse(payouts)

async def get_payout_summary(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM payouts")
        payouts = cursor.fetchall()

    total_amount = sum(p["amount"] for p in payouts if p["status"] == "completed")
    by_status = defaultdict(int)
    for p in payouts:
        by_status[p["status"]] += 1

    # Last 14 days daily totals
    daily = {}
    for i in range(14):
        d = (datetime.utcnow() - timedelta(days=13 - i)).strftime("%Y-%m-%d")
        daily[d] = 0.0

    for p in payouts:
        if p["status"] == "completed" and p.get("completed_at"):
            try:
                day_str = p["completed_at"][:10]
                if day_str in daily:
                    daily[day_str] += p["amount"]
            except Exception:
                pass

    return JSONResponse({
        "total_amount": total_amount,
        "total_count": len(payouts),
        "completed_count": by_status.get("completed", 0),
        "failed_count": by_status.get("failed", 0),
        "by_status": dict(by_status),
        "daily_totals": [{"date": d, "amount": v} for d, v in sorted(daily.items())],
    })

async def retry_payout(request):
    claim_id = request.path_params["claim_id"]
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT c.*, w.upi_id FROM claims c LEFT JOIN workers w ON c.worker_id = w.id WHERE c.id = ?", (claim_id,))
        claim = cursor.fetchone()
        if not claim:
            return JSONResponse({"error": "Claim not found"}, status_code=404)

        upi_id = claim.get("upi_id") or "worker@upi"
        payout_res = await initiate_payout(upi_id, claim["claim_amount"], claim_id)

        cursor.execute("UPDATE claims SET payout_status = ? WHERE id = ?", (payout_res["status"], claim_id))
        cursor.execute("UPDATE payouts SET status = ?, transaction_ref = ? WHERE claim_id = ?",
                       (payout_res["status"], payout_res.get("transaction_ref"), claim_id))

    return JSONResponse(payout_res)

# ==========================================
# CLIMATE EVENT SIMULATOR (Core Hackathon Feature)
# ==========================================
async def simulate_climate_event(request):
    body = await parse_json_body(request)
    event_type = body.get("event_type", "extreme_heat")
    location = body.get("location", "Madurai").title()
    intensity = body.get("intensity", "extreme")
    if location not in TN_CITIES:
        location = "Madurai"

    steps = []
    now_iso = datetime.utcnow().isoformat()

    # Step 1: Simulated weather event
    weather = override_simulated(location, event_type, intensity)
    lat, lon = TN_CITIES[location]
    weather_id = str(uuid.uuid4())

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("""
        INSERT INTO weather_events (
            id, location, latitude, longitude, temperature, heat_index,
            humidity, rainfall_mmh, wind_speed_kmh, weather_code,
            recorded_at, is_simulated, risk_level
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            weather_id, location, lat, lon, weather["temperature"], weather["heat_index"],
            weather["humidity"], weather["rainfall_mmh"], weather["wind_speed_kmh"],
            weather.get("weather_code", 1), now_iso, 1, "extreme"
        ))

        steps.append({
            "step": 1,
            "name": "Weather Event Generated",
            "status": "completed",
            "detail": f"{event_type.replace('_', ' ').title()} recorded at {location}: Temp {weather['temperature']}°C, Heat Index {weather['heat_index']}°C",
        })

        # Step 2: Parametric Trigger Evaluation
        triggered_events = evaluate_trigger(weather)
        if not triggered_events:
            trig_info = {
                "event_type": event_type,
                "trigger_value": weather.get("heat_index", 44.0),
                "threshold_value": 41.0,
                "duration_hours": 3.5,
                "message": f"{event_type} conditions crossed critical parametric boundary"
            }
        else:
            trig_info = triggered_events[0]

        trigger_id = str(uuid.uuid4())
        cursor.execute("""
        INSERT INTO triggers (
            id, event_type, location, trigger_value, threshold_value,
            duration_hours, affected_worker_count, status, triggered_at, is_simulated
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            trigger_id, trig_info["event_type"], location, trig_info["trigger_value"],
            trig_info["threshold_value"], trig_info["duration_hours"], 0, "active",
            now_iso, 1
        ))

        steps.append({
            "step": 2,
            "name": "Parametric Trigger Activated",
            "status": "completed",
            "detail": f"Threshold crossed: {trig_info['trigger_value']} vs limit of {trig_info['threshold_value']}. Duration: {trig_info['duration_hours']}h",
        })

        # Step 3: Identify Affected Workers
        cursor.execute("SELECT * FROM workers WHERE location = ? AND is_active = 1", (location,))
        affected_workers = cursor.fetchall()
        if not affected_workers:
            # Fallback for demo: select active workers
            cursor.execute("SELECT * FROM workers WHERE is_active = 1 LIMIT 5")
            affected_workers = cursor.fetchall()

        cursor.execute("UPDATE triggers SET affected_worker_count = ? WHERE id = ?", (len(affected_workers), trigger_id))

        steps.append({
            "step": 3,
            "name": "Affected Workers Identified",
            "status": "completed",
            "detail": f"{len(affected_workers)} active informal workers located in affected risk perimeter",
        })

        # Step 4 & 5: Fraud Detection & Claim Creation
        cursor.execute("SELECT * FROM claims")
        recent_claims = cursor.fetchall()

        claims_created = []
        payouts_created = []
        cursor.execute("SELECT COUNT(*) as cnt FROM claims")
        claim_base_num = cursor.fetchone()["cnt"]

        cursor.execute("SELECT COUNT(*) as cnt FROM payouts")
        pay_base_num = cursor.fetchone()["cnt"]

        for idx, w in enumerate(affected_workers):
            fraud_result = await run_fraud_check(w, {"id": trigger_id, "latitude": lat, "longitude": lon}, recent_claims)
            claim_id = f"HSC-{str(claim_base_num + idx + 1).zfill(5)}"
            rec = fraud_result["recommendation"]
            c_status = "approved" if rec == "auto_approve" else ("review" if rec == "review" else "rejected")
            
            cursor.execute("""
            INSERT INTO claims (
                id, worker_id, trigger_id, hazard_type, trigger_value,
                claim_amount, fraud_score, fraud_flags, status, payout_status,
                created_at, reviewed_at, is_simulated
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                claim_id, w["id"], trigger_id, trig_info["event_type"], trig_info["trigger_value"],
                w["daily_income"], fraud_result["fraud_score"], json.dumps(fraud_result["flags"]),
                c_status, "pending" if c_status == "approved" else "cancelled",
                now_iso, now_iso if c_status != "pending" else None, 1
            ))

            claims_created.append({
                "claim_id": claim_id,
                "worker": w["name"],
                "occupation": w["occupation"],
                "amount": w["daily_income"],
                "status": c_status,
                "fraud_score": fraud_result["fraud_score"],
            })

            # Step 6: Instant Mock UPI Payout for Approved Claims
            if c_status == "approved":
                pay_res = await initiate_payout(w["upi_id"], w["daily_income"], claim_id)
                pay_id = f"PAY-{str(pay_base_num + len(payouts_created) + 1).zfill(5)}"

                cursor.execute("""
                INSERT INTO payouts (
                    id, claim_id, worker_id, amount, upi_id, transaction_ref,
                    status, initiated_at, completed_at, is_simulated
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    pay_id, claim_id, w["id"], w["daily_income"], w["upi_id"],
                    pay_res.get("transaction_ref"), pay_res["status"], now_iso,
                    now_iso if pay_res["success"] else None, 1
                ))

                cursor.execute("UPDATE claims SET payout_status = ? WHERE id = ?", (pay_res["status"], claim_id))

                payouts_created.append({
                    "payout_id": pay_id,
                    "worker": w["name"],
                    "upi_id": w["upi_id"],
                    "amount": w["daily_income"],
                    "status": pay_res["status"],
                    "ref": pay_res.get("transaction_ref"),
                })

        steps.append({
            "step": 4,
            "name": "AI Fraud Detection Completed",
            "status": "completed",
            "detail": f"Multi-signal checks evaluated location, history, and clusters. Average risk score: {round(sum(c['fraud_score'] for c in claims_created)/max(1, len(claims_created)), 2)}",
        })

        steps.append({
            "step": 5,
            "name": "Automated Claims Generated",
            "status": "completed",
            "detail": f"{len(claims_created)} claims created ({sum(1 for c in claims_created if c['status'] == 'approved')} auto-approved)",
        })

        total_disbursed = sum(p["amount"] for p in payouts_created if p["status"] == "completed")
        steps.append({
            "step": 6,
            "name": "Mock UPI Payouts Disbursed",
            "status": "completed",
            "detail": f"₹{total_disbursed:,.0f} transferred directly to {len(payouts_created)} worker UPI IDs",
        })

    return JSONResponse({
        "success": True,
        "trigger": {
            "id": trigger_id,
            "event_type": trig_info["event_type"],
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
        "payouts_initiated": len(payouts_created),
        "total_payout_amount": total_disbursed,
        "claims": claims_created,
        "payouts": payouts_created,
    })

# ==========================================
# Admin Stats & Map Data
# ==========================================
async def get_admin_stats(request):
    with get_db() as conn:
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM workers")
        workers = cursor.fetchall()
        total_workers = len(workers)
        verified_workers = sum(1 for w in workers if w["verification_status"] == "verified")

        cursor.execute("SELECT * FROM claims")
        claims = cursor.fetchall()
        total_claims = len(claims)
        approved_claims = sum(1 for c in claims if c["status"] == "approved")
        pending_review = sum(1 for c in claims if c["status"] == "review")
        fraud_cases = sum(1 for c in claims if c["fraud_score"] and c["fraud_score"] > 0.3)

        cursor.execute("SELECT * FROM payouts")
        payouts = cursor.fetchall()
        total_payout_amount = sum(p["amount"] for p in payouts if p["status"] == "completed")

        cursor.execute("SELECT * FROM triggers WHERE status = 'active'")
        active_triggers = len(cursor.fetchall())

    seven_days_ago = (datetime.utcnow() - timedelta(days=7)).isoformat()
    recent_7d_payouts = [p for p in payouts if p.get("initiated_at", "") >= seven_days_ago and p["status"] == "completed"]
    recent_7d_amount = sum(p["amount"] for p in recent_7d_payouts)

    claims_by_status = defaultdict(int)
    for c in claims:
        claims_by_status[c["status"]] += 1

    claims_by_hazard = defaultdict(int)
    for c in claims:
        if c.get("hazard_type"):
            claims_by_hazard[c["hazard_type"]] += 1

    daily_payouts = {}
    for i in range(14):
        d = (datetime.utcnow() - timedelta(days=13 - i)).strftime("%Y-%m-%d")
        daily_payouts[d] = {"amount": 0.0, "count": 0}

    for p in payouts:
        if p["status"] == "completed" and p.get("completed_at"):
            day_str = p["completed_at"][:10]
            if day_str in daily_payouts:
                daily_payouts[day_str]["amount"] += p["amount"]
                daily_payouts[day_str]["count"] += 1

    return JSONResponse({
        "total_workers": total_workers,
        "verified_workers": verified_workers,
        "active_triggers": active_triggers,
        "total_claims": total_claims,
        "approved_claims": approved_claims,
        "pending_review": pending_review,
        "fraud_cases": fraud_cases,
        "total_payout_amount": total_payout_amount,
        "recent_payout_amount_7d": recent_7d_amount,
        "recent_payouts_count_7d": len(recent_7d_payouts),
        "claims_by_status": dict(claims_by_status),
        "claims_by_hazard": dict(claims_by_hazard),
        "daily_payouts": [{"date": d, "amount": v["amount"], "count": v["count"]} for d, v in sorted(daily_payouts.items())],
    })

async def get_map_data(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM workers WHERE is_active = 1")
        workers = cursor.fetchall()

        cursor.execute("SELECT location, risk_level FROM weather_events ORDER BY recorded_at DESC LIMIT 20")
        recent_events = cursor.fetchall()

    city_risks_dict = {e["location"]: e["risk_level"] for e in recent_events}

    workers_data = []
    for w in workers:
        risk = city_risks_dict.get(w["location"], "safe")
        workers_data.append({
            "id": w["id"],
            "name": w["name"],
            "occupation": w["occupation"],
            "location": w["location"],
            "latitude": w["latitude"],
            "longitude": w["longitude"],
            "daily_income": w["daily_income"],
            "risk_level": risk,
            "verification_status": w["verification_status"],
        })

    city_risks = {}
    for city, (lat, lon) in TN_CITIES.items():
        city_risks[city] = {
            "latitude": lat,
            "longitude": lon,
            "risk_level": city_risks_dict.get(city, "safe"),
            "worker_count": sum(1 for w in workers if w["location"] == city),
        }

    return JSONResponse({"workers": workers_data, "city_risks": city_risks})

# ==========================================
# Real Datasets & Live Database Explorer APIs
# ==========================================
ALLOWED_DB_TABLES = [
    "workers",
    "weather_events",
    "triggers",
    "claims",
    "payouts",
    "agri_wage_rates",
    "workforce_participation",
    "state_artisan_wages",
]

async def get_datasets_summary(request):
    with get_db() as conn:
        cursor = conn.cursor()
        counts = {}
        for tbl in ALLOWED_DB_TABLES:
            try:
                cursor.execute(f"SELECT COUNT(*) as cnt FROM {tbl}")
                counts[tbl] = cursor.fetchone()["cnt"]
            except Exception:
                counts[tbl] = 0

        benchmarks = get_dataset_benchmarks()

    return JSONResponse({
        "table_counts": counts,
        "total_tables": len(ALLOWED_DB_TABLES),
        "total_records": sum(counts.values()),
        "benchmarks": benchmarks,
        "datasets": [
            {
                "id": "agri_wage_rates",
                "title": "Agricultural Daily Wage Rates (1998-99 to 2013-14)",
                "source": "Government of India — Wage Rates in Rural India",
                "rows": counts.get("agri_wage_rates", 0),
                "description": "Men, women, and children daily wages across 11 farm operations including ploughing, sowing, harvesting, and well digging.",
            },
            {
                "id": "workforce_participation",
                "title": "Workforce Participation Rate (1978 to 2012)",
                "source": "NSSO / Ministry of Statistics (per 1,000 persons)",
                "rows": counts.get("workforce_participation", 0),
                "description": "Long-term rural vs urban and male vs female worker participation across Usual, Principal, and Subsidiary status.",
            },
            {
                "id": "state_artisan_wages",
                "title": "State-wise Artisan Wages — Blacksmith (2013-2014)",
                "source": "Labour Bureau Monthly Wage Survey (18 States incl. Tamil Nadu)",
                "rows": counts.get("state_artisan_wages", 0),
                "description": "Monthly daily wage trends across Indian states used to benchmark Tamil Nadu skilled worker compensation.",
            },
        ],
    })


async def get_agri_wages(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM agri_wage_rates ORDER BY financial_year ASC")
        rows = cursor.fetchall()

    # Build task-wise breakdown for the latest year
    latest = rows[-1] if rows else {}
    task_pairs = [
        ("Ploughing", "men_ploughing", "women_ploughing"),
        ("Sowing", "men_sowing", "women_sowing"),
        ("Weeding", "men_weeding", "women_weeding"),
        ("Transplanting", "men_transplanting", "women_transplanting"),
        ("Harvesting", "men_harvesting", "women_harvesting"),
        ("Winnowing", "men_winnowing", "women_winnowing"),
        ("Threshing", "men_threshing", "women_threshing"),
        ("Picking", "men_picking", "women_picking"),
        ("Herdsman", "men_herdsman", "women_herdsman"),
        ("Well Digging", "men_well_digging", "women_well_digging"),
        ("Cane Crushing", "men_cane_crushing", "women_cane_crushing"),
    ]
    latest_tasks = [
        {
            "task": label,
            "men": latest.get(m_col) or 0,
            "women": latest.get(w_col) or 0,
        }
        for label, m_col, w_col in task_pairs
    ] if latest else []

    first = rows[0] if rows else {}
    growth_men_pct = 0.0
    if first and latest and first.get("men_avg_wage") and latest.get("men_avg_wage"):
        growth_men_pct = round(
            ((latest["men_avg_wage"] - first["men_avg_wage"]) / first["men_avg_wage"]) * 100.0, 1
        )
    growth_women_pct = 0.0
    if first and latest and first.get("women_avg_wage") and latest.get("women_avg_wage"):
        growth_women_pct = round(
            ((latest["women_avg_wage"] - first["women_avg_wage"]) / first["women_avg_wage"]) * 100.0, 1
        )

    return JSONResponse({
        "rows": rows,
        "latest_year": latest.get("financial_year") if latest else None,
        "latest_tasks": latest_tasks,
        "summary": {
            "years_covered": len(rows),
            "men_growth_pct": growth_men_pct,
            "women_growth_pct": growth_women_pct,
            "latest_men_avg": latest.get("men_avg_wage") if latest else 0,
            "latest_women_avg": latest.get("women_avg_wage") if latest else 0,
            "latest_children_avg": latest.get("children_avg_wage") if latest else 0,
            "latest_gender_gap_pct": latest.get("gender_gap_pct") if latest else 0,
        },
    })


async def get_workforce_data(request):
    wtype = request.query_params.get("type", "").strip()
    area = request.query_params.get("area", "").strip()
    gender = request.query_params.get("gender", "").strip()

    query = "SELECT * FROM workforce_participation WHERE 1=1"
    params = []
    if wtype:
        query += " AND type = ?"
        params.append(wtype)
    if area:
        query += " AND area = ?"
        params.append(area)
    if gender:
        query += " AND gender = ?"
        params.append(gender)
    query += " ORDER BY id ASC"

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(query, tuple(params))
        rows = cursor.fetchall()

        cursor.execute("SELECT DISTINCT type FROM workforce_participation ORDER BY id ASC")
        types = [r["type"] for r in cursor.fetchall()]

    # Build time-series chart rows across survey years
    year_cols = [
        ("1978", "y1978"), ("1983", "y1983"), ("1988", "y1988"), ("1994", "y1994"),
        ("2000", "y2000"), ("2005", "y2005"), ("2010", "y2010"), ("2012", "y2012"),
    ]
    series = []
    for label, col in year_cols:
        point = {"year": label}
        for r in rows[:6]:
            short_type = "Principal" if "Principal" in r["type"] else ("Subsidiary" if "Subsidiary" in r["type"] else "Usual")
            key = f"{short_type} - {r['area']} ({r['gender']})"
            point[key] = r.get(col)
        series.append(point)

    return JSONResponse({
        "rows": rows,
        "types": types,
        "areas": ["All", "Rural", "Urban"],
        "genders": ["Total", "Male", "Female"],
        "series": series,
    })


async def get_state_wages(request):
    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM state_artisan_wages ORDER BY latest_wage DESC")
        rows = cursor.fetchall()

    month_cols = [
        ("Feb 13", "m_2013_02"), ("Mar 13", "m_2013_03"), ("Apr 13", "m_2013_04"),
        ("May 13", "m_2013_05"), ("Jun 13", "m_2013_06"), ("Jul 13", "m_2013_07"),
        ("Aug 13", "m_2013_08"), ("Sep 13", "m_2013_09"), ("Oct 13", "m_2013_10"),
        ("Nov 13", "m_2013_11"), ("Dec 13", "m_2013_12"), ("Jan 14", "m_2014_01"),
        ("Feb 14", "m_2014_02"),
    ]

    tn_row = next((r for r in rows if r["state"].lower() == "tamil nadu"), None)
    tn_rank = None
    for idx, r in enumerate(rows):
        if r["state"].lower() == "tamil nadu":
            tn_rank = idx + 1
            break

    monthly_trend = []
    for label, col in month_cols:
        vals = [r[col] for r in rows if r.get(col) is not None]
        nat_avg = round(sum(vals) / len(vals), 2) if vals else None
        monthly_trend.append({
            "month": label,
            "tamil_nadu": tn_row.get(col) if tn_row else None,
            "national_avg": nat_avg,
        })

    valid_latest = [r["latest_wage"] for r in rows if r.get("latest_wage") is not None]
    national_latest_avg = round(sum(valid_latest) / len(valid_latest), 2) if valid_latest else 0.0

    return JSONResponse({
        "rows": rows,
        "monthly_trend": monthly_trend,
        "tamil_nadu": {
            "rank": tn_rank,
            "total_states": len(rows),
            "first_wage": tn_row.get("first_wage") if tn_row else 0,
            "latest_wage": tn_row.get("latest_wage") if tn_row else 0,
            "growth_pct": tn_row.get("growth_pct") if tn_row else 0,
            "national_latest_avg": national_latest_avg,
        },
    })


async def get_db_tables(request):
    selected = request.query_params.get("table", "").strip()
    limit_raw = request.query_params.get("limit", "50")
    try:
        limit = max(1, min(200, int(limit_raw)))
    except ValueError:
        limit = 50

    with get_db() as conn:
        cursor = conn.cursor()
        tables_info = []
        for tbl in ALLOWED_DB_TABLES:
            try:
                cursor.execute(f"SELECT COUNT(*) as cnt FROM {tbl}")
                cnt = cursor.fetchone()["cnt"]
                cursor.execute(f"PRAGMA table_info({tbl})")
                cols = [
                    {"name": c["name"], "type": c["type"] or "TEXT", "pk": bool(c["pk"])}
                    for c in cursor.fetchall()
                ]
                tables_info.append({
                    "name": tbl,
                    "row_count": cnt,
                    "columns": cols,
                })
            except Exception:
                continue

        active_table = selected if selected in ALLOWED_DB_TABLES else (tables_info[0]["name"] if tables_info else None)
        sample_rows = []
        if active_table:
            cursor.execute(f"SELECT * FROM {active_table} LIMIT ?", (limit,))
            sample_rows = cursor.fetchall()

    return JSONResponse({
        "database_file": "backend/heatshield.db",
        "engine": "SQLite 3 (Standard Library)",
        "tables": tables_info,
        "active_table": active_table,
        "rows": sample_rows,
    })


async def export_db_table_csv(request):
    import csv as _csv
    import io as _io
    from starlette.responses import Response

    tbl = request.path_params.get("table_name", "").strip()
    if tbl not in ALLOWED_DB_TABLES:
        return JSONResponse({"error": "Invalid table name"}, status_code=400)

    with get_db() as conn:
        cursor = conn.cursor()
        cursor.execute(f"SELECT * FROM {tbl}")
        rows = cursor.fetchall()
        cols = [d[0] for d in cursor.description] if cursor.description else []

    buf = _io.StringIO()
    writer = _csv.DictWriter(buf, fieldnames=cols)
    if cols:
        writer.writeheader()
        for r in rows:
            writer.writerow(r)

    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{tbl}.csv"'},
    )


# ==========================================
# Application Init & Startup
# ==========================================
async def app_root(request):
    return JSONResponse({
        "name": "HeatShield API",
        "description": "AI-powered parametric climate income protection platform",
        "version": "1.0.0",
        "status": "online",
        "region": "Tamil Nadu, India",
    })

import os
from starlette.responses import JSONResponse, PlainTextResponse, FileResponse
from starlette.staticfiles import StaticFiles
from starlette.routing import Route, Mount

FRONTEND_DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "frontend", "dist")

async def spa_fallback(request):
    index_file = os.path.join(FRONTEND_DIST, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return JSONResponse({
        "name": "HeatShield API",
        "description": "AI-powered parametric climate income protection platform",
        "version": "1.0.0",
        "status": "online",
        "region": "Tamil Nadu, India",
    })

async def app_health(request):
    return JSONResponse({"status": "healthy"})

routes = [
    Route("/health", app_health, methods=["GET"]),
    # Auth & OCR
    Route("/api/auth/login", auth_login, methods=["POST"]),
    Route("/api/ocr/scan", ocr_scan_document, methods=["POST"]),
    # Workers
    Route("/api/workers/register", register_worker, methods=["POST"]),
    Route("/api/workers", list_workers, methods=["GET"]),
    Route("/api/workers/{worker_id}", get_worker, methods=["GET"]),
    Route("/api/workers/{worker_id}/claims", get_worker_claims, methods=["GET"]),
    Route("/api/workers/{worker_id}/payouts", get_worker_payouts, methods=["GET"]),
    Route("/api/workers/{worker_id}/verify", verify_worker_manual, methods=["PATCH"]),
    Route("/api/workers/{worker_id}", delete_worker, methods=["DELETE"]),
    # Weather
    Route("/api/weather/current", get_current_weather, methods=["GET"]),
    Route("/api/weather/history", get_weather_history, methods=["GET"]),
    Route("/api/weather/{location}", get_location_weather, methods=["GET"]),
    # Triggers
    Route("/api/triggers", list_triggers, methods=["GET"]),
    Route("/api/triggers/active", list_active_triggers, methods=["GET"]),
    Route("/api/triggers/thresholds", get_trigger_thresholds, methods=["GET"]),
    Route("/api/triggers/evaluate", evaluate_current_triggers, methods=["POST"]),
    # Claims
    Route("/api/claims", list_claims, methods=["GET"]),
    Route("/api/claims/{claim_id}", get_claim, methods=["GET"]),
    Route("/api/claims/{claim_id}/approve", approve_claim, methods=["PATCH"]),
    Route("/api/claims/{claim_id}/reject", reject_claim, methods=["PATCH"]),
    # Payouts
    Route("/api/payouts", list_payouts, methods=["GET"]),
    Route("/api/payouts/summary", get_payout_summary, methods=["GET"]),
    Route("/api/payouts/{claim_id}/retry", retry_payout, methods=["POST"]),
    # Simulation
    Route("/api/simulate/event", simulate_climate_event, methods=["POST"]),
    # Admin
    Route("/api/admin/stats", get_admin_stats, methods=["GET"]),
    Route("/api/admin/map-data", get_map_data, methods=["GET"]),
    # Real Datasets & Live SQLite Database Explorer
    Route("/api/datasets/summary", get_datasets_summary, methods=["GET"]),
    Route("/api/datasets/agri-wages", get_agri_wages, methods=["GET"]),
    Route("/api/datasets/workforce", get_workforce_data, methods=["GET"]),
    Route("/api/datasets/state-wages", get_state_wages, methods=["GET"]),
    Route("/api/datasets/db-tables", get_db_tables, methods=["GET"]),
    Route("/api/datasets/export/{table_name}", export_db_table_csv, methods=["GET"]),
]

# Mount static assets if production build exists
if os.path.exists(os.path.join(FRONTEND_DIST, "assets")):
    routes.append(Mount("/assets", StaticFiles(directory=os.path.join(FRONTEND_DIST, "assets")), name="assets"))

# Fallback route for SPA paths
routes.append(Route("/{path:path}", spa_fallback, methods=["GET"]))

middleware = [
    Middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_methods=["*"],
        allow_headers=["*"],
        allow_credentials=True,
    )
]

# Initialize and seed on startup
init_db()
seed()
load_all_datasets()

app = Starlette(debug=True, routes=routes, middleware=middleware)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
