from fastapi import APIRouter
from app.api.v1 import (
    auth, properties, enquiries, viewings, leases, payments,
    verification, subscriptions, admin, contact, admin_messages,
    admin_tickets,
    # support,  # optional: uncomment after creating api/v1/support.py
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(properties.router)
api_router.include_router(enquiries.router)
api_router.include_router(viewings.router)
api_router.include_router(leases.router)
api_router.include_router(payments.router)
api_router.include_router(verification.router)
api_router.include_router(subscriptions.router)
api_router.include_router(admin.router)
api_router.include_router(contact.router)
api_router.include_router(admin_messages.router)
api_router.include_router(admin_tickets.router)
# api_router.include_router(support.router)  # customer-facing tickets (optional)