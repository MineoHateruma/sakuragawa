import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const vendorId = searchParams.get("vendorId");
  const year = searchParams.get("year");
  const month = searchParams.get("month");

  const where: Record<string, unknown> = {};
  if (vendorId) where.vendorId = vendorId;
  if (year && month) {
    const start = new Date(Number(year), Number(month) - 1, 1);
    const end = new Date(Number(year), Number(month), 1);
    where.invoiceDate = { gte: start, lt: end };
  }

  const invoices = await prisma.invoice.findMany({
    where,
    include: {
      vendor: true,
      items: { include: { product: true } },
    },
    orderBy: { invoiceDate: "desc" },
  });

  return NextResponse.json(invoices);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { vendorId, invoiceDate, items, imageUrl, note } = body;

  if (!vendorId || !invoiceDate || !items?.length) {
    return NextResponse.json({ error: "業者・日付・明細は必須です" }, { status: 400 });
  }

  const totalAmount = items.reduce(
    (sum: number, item: { quantity: number; unitPrice: number }) =>
      sum + item.quantity * item.unitPrice,
    0
  );

  const invoice = await prisma.invoice.create({
    data: {
      vendorId,
      invoiceDate: new Date(invoiceDate),
      totalAmount,
      imageUrl: imageUrl || "",
      note: note || "",
      items: {
        create: items.map((item: { productId: string; quantity: number; unitPrice: number }) => ({
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount: item.quantity * item.unitPrice,
        })),
      },
    },
    include: {
      vendor: true,
      items: { include: { product: true } },
    },
  });

  return NextResponse.json(invoice, { status: 201 });
}
