import pandas as pd
import numpy as np
from pydantic import BaseModel
from services.stock_data import get_stock_history


class BacktestRequest(BaseModel):
    code: str
    strategy: str = "ma_cross"  # ma_cross, rsi
    initial_capital: float = 100000
    fast_period: int = 5
    slow_period: int = 20
    days: int = 250


def run_backtest(req: BacktestRequest) -> dict:
    """运行回测"""
    history = get_stock_history(req.code, req.days)
    if not history:
        return {"error": "无法获取数据"}

    df = pd.DataFrame(history)
    df["close"] = df["close"].astype(float)

    if req.strategy == "ma_cross":
        trades = _ma_cross_strategy(df, req.fast_period, req.slow_period)
    elif req.strategy == "rsi":
        trades = _rsi_strategy(df)
    else:
        return {"error": f"未知策略: {req.strategy}"}

    result = _calc_performance(df, trades, req.initial_capital)
    result["trades"] = trades
    result["config"] = req.model_dump()
    return result


def _ma_cross_strategy(df: pd.DataFrame, fast: int, slow: int) -> list[dict]:
    """双均线交叉策略"""
    close = df["close"].values
    ma_fast = pd.Series(close).rolling(fast).mean().values
    ma_slow = pd.Series(close).rolling(slow).mean().values

    trades = []
    position = 0  # 0=空仓, 1=持仓
    entry_price = 0

    for i in range(slow, len(close)):
        if position == 0 and ma_fast[i] > ma_slow[i] and ma_fast[i - 1] <= ma_slow[i - 1]:
            # 金叉买入
            entry_price = close[i]
            position = 1
            trades.append({"date": str(df.iloc[i]["date"]), "type": "buy", "price": float(entry_price)})
        elif position == 1 and ma_fast[i] < ma_slow[i] and ma_fast[i - 1] >= ma_slow[i - 1]:
            # 死叉卖出
            trades.append({"date": str(df.iloc[i]["date"]), "type": "sell", "price": float(close[i])})
            position = 0

    return trades


def _rsi_strategy(df: pd.DataFrame) -> list[dict]:
    """RSI 超买超卖策略"""
    close = df["close"].values
    period = 14
    delta = pd.Series(close).diff()
    gain = delta.clip(lower=0).ewm(alpha=1 / period, adjust=False).mean()
    loss = (-delta.clip(upper=0)).ewm(alpha=1 / period, adjust=False).mean()
    rs = gain / loss.replace(0, np.nan)
    rsi = 100 - (100 / (1 + rs))
    rsi = rsi.fillna(50).values

    trades = []
    position = 0
    entry_price = 0

    for i in range(period + 1, len(close)):
        if position == 0 and rsi[i] < 30 and rsi[i - 1] >= 30:
            # RSI 从超卖区回升，买入
            entry_price = close[i]
            position = 1
            trades.append({"date": str(df.iloc[i]["date"]), "type": "buy", "price": float(entry_price)})
        elif position == 1 and rsi[i] > 70 and rsi[i - 1] <= 70:
            # RSI 进入超买区，卖出
            trades.append({"date": str(df.iloc[i]["date"]), "type": "sell", "price": float(close[i])})
            position = 0

    return trades


def _calc_performance(df: pd.DataFrame, trades: list[dict], capital: float) -> dict:
    """计算回测绩效"""
    if not trades:
        return {
            "total_return": 0, "annual_return": 0, "max_drawdown": 0,
            "sharpe_ratio": 0, "win_rate": 0, "total_trades": 0,
            "equity_curve": [],
        }

    close_prices = df["close"].values
    dates = df["date"].tolist()

    # 计算权益曲线
    initial_capital = capital
    cash = capital
    equity = [cash]
    position = 0
    shares = 0
    trade_idx = 0

    for i in range(len(close_prices)):
        while trade_idx < len(trades) and str(dates[i]) >= trades[trade_idx]["date"]:
            trade = trades[trade_idx]
            if trade["type"] == "buy":
                shares = cash / trade["price"]
                cash = 0
                position = 1
            else:
                cash = shares * trade["price"]
                shares = 0
                position = 0
            trade_idx += 1

        if position == 1:
            current_value = shares * close_prices[i]
        else:
            current_value = cash

        equity.append(current_value)

    # 计算指标
    final_equity = equity[-1]
    total_return = (final_equity / initial_capital - 1) * 100

    # 年化收益
    trading_days = len(close_prices)
    years = trading_days / 252
    annual_return = ((final_equity / initial_capital) ** (1 / max(years, 0.1)) - 1) * 100

    # 最大回撤
    peak = 0
    max_dd = 0
    for e in equity:
        peak = max(peak, e)
        dd = (peak - e) / peak * 100
        max_dd = max(max_dd, dd)

    # 夏普比率（简化）
    equity_series = pd.Series(equity)
    daily_returns = equity_series.pct_change().dropna()
    sharpe = 0
    if len(daily_returns) > 0 and daily_returns.std() > 0:
        sharpe = float(np.sqrt(252) * daily_returns.mean() / daily_returns.std())

    # 胜率
    wins = 0
    paired = [trades[i:i + 2] for i in range(0, len(trades) - 1, 2)]
    for pair in paired:
        if len(pair) == 2 and pair[1]["price"] > pair[0]["price"]:
            wins += 1
    win_rate = wins / max(len(paired), 1) * 100

    return {
        "total_return": round(total_return, 2),
        "annual_return": round(annual_return, 2),
        "max_drawdown": round(max_dd, 2),
        "sharpe_ratio": round(sharpe, 2),
        "win_rate": round(win_rate, 1),
        "total_trades": len(trades),
        "equity_curve": [{"date": str(dates[min(i, len(dates) - 1)]), "value": round(e, 2)} for i, e in enumerate(equity)],
    }
