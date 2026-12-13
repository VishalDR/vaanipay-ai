# VaaniPay AI — multilingual voice-first payment simulator

Accessible React + FastAPI prototype for guided **simulated** payments. Supports English, Hindi, Kannada, Tamil, Telugu, Malayalam and Marathi UI/voice locale selection.

## Features
- Voice request and spoken read-back using browser Web Speech APIs, with manual text fallback.
- Initiate demo payments to saved contacts, a new 10-digit Indian mobile number, or a UPI ID.
- Add saved contacts by mobile number or UPI ID.
- Recipient and amount review, explicit confirmation phrase, cancel, 90-second draft expiry and idempotency protection.
- SQLite recipient list and recent transaction history.
- Responsive interface; no OpenAI or Google API key required.
- GitHub Actions checks frontend production build and Python syntax.

## Run
Requires Docker Desktop running with its Linux engine.

```bash
docker compose up --build
```
Open http://localhost:8000. API docs: http://localhost:8000/docs.

Stop with `docker compose down`. To also delete the demo database volume use `docker compose down -v`.

### Run without Docker
Backend terminal:
```bash
python -m venv .venv
# Windows PowerShell: .venv\\Scripts\\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```
Frontend terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. The Vite dev server proxies /api to localhost:8000.

## Example requests
- `Pay 500 rupees to Rahul Sharma`
- `Pay 500 to 9876543210`
- `Send 250 rupees to demo.user@okaxis`

Review the destination and amount displayed on screen. Confirm using the full phrase shown in the review card. If browser speech recognition is unavailable, type the request and use the available confirmation path.

## Demo recipients
- Rahul Sharma — `rahul.sharma@oksbi`
- Anita Rao — `anita.rao@okicici`
- Priya Nair — `priya@okaxis`
- Arun Kumar — `9876543210`

## Safety and limitations
- **SIMULATED ONLY. No money is transferred.** This app does not connect to UPI, NPCI, banks or payment service providers.
- A mobile number is validated for 10-digit Indian mobile format; a UPI ID is validated for syntax only. The app cannot verify number ownership, UPI account existence, recipient identity or beneficiary name.
- A newly added contact is marked unverified. This is a demo status, not KYC or bank verification.
- Never enter or speak a UPI PIN, OTP, password or banking credential. Voice confirmation is a demo safeguard, not bank-grade authentication.
- Speech recognition and voice availability depend on the browser, operating system, microphone permissions and installed language packs. Chrome/Edge on desktop are recommended; language quality is not guaranteed uniformly.
- Noise handling requests browser echo cancellation, noise suppression and automatic gain control; actual performance depends on hardware/browser. It is not a dedicated noise-classification model.
- Do not use for real financial transactions or production banking.

## Architecture
React 18 + Vite frontend → FastAPI API → SQLite. Docker builds the frontend and serves the static bundle from FastAPI on port 8000.

## GitHub CI
The workflow at `.github/workflows/ci.yml` installs frontend dependencies and runs `npm run build`, then compiles the Python backend.
## Keypad-phone IVR demo (browser simulation)

After starting Docker, open http://localhost:8000/ivr-demo.html. This is a keypad-style IVR walkthrough for feature-phone accessibility: select one of the seven languages, enter a mobile number or UPI ID, enter an amount, review the spoken summary, then press 1 to confirm or 2 to cancel. The browser may speak prompts using its installed speech voices; voice availability varies by device.

This page is a browser simulation, not a live telephone IVR service. It does not provide a callable phone number, receive real DTMF from a mobile network, or work offline on a traditional keypad handset. A real phone-call IVR requires a telephony provider, provisioned phone number, webhook/server integration and security review. The demo payment API still records simulated transactions only.


## AP2-inspired authorization (prototype)

The review-and-confirm journey now calls `POST /api/ap2/authorize` before the simulated payment endpoint. The API requires explicit consent, a live payment draft, and a confirmation phrase matching the draft's amount, recipient/destination and confirmation intent. It records a human-present demo mandate, SHA-256 payload digest and HMAC-SHA256 prototype signature; `GET /api/ap2/mandates` lists recorded demo mandates.

**Protocol boundary:** this is an AP2-inspired teaching/demo layer, not a conformant implementation of Google's AP2. It does not produce AP2 SD-JWT Checkout/Payment Mandates, a user-held cryptographic signature, merchant-signed checkout, Credential Provider verification, payment credentials, or a payment receipt. The HMAC key is a local server demo secret, not a user signing key. No PSP, bank, NPCI or UPI rail is connected. Never use this as real payment authorization.

For a local deployment, set a strong `AP2_DEMO_SECRET` in the environment; the default exists only to make local demonstrations convenient and must not be used for deployment. The demo uses an explicit human-present flow; it does not authorize autonomous payments.
