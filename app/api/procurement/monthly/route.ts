import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Returns monthly product totals for a given year
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const year = Number(searchParams.get("year") || new Date().getFullYear());

  const start = new Date(year, 0, 1);
  const end = new Date(year + 1, 0, 1);

  const items = await prisma.invoiceItem.findMany({
    where: { invoice: { invoiceDate: { gte: start, lt: end } } },
    include: { product: true, invoice: { select: { invoiceDate: true } } },
  });

  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  type Row = {
    productId: string;
    productName: string;
    unit: string;
    monthly: Record<number, number>;
    total: number;
  };

  const rows: Row[] = products.map((p) => ({
    productId: p.id,
    productName: p.name,
    unit: p.unit,
    monthly: Object.fromEntries(months.map((m) => [m, 0])),
    total: 0,
  }));

  for (const item of items) {
    const month = item.invoice.invoiceDate.getMonth() + 1;
    const row = rows.find((r) => r.productId === item.productId);
    if (row) {
      row.monthly[month] = (row.monthly[month] || 0) + item.amount;
      row.total += item.amount;
    }
  }

  // Filter out products with no data
  const activeRows = rows.filter((r) => r.total > 0);

  return NextResponse.json({ year, months, rows: activeRows });
}
