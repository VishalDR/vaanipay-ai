"""Small API smoke test; run with: python tests/smoke_test.py"""
import os, tempfile, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
fd, db = tempfile.mkstemp(suffix='.db')
os.close(fd)
os.environ['DATABASE_PATH'] = db
# Import after setting DB_PATH is required; this script is intended for a fresh process.
from backend import main
from fastapi import HTTPException

assert main.health()['status'] == 'ok'
assert len(main.contacts()) >= 4
try:
    main.prepare(main.PrepareRequest(recipient='Rahul Sharma', amount=100, confidence=.2))
    raise AssertionError('Low confidence should be rejected')
except HTTPException as exc:
    assert exc.status_code == 422

draft = main.prepare(main.PrepareRequest(recipient='Rahul Sharma', amount=500, confidence=.95))
try:
    main.pay(main.ConfirmRequest(payment_token=draft['token'], spoken_confirmation='yes', idempotency_key='smoke-test-key-0001'))
    raise AssertionError('Vague confirmation should be rejected')
except HTTPException as exc:
    assert exc.status_code == 403

try:
    main.ap2_authorize(main.AP2AuthorizeRequest(payment_token=draft['token'], user_consent=False,
        spoken_confirmation='Confirm payment of 500 rupees to Rahul Sharma'))
    raise AssertionError('AP2 mandate must require explicit consent')
except HTTPException as exc:
    assert exc.status_code == 403

mandate = main.ap2_authorize(main.AP2AuthorizeRequest(payment_token=draft['token'], user_consent=True,
    spoken_confirmation='Confirm payment of 500 rupees to Rahul Sharma',
    consent_method='smoke-test'))
assert mandate['status'] == 'AUTHORIZED_FOR_SIMULATION'
assert mandate['mandate']['payment']['amount'] == 500
assert len(mandate['payload_sha256']) == 64
assert len(main.ap2_mandates()) == 1

result = main.pay(main.ConfirmRequest(payment_token=draft['token'], spoken_confirmation='Confirm payment of 500 rupees to Rahul Sharma', idempotency_key='smoke-test-key-0002'))
assert result['status'] == 'SUCCESS (SIMULATED)'
assert len(main.transactions()) == 1
print('PASS: health, seed contacts, low-confidence rejection, vague-confirmation rejection, AP2 consent mandate, simulated payment, history')
os.unlink(db)
