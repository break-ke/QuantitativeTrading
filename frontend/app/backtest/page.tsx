"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { runBacktest, BacktestResult, BacktestParams } from "@/lib/api";
import EquityCurve from "@/components/EquityCurve";
import ReactECharts from "echarts-for-react";

const STOCK_SUGGESTIONS = [
  { code: "600519", name: "贵州茅台" },
  { code: "000858", name: "五粮液" },
  { code: "300750", name: "宁德时代" },
  { code: "000001", name: "平安银行" },
  { code: "601318", name: "中国平安" },
  { code: "600036", name: "招商银行" },
  { code: "000333", name: "美的集团" },
  { code: "002594", name: "比亚迪" },
];

export default function BacktestPage() {
  const router = useRouter();
  const [form, setForm] = useState<BacktestParams>({
    code: "600519",
    strategy: "ma_cross",
    initial_capital: 100000,
    fast_period: 5,
    slow_period: 20,
    days: 250,
  });
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRun = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await runBacktest(form);
      setResult(data);
    } catch {
      setError("回测失败，请确认后端已启动");
    }
    setLoading(false);
  };

  return (
    <div>
      <h1 className="text-xl font-bold text-gray-800 mb-4">策略回测</h1>

      {/* 配置区域 */}
      <div className="bg-white rounded-lg border border-gray-100 p-6 mb-4">
        <h2 className="font-semibold text-gray-700 mb-4">回测配置</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <FormField label="股票代码">
            <input
              type="text" value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              className="w-full border border-gray-200 rounded-md px-3 py-2 font-mono text-sm focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100"
            />
          </FormField>
          <FormField label="策略">
            <select
              value={form.strategy}
              onChange={(e) => setForm({ ...form, strategy: e.target.value })}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
            >
              <option value="ma_cross">双均线交叉</option>
              <option value="rsi">RSI 超买超卖</option>
            </select>
          </FormField>
          <FormField label="初始资金">
            <input
              type="number" value={form.initial_capital}
              onChange={(e) => setForm({ ...form, initial_capital: +e.target.value })}
              className="w-full border border-gray-200 rounded-md px-3 py-2 font-mono text-sm focus:outline-none focus:border-blue-400"
            />
          </FormField>
          <FormField label="回测天数">
            <input
              type="number" value={form.days}
              onChange={(e) => setForm({ ...form, days: +e.target.value })}
              className="w-full border border-gray-200 rounded-md px-3 py-2 font-mono text-sm focus:outline-none focus:border-blue-400"
            />
          </FormField>
          {form.strategy === "ma_cross" && (
            <>
              <FormField label="快线周期">
                <input
                  type="number" value={form.fast_period}
                  onChange={(e) => setForm({ ...form, fast_period: +e.target.value })}
                  className="w-full border border-gray-200 rounded-md px-3 py-2 font-mono text-sm focus:outline-none focus:border-blue-400"
                />
              </FormField>
              <FormField label="慢线周期">
                <input
                  type="number" value={form.slow_period}
                  onChange={(e) => setForm({ ...form, slow_period: +e.target.value })}
                  className="w-full border border-gray-200 rounded-md px-3 py-2 font-mono text-sm focus:outline-none focus:border-blue-400"
                />
              </FormField>
            </>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {STOCK_SUGGESTIONS.map((s) => (
            <button
              key={s.code}
              onClick={() => setForm({ ...form, code: s.code })}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                form.code === s.code
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:border-blue-300"
              }`}
            >
              {s.name} ({s.code})
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center gap-4">
          <button
            onClick={handleRun}
            disabled={loading}
            className="bg-blue-600 text-white px-8 py-2.5 rounded-md font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          >
            {loading ? "回测中..." : "▶ 运行回测"}
          </button>
          {form.code && (
            <button
              onClick={() => router.push(`/stock/${form.code}`)}
              className="text-sm text-blue-600 hover:underline"
            >
              查看 {form.code} 走势图 →
            </button>
          )}
        </div>
        {error && <p className="mt-3 text-red-600 text-sm">{error}</p>}
      </div>

      {/* 回测结果 */}
      {result && (
        <>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-3 mb-4">
            <Metric label="总收益率" value={`${result.total_return}%`} isUp={result.total_return >= 0} />
            <Metric label="年化收益" value={`${result.annual_return}%`} isUp={result.annual_return >= 0} />
            <Metric label="最大回撤" value={`${result.max_drawdown}%`} isUp={false} />
            <Metric label="夏普比率" value={result.sharpe_ratio.toFixed(2)} isUp={result.sharpe_ratio >= 1} />
            <Metric label="胜率" value={`${result.win_rate}%`} isUp={result.win_rate >= 50} />
            <Metric label="交易次数" value={String(result.total_trades)} isUp={result.total_trades > 0} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
            <div className="lg:col-span-2 bg-white rounded-lg border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-700 text-sm mb-3">权益曲线</h3>
              <EquityCurve data={result.equity_curve} />
            </div>
            <div className="bg-white rounded-lg border border-gray-100 p-4">
              <h3 className="font-semibold text-gray-700 text-sm mb-3">回撤分布</h3>
              <DrawdownChart equity={result.equity_curve} />
            </div>
          </div>

          {result.trades.length > 0 && (
            <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <h3 className="font-semibold text-gray-700 text-sm">交易记录</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-xs text-gray-500">
                      <th className="py-2 px-4 text-left font-medium">日期</th>
                      <th className="py-2 px-4 text-center font-medium">类型</th>
                      <th className="py-2 px-4 text-right font-medium">价格</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.trades.map((t, i) => (
                      <tr key={i} className="border-t border-gray-50">
                        <td className="py-2 px-4 font-mono text-gray-600">{t.date}</td>
                        <td className="py-2 px-4 text-center">
                          <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                            t.type === "buy" ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"
                          }`}>
                            {t.type === "buy" ? "买入" : "卖出"}
                          </span>
                        </td>
                        <td className="py-2 px-4 text-right font-mono">{t.price.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs text-gray-500 mb-1 font-medium">{label}</label>
      {children}
    </div>
  );
}

function Metric({ label, value, isUp }: { label: string; value: string; isUp: boolean }) {
  const color = label === "最大回撤" ? "text-green-600" : isUp ? "text-red-600" : "text-green-600";
  return (
    <div className="bg-white rounded-lg border border-gray-100 p-3 text-center">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className={`text-lg font-bold font-mono ${color}`}>{value}</p>
    </div>
  );
}

function DrawdownChart({ equity }: { equity: { date: string; value: number }[] }) {
  if (!equity.length) return null;
  const values = equity.map(e => e.value);
  let peak = values[0];
  const dd = values.map(v => {
    peak = Math.max(peak, v);
    return ((peak - v) / peak) * 100;
  });

  const option = {
    grid: { left: 40, right: 10, top: 10, bottom: 25 },
    xAxis: { type: "category", data: equity.map(e => e.date), axisLabel: { show: false } },
    yAxis: {
      type: "value", axisLabel: { fontSize: 10, formatter: (v: number) => v.toFixed(0) + "%" },
      inverse: true, splitLine: { lineStyle: { color: "#f5f5f5" } },
    },
    series: [{
      type: "line", data: dd, smooth: true, showSymbol: false,
      lineStyle: { color: "#e8393a", width: 1.5 },
    }],
  };
  return <ReactECharts option={option} style={{ height: 200 }} />;
}
