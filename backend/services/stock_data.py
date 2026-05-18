import akshare as ak
import pandas as pd
from services.cache import get_or_set

# 缓存时间: 行情数据60秒, 历史数据300秒
CACHE_SHORT = 60
CACHE_LONG = 300


def _fetch_spot_raw():
    """抓取全市场实时行情 (原始数据)"""
    return ak.stock_zh_a_spot()


def get_market_indices():
    """获取三大指数行情 (新浪源, 缓存60s)"""
    def _fetch():
        indices = []
        targets = [("000001", "上证指数"), ("399001", "深证成指"), ("399006", "创业板指"), ("000688", "科创50")]
        for code, name in targets:
            try:
                sym = f"sh{code}" if code.startswith("0") else f"sz{code}"
                df = ak.stock_zh_index_daily(symbol=sym)
                if df.empty:
                    indices.append(_empty_index(code, name))
                    continue
                latest = df.iloc[-1]
                prev = df.iloc[-2] if len(df) >= 2 else latest
                pct = float((latest["close"] - prev["close"]) / prev["close"] * 100) if prev["close"] != 0 else 0
                trend = [{"date": str(d), "close": float(c)} for d, c in zip(df.tail(20)["date"], df.tail(20)["close"])]
                indices.append({
                    "code": code, "name": name,
                    "price": float(latest["close"]),
                    "pct_change": round(pct, 2),
                    "change": round(float(latest["close"]) - float(prev["close"]), 2),
                    "volume": float(latest.get("volume", 0)),
                    "amount": float(latest.get("amount", 0)),
                    "trend": trend,
                })
            except Exception:
                indices.append(_empty_index(code, name))
        return indices
    return get_or_set("market_indices", CACHE_SHORT, _fetch)


def _empty_index(code, name):
    return {"code": code, "name": name, "price": 0, "pct_change": 0, "change": 0, "volume": 0, "amount": 0, "trend": []}


def get_market_stats():
    """市场统计 (复用 spot 缓存)"""
    df = get_or_set("spot_raw", CACHE_SHORT, _fetch_spot_raw)
    try:
        total = len(df)
        up = len(df[df["涨跌幅"] > 0])
        down = len(df[df["涨跌幅"] < 0])
        flat = total - up - down
        limit_up = len(df[df["涨跌幅"] >= 9.9])
        limit_down = len(df[df["涨跌幅"] <= -9.9])
        total_amount = float(df["成交额"].sum()) if "成交额" in df.columns else 0
        avg_pct = float(df["涨跌幅"].mean()) if "涨跌幅" in df.columns else 0
        return {
            "total": total, "up": up, "down": down, "flat": flat,
            "limit_up": limit_up, "limit_down": limit_down,
            "total_amount": round(total_amount, 2),
            "avg_pct": round(avg_pct, 2),
        }
    except Exception:
        return {"total": 0, "up": 0, "down": 0, "flat": 0, "limit_up": 0, "limit_down": 0, "total_amount": 0, "avg_pct": 0}


def get_stock_list():
    """获取A股股票列表 (复用 spot 缓存)"""
    df = get_or_set("spot_raw", CACHE_SHORT, _fetch_spot_raw)
    df = df[["代码", "名称", "最新价", "涨跌幅", "涨跌额", "成交量", "成交额"]].copy()
    df.columns = ["code", "name", "price", "pct_change", "change", "volume", "amount"]
    df["code"] = df["code"].astype(str)
    df = df[df["price"] > 0]
    df["pe"] = 0
    return df.head(300).to_dict(orient="records")


def get_market_overview():
    """合并返回: 指数 + 统计 + 股票列表 (一次缓存读取)"""
    indices = get_market_indices()
    stats = get_market_stats()
    stocks = get_stock_list()
    return {"indices": indices, "stats": stats, "stocks": stocks}


def _parse_symbol(code: str) -> str:
    """解析股票代码为 akshare symbol 格式"""
    code = code.strip().upper()
    for prefix in ("BJ", "SH", "SZ"):
        if code.startswith(prefix):
            code = code[2:]
            break
    code = code.zfill(6)

    # 北交所: 8xxxxx, 4xxxxx, 92xxxx
    if code.startswith(("8", "4")) or code.startswith("92"):
        return f"bj{code}"
    # 上海: 6xxxxx, 68xxxx, 9xxxxx (B股)
    elif code.startswith(("6", "9")):
        return f"sh{code}"
    # 深圳: 0xxxxx, 3xxxxx, 2xxxxx
    else:
        return f"sz{code}"


def get_stock_history(code: str, days: int = 250):
    """获取单个股票历史数据 (缓存300s)"""
    cache_key = f"stock_history_{code}_{days}"
    def _fetch():
        symbol = _parse_symbol(code)
        df = ak.stock_zh_a_daily(symbol=symbol, adjust="qfq")
        df = df.rename(columns={
            "date": "date", "open": "open", "close": "close",
            "high": "high", "low": "low", "volume": "volume",
        })
        result = df[["date", "open", "close", "high", "low", "volume"]].copy()
        result["date"] = result["date"].astype(str)
        result["close"] = result["close"].astype(float)
        result["pct_change"] = result["close"].pct_change().fillna(0) * 100
        result["pct_change"] = result["pct_change"].round(2)
        result["open"] = result["open"].astype(float)
        result["high"] = result["high"].astype(float)
        result["low"] = result["low"].astype(float)
        return result.tail(days).to_dict(orient="records")
    return get_or_set(cache_key, CACHE_LONG, _fetch)


def get_realtime_data():
    """实时行情快照 (复用 spot 缓存)"""
    df = get_or_set("spot_raw", CACHE_SHORT, _fetch_spot_raw)
    df = df[["代码", "名称", "最新价", "涨跌幅", "涨跌额", "成交量", "成交额", "今开", "最高", "最低"]].copy()
    df.columns = ["code", "name", "price", "pct_change", "change", "volume", "amount", "open", "high", "low"]
    df["code"] = df["code"].astype(str)
    df = df[df["price"] > 0].head(50)
    return df.to_dict(orient="records")
