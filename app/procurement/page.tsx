"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

const MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

interface DailyRow {
  vendorId: string;
  vendorName: string;
  daily: Record<string, number>;
  total: number;
}

interface MonthlyRow {
  productId: string;
  productName: string;
  unit: string;
  monthly: Record<number, number>;
  total: number;
}

function fmt(n: number) {
  return n === 0 ? "" : `¥${n.toLocaleString()}`;
}

function fmtRequired(n: number) {
  return `¥${n.toLocaleString()}`;
}

export default function ProcurementPage() {
  const today = new Date();
  const [tab, setTab] = useState<"daily" | "monthly">("daily");
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  const [dailyData, setDailyData] = useState<{ days: string[]; rows: DailyRow[] } | null>(null);
  const [monthlyData, setMonthlyData] = useState<{ months: number[]; rows: MonthlyRow[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchDaily = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/procurement/daily?year=${year}&month=${month}`);
    const data = await res.json();
    setDailyData(data);
    setLoading(false);
  }, [year, month]);

  const fetchMonthly = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/procurement/monthly?year=${year}`);
    const data = await res.json();
    setMonthlyData(data);
    setLoading(false);
  }, [year]);

  useEffect(() => {
    if (tab === "daily") fetchDaily();
    else fetchMonthly();
  }, [tab, fetchDaily, fetchMonthly]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">仕入管理</h1>
        <Link
          href="/procurement/new"
          className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
        >
          + 納品書を入力
        </Link>
      </div>

      {/* Tab */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setTab("daily")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === "daily" ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          業者別・日次仕入
        </button>
        <button
          onClick={() => setTab("monthly")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
            tab === "monthly" ? "border-green-600 text-green-700" : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          商品別・月次合計
        </button>
      </div>

      {/* Controls */}
      <div className="flex gap-3 items-center">
        <select
          value={year}
          onChange={(e) => setYear(Number(e.target.value))}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          {[today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1].map((y) => (
            <option key={y} value={y}>{y}年</option>
          ))}
        </select>
        {tab === "daily" && (
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
          >
            {MONTHS.map((m, i) => (
              <option key={i + 1} value={i + 1}>{m}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="text-center py-16 text-gray-400">読み込み中...</div>
      ) : tab === "daily" ? (
        <DailySheet data={dailyData} year={year} month={month} />
      ) : (
        <MonthlySheet data={monthlyData} year={year} />
      )}
    </div>
  );
}

function DailySheet({ data, year, month }: { data: { days: string[]; rows: DailyRow[] } | null; year: number; month: number }) {
  if (!data) return null;
  const { days, rows } = data;

  // Column totals per day
  const dayTotals = days.map((d) =>
    rows.reduce((sum, r) => sum + (r.daily[d] || 0), 0)
  );
  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

  if (rows.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
        <p className="text-gray-400">この月の仕入データがありません</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-gray-500 mb-3">{year}年{month}月 — 業者別日次仕入金額</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="text-sm w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="sticky left-0 bg-gray-50 text-left px-4 py-3 font-medium text-gray-700 min-w-[120px] border-r border-gray-200">
                業者名
              </th>
              {days.map((d) => (
                <th key={d} className="px-2 py-3 text-right font-medium text-gray-700 min-w-[80px] whitespace-nowrap">
                  {d.slice(8)}日
                </th>
              ))}
              <th className="px-3 py-3 text-right font-semibold text-gray-900 min-w-[100px] border-l border-gray-200">
                合計
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => (
              <tr key={row.vendorId} className="hover:bg-gray-50">
                <td className="sticky left-0 bg-white px-4 py-2.5 font-medium text-gray-800 border-r border-gray-200 hover:bg-gray-50">
                  {row.vendorName}
                </td>
                {days.map((d) => (
                  <td key={d} className="px-2 py-2.5 text-right text-gray-600">
                    {fmt(row.daily[d] || 0)}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right font-semibold text-gray-900 border-l border-gray-200">
                  {fmtRequired(row.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t-2 border-gray-200">
            <tr>
              <td className="sticky left-0 bg-gray-50 px-4 py-2.5 font-semibold text-gray-900 border-r border-gray-200">
                日計
              </td>
              {dayTotals.map((t, i) => (
                <td key={i} className="px-2 py-2.5 text-right font-semibold text-gray-900">
                  {fmt(t)}
                </td>
              ))}
              <td className="px-3 py-2.5 text-right font-bold text-green-700 border-l border-gray-200">
                {fmtRequired(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function MonthlySheet({ data, year }: { data: { months: number[]; rows: MonthlyRow[] } | null; year: number }) {
  if (!data) return null;
  const { months, rows } = data;

  const monthTotals = months.map((m) =>
    rows.reduce((sum, r) => sum + (r.monthly[m] || 0), 0)
  );
  const grandTotal = rows.reduce((sum, r) => sum + r.total, 0);

  if (rows.length === 0) {
    return (
      <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
        <p className="text-gray-400">この年の仕入データがありません</p>
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm text-gray-500 mb-3">{year}年 — 商品別月次仕入金額</p>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="text-sm w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="sticky left-0 bg-gray-50 text-left px-4 py-3 font-medium text-gray-700 min-w-[130px] border-r border-gray-200">
                商品名
              </th>
              <th className="px-2 py-3 text-center font-medium text-gray-500 text-xs">単位</th>
              {months.map((m) => (
                <th key={m} className="px-2 py-3 text-right font-medium text-gray-700 min-w-[80px] whitespace-nowrap">
                  {m}月
                </th>
              ))}
              <th className="px-3 py-3 text-right font-semibold text-gray-900 min-w-[100px] border-l border-gray-200">
                年間合計
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((row) => (
              <tr key={row.productId} className="hover:bg-gray-50">
                <td className="sticky left-0 bg-white px-4 py-2.5 font-medium text-gray-800 border-r border-gray-200 hover:bg-gray-50">
                  {row.productName}
                </td>
                <td className="px-2 py-2.5 text-center text-gray-400 text-xs">{row.unit}</td>
                {months.map((m) => (
                  <td key={m} className="px-2 py-2.5 text-right text-gray-600">
                    {fmt(row.monthly[m] || 0)}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-right font-semibold text-gray-900 border-l border-gray-200">
                  {fmtRequired(row.total)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 border-t-2 border-gray-200">
            <tr>
              <td className="sticky left-0 bg-gray-50 px-4 py-2.5 font-semibold text-gray-900 border-r border-gray-200" colSpan={2}>
                月計
              </td>
              {monthTotals.map((t, i) => (
                <td key={i} className="px-2 py-2.5 text-right font-semibold text-gray-900">
                  {fmt(t)}
                </td>
              ))}
              <td className="px-3 py-2.5 text-right font-bold text-green-700 border-l border-gray-200">
                {fmtRequired(grandTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
