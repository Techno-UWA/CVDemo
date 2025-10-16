import sqlite3
import threading
from pathlib import Path
from typing import Dict, List

DB_PATH = Path(__file__).resolve().parent / "detections.db"

_connection = None
_lock = threading.Lock()

CREATE_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS detections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  label TEXT,
  confidence REAL,
  timestamp REAL
);
"""


def _get_connection() -> sqlite3.Connection:
    global _connection
    if _connection is None:
        DB_PATH.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        conn.execute("PRAGMA journal_mode=WAL;")
        conn.execute(CREATE_TABLE_SQL)
        conn.commit()
        _connection = conn
    return _connection


def insert_detection(label: str, confidence: float, timestamp: float) -> None:
    conn = _get_connection()
    with _lock:
        conn.execute(
            "INSERT INTO detections (label, confidence, timestamp) VALUES (?, ?, ?)",
            (label, confidence, timestamp),
        )
        conn.commit()


def fetch_latest(limit: int = 100) -> List[Dict[str, float]]:
    conn = _get_connection()
    cursor = conn.execute(
        "SELECT label, confidence, timestamp FROM detections ORDER BY timestamp DESC LIMIT ?",
        (limit,),
    )
    rows = cursor.fetchall()
    return [
        {"label": row[0], "confidence": float(row[1]), "timestamp": float(row[2])}
        for row in rows
    ]


def init_db() -> None:
    _get_connection()
