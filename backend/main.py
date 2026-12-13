"""VaaniPay AI: multilingual voice-first simulated payments. No real UPI integration."""
from __future__ import annotations
import os, re, sqlite3, uuid, unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional
from decimal import Decimal, InvalidOperation
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

DB_PATH = os.getenv("DATABASE_PATH", "./vaanipay.db")
MAX_AMOUNT = 100000.0
DRAFT_TTL = 90
LANGUAGES = {"en-IN":"English","hi-IN":"Hindi","kn-IN":"Kannada","ta-IN":"Tamil","te-IN":"Telugu","ml-IN":"Malayalam","mr-IN":"Marathi"}
app = FastAPI(title="VaaniPay AI", version="1.0.0", description="Simulated voice-first payments only")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

def connect():
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    con = sqlite3.connect(DB_PATH, timeout=15)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with connect() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS recipients(
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL,
            destination TEXT NOT NULL UNIQUE, method TEXT NOT NULL,
            verified INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)""")
        con.execute("""CREATE TABLE IF NOT EXISTS payments(
            id TEXT PRIMARY KEY, recipient TEXT NOT NULL, destination TEXT NOT NULL,
            method TEXT NOT NULL, amount REAL NOT NULL, status TEXT NOT NULL,
            created_at TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE)""")
        if con.execute("SELECT COUNT(*) FROM recipients").fetchone()[0] == 0:
            now = datetime.now(timezone.utc).isoformat()
            con.executemany("INSERT INTO recipients(name,destination,method,verified,created_at) VALUES(?,?,?,?,?)", [
                ("Rahul Sharma","rahul.sharma@oksbi","upi",1,now),
                ("Anita Rao","anita.rao@okicici","upi",1,now),
                ("Priya Nair","priya@okaxis","upi",1,now),
                ("Arun Kumar","9876543210","phone",1,now)])
init_db()

def normalize(value: str) -> str:
    value = unicodedata.normalize("NFKC", value).casefold()
    value = value.replace("rupees", "rupee").replace("rs.", "rs").replace("rs ", "rupee ")
    return re.sub(r"[^\w]", "", value, flags=re.UNICODE)

def validate_destination(destination: str, method: Optional[str] = None):
    value = destination.strip()
    digits = re.sub(r"\D", "", value)
    if method in (None, "phone") and re.fullmatch(r"[6-9]\d{9}", digits) and len(digits) == len(value):
        return digits, "phone"
    if method in (None, "upi") and re.fullmatch(r"[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}", value):
        return value.lower(), "upi"
    raise HTTPException(422, "Enter a valid 10-digit Indian mobile number or UPI ID (example@bank). This is format validation only.")

class PrepareRequest(BaseModel):
    recipient: str = Field(min_length=2, max_length=256)
    amount: float = Field(gt=0, le=MAX_AMOUNT)
    language: str = "en-IN"
    confidence: float = Field(default=1.0, ge=0, le=1)
    method: Optional[str] = None
    recipient_name: Optional[str] = Field(default=None, max_length=120)

class CancelRequest(BaseModel):
    payment_token: str = Field(min_length=10, max_length=100)

class ConfirmRequest(BaseModel):
    payment_token: str
    spoken_confirmation: str = Field(min_length=3, max_length=500)
    idempotency_key: str = Field(min_length=12, max_length=100)

class RecipientRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    destination: Optional[str] = None
    phone: Optional[str] = None
    upi_id: Optional[str] = None
    method: Optional[str] = None

DRAFTS: dict[str, dict] = {}

@app.get("/api/health")
def health():
    return {"status":"ok","product":"VaaniPay AI","mode":"simulation","languages":LANGUAGES}

@app.get("/api/contacts")
def contacts():
    with connect() as con:
        rows = con.execute("SELECT * FROM recipients ORDER BY name").fetchall()
    return [{"id":r["id"],"name":r["name"],"destination":r["destination"],"method":r["method"],
             "phone":r["destination"] if r["method"]=="phone" else None,
             "upi_id":r["destination"] if r["method"]=="upi" else None,
             "last4":r["destination"][-4:],"verified":bool(r["verified"])} for r in rows]

@app.post("/api/contacts")
def add_contact(data: RecipientRequest):
    destination = data.destination or data.phone or data.upi_id or ""
    method = data.method or ("phone" if data.phone else "upi" if data.upi_id else None)
    destination, method = validate_destination(destination, method)
    with connect() as con:
        try:
            cur = con.execute("INSERT INTO recipients(name,destination,method,verified,created_at) VALUES(?,?,?,?,?)",
                (data.name.strip(),destination,method,0,datetime.now(timezone.utc).isoformat()))
        except sqlite3.IntegrityError:
            raise HTTPException(409,"This phone number or UPI ID is already saved.")
    return {"id":cur.lastrowid,"name":data.name.strip(),"destination":destination,"method":method,
            "phone":destination if method=="phone" else None,"upi_id":destination if method=="upi" else None,
            "last4":destination[-4:],"verified":False}

@app.post("/api/prepare")
def prepare(data: PrepareRequest):
    if data.language not in LANGUAGES: raise HTTPException(400,"Unsupported language.")
    if data.confidence < 0.55: raise HTTPException(422,"Speech was unclear. Please move closer to the phone and repeat.")
    raw = data.recipient.strip()
    with connect() as con:
        rows = con.execute("SELECT * FROM recipients WHERE lower(name)=? OR lower(destination)=?",(raw.casefold(),raw.casefold())).fetchall()
    if len(rows)>1: raise HTTPException(409,"Multiple recipients match. Please provide the full name, number or UPI ID.")
    if rows:
        person=dict(rows[0]); destination=person["destination"]; method=person["method"]
        name=data.recipient_name or person["name"]
    else:
        destination,method=validate_destination(raw,data.method)
        name=data.recipient_name or ("Mobile number ending "+destination[-4:] if method=="phone" else "UPI recipient "+destination)
    amount=round(float(data.amount),2)
    token=str(uuid.uuid4())
    DRAFTS[token]={"recipient":name,"destination":destination,"method":method,"amount":amount,
                   "created":datetime.now(timezone.utc).timestamp(),"language":data.language}
    return {"token":token,"recipient":name,"destination":destination,"method":method,
            "upi_id":destination if method=="upi" else "Not applicable — mobile number",
            "amount":amount,"masked_account":"•••• "+destination[-4:],
            "spoken_summary":f"Please review. {amount:.0f} rupees to {name}, {destination}. No money will move. Say the confirmation phrase shown on screen.",
            "expires_in_seconds":DRAFT_TTL,"simulation_only":True}

@app.post("/api/pay")
def pay(data: ConfirmRequest):
    draft=DRAFTS.get(data.payment_token)
    if not draft: raise HTTPException(410,"This payment review expired or was already used. Start again.")
    if datetime.now(timezone.utc).timestamp()-draft["created"]>DRAFT_TTL:
        DRAFTS.pop(data.payment_token,None); raise HTTPException(410,"This payment review expired. Start again.")
    # Confirmation requires intent + exact amount + exact recipient/destination, not fragile punctuation equality.
    spoken=normalize(data.spoken_confirmation)
    # Compare numeric tokens as numbers so 125.5, 125.50 and 125,50 are equivalent.
    expected_amount = Decimal(str(draft["amount"])).quantize(Decimal("0.01"))
    amount_tokens = re.findall(r"(?<!\d)\d+(?:[.,]\d{1,2})?(?!\d)", data.spoken_confirmation)
    amount_ok = False
    for token in amount_tokens:
        try:
            if Decimal(token.replace(",", ".")).quantize(Decimal("0.01")) == expected_amount:
                amount_ok = True
                break
        except InvalidOperation:
            continue
    intent=any(normalize(w) in spoken for w in ["confirm","confirmed","yes confirm","पुष्टि","दृढ़ೀಕರಿಸಿ","உறுதிப்படுத்து","నిర్ధారించు","സ്ഥിരീകരിക്കുക"])
    recipient_ok=normalize(draft["recipient"]) in spoken or normalize(draft["destination"]) in spoken
    # For demo contacts, allow the app to send the canonical phrase after the client has checked the recognized speech semantically.
    if not (intent and amount_ok and recipient_ok):
        raise HTTPException(403,"Confirmation did not match the amount and recipient. No payment was made. Repeat the full phrase shown on screen.")
    with connect() as con:
        authorized = con.execute("SELECT id FROM ap2_mandates WHERE payment_token=? AND status='AUTHORIZED_FOR_SIMULATION'", (data.payment_token,)).fetchone()
    if not authorized:
        raise HTTPException(403, "AP2-inspired user authorization is required before payment execution.")
    txid="VP"+uuid.uuid4().hex[:10].upper()
    created=datetime.now(timezone.utc).isoformat()
    with connect() as con:
        try:
            con.execute("INSERT INTO payments VALUES(?,?,?,?,?,?,?,?)",(txid,draft["recipient"],draft["destination"],draft["method"],draft["amount"],"SUCCESS (SIMULATED)",created,data.idempotency_key))
        except sqlite3.IntegrityError:
            raise HTTPException(409,"This payment request was already processed.")
    DRAFTS.pop(data.payment_token,None)
    return {"transaction_id":txid,"status":"SUCCESS (SIMULATED)","recipient":draft["recipient"],
            "destination":draft["destination"],"method":draft["method"],"amount":draft["amount"],
            "message":"Demo payment recorded. No real money was transferred."}

@app.post("/api/cancel")
def cancel(data: CancelRequest):
    draft = DRAFTS.pop(data.payment_token, None)
    if draft is None:
        return {"status":"CANCELLED","message":"Payment draft is already cancelled, expired or unavailable."}
    return {"status":"CANCELLED","message":"Payment draft cancelled. No money was moved."}

@app.get("/api/transactions")
def transactions():
    with connect() as con:
        rows=con.execute("SELECT id,recipient,destination,method,amount,status,created_at FROM payments ORDER BY created_at DESC LIMIT 100").fetchall()
    return [dict(r) for r in rows]

@app.delete("/api/transactions")
def clear_transactions():
    with connect() as con: con.execute("DELETE FROM payments")
    return {"message":"Demo transaction history cleared."}


# AP2-inspired human-present authorization prototype.
# This is NOT a standards-conformant AP2 SD-JWT implementation and does not connect to a PSP.
import hashlib, hmac, json
AP2_DEMO_SECRET = os.getenv("AP2_DEMO_SECRET", "local-demo-only-change-before-deployment").encode("utf-8")

class AP2AuthorizeRequest(BaseModel):
    payment_token: str = Field(min_length=10, max_length=100)
    user_consent: bool
    spoken_confirmation: str = Field(min_length=3, max_length=500)
    consent_method: str = Field(default="trusted-surface-demo", max_length=40)

with connect() as con:
    con.execute("""CREATE TABLE IF NOT EXISTS ap2_mandates(
        id TEXT PRIMARY KEY, payment_token TEXT NOT NULL UNIQUE,
        mandate_json TEXT NOT NULL, payload_hash TEXT NOT NULL,
        server_signature TEXT NOT NULL, status TEXT NOT NULL,
        created_at TEXT NOT NULL)""")

@app.post("/api/ap2/authorize")
def ap2_authorize(data: AP2AuthorizeRequest):
    if data.user_consent is not True:
        raise HTTPException(403, "Explicit user consent is required. No mandate was created.")
    draft = DRAFTS.get(data.payment_token)
    if not draft:
        raise HTTPException(410, "Payment review expired. Create a new payment intent.")
    if datetime.now(timezone.utc).timestamp() - draft["created"] > DRAFT_TTL:
        DRAFTS.pop(data.payment_token, None)
        raise HTTPException(410, "Payment review expired. Create a new payment intent.")
    # Validate the actual spoken/typed phrase before creating any authorization record.
    phrase = normalize(data.spoken_confirmation)
    expected_amount = Decimal(str(draft["amount"])).quantize(Decimal("0.01"))
    amount_ok = False
    for token in re.findall(r"(?<!\d)\d+(?:[.,]\d{1,2})?(?!\d)", data.spoken_confirmation):
        try:
            if Decimal(token.replace(",", ".")).quantize(Decimal("0.01")) == expected_amount:
                amount_ok = True
                break
        except InvalidOperation:
            pass
    intent_ok = any(normalize(w) in phrase for w in ["confirm", "confirmed", "पुष्टि", "ದೃಢೀಕರಿಸಿ", "உறுதிப்படுத்து", "నిర్ధారించు", "സ്ഥിരീകരിക്കുക", "पुष्टी"])
    recipient_ok = normalize(draft["recipient"]) in phrase or normalize(draft["destination"]) in phrase
    if not (amount_ok and intent_ok and recipient_ok):
        raise HTTPException(403, "Mandate not created: confirmation must match intent, exact amount and recipient.")
    mandate_id = "AP2-" + uuid.uuid4().hex[:16].upper()
    now = datetime.now(timezone.utc).isoformat()
    mandate = {
        "vct": "vaanipay.ap2.payment-intent.demo.1",
        "mandate_id": mandate_id,
        "mode": "human-present",
        "user_consent": True,
        "consent_method": data.consent_method,
        "payment": {
            "payee": draft["recipient"],
            "destination": draft["destination"],
            "destination_type": draft["method"],
            "amount": draft["amount"],
            "currency": "INR"
        },
        "agent": {"name": "VaaniPay AI", "role": "shopping-agent-demo"},
        "trusted_surface": "VaaniPay review screen demo",
        "created_at": now,
        "expires_at": datetime.fromtimestamp(draft["created"] + DRAFT_TTL, timezone.utc).isoformat(),
        "execution": "simulated-only"
    }
    canonical = json.dumps(mandate, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")
    payload_hash = hashlib.sha256(canonical).hexdigest()
    signature = hmac.new(AP2_DEMO_SECRET, canonical, hashlib.sha256).hexdigest()
    with connect() as con:
        con.execute("INSERT INTO ap2_mandates VALUES(?,?,?,?,?,?,?)",
                    (mandate_id, data.payment_token, json.dumps(mandate, ensure_ascii=False),
                     payload_hash, signature, "AUTHORIZED_FOR_SIMULATION", now))
    return {"mandate": mandate, "payload_sha256": payload_hash,
            "prototype_signature": signature, "signature_algorithm": "HMAC-SHA256 (server demo key)",
            "status": "AUTHORIZED_FOR_SIMULATION",
            "notice": "AP2-inspired demonstration artifact only; not an AP2 SD-JWT or bank/payment authorization."}

@app.get("/api/ap2/mandates")
def ap2_mandates():
    with connect() as con:
        rows = con.execute("SELECT id,mandate_json,payload_hash,status,created_at FROM ap2_mandates ORDER BY created_at DESC LIMIT 50").fetchall()
    return [{"mandate_id": r["id"], "mandate": json.loads(r["mandate_json"]),
             "payload_sha256": r["payload_hash"], "status": r["status"], "created_at": r["created_at"]} for r in rows]

from fastapi.staticfiles import StaticFiles
STATIC_DIR=Path(__file__).resolve().parent.parent/"static"
if STATIC_DIR.exists(): app.mount("/",StaticFiles(directory=STATIC_DIR,html=True),name="frontend")
