"use client";

import ReactECharts from "echarts-for-react";
import { HistoryItem } from "@/lib/api";

export default function StockChart({
  history,
  indicators,
}: {
  history: HistoryItem[];
  indicators: Record<string, any>;
}) {
  const dates = history.map((d) => d.date);
  const closeData = history.map((d) => d.close);
  const volumeData = history.map((d) => [d.date, d.volume, d.close >= d.open ? 1 : -1]);

  const option = {
    tooltip: { trigger: "axis" },
    axisPointer: { link: [{ xAxisIndex: "all" }] },
    grid: [
      { left: 60, right: 20, top: 20, height: "50%" },
      { left: 60, right: 20, top: "72%", height: "12%" },
      { left: 60, right: 20, top: "85%", height: "12%" },
    ],
    xAxis: [
      { type: "category", data: dates, gridIndex: 0, axisLabel: { show: false } },
      { type: "category", data: dates, gridIndex: 1, axisLabel: { show: false } },
      { type: "category", data: dates, gridIndex: 2, axisLabel: { fontSize: 10, rotate: 45 } },
    ],
    yAxis: [
      { type: "value", gridIndex: 0, scale: true },
      { type: "value", gridIndex: 1, axisLabel: { show: false } },
      { type: "value", gridIndex: 2 },
    ],
    series: [
      // K线 (用 close 代替，简化版本)
      {
        type: "line",
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: closeData,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#333", width: 1.5 },
        name: "收盘价",
      },
      // MA5
      indicators.ma5 && {
        type: "line",
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: indicators.ma5,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#f59e0b", width: 1 },
        name: "MA5",
      },
      // MA10
      indicators.ma10 && {
        type: "line",
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: indicators.ma10,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#3b82f6", width: 1 },
        name: "MA10",
      },
      // MA20
      indicators.ma20 && {
        type: "line",
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: indicators.ma20,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#9333ea", width: 1 },
        name: "MA20",
      },
      // 成交量
      {
        type: "bar",
        xAxisIndex: 1,
        yAxisIndex: 1,
        data: volumeData.map((d: any) => ({
          value: d[1],
          itemStyle: { color: d[2] === 1 ? "#ef4444" : "#22c55e" },
        })),
        name: "成交量",
      },
      // MACD 柱
      indicators.macd && {
        type: "bar",
        xAxisIndex: 2,
        yAxisIndex: 2,
        data: indicators.macd.hist,
        name: "MACD",
        itemStyle: {
          color: (p: any) => (p.value >= 0 ? "#ef4444" : "#22c55e"),
        },
      },
    ].filter(Boolean),
    legend: { bottom: 5, textStyle: { fontSize: 11 } },
  };

  return <ReactECharts option={option} style={{ height: 550 }} />;
}
