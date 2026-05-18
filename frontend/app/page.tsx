"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchStocks, StockItem } from "@/lib/api";
import IndexCard from "@/components/IndexCard";
import MarketStats from "@/components/MarketStats";
import MarketTrend from "@/components/MarketTrend";

interface IndexData {
  code: string; name: string; price: number;
  pct_change: number; change: number;
  trend: { date: string; close: number }[];
}

interface StatsData {
  total: number; up: number; down: number; flat: number;
  limit_up: number; limit_down: number;
  total_amount: number; avg_pct: number;
}

type SortField = "price" | "pct_change" | "volume" | "amount";
type SortDir = "asc" | "desc";

export default function Dashboard() {
  const router = useRouter();
  const [stocks, setStocks] = useState<StockItem[]>([]);
  const [indices, setIndices] = useState<IndexData[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortField, setSortField] = useState<SortField>("pct_change");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/market/overview")
      .then(r => r.json())
      .then((data) => {
        setIndices(data.indices);
        setStats(data.stats);
        setStocks(data.stocks);
        setLoading(false);
      })
      .catch(() => { setError("无法连接后端服务"); setLoading(false); });
  }, []);

  const sorted = [...stocks]
    .filter(s => {
      if (!search) return true;
      const kw = search.toLowerCase();
      return s.code.includes(kw) || s.name.toLowerCase().includes(kw);
    })
    .sort((a, b) => {
      const mul = sortDir === "desc" ? -1 : 1;
      return ((a[sortField] as number) - (b[sortField] as number)) * mul;
    });

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === "desc" ? "asc" : "desc");
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 animate-pulse text-lg">正在加载行情数据...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-lg p-8 text-center">
        <p className="text-amber-700 text-lg mb-2">⚠ {error}</p>
        <p className="text-amber-500 text-sm">
          请先双击运行 <code className="bg-amber-100 px-2 py-1 rounded">start_backend.bat</code>
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* 指数卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
        {indices.map((idx) => (
          <IndexCard key={idx.code} data={idx} />
        ))}
      </div>

      {/* 市场统计 */}
      {stats && <div className="mb-4"><MarketStats data={stats} /></div>}

      {/* 市场走势图 */}
      <MarketTrend indices={indices} stats={stats || { total: 0, up: 0, down: 0, flat: 0, limit_up: 0, limit_down: 0, total_amount: 0, avg_pct: 0 }} />

      {/* 股票列表标题栏 */}
      <div className="bg-white rounded-lg border border-gray-100 overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">A股列表</h2>
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="搜索代码或名称..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="border border-gray-200 rounded-md px-3 py-1.5 text-sm w-48 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-colors"
            />
            <span className="text-xs text-gray-400">{sorted.length} 只股票</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-xs text-gray-500 bg-gray-50">
                <th className="py-2.5 px-4 text-left font-medium">代码</th>
                <th className="py-2.5 px-4 text-left font-medium">名称</th>
                <th className="py-2.5 px-4 text-right font-medium cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("price")}>
                  最新价 {sortField === "price" && (sortDir === "desc" ? "↓" : "↑")}
                </th>
                <th className="py-2.5 px-4 text-right font-medium cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("pct_change")}>
                  涨跌幅 {sortField === "pct_change" && (sortDir === "desc" ? "↓" : "↑")}
                </th>
                <th className="py-2.5 px-4 text-right font-medium">涨跌额</th>
                <th className="py-2.5 px-4 text-right font-medium cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("volume")}>
                  成交量 {sortField === "volume" && (sortDir === "desc" ? "↓" : "↑")}
                </th>
                <th className="py-2.5 px-4 text-right font-medium cursor-pointer hover:text-gray-700 select-none"
                  onClick={() => handleSort("amount")}>
                  成交额 {sortField === "amount" && (sortDir === "desc" ? "↓" : "↑")}
                </th>
                <th className="py-2.5 px-4 text-center font-medium w-20">操作</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((s) => {
                const isUp = s.pct_change >= 0;
                return (
                  <tr
                    key={s.code}
                    className="stock-row border-t border-gray-50"
                    onClick={() => router.push(`/stock/${s.code}`)}
                  >
                    <td className="py-2.5 px-4">
                      <span className="font-mono text-sm text-blue-600">{s.code}</span>
                    </td>
                    <td className="py-2.5 px-4">
                      <span className="font-medium">{s.name}</span>
                    </td>
                    <td className={`py-2.5 px-4 text-right font-mono ${isUp ? "text-up" : "text-down"}`}>
                      {s.price.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <span className={`inline-block px-2 py-0.5 rounded font-mono text-sm min-w-[72px] ${isUp ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"}`}>
                        {isUp ? "+" : ""}{s.pct_change.toFixed(2)}%
                      </span>
                    </td>
                    <td className={`py-2.5 px-4 text-right font-mono ${isUp ? "text-up" : "text-down"}`}>
                      {isUp ? "+" : ""}{s.change.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-gray-500 text-sm">
                      {fmtVolume(s.volume)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-gray-500 text-sm">
                      {fmtAmount(s.amount)}
                    </td>
                    <td className="py-2.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => router.push(`/stock/${s.code}`)}
                        className="text-xs px-3 py-1 rounded border border-gray-200 text-gray-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50 transition-colors"
                      >
                        查看
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function fmtVolume(v: number): string {
  if (!v) return "-";
  if (v >= 1e8) return (v / 1e8).toFixed(2) + "亿";
  if (v >= 1e4) return (v / 1e4).toFixed(2) + "万";
  return String(v);
}

function fmtAmount(v: number): string {
  if (!v) return "-";
  if (v >= 1e8) return (v / 1e8).toFixed(2) + "亿";
  if (v >= 1e4) return (v / 1e4).toFixed(2) + "万";
  return String(v);
}
