import argparse
import logging
import signal
import sys
import threading
import time
from typing import Optional, Tuple

import cv2
import numpy as np
import torch
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from transformers import AutoImageProcessor, AutoModelForObjectDetection

from db import fetch_latest, init_db, insert_detection

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger("rf-detr")

MODEL_CANDIDATES = (
    "SenseTime/rf-detr-resnet50",
    "facebook/detr-resnet-50",
)

app = FastAPI(title="RF-DETR Detection API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def resolve_device() -> str:
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def load_model_bundle() -> Tuple[AutoImageProcessor, AutoModelForObjectDetection, str]:
    last_err: Optional[Exception] = None
    for model_id in MODEL_CANDIDATES:
        try:
            logger.info("Loading model %s ...", model_id)
            processor = AutoImageProcessor.from_pretrained(model_id)
            model = AutoModelForObjectDetection.from_pretrained(model_id)
            device = resolve_device()
            model.to(device)
            model.eval()
            logger.info("Loaded %s on %s", model_id, device)
            return processor, model, device
        except Exception as exc:  # pragma: no cover - best effort logging
            last_err = exc
            logger.warning("Failed to load %s (%s)", model_id, exc)
    raise RuntimeError(f"Unable to load any model candidate: {last_err}")


def draw_bounding_boxes(
    frame: np.ndarray,
    boxes: torch.Tensor,
    labels: torch.Tensor,
    scores: torch.Tensor,
    id2label,
    score_threshold: float,
) -> None:
    h, w, _ = frame.shape
    for box, label_id, score in zip(boxes, labels, scores):
        conf = float(score)
        if conf < score_threshold:
            continue
        label_str = id2label.get(int(label_id), str(label_id))
        x_min, y_min, x_max, y_max = box.tolist()
        x_min = max(0, min(int(x_min), w - 1))
        x_max = max(0, min(int(x_max), w - 1))
        y_min = max(0, min(int(y_min), h - 1))
        y_max = max(0, min(int(y_max), h - 1))
        cv2.rectangle(frame, (x_min, y_min), (x_max, y_max), (0, 255, 0), 2)
        cv2.putText(
            frame,
            f"{label_str}: {conf:.2f}",
            (x_min, max(y_min - 10, 0)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.5,
            (0, 255, 0),
            2,
        )


def detection_loop(
    stop_event: threading.Event,
    show_window: bool = True,
    score_threshold: float = 0.3,
) -> None:
    init_db()
    try:
        processor, model, device = load_model_bundle()
    except Exception as exc:
        logger.error("Model initialization failed: %s", exc)
        return

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        logger.error("Unable to open webcam (index 0).")
        return

    logger.info("Starting detection loop. Press 'q' to quit.")

    try:
        while not stop_event.is_set():
            ret, frame = cap.read()
            if not ret:
                logger.warning("Failed to read frame from webcam.")
                time.sleep(0.1)
                continue

            rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            inputs = processor(images=rgb_frame, return_tensors="pt")
            inputs = {k: v.to(device) for k, v in inputs.items()}

            with torch.no_grad():
                outputs = model(**inputs)

            target_sizes = torch.tensor([rgb_frame.shape[:2]], dtype=torch.float32)
            results = processor.post_process_object_detection(
                outputs, threshold=score_threshold, target_sizes=target_sizes
            )[0]

            boxes = results["boxes"].cpu()
            scores = results["scores"].cpu()
            labels = results["labels"].cpu()

            timestamp = time.time()
            for label_id, confidence in zip(labels.tolist(), scores.tolist()):
                if confidence < score_threshold:
                    continue
                insert_detection(
                    model.config.id2label.get(label_id, str(label_id)),
                    float(confidence),
                    timestamp,
                )

            draw_bounding_boxes(frame, boxes, labels, scores, model.config.id2label, score_threshold)

            if show_window:
                try:
                    cv2.imshow("RF-DETR Detection", frame)
                    if cv2.waitKey(1) & 0xFF == ord("q"):
                        stop_event.set()
                        break
                except cv2.error as exc:
                    logger.warning("OpenCV display failed (%s). Disabling window updates.", exc)
                    show_window = False
    finally:
        cap.release()
        if show_window:
            cv2.destroyAllWindows()
        logger.info("Detection loop stopped.")


@app.get("/detections")
def read_detections(limit: int = 100):
    return fetch_latest(limit=limit)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="RF-DETR webcam detector and FastAPI service.")
    parser.add_argument("--host", default="0.0.0.0", help="FastAPI host binding (default: 0.0.0.0)")
    parser.add_argument("--port", type=int, default=8000, help="FastAPI port (default: 8000)")
    parser.add_argument(
        "--no-display",
        action="store_true",
        help="Disable OpenCV window rendering (useful for headless environments).",
    )
    return parser.parse_args()


def run_api(stop_event: threading.Event, host: str, port: int) -> None:
    config = uvicorn.Config(app, host=host, port=port, log_level="info")
    server = uvicorn.Server(config)

    def monitor_stop():
        stop_event.wait()
        server.should_exit = True

    threading.Thread(target=monitor_stop, daemon=True).start()
    server.run()


def main() -> None:
    args = parse_args()
    init_db()
    stop_event = threading.Event()

    def handle_sigint(signum, frame):  # noqa: ARG001 - required signature
        stop_event.set()

    signal.signal(signal.SIGINT, handle_sigint)
    signal.signal(signal.SIGTERM, handle_sigint)

    api_thread = threading.Thread(
        target=run_api,
        args=(stop_event, args.host, args.port),
        daemon=True,
    )
    api_thread.start()

    try:
        detection_loop(stop_event, show_window=not args.no_display)
    finally:
        stop_event.set()
        api_thread.join(timeout=5)
        logger.info("Shutdown complete.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(0)
