import base64
import httpx
from datetime import datetime
from app.core.config import settings


async def get_access_token() -> str:
    if not settings.MPESA_CONSUMER_KEY:
        return "sandbox-token"  # sandbox/mock mode
    creds = base64.b64encode(
        f"{settings.MPESA_CONSUMER_KEY}:{settings.MPESA_CONSUMER_SECRET}".encode()
    ).decode()
    async with httpx.AsyncClient() as client:
        r = await client.get(
            "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
            headers={"Authorization": f"Basic {creds}"},
        )
        r.raise_for_status()
        return r.json()["access_token"]


async def stk_push(phone: str, amount: int, account_ref: str, callback_url: str) -> dict:
    """Initiate M-Pesa STK Push. Returns CheckoutRequestID or raises."""
    if not settings.MPESA_CONSUMER_KEY:  # Sandbox/mock mode
        return {"checkout_request_id": f"mock-{datetime.utcnow().timestamp()}",
                "mock": True}

    token = await get_access_token()
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    password = base64.b64encode(
        f"{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}".encode()
    ).decode()
    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": amount,
        "PartyA": phone,
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": phone,
        "CallBackURL": callback_url,
        "AccountReference": account_ref,
        "TransactionDesc": "NATIIR Payment",
    }
    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
        )
        r.raise_for_status()
        data = r.json()
        return {"checkout_request_id": data.get("CheckoutRequestID"), "mock": False}