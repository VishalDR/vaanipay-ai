"""VaaniPay AI: safe, voice-first UPI payment prototype (simulation only)."""
from __future__ import annotations
import os, re, sqlite3, uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DB_PATH = os.getenv("DATABASE_PATH", "./vaanipay.db")
app = FastAPI(title="VaaniPay AI", version="0.1.0", description="Voice-first simulated UPI payments")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

LANGUAGES = {"en-IN":"English", "hi-IN":"Hindi", "kn-IN":"Kannada", "ta-IN":"Tamil", "te-IN":"Telugu", "ml-IN":"Malayalam", "mr-IN":"Marathi"}


def connect():
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH)
    con.row_factory = sqlite3.Row
    return con


def init_db():
    with connect() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS contacts (
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, upi_id TEXT NOT NULL UNIQUE,
            last4 TEXT NOT NULL, verified INTEGER NOT NULL DEFAULT 1)""")
        con.execute("""CREATE TABLE IF NOT EXISTS transactions (
            id TEXT PRIMARY KEY, recipient TEXT NOT NULL, upi_id TEXT NOT NULL,
            amount REAL NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL,
            idempotency_key TEXT NOT NULL UNIQUE)""")
        count = con.execute("SELECT COUNT(*) FROM contacts").fetchone()[0]
        if count == 0:
            con.executemany("INSERT INTO contacts(name,upi_id,last4,verified) VALUES(?,?,?,1)", [
                ("Rahul Sharma", "rahul.sharma@oksbi", "4821"),
                ("Anita Rao", "anita.rao@okicici", "1937"),
                ("Priya", "priya@okaxis", "6204"),
                ("Arun Kumar", "arun.kumar@ybl", "7719")])

init_db()

class PrepareRequest(BaseModel):
    recipient: str = Field(min_length=2, max_length=120)
    amount: float = Field(gt=0, le=5000)
    language: str = "en-IN"
    confidence: float = Field(default=1.0, ge=0, le=1)

class ConfirmRequest(BaseModel):
    payment_token: str
    spoken_confirmation: str
    idempotency_key: str

class PaymentDraft(BaseModel):
    token: str
    recipient: str
    upi_id: str
    amount: float
    masked_account: str
    spoken_summary: str
    expires_in_seconds: int = 90

# In-memory short-lived drafts are intentionally not persisted as authorization.
DRAFTS: dict[str, dict] = {}

@app.get("/api/health")
def health():
    return {"status":"ok", "product":"VaaniPay AI", "mode":"simulation", "languages":LANGUAGES}

@app.get("/api/contacts")
def contacts():
    with connect() as con:
        rows = con.execute("SELECT id,name,upi_id,last4,verified FROM contacts ORDER BY name").fetchall()
    return [dict(r) for r in rows]

@app.post("/api/contacts")
def add_contact(data: dict):
    name = str(data.get("name", "")).strip()
    upi = str(data.get("upi_id", "")).strip().lower()
    if len(name) < 2 or not re.fullmatch(r"[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}", upi):
        raise HTTPException(400, "Enter a name and a valid-looking UPI ID.")
    with connect() as con:
        try:
            cur = con.execute("INSERT INTO contacts(name,upi_id,last4,verified) VALUES(?,?,?,0)", (name,upi,upi[-4:]))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "That UPI ID is already saved.")
    return {"id":cur.lastrowid,"name":name,"upi_id":upi,"last4":upi[-4:],"verified":False}

@app.post("/api/prepare", response_model=PaymentDraft)
def prepare(data: PrepareRequest):
    if data.language not in LANGUAGES:
        raise HTTPException(400, "Unsupported language.")
    if data.confidence < 0.72:
        raise HTTPException(422, "Speech was unclear. Please move closer to the phone and repeat the request.")
    query = data.recipient.strip().casefold()
    with connect() as con:
        rows = con.execute("SELECT * FROM contacts WHERE lower(name)=? OR lower(upi_id)=?", (query,query)).fetchall()
        if not rows:
            # A partial match is never auto-selected: it is ambiguous by design.
            rows = con.execute("SELECT * FROM contacts WHERE lower(name) LIKE ?", (f"%{query}%",)).fetchall()
    if len(rows) == 0:
        raise HTTPException(404, "Recipient not found in saved contacts. Add and verify the recipient first.")
    if len(rows) > 1:
        raise HTTPException(409, "More than one contact matches. Please say the full recipient name.")
    person = dict(rows[0])
    if not person["verified"]:
        raise HTTPException(403, "This recipient is not verified. Please complete recipient verification first.")
    token = str(uuid.uuid4())
    DRAFTS[token] = {"recipient":person["name"],"upi_id":person["upi_id"],"amount":round(data.amount,2),"created":datetime.now(timezone.utc).timestamp()}
    return PaymentDraft(token=token, recipient=person["name"], upi_id=person["upi_id"], amount=round(data.amount,2), masked_account=f"•••• {person['last4']}", spoken_summary=f"You are about to pay {person['name']}, UPI ID {person['upi_id']}, rupees {data.amount:.0f}. Please say: Confirm payment of {data.amount:.0f} rupees to {person['name']}.")

@app.post("/api/pay")
def pay(data: ConfirmRequest):
    draft = DRAFTS.get(data.payment_token)
    if not draft:
        raise HTTPException(410, "This payment confirmation has expired. Please start again.")
    if datetime.now(timezone.utc).timestamp() - draft["created"] > 90:
        DRAFTS.pop(data.payment_token, None)
        raise HTTPException(410, "This payment confirmation has expired. Please start again.")
    # Strict phrase check. A vague 'yes' or background conversation is not enough.
    expected = f"confirm payment of {draft['amount']:.0f} rupees to {draft['recipient']}".casefold()
    spoken = re.sub(r"[^a-z0-9 ]", "", data.spoken_confirmation.casefold()).strip()
    if spoken != re.sub(r"[^a-z0-9 ]", "", expected):
        raise HTTPException(403, "Confirmation did not match the amount and recipient. No payment was made.")
    if len(data.idempotency_key) < 12:
        raise HTTPException(400, "Invalid transaction reference.")
    txid = "VP" + uuid.uuid4().hex[:10].upper()
    created = datetime.now(timezone.utc).isoformat()
    with connect() as con:
        try:
            con.execute("INSERT INTO transactions VALUES(?,?,?,?,?,?,?)", (txid,draft["recipient"],draft["upi_id"],draft["amount"],"SUCCESS (SIMULATED)",created,data.idempotency_key))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "This payment request was already processed.")
    DRAFTS.pop(data.payment_token, None)
    return {"transaction_id":txid,"status":"SUCCESS (SIMULATED)","recipient":draft["recipient"],"amount":draft["amount"],"message":"Demo payment recorded. No real money was transferred."}

@app.get("/api/transactions")
def transactions():
    with connect() as con:
        rows = con.execute("SELECT id,recipient,upi_id,amount,status,created_at FROM transactions ORDER BY created_at DESC LIMIT 50").fetchall()
    return [dict(r) for r in rows]

@app.delete("/api/transactions")
def clear_transactions():
    with connect() as con:
        con.execute("DELETE FROM transactions")
    return {"message":"Demo transaction history cleared."}

# Serve the production-built React application from the same port as the API.
from fastapi.staticfiles import StaticFiles
STATIC_DIR = Path(__file__).resolve().parent.parent / "static"
if STATIC_DIR.exists():
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="frontend")
