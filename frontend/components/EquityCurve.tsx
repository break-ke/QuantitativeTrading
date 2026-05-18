"use client";

import ReactECharts from "echarts-for-react";

export default function EquityCurve({ data }: { data: { date: string; value: number }[] }) {
  const option = {
    tooltip: {
      trigger: "axis",
      formatter: (p: any) => `${p[0].axisValue}<br/>权益: ¥${p[0].value.toLocaleString()}`,
    },
    grid: { left: 60, right: 20, top: 20, bottom: 30 },
    xAxis: {
      type: "category",
      data: data.map((d) => d.date),
      axisLabel: { fontSize: 10, rotate: 45 },
    },
    yAxis: {
      type: "value",
      axisLabel: { formatter: (v: number) => "¥" + (v / 10000).toFixed(0) + "万" },
    },
    series: [
      {
        type: "line",
        data: data.map((d) => d.value),
        smooth: true,
        showSymbol: false,
        lineStyle: { color: "#3b82f6", width: 2 },
        areaStyle: {
          color: {
            type: "linear",
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(59,130,246,0.25)" },
              { offset: 1, color: "rgba(59,130,246,0.02)" },
            ],
          },
        },
      },
    ],
  };

  return <ReactECharts option={option} style={{ height: 400 }} />;
}
