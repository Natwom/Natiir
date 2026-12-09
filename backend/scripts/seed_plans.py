import app.models  # noqa: F401
from app.core.database import Base, SessionLocal, engine
from app.models.billing import SubscriptionPlan

# (name, price_kes, duration_days, max_listings, max_featured), placeholder prices
PLANS = [
    ("free", 0, 30, 3, 0),
    ("agent", 2500, 30, 50, 3),
    ("landlord", 1500, 30, 20, 2),
    ("agency", 8000, 30, 500, 20),
    ("enterprise", 25000, 30, 5000, 100),
]

Base.metadata.create_all(bind=engine)
db = SessionLocal()
for name, price, days, listings, featured in PLANS:
    if not db.query(SubscriptionPlan).filter_by(name=name).first():
        db.add(SubscriptionPlan(name=name, price_kes=price, duration_days=days,
                                max_listings=listings, max_featured=featured))
db.commit()
db.close()
print("Plans seeded")