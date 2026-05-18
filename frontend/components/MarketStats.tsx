interface StatsData {
  total: number;
  up: number;
  down: number;
  flat: number;
  limit_up: number;
  limit_down: number;
  total_amount: number;
  avg_pct: number;
}

export default function MarketStats({ data }: { data: StatsData }) {
  if (!data.total) return null;

  const upPct = (data.up / data.total * 100).toFixed(1);
  const downPct = (data.down / data.total * 100).toFixed(1);
  const flatPct = (data.flat / data.total * 100).toFixed(1);
  const amountYi = (data.total_amount / 1e8).toFixed(0);

  return (
    <div className="bg-white rounded-lg border border-gray-100 px-4 py-3 flex items-center gap-6 flex-wrap text-sm">
      <div className="flex items-center gap-2">
        <span className="text-gray-500">涨跌分布</span>
        <span className="stat-chip bg-red-50 text-red-600 font-medium">
          {data.up}家 ↑ {upPct}%
        </span>
        <span className="stat-chip bg-gray-50 text-gray-500">
          {data.flat}家 → {flatPct}%
        </span>
        <span className="stat-chip bg-green-50 text-green-600 font-medium">
          {data.down}家 ↓ {downPct}%
        </span>
      </div>
      <div className="h-4 w-px bg-gray-200" />
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <span className="text-gray-400 text-xs">涨停</span>
          <span className="font-mono font-semibold text-red-600">{data.limit_up}</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-gray-400 text-xs">跌停</span>
          <span className="font-mono font-semibold text-green-600">{data.limit_down}</span>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-1">
          <span className="text-gray-400 text-xs">总成交额</span>
          <span className="font-mono font-semibold text-gray-700">{amountYi}亿</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-gray-400 text-xs">均涨跌</span>
          <span className={`font-mono font-semibold ${data.avg_pct >= 0 ? "text-up" : "text-down"}`}>
            {data.avg_pct > 0 ? "+" : ""}{data.avg_pct}%
          </span>
        </div>
      </div>
    </div>
  );
}
