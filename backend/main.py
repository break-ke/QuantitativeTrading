from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import threading
from services.stock_data import get_stock_list, get_stock_history, get_realtime_data, get_market_indices, get_market_stats, get_market_overview
from services.backtest import run_backtest, BacktestRequest
from services.indicators import calc_indicators
from services.ai_analysis import generate_analysis


def warmup_cache():
    """后台预热缓存"""
    try:
        get_market_overview()
        print("Cache warmed up")
    except Exception as e:
        print(f"Warmup failed (will retry on first request): {e}")


@asynccontextmanager
async def lifespan(app: FastAPI):
    # 启动时后台预热缓存
    t = threading.Thread(target=warmup_cache, daemon=True)
    t.start()
    yield


app = FastAPI(title="量化交易平台", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/market/overview")
async def api_get_overview():
    """一次返回指数+统计+股票列表"""
    return get_market_overview()


@app.get("/api/market/indices")
async def api_get_indices():
    return get_market_indices()


@app.get("/api/market/stats")
async def api_get_stats():
    return get_market_stats()


@app.get("/api/stocks")
async def api_get_stocks():
    return get_stock_list()


@app.get("/api/stock/{code}")
async def api_get_stock(code: str, days: int = 250):
    history = get_stock_history(code, days)
    indicators = calc_indicators(history)
    analysis = generate_analysis(history, indicators)
    return {"history": history, "indicators": indicators, "analysis": analysis}


@app.get("/api/realtime")
async def api_get_realtime():
    return get_realtime_data()


@app.post("/api/backtest")
async def api_run_backtest(req: BacktestRequest):
    return run_backtest(req)
