import csv
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
HOST = os.getenv("HOST", "127.0.0.1")
PORT = int(os.getenv("PORT", "5000"))
RELOAD = os.getenv("RELOAD", "true").lower() == "true"

app = FastAPI(title="Societe des Demains API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/ping")
def ping():
    return {"message": "pong"}


DATA_FILE = Path(__file__).parent / "sample_data.csv"


def load_mandats():
    with DATA_FILE.open(encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    for row in rows:
        row["montant_total_ht"] = float(row["montant_total_ht"])
    return rows


@app.get("/mandats")
def mandats():
    return load_mandats()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host=HOST, port=PORT, reload=RELOAD)
