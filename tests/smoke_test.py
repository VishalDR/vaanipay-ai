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
    main.pay(main.ConfirmRequest(payment_token=draft.token, spoken_confirmation='yes', idempotency_key='smoke-test-key-0001'))
    raise AssertionError('Vague confirmation should be rejected')
except HTTPException as exc:
    assert exc.status_code == 403

result = main.pay(main.ConfirmRequest(payment_token=draft.token, spoken_confirmation='Confirm payment of 500 rupees to Rahul Sharma', idempotency_key='smoke-test-key-0002'))
assert result['status'] == 'SUCCESS (SIMULATED)'
assert len(main.transactions()) == 1
print('PASS: health, seed contacts, low-confidence rejection, vague-confirmation rejection, simulated payment, history')
os.unlink(db)
