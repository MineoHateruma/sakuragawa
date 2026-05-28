import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Returns daily procurement amounts per vendor for a given year/month
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get("year") || new Date().getFullYear());
  const month = Number(searchParams.get("month") || new Date().getMonth() + 1);

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const invoices = await prisma.invoice.findMany({
    where: { invoiceDate: { gte: start, lt: end } },
    include: { vendor: true },
    orderBy: { invoiceDate: "asc" },
  });

  // Group: { vendorId -> { vendorName, days: { "YYYY-MM-DD" -> amount } } }
  const vendors = await prisma.vendor.findMany({ orderBy: { name: "asc" } });

  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const d = i + 1;
    return `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  });

  type Row = { vendorId: string; vendorName: string; daily: Record<string, number>; total: number };
  const rows: Row[] = vendors.map((v) => ({
    vendorId: v.id,
    vendorName: v.name,
    daily: Object.fromEntries(days.map((d) => [d, 0])),
    total: 0,
  }));

  for (const inv of invoices) {
    const dateKey = inv.invoiceDate.toISOString().slice(0, 10);
    const row = rows.find((r) => r.vendorId === inv.vendorId);
    if (row) {
      row.daily[dateKey] = (row.daily[dateKey] || 0) + inv.totalAmount;
      row.total += inv.totalAmount;
    }
  }

  return NextResponse.json({ year, month, days, rows });
}
