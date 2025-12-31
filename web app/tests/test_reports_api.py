import os
import sys
import json
import pytest
# Ensure package path is available (directory contains app.py)
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

# Provide a fake `database` module so importing app doesn't require mysql during tests
import types
fake_db_module = types.ModuleType('database')
class FakeDB:
    def get_report_by_id(self, report_id, patient_id):
        return None
    def get_patient_reports(self, patient_id):
        return []
fake_db_module.db = FakeDB()
sys.modules['database'] = fake_db_module

from app import app


@pytest.fixture
def client():
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client


def test_get_report_requires_auth(client, monkeypatch):
    res = client.get('/api/reports/1')
    assert res.status_code == 401


def test_get_report_success(client, monkeypatch):
    # Mock database method to return a sample report
    sample = {
        'id': 1,
        'filename': 'sample.jpg',
        'original_filename': 'orig.jpg',
        'prediction': 'Glaucoma',
        'confidence': 92.5,
        'all_predictions': {'Glaucoma': 92.5, 'Normal': 7.5},
        'image_path': 'static/uploads/sample.jpg',
        'created_at': '2025-12-14 12:00'
    }

    # Replace the fake db instance's method to return sample
    import sys
    sys.modules['database'].db.get_report_by_id = lambda report_id, patient_id: sample

    # Set a fake session by logging in; use test_client session_transaction
    with client.session_transaction() as sess:
        sess['patient_id'] = 42

    res = client.get('/api/reports/1')
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    assert data['report']['id'] == 1
    assert 'image_url' in data['report']


def test_download_report_returns_zip(client, monkeypatch):
    sample = {
        'id': 1,
        'filename': 'sample.jpg',
        'original_filename': 'orig.jpg',
        'prediction': 'Glaucoma',
        'confidence': 92.5,
        # Simulate Decimal values coming from DB
        'all_predictions': {'Glaucoma': __import__('decimal').Decimal('92.5'), 'Normal': __import__('decimal').Decimal('7.5')},
        'image_path': 'static/uploads/sample.jpg',
        'created_at': '2025-12-14 12:00'
    }

    import sys, os
    sys.modules['database'].db.get_report_by_id = lambda report_id, patient_id: sample

    # Ensure os.path.exists returns False to avoid trying to add real file
    monkeypatch.setattr(os.path, 'exists', lambda p: False)

    with client.session_transaction() as sess:
        sess['patient_id'] = 42

    res = client.get('/api/reports/1/download')
    assert res.status_code == 200
    assert 'application/zip' in res.headers.get('Content-Type', '')
    # Response should have non-empty body
    assert res.data and len(res.data) > 0


def test_get_report_server_error(client, monkeypatch):
    # Simulate a DB exception during fetch
    def raise_exc(report_id, patient_id):
        raise Exception('DB unavailable')

    import sys
    sys.modules['database'].db.get_report_by_id = raise_exc

    with client.session_transaction() as sess:
        sess['patient_id'] = 42

    res = client.get('/api/reports/1')
    assert res.status_code == 500
    data = res.get_json()
    assert data['success'] is False
    assert 'Server error' in data['message']
