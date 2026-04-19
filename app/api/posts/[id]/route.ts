import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...post, platforms: JSON.parse(post.platforms) });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { title, content, platforms, status, scheduledAt, hashtags, imageUrl, note } = body;

  const post = await prisma.post.update({
    where: { id },
    data: {
      title,
      content,
      platforms: JSON.stringify(platforms),
      status,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      publishedAt: status === "published" ? new Date() : undefined,
      hashtags: hashtags || "",
      imageUrl: imageUrl || "",
      note: note || "",
    },
  });

  return NextResponse.json({ ...post, platforms: JSON.parse(post.platforms) });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.post.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
