# VaaniPay AI — 3-minute demo script

**0:00–0:20 — Problem**  
“Many older adults find app-based payments difficult because they must read small text, type UPI IDs and navigate multiple screens. VaaniPay makes the payment journey voice-first, with safety checks at every step.”

**0:20–0:45 — Product**  
Open the app. Show the large microphone control and language selector. Select English (or a language supported by your device's speech services). Explain that browser speech services and voices vary by device.

**0:45–1:20 — Voice payment**  
Tap the microphone and say: “Pay 500 rupees to Rahul Sharma.” Show the recipient and amount read-back. Explain that the backend only accepts saved recipients and applies an amount ceiling.

**1:20–1:50 — Safety and noise**  
Show the confirmation phrase. Explain that microphone capture requests echo cancellation and noise suppression, and low-confidence speech is rejected. Demonstrate a wrong/incomplete confirmation and show that no payment is made. Then say the exact phrase displayed: “Confirm payment of 500 rupees to Rahul Sharma.”

**1:50–2:20 — AP2-inspired authorization**  
Explain the human-present AP2 idea: a trusted surface presents the exact payment intent, the user explicitly approves it, and a mandate records the authorized details. Show the VaaniPay AP2-inspired mandate ID and SHA-256 digest after confirmation. Explain that this prototype creates a demo JSON mandate and server-side HMAC signature; it is not a standards-conformant AP2 SD-JWT mandate and has no Credential Provider, merchant verifier, PSP or UPI rail connected.

**2:20–2:40 — Simulated result**  
Show the simulated success and transaction history. State clearly: “This is a simulated transaction; no money has moved and no UPI PIN is collected.”

**2:40–2:55 — Accessibility and languages**  
Show language selector and saved contacts. Mention seven target languages: English, Hindi, Kannada, Tamil, Telugu, Malayalam and Marathi. Note that speech-service support depends on device/browser language packs.

**2:55–3:15 — Vision**  
“VaaniPay aims to make digital payments more independent and safer for older adults. The next stage is on-device multilingual speech, real-world noise testing and integration with an authorized UPI payment partner.”


## AP2 demonstration checklist
1. Start the app and create a payment intent (e.g. ₹500 to Rahul Sharma).
2. Show the review screen with payee, destination and amount.
3. Point out that authorization requires an explicit full confirmation phrase; a vague “yes” must be rejected.
4. Confirm with the exact phrase shown. The client calls `POST /api/ap2/authorize` first, then records the simulated transaction through `POST /api/pay`.
5. Show the returned mandate ID, payload SHA-256 digest and `AUTHORIZED_FOR_SIMULATION` status.
6. Open `http://localhost:8000/docs` and show `GET /api/ap2/mandates` to inspect the recorded demo mandate.
7. State the protocol boundary: AP2 v0.2 uses Checkout and Payment Mandates, trusted-surface user signatures and SD-JWT-based verifiable objects. This prototype illustrates the human-present consent concept only; it is not AP2-conformant and does not process real payments.
