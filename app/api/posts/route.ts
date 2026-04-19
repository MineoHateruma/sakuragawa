import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const platform = searchParams.get("platform");

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (platform) where.platforms = { contains: platform };

  const posts = await prisma.post.findMany({
    where,
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json(
    posts.map((p) => ({ ...p, platforms: JSON.parse(p.platforms) }))
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { title, content, platforms, status, scheduledAt, hashtags, imageUrl, note } = body;

  const post = await prisma.post.create({
    data: {
      title,
      content,
      platforms: JSON.stringify(platforms),
      status: status || "draft",
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      hashtags: hashtags || "",
      imageUrl: imageUrl || "",
      note: note || "",
    },
  });

  return NextResponse.json({ ...post, platforms: JSON.parse(post.platforms) }, { status: 201 });
}
