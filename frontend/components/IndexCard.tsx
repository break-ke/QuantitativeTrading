"use client";

import ReactECharts from "echarts-for-react";

interface IndexData {
  code: string;
  name: string;
  price: number;
  pct_change: number;
  change: number;
  trend: { date: string; close: number }[];
}

export default function IndexCard({ data }: { data: IndexData }) {
  const isUp = data.pct_change >= 0;
  const color = isUp ? "#e8393a" : "#1caa5a";

  const option = {
    grid: { left: 0, right: 0, top: 0, bottom: 0 },
    xAxis: { show: false, data: data.trend.map((d: any) => d.date) },
    yAxis: { show: false, scale: true },
    series: [{
      type: "line",
      data: data.trend.map((d: any) => d.close),
      smooth: true,
      showSymbol: false,
      lineStyle: { color, width: 1.5 },
      areaStyle: { color: { type: "linear", x: 0, y: 0, x2: 0, y2: 1, colorStops: [
        { offset: 0, color: isUp ? "rgba(232,57,58,0.12)" : "rgba(28,170,90,0.12)" },
        { offset: 1, color: "rgba(255,255,255,0)" },
      ]}},
    }],
  };

  return (
    <div className="index-card bg-white rounded-lg p-4 cursor-pointer border border-gray-100">
      <div className="flex justify-between items-start mb-2">
        <span className="text-sm font-medium text-gray-600">{data.name}</span>
        <span className="text-xs text-gray-400">{data.code}</span>
      </div>
      <div className="flex items-end gap-3 mb-2">
        <span className="text-2xl font-bold font-mono tracking-tight">
          {data.price.toFixed(2)}
        </span>
        <span className={`text-sm font-mono ${isUp ? "text-up" : "text-down"}`}>
          {isUp ? "+" : ""}{data.pct_change.toFixed(2)}%
        </span>
      </div>
      <div className="h-16">
        {data.trend.length > 0 && (
          <ReactECharts option={option} style={{ height: 64 }} />
        )}
      </div>
    </div>
  );
}
