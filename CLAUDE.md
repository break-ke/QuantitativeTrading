# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Personal learning project — A-share quantitative trading analysis platform. Not for commercial use. The user is a beginner learning quantitative trading with zero programming background.

## Architecture

```
Backend (Python FastAPI :8000)          Frontend (Next.js 15 :3000)
─────────────────────────────          ─────────────────────────
main.py  ←  API routes                 app/
  ├── /api/market/overview                 ├── page.tsx        Dashboard
  ├── /api/stock/{code}                    ├── backtest/       Strategy backtest
  └── /api/backtest                        └── stock/[code]/   Detail + AI analysis
services/
  ├── stock_data.py   Data fetching + caching   components/     ECharts + UI
  ├── indicators.py   MA/MACD/RSI/Bollinger
  ├── ai_analysis.py  Rule-based technical analysis
  ├── backtest.py     MA-cross + RSI strategies
  └── cache.py        Thread-safe TTL cache
```

- Frontend calls backend directly at `http://127.0.0.1:8000/api/*` (Next.js proxy unused — 30s+ akshare calls exceed proxy timeout).
- All APIs return JSON. CORS allows `*`.

## Data sourcing

- **Primary source**: Sina Finance public pages via `akshare` library
- **Only Sina-based akshare functions work** — East Money API (`stock_zh_a_spot_em`, `stock_zh_index_spot_em`) connections are reset on this network. Use `stock_zh_a_spot()`, `stock_zh_a_daily()`, `stock_zh_index_daily()`.
- Stock codes have exchange prefixes stripped by `_parse_symbol()` in `stock_data.py`: BJ→`bj`, 6/68→`sh`, 9→`sh`, 8/4/92→`bj`, else→`sz`.
- **Cache**: spot data 60s TTL, history 300s TTL. Warmup on startup via background thread.
- Data is NOT real-time — 3-15s delay from Sina, plus cache delay. Suitable for analysis/backtest, not live trading.

## Commands

```bash
# Backend (run from backend/ directory)
cd backend && .venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload

# Frontend (run from frontend/ directory)
cd frontend && set NODE_OPTIONS=--max-old-space-size=2048 && npx next dev -p 3000

# Or use the .bat files from project root:
start_backend.bat    # starts backend on :8000
start_frontend.bat   # starts frontend on :3000

# Install deps (only needed first time):
cd backend && .venv/Scripts/python.exe -m pip install -r requirements.txt
cd frontend && npm install
```

## Python environment

- Python interpreter at `backend/.venv/Scripts/python.exe` (Python 3.10.11 from ShadowBot installation).
- Root project directory is `D:\claude\Quantification`. All bash commands run from here.
- SSL certificate verification must be disabled for akshare to work — already handled in `stock_data.py`.
- The `.venv` was created from a ShadowBot Python 3.10.11 found on the system. Do NOT upgrade pip or recreate the venv unless necessary.

## Key constraints

- **Low memory (~1.1GB free)**: Node.js needs `--max-old-space-size=2048` to compile the ECharts bundle.
- **Port 3000 conflicts**: Kill existing node processes before starting frontend if port is in use.
- **Backend warmup takes ~30s**: First API request after restart is slow while cache warms. Subsequent requests are ~0.02s.
- **Frontend types**: `lib/api.ts` defines `StockItem`, `HistoryItem`, `AnalysisReport`, `BacktestResult` — mirror of backend JSON responses.
