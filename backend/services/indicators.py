import pandas as pd
import numpy as np


def calc_indicators(history: list[dict]) -> dict:
    """计算技术指标"""
    if not history:
        return {}

    df = pd.DataFrame(history)
    close = df["close"].values

    # MA 均线
    ma5 = _calc_ma(close, 5).tolist()
    ma10 = _calc_ma(close, 10).tolist()
    ma20 = _calc_ma(close, 20).tolist()
    ma60 = _calc_ma(close, 60).tolist()

    # MACD
    dif, dea, macd_hist = _calc_macd(close)

    # RSI
    rsi = _calc_rsi(close, 14).tolist()

    # 布林带
    upper, middle, lower = _calc_bollinger(close, 20)

    return {
        "ma5": ma5, "ma10": ma10, "ma20": ma20, "ma60": ma60,
        "macd": {"dif": dif.tolist(), "dea": dea.tolist(), "hist": macd_hist.tolist()},
        "rsi": rsi,
        "bollinger": {"upper": upper.tolist(), "middle": middle.tolist(), "lower": lower.tolist()},
    }


def _calc_ma(data, period):
    return pd.Series(data).rolling(window=period).mean().fillna(0).values


def _calc_macd(close, fast=12, slow=26, signal=9):
    ema_fast = pd.Series(close).ewm(span=fast, adjust=False).mean()
    ema_slow = pd.Series(close).ewm(span=slow, adjust=False).mean()
    dif = ema_fast - ema_slow
    dea = dif.ewm(span=signal, adjust=False).mean()
    macd_hist = 2 * (dif - dea)
    return dif.fillna(0).values, dea.fillna(0).values, macd_hist.fillna(0).values


def _calc_rsi(close, period=14):
    delta = pd.Series(close).diff()
    gain = delta.clip(lower=0).ewm(alpha=1 / period, adjust=False).mean()
    loss = (-delta.clip(upper=0)).ewm(alpha=1 / period, adjust=False).mean()
    rs = gain / loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    return rsi.fillna(50).values


def _calc_bollinger(close, period=20, std_mult=2):
    s = pd.Series(close)
    middle = s.rolling(window=period).mean()
    std = s.rolling(window=period).std()
    upper = middle + std_mult * std
    lower = middle - std_mult * std
    return (
        upper.bfill().fillna(0).values,
        middle.bfill().fillna(0).values,
        lower.bfill().fillna(0).values,
    )
