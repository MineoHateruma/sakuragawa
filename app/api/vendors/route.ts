import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const vendors = await prisma.vendor.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json(vendors);
}

export async function POST(request: NextRequest) {
  const { name } = await request.json();
  if (!name?.trim()) {
    return NextResponse.json({ error: "業者名は必須です" }, { status: 400 });
  }
  const vendor = await prisma.vendor.create({ data: { name: name.trim() } });
  return NextResponse.json(vendor, { status: 201 });
}
