"""Mock UPI payout service."""
import asyncio
import random
from datetime import datetime


async def initiate_payout(upi_id: str, amount: float, claim_id: str) -> dict:
    """Simulate UPI payout with realistic delay."""
    await asyncio.sleep(0.4)  # simulate network latency

    # 95% success rate
    success = random.random() < 0.95
    ts = datetime.utcnow()
    ref = f"UPI{int(ts.timestamp())}{random.randint(1000, 9999)}"

    if success:
        return {
            "success": True,
            "transaction_ref": ref,
            "timestamp": ts.isoformat(),
            "status": "completed",
            "upi_id": upi_id,
            "amount": amount,
            "message": f"₹{amount:.0f} successfully transferred to {upi_id}",
        }
    else:
        return {
            "success": False,
            "transaction_ref": None,
            "timestamp": ts.isoformat(),
            "status": "failed",
            "upi_id": upi_id,
            "amount": amount,
            "message": "Transaction failed: Bank server timeout. Will retry automatically.",
        }
