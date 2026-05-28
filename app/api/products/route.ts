import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(products);
}

export async function POST(request: NextRequest) {
  const { name, unit } = await request.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "商品名は必須です" }, { status: 400 });
  }
  const product = await prisma.product.create({
    data: { name: name.trim(), unit: unit?.trim() || "個" },
  });
  return NextResponse.json(product, { status: 201 });
}
