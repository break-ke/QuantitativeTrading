"""AI 分析引擎 — 专业A股研究框架

数据来源约束:
- 技术面: 完整可用 (OHLCV + 指标)
- 基本面: 部分可用 (从量价推导)
- 财务/估值/资金流: 不可用 (需专业数据终端)

分析框架遵循机构研究逻辑，明确区分"事实"与"推测"。
"""

import numpy as np
from typing import Any


def generate_analysis(history: list[dict], indicators: dict[str, Any]) -> dict:
    if not history or not indicators:
        return _empty_report()

    closes = np.array([d["close"] for d in history])
    opens = np.array([d["open"] for d in history])
    highs = np.array([d["high"] for d in history])
    lows = np.array([d["low"] for d in history])
    volumes = np.array([d["volume"] for d in history])
    dates = [d["date"] for d in history]
    n = len(closes)

    # === 各模块分析 ===
    tech = _section_technical(closes, opens, highs, lows, volumes, indicators, dates)
    capital = _section_capital_flow(closes, volumes, dates)
    risk = _section_risk(closes, volumes, indicators, tech, dates)
    conclusion = _section_conclusion(tech, capital, risk, closes, dates)

    return {
        "summary": conclusion["summary"],
        "trend": tech["trend"],
        "volume_analysis": capital["volume_structure"],
        "risk": risk,
        "signals": tech["signals"],
        "confidence": _calc_confidence(tech, capital, risk),
        "sections": {
            "technical": tech,
            "capital": capital,
            "risk_analysis": risk,
            "conclusion": conclusion,
        },
    }


# ============================================================
# 第5章: 技术面分析
# ============================================================
def _section_technical(closes, opens, highs, lows, volumes, ind, dates):
    n = len(closes)
    ma5 = np.array(ind.get("ma5", [0] * n))
    ma10 = np.array(ind.get("ma10", [0] * n))
    ma20 = np.array(ind.get("ma20", [0] * n))
    ma60 = np.array(ind.get("ma60", [0] * n))

    # 趋势结构
    trend = _trend_structure(closes, ma5, ma10, ma20, ma60, highs, lows)
    # 均线系统
    ma_sys = _ma_system_analysis(closes, ma5, ma10, ma20, ma60)
    # 成交量结构
    vol_struct = _volume_structure_analysis(closes, volumes, dates)
    # 形态识别
    patterns = _pattern_recognition(closes, opens, highs, lows, volumes, dates)
    # 筹码与位置
    position = _position_analysis(closes, ma20, ma60, highs, lows, dates)
    # 信号
    signals = _signal_generation(ind, closes, patterns, ma_sys, vol_struct)

    return {
        "trend": trend,
        "ma_system": ma_sys,
        "volume_structure": vol_struct,
        "patterns": patterns,
        "position": position,
        "signals": signals,
    }


def _trend_structure(closes, ma5, ma10, ma20, ma60, highs, lows):
    n = len(closes)
    price = closes[-1]

    # 均线排列
    if ma5[-1] > ma10[-1] > ma20[-1] > ma60[-1]:
        arrange, arrange_score = "多头排列", 3
    elif ma5[-1] < ma10[-1] < ma20[-1] < ma60[-1]:
        arrange, arrange_score = "空头排列", -3
    elif price > ma20[-1]:
        arrange, arrange_score = "短多长平", 1
    elif price < ma20[-1]:
        arrange, arrange_score = "短空长平", -1
    else:
        arrange, arrange_score = "均线缠绕", 0

    # 道氏理论: 高点和低点结构
    if n >= 40:
        highs_20 = np.max(highs[-20:])
        lows_20 = np.min(lows[-20:])
        highs_prev = np.max(highs[-40:-20])
        lows_prev = np.min(lows[-40:-20])
        if highs_20 > highs_prev and lows_20 > lows_prev:
            dt_structure = "上升趋势（高点上移、低点上移）"
        elif highs_20 < highs_prev and lows_20 < lows_prev:
            dt_structure = "下降趋势（高点下移、低点下移）"
        else:
            dt_structure = "震荡整理（高低点无明显方向）"
    else:
        dt_structure = "数据不足"

    # 近段涨跌幅
    chg_5d = (closes[-1] / closes[-6] - 1) * 100 if n >= 6 else 0
    chg_10d = (closes[-1] / closes[-11] - 1) * 100 if n >= 11 else 0
    chg_20d = (closes[-1] / closes[-21] - 1) * 100 if n >= 21 else 0
    chg_60d = (closes[-1] / closes[-61] - 1) * 100 if n >= 61 else 0

    # 趋势阶段判断
    if arrange_score >= 2 and chg_20d > 10:
        stage = "主升段 — 趋势加速，市场共识强"
    elif arrange_score >= 1 and chg_20d > 3:
        stage = "上升初期 — 趋势确立但尚未加速"
    elif arrange_score <= -2 and chg_20d < -10:
        stage = "主跌段 — 空头主导，不宜抄底"
    elif arrange_score <= -1 and chg_20d < -3:
        stage = "下降初期 — 趋势转弱"
    elif abs(chg_20d) < 5 and abs(arrange_score) <= 1:
        stage = "筑底/震荡 — 等待方向选择"
    else:
        stage = "趋势过渡阶段"

    return {
        "stage": stage,
        "arrange": arrange,
        "dt_structure": dt_structure,
        "chg_5d": round(chg_5d, 2),
        "chg_10d": round(chg_10d, 2),
        "chg_20d": round(chg_20d, 2),
        "chg_60d": round(chg_60d, 2),
    }


def _ma_system_analysis(closes, ma5, ma10, ma20, ma60):
    price = closes[-1]
    points = []

    # 价格与均线位置
    for name, ma in [("MA5", ma5), ("MA10", ma10), ("MA20", ma20), ("MA60", ma60)]:
        if len(ma) > 0 and ma[-1] > 0:
            pct = (price / ma[-1] - 1) * 100
            pos = "上方" if pct > 0 else "下方"
            points.append(f"价格在{name}均线{pos}{abs(pct):.1f}%")

    # 均线斜率
    if len(ma20) >= 6:
        slope_20 = (ma20[-1] / ma20[-6] - 1) * 100
        direction = "向上" if slope_20 > 0.3 else "向下" if slope_20 < -0.3 else "走平"
        points.append(f"MA20均线{direction}（近5日变化{slope_20:+.2f}%）")

    # 均线距离
    if len(ma5) > 0 and len(ma60) > 0 and ma60[-1] > 0:
        divergence = (ma5[-1] / ma60[-1] - 1) * 100
        if divergence > 15:
            points.append(f"短长均线乖离{divergence:.1f}%，短期过热风险")
        elif divergence < -15:
            points.append(f"短长均线乖离{divergence:.1f}%，短期超跌")

    return points


def _volume_structure_analysis(closes, volumes, dates):
    n = len(volumes)
    if n < 20:
        return {"verdict": "数据不足", "factors": []}

    factors = []
    avg_5 = volumes[-5:].mean()
    avg_20 = volumes[-20:].mean()
    avg_60 = volumes[-60:].mean() if n >= 60 else avg_20
    ratio_20 = avg_5 / avg_20 if avg_20 > 0 else 1
    ratio_60 = avg_5 / avg_60 if avg_60 > 0 else 1

    # 量比分析
    if ratio_20 > 2.0:
        vol_desc = "显著放量"
        factors.append("近5日均量是20日均量的{:.1f}倍，显著放量，资金博弈激烈".format(ratio_20))
    elif ratio_20 > 1.3:
        vol_desc = "温和放量"
        factors.append("近5日均量温和放大（{:.1f}倍），关注能否持续".format(ratio_20))
    elif ratio_20 < 0.5:
        vol_desc = "极度缩量"
        factors.append("近5日成交极度萎缩（{:.1f}倍），交投清淡".format(ratio_20))
    elif ratio_20 < 0.7:
        vol_desc = "缩量"
        factors.append("近5日缩量（{:.1f}倍），观望情绪浓厚".format(ratio_20))
    else:
        vol_desc = "正常"

    # 量价配合
    chg_5 = (closes[-1] / closes[-6] - 1) * 100 if n >= 6 else 0
    if ratio_20 > 1.3 and chg_5 > 3:
        factors.append("放量上涨，量价配合良好，资金进场信号")
    elif ratio_20 > 1.3 and chg_5 < -3:
        factors.append("放量下跌，存在资金撤离迹象，需警惕")
    elif ratio_20 < 0.7 and chg_5 > 3:
        factors.append("缩量上涨，上涨动力不足，可能为技术性反弹")
    elif ratio_20 < 0.7 and chg_5 < -3:
        factors.append("缩量下跌，卖盘衰竭，关注是否企稳")

    # 换手率估算（基于成交量和流通盘的粗略估算）
    if n >= 20:
        daily_vol_avg = volumes[-20:].mean()
        if daily_vol_avg > 1e8:
            turnover_estimate = "高换手（日成交活跃）"
        elif daily_vol_avg > 5e7:
            turnover_estimate = "中等换手"
        else:
            turnover_estimate = "低换手（流动性偏弱）"
        factors.append(f"近20日日均成交量{daily_vol_avg/1e6:.0f}万手，{turnover_estimate}")

    return {
        "verdict": vol_desc,
        "ratio_vs_20d": round(ratio_20, 2),
        "ratio_vs_60d": round(ratio_60, 2),
        "factors": factors,
    }


def _pattern_recognition(closes, opens, highs, lows, volumes, dates):
    n = len(closes)
    if n < 5:
        return []

    patterns = []
    o, c, h, l = opens, closes, highs, lows

    # 单根K线形态
    body = abs(c[-1] - o[-1])
    total_range = h[-1] - l[-1]
    upper_shadow = h[-1] - max(o[-1], c[-1])
    lower_shadow = min(o[-1], c[-1]) - l[-1]

    if total_range > 0:
        body_ratio = body / total_range
        us_ratio = upper_shadow / total_range
        ls_ratio = lower_shadow / total_range

        # 锤子线
        if body_ratio < 0.3 and ls_ratio > 0.6:
            if n >= 10 and closes[-1] < closes[-6]:
                patterns.append({"name": "锤子线", "type": "反转", "direction": "bullish",
                    "desc": "长下影线+小实体，出现在下跌趋势末端，买方开始抵抗，可能为底部信号"})

        # 吊颈线
        if body_ratio < 0.3 and ls_ratio > 0.6:
            if n >= 10 and closes[-1] > closes[-6]:
                patterns.append({"name": "吊颈线", "type": "反转", "direction": "bearish",
                    "desc": "长下影线出现在上涨后，谨防获利盘出逃"})

        # 十字星
        if body_ratio < 0.1:
            patterns.append({"name": "十字星", "type": "变盘", "direction": "neutral",
                "desc": "多空暂时平衡，次日方向决定短期走势，当前处于变盘窗口"})

    # 多根K线组合
    if n >= 3:
        # 三连阳/阴
        three_red = all(c[-i] > o[-i] for i in [3, 2, 1])
        three_black = all(c[-i] < o[-i] for i in [3, 2, 1])
        if three_red and c[-1] > c[-4] * 1.03:
            patterns.append({"name": "三连阳", "type": "持续", "direction": "bullish",
                "desc": "三日连续收阳且涨幅明显，短期多头强势，但需防短线获利回吐"})
        if three_black and c[-1] < c[-4] * 0.97:
            patterns.append({"name": "三连阴", "type": "持续", "direction": "bearish",
                "desc": "三日连续收阴且跌幅明显，空头主导短期走势，关注支撑位"})

    return patterns


def _position_analysis(closes, ma20, ma60, highs, lows, dates):
    n = len(closes)
    price = closes[-1]

    # 支撑位与压力位
    recent_high = float(np.max(highs[-20:])) if n >= 20 else float(np.max(highs))
    recent_low = float(np.min(lows[-20:])) if n >= 20 else float(np.min(lows))

    resistance_levels = [round(recent_high, 2)]
    support_levels = [round(recent_low, 2)]

    # 均线作为支撑/压力
    for name, ma in [("MA20", ma20), ("MA60", ma60)]:
        if len(ma) > 0 and ma[-1] > 0:
            ma_val = round(float(ma[-1]), 2)
            if ma_val > price:
                resistance_levels.append(ma_val)
            else:
                support_levels.append(ma_val)

    resistance_levels = sorted(set(resistance_levels))[-3:]
    support_levels = sorted(set(support_levels), reverse=True)[:3]

    # 距支撑/压力距离
    nearest_support = support_levels[0] if support_levels else price
    nearest_resistance = resistance_levels[-1] if resistance_levels else price
    dist_to_support = (price / nearest_support - 1) * 100 if nearest_support > 0 else 0
    dist_to_resistance = (nearest_resistance / price - 1) * 100 if price > 0 else 0

    return {
        "nearest_support": nearest_support,
        "nearest_resistance": nearest_resistance,
        "dist_to_support_pct": round(dist_to_support, 1),
        "dist_to_resistance_pct": round(dist_to_resistance, 1),
        "support_levels": support_levels,
        "resistance_levels": resistance_levels,
        "zone": _price_zone(price, ma20[-1] if len(ma20) > 0 else price),
    }


def _price_zone(price, ma20_val):
    """判断价格所处区域"""
    if price > ma20_val * 1.05:
        return "强势区（高于MA20 5%以上），短期偏强但追高需谨慎"
    elif price > ma20_val:
        return "偏强区（MA20上方运行），短期趋势偏向多头"
    elif price < ma20_val * 0.95:
        return "弱势区（低于MA20 5%以上），空头主导但不宜过度悲观"
    elif price < ma20_val:
        return "偏弱区（MA20下方运行），关注能否站回均线"
    return "均线附近震荡"


def _signal_generation(ind, closes, patterns, ma_sys, vol_struct):
    signals = []
    n = len(closes)

    # RSI 信号
    rsi_arr = ind.get("rsi", [])
    if len(rsi_arr) > 0:
        rsi = rsi_arr[-1]
        if rsi > 80:
            signals.append({"type": "risk", "strength": "strong",
                "reason": f"RSI={rsi:.1f}进入严重超买区（>80），历史上此区域易出现回调"})
        elif rsi > 70:
            signals.append({"type": "risk", "strength": "medium",
                "reason": f"RSI={rsi:.1f}进入超买区（>70），短期追高风险加大"})
        elif rsi < 20:
            signals.append({"type": "opportunity", "strength": "strong",
                "reason": f"RSI={rsi:.1f}进入严重超卖区（<20），技术上存在反弹需求"})
        elif rsi < 30:
            signals.append({"type": "opportunity", "strength": "medium",
                "reason": f"RSI={rsi:.1f}进入超卖区（<30），关注是否出现企稳信号"})

    # MACD 信号
    macd = ind.get("macd", {})
    dif = macd.get("dif", [])
    dea = macd.get("dea", [])
    hist = macd.get("hist", [])
    if len(dif) >= 3 and len(dea) >= 3:
        if dif[-1] > dea[-1] and dif[-2] <= dea[-2]:
            signals.append({"type": "opportunity", "strength": "strong",
                "reason": "MACD金叉（DIF上穿DEA），历史上金叉后短期胜率约55-60%"})
        elif dif[-1] < dea[-1] and dif[-2] >= dea[-2]:
            signals.append({"type": "risk", "strength": "strong",
                "reason": "MACD死叉（DIF下穿DEA），短期动能转弱"})
        elif dif[-1] > 0 and dea[-1] > 0 and dif[-1] > dif[-2]:
            signals.append({"type": "opportunity", "strength": "weak",
                "reason": "MACD零轴上方多头运行，趋势健康"})
        elif dif[-1] < 0 and dif[-1] < dif[-2]:
            signals.append({"type": "risk", "strength": "weak",
                "reason": "MACD零轴下方空头运行，偏弱"})
        # 底背离简易检测
        if n >= 40:
            price_low_20 = closes[-20:].min()
            price_low_40 = closes[-40:].min() if n >= 40 else price_low_20
            macd_low_20 = min(dif[-20:])
            macd_low_40 = min(dif[-40:]) if len(dif) >= 40 else macd_low_20
            if price_low_20 < price_low_40 and macd_low_20 > macd_low_40:
                signals.append({"type": "opportunity", "strength": "strong",
                    "reason": "日线MACD底背离（价格新低但MACD未新低），历史上一旦确认反转空间可观"})

    # 布林带
    bb = ind.get("bollinger", {})
    upper = bb.get("upper", [])
    lower = bb.get("lower", [])
    if len(upper) > 0 and len(lower) > 0:
        if closes[-1] > upper[-1]:
            signals.append({"type": "risk", "strength": "medium",
                "reason": "价格突破布林上轨，短期可能存在回调压力"})
        elif closes[-1] < lower[-1]:
            signals.append({"type": "opportunity", "strength": "medium",
                "reason": "价格跌破布林下轨，技术上存在回归均值需求"})

    return signals


# ============================================================
# 第4章: 资金面与市场行为分析
# ============================================================
def _section_capital_flow(closes, volumes, dates):
    n = len(volumes)
    if n < 20:
        return {"verdict": "数据不足"}

    factors = []

    # 量价背离检测
    if n >= 10:
        pct_chg = (closes[-1] / closes[-11] - 1) * 100 if n >= 11 else 0
        vol_chg = (volumes[-5:].mean() / volumes[-15:-5].mean() - 1) * 100 if n >= 15 else 0
        if pct_chg > 5 and vol_chg < -20:
            factors.append("缩量上涨 → 上涨动力衰减，可能为散户主导的弱势反弹")
        elif pct_chg < -5 and vol_chg > 30:
            factors.append("放量下跌 → 存在机构减仓或游资撤离特征")
        elif pct_chg < -5 and vol_chg < -20:
            factors.append("缩量下跌 → 卖压减弱，但买盘同样谨慎")

    # 成交额变化趋势
    if n >= 60:
        avg_amount_20 = volumes[-20:].mean()
        avg_amount_60 = volumes[-60:-20].mean()
        amount_trend = (avg_amount_20 / avg_amount_60 - 1) * 100 if avg_amount_60 > 0 else 0
        if amount_trend > 30:
            factors.append(f"近20日均量较前40日增加{amount_trend:.0f}%，市场关注度显著提升")
        elif amount_trend < -30:
            factors.append(f"近20日均量较前40日减少{abs(amount_trend):.0f}%，市场关注度下降")

    # 大阳线/大阴线分析（资金介入痕迹）
    if n >= 20:
        daily_chg = np.diff(closes[-21:]) / closes[-21:-1] * 100
        big_days = np.sum(np.abs(daily_chg) > 3)
        big_up = np.sum(daily_chg > 3)
        big_down = np.sum(daily_chg < -3)
        if big_days >= 3:
            factors.append(f"近20日出现{big_up}次涨超3%和{big_down}次跌超3%的大波动，资金博弈激烈，游资或机构调仓痕迹明显")

    return {
        "volume_structure": factors if factors else ["成交量结构正常，未检测到异常资金行为"],
        "capital_activity": "活跃" if len(factors) >= 2 else "正常" if factors else "清淡",
    }


# ============================================================
# 第7章: 风险因素
# ============================================================
def _section_risk(closes, volumes, ind, tech, dates):
    n = len(closes)

    # 波动率
    returns = np.diff(closes) / closes[:-1]
    volatility = float(np.std(returns) * np.sqrt(252) * 100) if len(returns) > 0 else 0

    # 最大回撤
    if n >= 20:
        peak = np.maximum.accumulate(closes[-20:])
        max_dd_20 = float(np.max((peak - closes[-20:]) / peak) * 100)
    else:
        max_dd_20 = 0

    if n >= 60:
        peak60 = np.maximum.accumulate(closes[-60:])
        max_dd_60 = float(np.max((peak60 - closes[-60:]) / peak60) * 100)
    else:
        max_dd_60 = max_dd_20

    # 连续涨跌天数
    up_days = sum(1 for i in range(1, min(10, n)) if closes[-i] > closes[-i - 1])
    down_days = sum(1 for i in range(1, min(10, n)) if closes[-i] < closes[-i - 1])

    # 风险打分
    score = 0
    risk_items = []

    if volatility > 40: score += 3; risk_items.append(f"年化波动率{volatility:.1f}%（高波动品种）")
    elif volatility > 25: score += 2; risk_items.append(f"年化波动率{volatility:.1f}%（中等波动）")
    else: score += 0; risk_items.append(f"年化波动率{volatility:.1f}%（波动可控）")

    if max_dd_20 > 15: score += 3; risk_items.append(f"近20日最大回撤{max_dd_20:.1f}%（大幅回撤，风控警报）")
    elif max_dd_20 > 8: score += 2; risk_items.append(f"近20日最大回撤{max_dd_20:.1f}%（中等回撤）")
    elif max_dd_20 > 3: score += 1; risk_items.append(f"近20日最大回撤{max_dd_20:.1f}%（小幅回撤）")
    else: risk_items.append(f"近20日最大回撤{max_dd_20:.1f}%（回撤极小）")

    if max_dd_60 > 25: score += 3; risk_items.append(f"近60日最大回撤{max_dd_60:.1f}%（中长期深调）")
    elif max_dd_60 > 15: score += 2

    if down_days >= 7: score += 2; risk_items.append(f"近10日{down_days}日下跌，短期持续弱势")
    elif up_days >= 7: score += -1; risk_items.append(f"近10日{up_days}日上涨，短期持续强势")

    sell_signals = [s for s in tech.get("signals", []) if s["type"] == "risk"]
    score += len(sell_signals)

    if score <= 1: level, color, description = "低", "green", "当前技术风险较低，未发现明显风险信号"
    elif score <= 3: level, color, description = "中等", "yellow", "存在一定技术风险，需控制仓位并设好止损"
    elif score <= 5: level, color, description = "偏高", "orange", "多项技术指标提示风险，建议降低仓位谨慎操作"
    else: level, color, description = "高", "red", "多个风险信号叠加，市场不确定性较高，建议严格风控"

    return {
        "level": level, "color": color, "score": score,
        "description": description,
        "volatility_annual": round(volatility, 1),
        "max_dd_20d": round(max_dd_20, 2),
        "max_dd_60d": round(max_dd_60, 2),
        "consecutive_up": up_days,
        "consecutive_down": down_days,
        "risk_items": risk_items,
    }


# ============================================================
# 第8章: 综合结论
# ============================================================
def _section_conclusion(tech, capital, risk, closes, dates):
    n = len(closes)
    trend = tech["trend"]
    signals = tech["signals"]

    # 多头逻辑
    bull_points = []
    if trend["chg_20d"] > 5:
        bull_points.append(f"近20日涨幅{trend['chg_20d']:.1f}%，短期趋势偏强")
    if trend.get("arrange", "").startswith("多头"):
        bull_points.append("均线多头排列，趋势结构健康")
    buy_sigs = [s for s in signals if s["type"] == "opportunity"]
    for s in buy_sigs[:2]:
        bull_points.append(s["reason"])

    # 空头逻辑
    bear_points = []
    if trend["chg_20d"] < -5:
        bear_points.append(f"近20日跌幅{abs(trend['chg_20d']):.1f}%，短期趋势偏弱")
    if trend.get("arrange", "").startswith("空头"):
        bear_points.append("均线空头排列，下行趋势尚未扭转")
    risk_sigs = [s for s in signals if s["type"] == "risk"]
    for s in risk_sigs[:2]:
        bear_points.append(s["reason"])

    # 市场分歧点
    divergence_points = []
    if buy_sigs and risk_sigs:
        divergence_points.append("技术指标出现多空信号共存，市场存在分歧")
    if n >= 20:
        vs = tech.get("volume_structure", {})
        if isinstance(vs, dict):
            vol_ratio = vs.get("ratio_vs_20d", 1)
        else:
            vol_ratio = 1
        if 0.8 <= vol_ratio <= 1.2 and abs(trend["chg_5d"]) > 3:
            divergence_points.append(f"近期价格波动明显但量能变化不大，资金对方向存疑")

    # 机构视角: 趋势 + 波动率
    if trend.get("arrange", "").startswith("多头") and risk["volatility_annual"] < 25:
        inst_view = "趋势明确且波动可控，机构资金配置环境友好"
    elif trend.get("arrange", "").startswith("空头"):
        inst_view = "趋势偏弱，机构通常在此阶段降低仓位或对冲，建议等待企稳信号"
    else:
        inst_view = "趋势不明确，机构倾向于观望，需等待基本面或政策催化"

    # 交易视角: 信号 + 位置
    pos = tech.get("position", {})
    if buy_sigs and pos.get("dist_to_support_pct", 100) < 5:
        trade_view = "技术买点叠加靠近支撑位，交易性机会出现，但需严格止损"
    elif risk_sigs and pos.get("dist_to_resistance_pct", 100) < 5:
        trade_view = "接近压力位且出现卖出信号，交易性卖点，注意止盈"
    else:
        trade_view = "暂无明确交易信号，短线建议等待更好的入场时机"

    # 价值投资视角
    if trend["chg_60d"] < -20:
        value_view = "中长期大幅下跌后，若基本面未恶化，可能进入价值区间，但需等待右侧确认"
    elif trend["chg_60d"] > 30:
        value_view = "中长期涨幅较大，当前价格可能已透支部分预期，价值投资者应关注估值匹配度"
    else:
        value_view = "中长期走势平稳，价值投资需结合基本面判断估值是否合理"

    # 生成摘要
    summary_parts = [
        f"该股当前处于{trend['stage']}。{trend['dt_structure']}。",
        f"均线系统呈{trend.get('arrange','不明')}状态。近5日涨幅{trend['chg_5d']:+.2f}%，近20日涨幅{trend['chg_20d']:+.2f}%，近60日涨幅{trend['chg_60d']:+.2f}%。",
    ]
    if capital and isinstance(capital.get("volume_structure"), dict):
        vs = capital["volume_structure"]
        if vs.get("factors"):
            summary_parts.append(vs["factors"][0] + "。")
    if risk:
        summary_parts.append(f"风险评级：{risk['level']}，年化波动率{risk['volatility_annual']:.1f}%。")

    summary = "".join(summary_parts)

    return {
        "summary": summary,
        "bull_points": bull_points if bull_points else ["无显著多头信号"],
        "bear_points": bear_points if bear_points else ["无显著空头信号"],
        "divergence": divergence_points if divergence_points else ["无明显分歧"],
        "inst_view": inst_view,
        "trade_view": trade_view,
        "value_view": value_view,
    }


def _calc_confidence(tech, capital, risk):
    score = 50
    sigs = tech.get("signals", [])
    for s in sigs:
        if s["strength"] == "strong": score += 10 if s["type"] == "opportunity" else -8
        elif s["strength"] == "medium": score += 5 if s["type"] == "opportunity" else -4
        else: score += 2 if s["type"] == "opportunity" else -2
    if risk["volatility_annual"] > 40: score -= 10
    return max(30, min(95, score))


def _empty_report():
    return {
        "summary": "数据不足，无法生成分析。",
        "trend": {"direction": "未知", "stage": "数据不足"},
        "risk": {"level": "未知", "color": "gray"},
        "signals": [],
        "confidence": 0,
        "sections": {},
    }
