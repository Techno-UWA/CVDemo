# RF-DETR Demo

Local end-to-end demo that captures webcam frames, runs RF-DETR object detection on Apple Silicon, logs detections to SQLite, and visualises the stream in a Next.js dashboard.

## Project Structure

```
backend/   # Python: RF-DETR inference + FastAPI + SQLite logging
dashboard/ # Next.js 14 dashboard with Tailwind, shadcn/ui, Recharts
```

## Prerequisites

- macOS with Apple Silicon (M1/M2/M3/M4)
- Python 3.12 (managed automatically via `uv python pin 3.12`)
- Node.js 18+
- Webcam available at index `0`

## Backend (RF-DETR + FastAPI)

```bash
cd backend
uv python pin 3.12          # once per machine, ensures Apple Silicon wheels
uv venv                     # optional—uv will create .venv on demand
uv pip sync requirements.txt

# Run with display window
uv run python detect.py

# Headless or CI (no OpenCV window)
uv run python detect.py --no-display

# Run tests
uv run pytest
```

The service will:

- Load `SenseTime/rf-detr-resnet50` if available, otherwise fall back to `facebook/detr-resnet-50`.
- Use MPS acceleration when `torch.backends.mps.is_available()`.
- Display a live webcam window (press `q` to exit) unless `--no-display` is passed.
- Persist detections to `backend/detections.db`.
- Serve `GET /detections` (last 100 detections) on the configured FastAPI host/port (default `http://localhost:8000`).

## Frontend (Next.js Dashboard)

```bash
cd dashboard
npm install
npm run dev
```

Open http://localhost:3000. The dashboard polls the backend every 2 seconds via `/api/detections` (a proxy route to `http://localhost:8000/detections`). Update `dashboard/app/api/detections/route.ts` if you change the backend host/port.

### UI Features

- Stat cards for total detections, unique classes, last detection, and most frequent class.
- Per-class counts with badges.
- Recharts line chart of detections per minute.
- Table of latest detections (badge labels, confidence %, timestamp).
- Dark Tailwind + shadcn/ui styling.

## Notes

- Hugging Face models are downloaded on first run and cached under `~/.cache/huggingface`. Optional acceleration: `pip install huggingface_hub[hf_xet]` for faster downloads.
- Ensure only one backend process listens on the configured port; use `lsof -i :8000` to check.
- The backend `.venv` and dashboard build artifacts are ignored by `.gitignore`; only source files are tracked.
