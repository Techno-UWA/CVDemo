import sqlite3

import db


def reset_connection():
    try:
        conn = db._get_connection()  # type: ignore[attr-defined]
    except Exception:
        conn = None
    if conn:
        conn.close()
    db._connection = None  # type: ignore[attr-defined]


def test_init_creates_database(tmp_path, monkeypatch):
    temp_db = tmp_path / "detections.db"
    monkeypatch.setattr(db, "DB_PATH", temp_db)
    reset_connection()

    db.init_db()

    assert temp_db.exists()
    conn = sqlite3.connect(temp_db)
    rows = conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='detections'").fetchall()
    conn.close()
    assert rows == [("detections",)]

    reset_connection()


def test_insert_and_fetch_latest(tmp_path, monkeypatch):
    temp_db = tmp_path / "detections.db"
    monkeypatch.setattr(db, "DB_PATH", temp_db)
    reset_connection()

    db.init_db()
    db.insert_detection("person", 0.95, 123.0)
    db.insert_detection("cup", 0.82, 124.0)

    latest = db.fetch_latest(limit=1)
    assert len(latest) == 1
    assert latest[0]["label"] == "cup"
    assert latest[0]["confidence"] == 0.82
    assert latest[0]["timestamp"] == 124.0

    all_rows = db.fetch_latest(limit=10)
    assert len(all_rows) == 2

    reset_connection()
