"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Post, Platform, PostStatus, PLATFORM_CONFIG, STATUS_CONFIG } from "@/lib/types";

const PLATFORMS: Platform[] = ["twitter", "instagram", "facebook", "linkedin", "tiktok"];
const STATUSES: PostStatus[] = ["draft", "scheduled", "published", "failed"];

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<PostStatus | "">("");
  const [filterPlatform, setFilterPlatform] = useState<Platform | "">("");

  const fetchPosts = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStatus) params.set("status", filterStatus);
    if (filterPlatform) params.set("platform", filterPlatform);
    const res = await fetch(`/api/posts?${params}`);
    const data = await res.json();
    setPosts(data);
    setLoading(false);
  };

  useEffect(() => { fetchPosts(); }, [filterStatus, filterPlatform]);

  const handleDelete = async (id: string) => {
    if (!confirm("この投稿を削除しますか？")) return;
    await fetch(`/api/posts/${id}`, { method: "DELETE" });
    fetchPosts();
  };

  const stats = {
    total: posts.length,
    draft: posts.filter((p) => p.status === "draft").length,
    scheduled: posts.filter((p) => p.status === "scheduled").length,
    published: posts.filter((p) => p.status === "published").length,
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "合計", value: stats.total, color: "text-gray-900" },
          { label: "下書き", value: stats.draft, color: "text-gray-600" },
          { label: "予約済み", value: stats.scheduled, color: "text-blue-600" },
          { label: "公開済み", value: stats.published, color: "text-green-600" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as PostStatus | "")}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">すべてのステータス</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
          ))}
        </select>
        <select
          value={filterPlatform}
          onChange={(e) => setFilterPlatform(e.target.value as Platform | "")}
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">すべてのプラットフォーム</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>{PLATFORM_CONFIG[p].label}</option>
          ))}
        </select>
        {(filterStatus || filterPlatform) && (
          <button
            onClick={() => { setFilterStatus(""); setFilterPlatform(""); }}
            className="text-sm text-indigo-600 hover:underline"
          >
            フィルターをクリア
          </button>
        )}
      </div>

      {/* Post List */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">読み込み中...</div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-gray-500 mb-4">投稿がありません</p>
          <Link href="/posts/new" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">
            最初の投稿を作成
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {posts.map((post) => (
            <div key={post.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${STATUS_CONFIG[post.status].color}`}>
                      {STATUS_CONFIG[post.status].label}
                    </span>
                    {post.platforms.map((p) => (
                      <span key={p} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">
                        {PLATFORM_CONFIG[p].icon} {PLATFORM_CONFIG[p].label}
                      </span>
                    ))}
                  </div>
                  <h3 className="font-medium text-gray-900 truncate">{post.title}</h3>
                  <p className="text-sm text-gray-500 mt-1 line-clamp-2">{post.content}</p>
                  {post.scheduledAt && post.status === "scheduled" && (
                    <p className="text-xs text-blue-600 mt-2">
                      📅 {new Date(post.scheduledAt).toLocaleString("ja-JP")} に予約
                    </p>
                  )}
                  {post.publishedAt && post.status === "published" && (
                    <p className="text-xs text-green-600 mt-2">
                      ✓ {new Date(post.publishedAt).toLocaleString("ja-JP")} に公開
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/posts/${post.id}/edit`}
                    className="text-sm text-gray-600 hover:text-indigo-600 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-indigo-300 transition-colors"
                  >
                    編集
                  </Link>
                  <button
                    onClick={() => handleDelete(post.id)}
                    className="text-sm text-red-500 hover:text-red-700 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-red-300 transition-colors"
                  >
                    削除
                  </button>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3">
                更新: {new Date(post.updatedAt).toLocaleString("ja-JP")}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
