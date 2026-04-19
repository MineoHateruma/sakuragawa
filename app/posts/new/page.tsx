import Link from "next/link";
import PostForm from "@/components/PostForm";

export default function NewPostPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">← ダッシュボード</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-900">新しい投稿</span>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h1 className="text-xl font-semibold text-gray-900 mb-6">新しい投稿を作成</h1>
        <PostForm />
      </div>
    </div>
  );
}
