from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine, Base
from .routers import trucks, telemetry, fuel, maintenance, dashboard

Base.metadata.create_all(bind=engine)

app = FastAPI(title="Fleet Management API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(trucks.router)
app.include_router(telemetry.router)
app.include_router(fuel.router)
app.include_router(maintenance.router)
app.include_router(dashboard.router)


@app.get("/health")
def health():
    return {"status": "ok"}
