"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { fetchStock, fetchStocks, HistoryItem, AnalysisReport } from "@/lib/api";
import KLineChart from "@/components/KLineChart";
import ReactECharts from "echarts-for-react";

export default function StockDetail() {
  const router = useRouter();
  const params = useParams();
  const code = params.code as string;
  const [name, setName] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [indicators, setIndicators] = useState<Record<string, any>>({});
  const [analysis, setAnalysis] = useState<AnalysisReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetchStocks().catch(() => []),
      fetchStock(code, 250).catch(() => null),
    ])
      .then(([stocks, data]) => {
        const found = stocks.find((s: any) => s.code === code);
        if (found) setName(found.name);

        if (!data || !data.history?.length) {
          setError("无法加载股票数据，请确认代码正确");
          setLoading(false);
          return;
        }
        setHistory(data.history);
        setIndicators(data.indicators || {});
        setAnalysis(data.analysis || null);
        setLoading(false);
      })
      .catch(() => { setError("无法连接后端服务"); setLoading(false); });
  }, [code]);

  if (loading) return <LoadingState />;
  if (error) return <ErrorState error={error} code={code} router={router} />;

  const latest = history[history.length - 1];
  const prev = history.length >= 2 ? history[history.length - 2] : latest;
  const pctChange = prev.close ? ((latest.close - prev.close) / prev.close * 100) : 0;
  const isUp = pctChange >= 0;

  const last5 = history.slice(-5);
  const last20 = history.slice(-20);
  const high5 = Math.max(...last5.map(d => d.high));
  const low5 = Math.min(...last5.map(d => d.low));
  const high20 = Math.max(...last20.map(d => d.high));
  const low20 = Math.min(...last20.map(d => d.low));
  const vol20 = last20.reduce((s, d) => s + d.volume, 0) / 20;

  const lastRsi = indicators.rsi?.length ? indicators.rsi[indicators.rsi.length - 1] : null;
  const lastDif = indicators.macd?.dif?.length ? indicators.macd.dif[indicators.macd.dif.length - 1] : 0;
  const lastDea = indicators.macd?.dea?.length ? indicators.macd.dea[indicators.macd.dea.length - 1] : 0;
  const lastMacdHist = indicators.macd?.hist?.length ? indicators.macd.hist[indicators.macd.hist.length - 1] : 0;

  const displayName = name || code;

  return (
    <div>
      {/* 返回按钮 */}
      <button onClick={() => router.push("/")} className="text-sm text-gray-500 hover:text-blue-600 mb-3 inline-flex items-center gap-1 transition-colors">
        ← 返回行情列表
      </button>

      {/* 股票头部信息 */}
      <div className="bg-white rounded-lg border border-gray-100 px-6 py-5 mb-4">
        <div className="flex items-end gap-4 mb-3">
          <div>
            <span className="text-xs text-gray-400 font-mono">{code}</span>
            <h1 className="text-xl font-bold text-gray-900">{displayName}</h1>
          </div>
          <div className="flex items-baseline gap-3">
            <span className={`text-3xl font-bold font-mono tracking-tight ${isUp ? "text-red-600" : "text-green-600"}`}>
              {latest.close.toFixed(2)}
            </span>
            <span className={`text-lg font-mono ${isUp ? "text-red-600" : "text-green-600"}`}>
              {isUp ? "+" : ""}{pctChange.toFixed(2)}%
            </span>
            <span className={`text-sm font-mono ${isUp ? "text-red-500" : "text-green-500"}`}>
              {isUp ? "+" : ""}{(latest.close - prev.close).toFixed(2)}
            </span>
          </div>
        </div>
        <div className="flex gap-6 text-xs text-gray-500 flex-wrap">
          <span>开盘 <b className="text-gray-800 ml-1">{latest.open.toFixed(2)}</b></span>
          <span>最高 <b className="text-red-600 ml-1">{latest.high.toFixed(2)}</b></span>
          <span>最低 <b className="text-green-600 ml-1">{latest.low.toFixed(2)}</b></span>
          <span>昨收 <b className="text-gray-800 ml-1">{prev.close.toFixed(2)}</b></span>
          <span className="text-gray-300">|</span>
          <span>5日高 <b className="text-red-600 ml-1">{high5.toFixed(2)}</b></span>
          <span>5日低 <b className="text-green-600 ml-1">{low5.toFixed(2)}</b></span>
          <span className="text-gray-300">|</span>
          <span>20日高 <b className="text-red-600 ml-1">{high20.toFixed(2)}</b></span>
          <span>20日低 <b className="text-green-600 ml-1">{low20.toFixed(2)}</b></span>
          <span>均量 <b className="text-gray-800 ml-1">{fmtVol(vol20)}</b></span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-4">
        {/* K线图 */}
        <div className="lg:col-span-3 bg-white rounded-lg border border-gray-100 p-4">
          <KLineChart history={history} indicators={indicators} title={`${code} 日K线`} />
        </div>

        {/* 侧边栏指标 */}
        <div className="bg-white rounded-lg border border-gray-100 p-4 space-y-4">
          <h3 className="font-semibold text-gray-800 text-sm">技术指标</h3>
          <IndicatorItem label="RSI (14)" value={lastRsi != null ? lastRsi.toFixed(1) : "-"}
            color={lastRsi != null ? (lastRsi > 70 ? "text-red-600" : lastRsi < 30 ? "text-green-600" : "text-gray-700") : "text-gray-400"}
            hint={lastRsi != null ? (lastRsi > 70 ? "超买区域" : lastRsi < 30 ? "超卖区域" : "正常区间") : undefined} />
          <IndicatorItem label="MACD DIF" value={lastDif.toFixed(3)}
            color={lastDif >= lastDea ? "text-red-600" : "text-green-600"} />
          <IndicatorItem label="MACD DEA" value={lastDea.toFixed(3)} color="text-gray-700" />
          <IndicatorItem label="MACD 柱" value={lastMacdHist.toFixed(3)}
            color={lastMacdHist >= 0 ? "text-red-600" : "text-green-600"}
            hint={lastMacdHist >= 0 ? "多头" : "空头"} />
          <div className="pt-2 border-t border-gray-100">
            <button onClick={() => router.push(`/backtest`)}
              className="w-full py-2 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors">
              运行策略回测 →
            </button>
          </div>
        </div>
      </div>

      {/* AI 智能分析 */}
      {analysis && analysis.summary && (
        <div className="bg-white rounded-lg border border-gray-100 overflow-hidden mb-4">
          <div className="px-5 py-3 border-b border-gray-100 flex items-center gap-2 bg-gradient-to-r from-blue-50 to-white">
            <span className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center text-white text-xs font-bold">AI</span>
            <h3 className="font-semibold text-gray-800">智能分析报告</h3>
            <span className="text-xs text-gray-400 ml-auto bg-blue-50 px-2 py-0.5 rounded">
              置信度 {analysis.confidence}%
            </span>
          </div>

          <div className="p-5">
            {/* 摘要 */}
            <div className="bg-blue-50/50 border border-blue-100 rounded-lg p-4 mb-5">
              <div className="text-xs text-blue-600 font-medium mb-1">分析摘要</div>
              <p className="text-sm text-gray-700 leading-relaxed">{analysis.summary}</p>
            </div>

            {/* 三栏: 趋势结构 + 资金量价 + 风险评估 */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
              {/* 趋势结构 */}
              <div className="border border-gray-100 rounded-lg p-3">
                <div className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <span className="w-3 h-3 bg-blue-500 rounded-sm" /> 趋势结构
                </div>
                <div className="space-y-2">
                  <div>
                    <span className={`text-sm font-semibold ${analysis.trend?.stage?.includes("升") ? "text-red-600" : analysis.trend?.stage?.includes("跌") ? "text-green-600" : "text-gray-600"}`}>
                      {analysis.trend?.stage || analysis.trend?.direction + "趋势"}
                    </span>
                  </div>
                  {analysis.sections?.technical?.trend && (
                    <div className="space-y-1 text-xs text-gray-600">
                      <div>道氏: {analysis.sections.technical.trend.dt_structure}</div>
                      <div>5日: <span className="font-mono">{analysis.sections.technical.trend.chg_5d > 0 ? "+" : ""}{analysis.sections.technical.trend.chg_5d}%</span></div>
                      <div>20日: <span className="font-mono">{analysis.sections.technical.trend.chg_20d > 0 ? "+" : ""}{analysis.sections.technical.trend.chg_20d}%</span></div>
                      <div>60日: <span className="font-mono">{analysis.sections.technical.trend.chg_60d > 0 ? "+" : ""}{analysis.sections.technical.trend.chg_60d}%</span></div>
                    </div>
                  )}
                  {analysis.sections?.technical?.position && (
                    <div className="text-xs text-gray-600">
                      <div>支撑: <span className="font-mono text-green-600">{analysis.sections.technical.position.nearest_support}</span> (距{analysis.sections.technical.position.dist_to_support_pct}%)</div>
                      <div>压力: <span className="font-mono text-red-600">{analysis.sections.technical.position.nearest_resistance}</span> (距{analysis.sections.technical.position.dist_to_resistance_pct}%)</div>
                      <div className="mt-1 text-gray-500">{analysis.sections.technical.position.zone}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* 资金与量价 */}
              <div className="border border-gray-100 rounded-lg p-3">
                <div className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <span className="w-3 h-3 bg-orange-500 rounded-sm" /> 量价关系
                </div>
                <div className="space-y-1 text-xs text-gray-600">
                  {analysis.sections?.capital?.volume_structure?.map ? (
                    analysis.sections.capital.volume_structure.map((f: string, i: number) => (
                      <div key={i}>{f}</div>
                    ))
                  ) : analysis.sections?.technical?.volume_structure?.factors ? (
                    analysis.sections.technical.volume_structure.factors.map((f: string, i: number) => (
                      <div key={i} className="text-gray-600">{f}</div>
                    ))
                  ) : null}
                  {analysis.sections?.technical?.ma_system?.slice(0, 3).map((f: string, i: number) => (
                    <div key={i} className="text-gray-600">{f}</div>
                  ))}
                </div>
              </div>

              {/* 风险评估 */}
              <div className="border border-gray-100 rounded-lg p-3">
                <div className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                  <span className="w-3 h-3 bg-purple-500 rounded-sm" /> 风险评估
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                    analysis.risk.color === "green" ? "bg-green-100 text-green-700" :
                    analysis.risk.color === "yellow" ? "bg-yellow-100 text-yellow-700" :
                    analysis.risk.color === "orange" ? "bg-orange-100 text-orange-700" :
                    analysis.risk.color === "red" ? "bg-red-100 text-red-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {analysis.risk.level}风险
                  </span>
                  {analysis.risk.description && (
                    <span className="text-xs text-gray-500">{analysis.risk.description}</span>
                  )}
                </div>
                <div className="space-y-0.5 text-xs">
                  {(analysis.risk.risk_items || analysis.risk.factors || []).map((f: string, i: number) => (
                    <div key={i} className="text-gray-600">{f}</div>
                  ))}
                  {analysis.risk.max_dd_20d != null && (
                    <div className="text-gray-600">近20日最大回撤: {analysis.risk.max_dd_20d}%</div>
                  )}
                </div>
              </div>
            </div>

            {/* 信号列表 */}
            {analysis.signals.length > 0 && (
              <div className="mb-5">
                <div className="text-xs font-medium text-gray-500 mb-2">技术信号</div>
                <div className="space-y-1.5">
                  {analysis.signals.map((s, i) => (
                    <div key={i} className={`flex items-center gap-2 text-xs px-3 py-2 rounded ${
                      s.type === "opportunity" || s.type === "buy" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
                    }`}>
                      <span className={`font-semibold px-1.5 py-0.5 rounded text-[10px] ${
                        s.type === "opportunity" || s.type === "buy" ? "bg-red-100" : "bg-green-100"
                      }`}>
                        {s.type === "opportunity" || s.type === "buy" ? "机会" : "风险"}
                      </span>
                      <span className="flex-1">{s.reason}</span>
                      <span className="text-[10px] opacity-60 font-medium">{s.strength === "strong" ? "强信号" : s.strength === "medium" ? "中信号" : "弱信号"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 综合结论: 三视角 */}
            {analysis.sections?.conclusion && (
              <div className="border-t border-gray-100 pt-4">
                <div className="text-xs font-medium text-gray-500 mb-3">综合研判</div>

                {analysis.sections.conclusion.bull_points?.length > 0 && analysis.sections.conclusion.bull_points[0] !== "无显著多头信号" && (
                  <div className="mb-3">
                    <div className="text-xs text-red-600 font-medium mb-1">多头逻辑</div>
                    <div className="space-y-0.5">
                      {analysis.sections.conclusion.bull_points.map((p: string, i: number) => (
                        <div key={i} className="text-xs text-gray-600">• {p}</div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.sections.conclusion.bear_points?.length > 0 && analysis.sections.conclusion.bear_points[0] !== "无显著空头信号" && (
                  <div className="mb-3">
                    <div className="text-xs text-green-600 font-medium mb-1">空头逻辑</div>
                    <div className="space-y-0.5">
                      {analysis.sections.conclusion.bear_points.map((p: string, i: number) => (
                        <div key={i} className="text-xs text-gray-600">• {p}</div>
                      ))}
                    </div>
                  </div>
                )}

                {analysis.sections.conclusion.divergence?.filter((d: string) => d !== "无明显分歧").length > 0 && (
                  <div className="mb-3">
                    <div className="text-xs text-amber-600 font-medium mb-1">市场分歧</div>
                    {analysis.sections.conclusion.divergence.filter((d: string) => d !== "无明显分歧").map((d: string, i: number) => (
                      <div key={i} className="text-xs text-gray-600">• {d}</div>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                  <div className="bg-blue-50 rounded-lg p-3">
                    <div className="text-xs text-blue-600 font-medium mb-1">偏机构视角</div>
                    <div className="text-xs text-gray-600">{analysis.sections.conclusion.inst_view}</div>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-3">
                    <div className="text-xs text-orange-600 font-medium mb-1">偏交易视角</div>
                    <div className="text-xs text-gray-600">{analysis.sections.conclusion.trade_view}</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3">
                    <div className="text-xs text-green-600 font-medium mb-1">偏价值投资视角</div>
                    <div className="text-xs text-gray-600">{analysis.sections.conclusion.value_view}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MACD 副图 */}
      {indicators.macd && (
        <div className="bg-white rounded-lg border border-gray-100 p-4 mb-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">MACD 指标</h3>
          <MacdChart history={history} macd={indicators.macd} />
        </div>
      )}
    </div>
  );
}

function IndicatorItem({ label, value, color, hint }: { label: string; value: string; color: string; hint?: string }) {
  return (
    <div>
      <div className="text-xs text-gray-400">{label}</div>
      <div className={`font-mono font-semibold text-lg ${color}`}>{value}</div>
      {hint && <div className="text-xs text-gray-400 mt-0.5">{hint}</div>}
    </div>
  );
}

function MacdChart({ history, macd }: { history: HistoryItem[]; macd: any }) {
  if (!macd?.dif?.length || !history.length) return null;
  const dates = history.map(d => d.date);
  const option = {
    grid: { left: 50, right: 10, top: 10, bottom: 25 },
    xAxis: { type: "category", data: dates, axisLabel: { fontSize: 9, color: "#999", rotate: 0, interval: Math.floor(dates.length / 5) } },
    yAxis: { type: "value", axisLabel: { fontSize: 9, color: "#999" }, splitLine: { lineStyle: { color: "#f5f5f5" } } },
    series: [
      { name: "DIF", type: "line", data: macd.dif, showSymbol: false, lineStyle: { color: "#e8393a", width: 1 } },
      { name: "DEA", type: "line", data: macd.dea, showSymbol: false, lineStyle: { color: "#1677ff", width: 1 } },
      { name: "MACD", type: "bar", data: macd.hist,
        itemStyle: { color: (p: any) => p.value >= 0 ? "rgba(232,57,58,0.7)" : "rgba(28,170,90,0.7)" } },
    ],
    legend: { bottom: 0, textStyle: { fontSize: 10 }, data: ["DIF", "DEA"] },
  };
  return <ReactECharts option={option} style={{ height: 200 }} />;
}

function LoadingState() {
  return (
    <div>
      <div className="flex items-center justify-center h-64 text-gray-400 text-lg animate-pulse">加载中...</div>
    </div>
  );
}

function ErrorState({ error, code, router }: { error: string; code: string; router: any }) {
  return (
    <div>
      <button onClick={() => router.push("/")} className="text-sm text-blue-600 hover:underline mb-3 inline-flex items-center gap-1">
        ← 返回行情列表
      </button>
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-8 text-center">
        <p className="text-amber-700 text-lg mb-2">{error}</p>
        <p className="text-amber-500 text-sm">代码: {code}</p>
        <button onClick={() => router.push("/")} className="mt-4 text-blue-600 hover:underline text-sm">返回列表</button>
      </div>
    </div>
  );
}

function fmtVol(v: number) {
  if (v >= 1e8) return (v / 1e8).toFixed(2) + "亿";
  if (v >= 1e4) return (v / 1e4).toFixed(2) + "万";
  return String(v);
}
