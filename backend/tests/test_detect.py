from types import SimpleNamespace

import numpy as np
import pytest
import torch
from fastapi.testclient import TestClient

import detect


@pytest.fixture(autouse=True)
def restore_model_candidates(monkeypatch):
    original_candidates = detect.MODEL_CANDIDATES
    yield
    monkeypatch.setattr(detect, "MODEL_CANDIDATES", original_candidates)


def test_resolve_device_prefers_mps(monkeypatch):
    fake_mps = SimpleNamespace(is_available=lambda: True)
    monkeypatch.setattr(torch.backends, "mps", fake_mps, raising=False)
    assert detect.resolve_device() == "mps"


def test_resolve_device_falls_back_to_cpu(monkeypatch):
    fake_mps = SimpleNamespace(is_available=lambda: False)
    monkeypatch.setattr(torch.backends, "mps", fake_mps, raising=False)
    assert detect.resolve_device() == "cpu"


def test_load_model_bundle_fallback(monkeypatch):
    load_sequence = []

    def fake_processor_from_pretrained(model_id):
        load_sequence.append(f"processor:{model_id}")
        if model_id == "broken-model":
            raise RuntimeError("boom")
        return SimpleNamespace()

    class FakeModel:
        def __init__(self, model_id):
            self.model_id = model_id
            self.config = SimpleNamespace(id2label={0: "object"})

        def to(self, device):
            self.device = device

        def eval(self):
            self.evaluated = True

    def fake_model_from_pretrained(model_id):
        load_sequence.append(f"model:{model_id}")
        if model_id == "broken-model":
            raise RuntimeError("boom")
        return FakeModel(model_id)

    monkeypatch.setattr(detect, "MODEL_CANDIDATES", ("broken-model", "working-model"))
    monkeypatch.setattr(detect.AutoImageProcessor, "from_pretrained", fake_processor_from_pretrained)
    monkeypatch.setattr(detect.AutoModelForObjectDetection, "from_pretrained", fake_model_from_pretrained)
    monkeypatch.setattr(detect, "resolve_device", lambda: "cpu")

    processor, model, device = detect.load_model_bundle()

    assert isinstance(processor, SimpleNamespace)
    assert isinstance(model, FakeModel)
    assert model.model_id == "working-model"
    assert device == "cpu"
    assert load_sequence[0] == "processor:broken-model"
    assert load_sequence[-2:] == ["processor:working-model", "model:working-model"]


def test_draw_bounding_boxes_marks_frame(monkeypatch):
    frame = np.zeros((100, 100, 3), dtype=np.uint8)
    boxes = torch.tensor([[10.0, 10.0, 60.0, 60.0]])
    labels = torch.tensor([0])
    scores = torch.tensor([0.95])
    id2label = {0: "person"}

    detect.draw_bounding_boxes(frame, boxes, labels, scores, id2label, score_threshold=0.3)
    assert frame.sum() > 0


def test_api_returns_latest(monkeypatch):
    expected = [{"label": "person", "confidence": 0.9, "timestamp": 1.0}]
    monkeypatch.setattr(detect, "fetch_latest", lambda limit=100: expected)
    client = TestClient(detect.app)

    response = client.get("/detections?limit=20")
    assert response.status_code == 200
    assert response.json() == expected
