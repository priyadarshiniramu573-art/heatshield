"""Worker Verification Agent — validates registration data and simulates OCR."""
import re
from datetime import datetime


def verify_worker(data: dict, existing_phones: list[str]) -> dict:
    flags = []
    confidence = 1.0

    # Name check
    name = data.get("name", "").strip()
    if len(name) < 3:
        flags.append("name_too_short")
        confidence -= 0.2

    # Phone check
    phone = data.get("phone", "").strip()
    if not re.match(r"^[6-9]\d{9}$", phone):
        flags.append("invalid_phone_format")
        confidence -= 0.3
    elif phone in existing_phones:
        flags.append("duplicate_phone")
        confidence -= 0.5

    # UPI check
    upi = data.get("upi_id", "").strip()
    if not re.match(r"^[\w.\-]+@[\w]+$", upi):
        flags.append("invalid_upi_format")
        confidence -= 0.2

    # Income sanity check
    income = data.get("daily_income", 0)
    if income < 100 or income > 5000:
        flags.append("income_out_of_range")
        confidence -= 0.1

    confidence = max(0.0, round(confidence, 2))
    verified = len([f for f in flags if "duplicate" in f or "invalid" in f]) == 0

    # Simulate OCR result
    doc_type = data.get("document_type", "e-shram")
    ocr_result = {
        "document_type": doc_type,
        "extracted_name": name,
        "extracted_state": "Tamil Nadu",
        "ocr_confidence": 0.92,
        "verified_at": datetime.utcnow().isoformat(),
        "status": "success",
    }

    return {
        "verified": verified,
        "confidence": confidence,
        "flags": flags,
        "ocr_result": ocr_result,
        "status": "verified" if verified else ("review" if confidence > 0.3 else "rejected"),
    }
