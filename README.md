# VaaniPay AI — Voice-first payments for older adults

A hackathon prototype for accessible, multilingual, voice-guided **simulated** UPI payments. The goal is to let older adults initiate and review a payment without navigating complex screens, while ensuring that unclear speech never authorizes a transaction.

## What works
- Voice input using the browser Speech Recognition API (Chrome/Edge support varies by platform).
- Seven locale choices: English, Hindi, Kannada, Tamil, Telugu, Malayalam and Marathi. Browser speech recognition and voices depend on installed browser/OS language packs; availability is not guaranteed uniformly.
- Speech output using browser speech synthesis.
- Microphone capture requests echo cancellation, noise suppression and automatic gain control.
- Speech confidence threshold; unclear requests are rejected. No fuzzy recipient auto-selection.
- Saved demo contacts, UPI ID format validation and explicit payment read-back.
- Exact phrase confirmation, 90-second draft expiry and idempotency-key protection.
- SQLite transaction history and a manual text fallback.
- Runs without API keys; Docker exposes port 8000.

## Run with Docker
```bash
docker compose up --build
```
Open http://localhost:8000. API documentation: http://localhost:8000/docs. Stop with `docker compose down` (data remains in the named volume); `docker compose down -v` removes demo data.

## Run locally without Docker
Backend:
```bash
python -m venv .venv
# Windows: .venv\\Scripts\\activate
source .venv/bin/activate
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```
Frontend (in another terminal):
```bash
cd frontend
npm install
npm run dev
```
For local Vite development, add a proxy in `frontend/vite.config.js` or access the app through the Docker build. The simplest evaluator path is Docker Compose.

## Demo contacts
- Rahul Sharma — `rahul.sharma@oksbi`
- Anita Rao — `anita.rao@okicici`
- Priya — `priya@okaxis`
- Arun Kumar — `arun.kumar@ybl`

Try: **“Pay 500 rupees to Rahul Sharma.”** Review the read-back, then say the exact confirmation phrase displayed on screen. The prototype records a simulated success only.

## Important limitations and safety
- **No real money moves.** `/api/pay` writes a `SUCCESS (SIMULATED)` record to SQLite. It is not connected to UPI, a bank, NPCI or a payment service provider.
- Do not enter real banking credentials, OTPs or UPI PINs. VaaniPay never asks for or stores a UPI PIN.
- Browser speech recognition may send audio to a browser vendor's recognition service and requires microphone permission, HTTPS or localhost, and a supported browser. This prototype does not claim offline recognition or production-grade denoising.
- The frontend asks the browser for echo cancellation/noise suppression/auto gain. Actual performance depends on the device and browser. Low-confidence recognition is rejected; ambient noise is not independently classified by a trained model.
- The demo uses an exact spoken confirmation phrase in the browser and an API-side phrase check. Production payment authorization must happen through an approved UPI app/provider flow with its own authentication and regulatory controls; do not treat voice as a substitute for UPI PIN/device authentication.
- New contacts are marked unverified and require a real verification process before any production use.
- The prototype is not a banking application and must not be used for real financial transactions.

## Architecture
React/Vite frontend → FastAPI service → SQLite demo contacts and transactions. Browser speech recognition and speech synthesis provide keyless voice input/output. The API owns recipient matching, amount bounds, draft expiry, confirmation phrase validation and idempotency.

## Suggested next steps for finale
1. User testing with older adults and accessibility specialists.
2. Add on-device multilingual ASR/TTS and robust acoustic noise suppression.
3. Add a trusted contact confirmation pathway with explicit consent.
4. Conduct threat modelling, penetration testing, privacy review and accessibility testing.
5. Integrate only through a regulated/authorized UPI partner's approved payment initiation and authentication experience.

## License
Prototype source prepared for hackathon evaluation. Add a license before external distribution.


## GitHub-ready branch
This repository includes a GitHub Actions workflow at `.github/workflows/ci.yml` that checks the frontend production build and Python backend syntax on pushes and pull requests.

## Phone number and unsaved UPI recipients
The currently committed payment backend is contact-first: it prepares payments by resolving a saved, demo-verified contact. Direct payments to unsaved mobile numbers and unsaved UPI IDs are **not yet implemented** in this branch. The UI's saved-contact flow should not be mistaken for real recipient verification.

To run the project, use Docker Compose from the repository root:
```bash
docker compose up --build
```
Open http://localhost:8000. The demo does not move real money.
