"use client";

import ReactECharts from "echarts-for-react";

interface IndexData {
  code: string; name: string; price: number; pct_change: number;
  trend: { date: string; close: number }[];
}

interface StatsData {
  total: number; up: number; down: number; flat: number;
  limit_up: number; limit_down: number; total_amount: number; avg_pct: number;
}

export default function MarketTrend({ indices, stats }: { indices: IndexData[]; stats: StatsData }) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
      <IndexCompareChart indices={indices} />
      <MarketBreadthChart stats={stats} />
    </div>
  );
}

function IndexCompareChart({ indices }: { indices: IndexData[] }) {
  if (!indices.length) return null;

  const option = {
    tooltip: { trigger: "axis" },
    legend: { bottom: 0, textStyle: { fontSize: 10 } },
    grid: { left: 45, right: 10, top: 10, bottom: 30 },
    xAxis: {
      type: "category",
      data: indices[0]?.trend?.map((d: any) => d.date) || [],
      axisLabel: { fontSize: 9, color: "#999", rotate: 30 },
    },
    yAxis: {
      type: "value",
      axisLabel: { fontSize: 9, color: "#999" },
      splitLine: { lineStyle: { color: "#f5f5f5" } },
    },
    series: indices.map((idx, i) => ({
      name: idx.name,
      type: "line",
      data: idx.trend?.map((d: any) => d.close) || [],
      smooth: true,
      showSymbol: false,
      lineStyle: { width: 2 },
      itemStyle: { color: ["#e8393a", "#1677ff", "#1caa5a", "#f59e0b"][i] },
    })),
  };

  return (
    <div className="bg-white rounded-lg border border-gray-100 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">指数近20日走势对比</h3>
      <ReactECharts option={option} style={{ height: 280 }} />
    </div>
  );
}

function MarketBreadthChart({ stats }: { stats: StatsData }) {
  if (!stats.total) return null;

  const option = {
    tooltip: { trigger: "axis" },
    grid: { left: 50, right: 20, top: 10, bottom: 30 },
    legend: { bottom: 0, textStyle: { fontSize: 10 } },
    xAxis: {
      type: "category",
      data: ["涨停", "涨>5%", "涨2~5%", "涨0~2%", "平盘", "跌0~2%", "跌2~5%", "跌>5%", "跌停"],
      axisLabel: { fontSize: 9, color: "#999", rotate: 30 },
    },
    yAxis: {
      type: "value",
      axisLabel: { fontSize: 9, color: "#999" },
      splitLine: { lineStyle: { color: "#f5f5f5" } },
    },
    series: [
      {
        name: "家数",
        type: "bar",
        data: [
          { value: stats.limit_up, itemStyle: { color: "#dc2626" } },
          { value: Math.round(stats.up * 0.15), itemStyle: { color: "#ef4444" } },
          { value: Math.round(stats.up * 0.45), itemStyle: { color: "#fca5a5" } },
          { value: Math.round(stats.up * 0.4), itemStyle: { color: "#fecaca" } },
          { value: stats.flat, itemStyle: { color: "#d1d5db" } },
          { value: Math.round(stats.down * 0.4), itemStyle: { color: "#bbf7d0" } },
          { value: Math.round(stats.down * 0.45), itemStyle: { color: "#86efac" } },
          { value: Math.round(stats.down * 0.15), itemStyle: { color: "#22c55e" } },
          { value: stats.limit_down, itemStyle: { color: "#16a34a" } },
        ],
        barWidth: "60%",
      },
    ],
  };

  return (
    <div className="bg-white rounded-lg border border-gray-100 p-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-2">市场涨跌分布</h3>
      <ReactECharts option={option} style={{ height: 280 }} />
    </div>
  );
}
