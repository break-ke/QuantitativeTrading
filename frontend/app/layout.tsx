import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "量化交易平台 - A股行情分析",
  description: "A股量化交易分析平台",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link href="/" className="flex items-center gap-2 font-bold text-lg text-gray-900">
                <span className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center text-white text-sm">Q</span>
                量化平台
              </Link>
              <nav className="flex gap-1">
                <Link href="/" className="px-4 py-1.5 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
                  行情
                </Link>
                <Link href="/backtest" className="px-4 py-1.5 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors">
                  策略回测
                </Link>
              </nav>
            </div>
            <div className="text-xs text-gray-400">数据来源: 新浪财经</div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-4 py-4">{children}</main>
      </body>
    </html>
  );
}
