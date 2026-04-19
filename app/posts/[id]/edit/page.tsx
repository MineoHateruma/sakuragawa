import Link from "next/link";
import { notFound } from "next/navigation";
import PostForm from "@/components/PostForm";
import { prisma } from "@/lib/prisma";
import { Post } from "@/lib/types";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditPostPage({ params }: Props) {
  const { id } = await params;
  const raw = await prisma.post.findUnique({ where: { id } });
  if (!raw) notFound();

  const post: Post = {
    ...raw,
    platforms: JSON.parse(raw.platforms),
    scheduledAt: raw.scheduledAt?.toISOString() ?? null,
    publishedAt: raw.publishedAt?.toISOString() ?? null,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
    status: raw.status as Post["status"],
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">← ダッシュボード</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-900">投稿を編集</span>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h1 className="text-xl font-semibold text-gray-900 mb-6">投稿を編集</h1>
        <PostForm post={post} />
      </div>
    </div>
  );
}
