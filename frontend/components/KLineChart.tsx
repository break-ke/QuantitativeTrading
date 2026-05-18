"use client";

import ReactECharts from "echarts-for-react";
import { HistoryItem } from "@/lib/api";

export default function KLineChart({
  history,
  indicators,
  title,
}: {
  history: HistoryItem[];
  indicators: Record<string, any>;
  title: string;
}) {
  if (!history.length) return <div className="text-gray-400 text-center py-20">暂无数据</div>;

  const dates = history.map((d) => d.date);
  const ohlc = history.map((d) => [d.open, d.close, d.low, d.high]);
  const volumes = history.map((d) => [d.date, d.volume, d.close >= d.open ? 1 : -1]);

  // 计算涨跌颜色
  const upColor = "#e8393a";
  const downColor = "#1caa5a";

  const option = {
    backgroundColor: "#fff",
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "cross" },
      backgroundColor: "rgba(255,255,255,0.95)",
      borderColor: "#ddd",
      textStyle: { color: "#333", fontSize: 12 },
      formatter: (params: any) => {
        if (!params || !params.length) return "";
        const k = params.find((p: any) => p.seriesName === "K线");
        if (!k) return "";
        const d = k.data;
        return `<div style="font-size:12px">
          <div style="font-weight:bold;margin-bottom:4px">${k.axisValue}</div>
          <div>开: <b>${d[1]?.toFixed(2)}</b></div>
          <div>收: <b>${d[2]?.toFixed(2)}</b></div>
          <div>低: <b style="color:${downColor}">${d[3]?.toFixed(2)}</b></div>
          <div>高: <b style="color:${upColor}">${d[4]?.toFixed(2)}</b></div>
          <div>幅: <b>${((d[2]-d[1])/d[1]*100).toFixed(2)}%</b></div>
        </div>`;
      },
    },
    axisPointer: {
      link: [{ xAxisIndex: "all" }],
      label: { backgroundColor: "#555" },
    },
    grid: [
      { left: 60, right: 20, top: 20, height: "55%" },
      { left: 60, right: 20, top: "78%", height: "20%" },
    ],
    xAxis: [
      {
        type: "category",
        data: dates,
        gridIndex: 0,
        axisLine: { lineStyle: { color: "#ddd" } },
        axisTick: { show: false },
        axisLabel: { show: false },
      },
      {
        type: "category",
        data: dates,
        gridIndex: 1,
        axisLine: { lineStyle: { color: "#ddd" } },
        axisTick: { show: false },
        axisLabel: { fontSize: 10, color: "#888", rotate: 0, interval: Math.floor(dates.length / 6) },
        splitLine: { show: false },
      },
    ],
    yAxis: [
      {
        type: "value",
        gridIndex: 0,
        scale: true,
        splitNumber: 6,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { fontSize: 10, color: "#888" },
        splitLine: { lineStyle: { color: "#f0f0f0" } },
        position: "right",
      },
      {
        type: "value",
        gridIndex: 1,
        axisLabel: { show: false },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: "K线",
        type: "candlestick",
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: ohlc,
        itemStyle: {
          color: upColor,
          color0: downColor,
          borderColor: upColor,
          borderColor0: downColor,
        },
        markLine: {
          silent: true,
          symbol: "none",
          label: { fontSize: 10, color: "#999" },
          data: [
            { yAxis: ohlc[ohlc.length - 1]?.[1], lineStyle: { color: "#e0e0e0", type: "dashed" } },
          ],
        },
      },
      // MA5
      ...(indicators.ma5 ? [{
        name: "MA5",
        type: "line" as const,
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: indicators.ma5,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#f5a623", width: 1 },
      }] : []),
      // MA10
      ...(indicators.ma10 ? [{
        name: "MA10",
        type: "line" as const,
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: indicators.ma10,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#4a90d9", width: 1 },
      }] : []),
      // MA20
      ...(indicators.ma20 ? [{
        name: "MA20",
        type: "line" as const,
        xAxisIndex: 0,
        yAxisIndex: 0,
        data: indicators.ma20,
        smooth: false,
        showSymbol: false,
        lineStyle: { color: "#7b61ff", width: 1 },
      }] : []),
      // 成交量柱状图
      {
        name: "成交量",
        type: "bar",
        xAxisIndex: 1,
        yAxisIndex: 1,
        data: volumes.map((v: any) => ({
          value: v[1],
          itemStyle: {
            color: v[2] === 1 ? "rgba(232,57,58,0.6)" : "rgba(28,170,90,0.6)",
          },
        })),
      },
    ],
    legend: {
      data: ["MA5", "MA10", "MA20"],
      bottom: 0,
      textStyle: { fontSize: 11 },
      itemWidth: 20,
      itemHeight: 2,
    },
  };

  return <ReactECharts option={option} style={{ height: 500 }} />;
}
