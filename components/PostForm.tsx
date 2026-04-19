"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Post, PostFormData, Platform, PostStatus, PLATFORM_CONFIG, STATUS_CONFIG } from "@/lib/types";

const PLATFORMS: Platform[] = ["twitter", "instagram", "facebook", "linkedin", "tiktok"];

interface Props {
  post?: Post;
  onSubmit?: (data: PostFormData) => void;
}

export default function PostForm({ post }: Props) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toLocalDatetimeValue = (iso: string | null | undefined) => {
    if (!iso) return "";
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [form, setForm] = useState<PostFormData>({
    title: post?.title || "",
    content: post?.content || "",
    platforms: post?.platforms || [],
    status: post?.status || "draft",
    scheduledAt: toLocalDatetimeValue(post?.scheduledAt),
    hashtags: post?.hashtags || "",
    imageUrl: post?.imageUrl || "",
    note: post?.note || "",
  });

  const togglePlatform = (p: Platform) => {
    setForm((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(p)
        ? prev.platforms.filter((x) => x !== p)
        : [...prev.platforms, p],
    }));
  };

  const handleSubmit = async (e: React.FormEvent, status?: PostStatus) => {
    e.preventDefault();
    if (!form.title.trim()) { setError("タイトルを入力してください"); return; }
    if (!form.content.trim()) { setError("本文を入力してください"); return; }
    if (form.platforms.length === 0) { setError("プラットフォームを1つ以上選択してください"); return; }

    const submitData = { ...form, status: status || form.status };
    if (submitData.status === "scheduled" && !submitData.scheduledAt) {
      setError("予約投稿の場合は日時を設定してください");
      return;
    }

    setSaving(true);
    setError("");

    const url = post ? `/api/posts/${post.id}` : "/api/posts";
    const method = post ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submitData),
    });

    setSaving(false);
    if (res.ok) {
      router.push("/");
      router.refresh();
    } else {
      setError("保存に失敗しました");
    }
  };

  const minCharWarning = form.platforms.length > 0
    ? Math.min(...form.platforms.map((p) => PLATFORM_CONFIG[p].charLimit))
    : null;

  const isOverLimit = minCharWarning !== null && form.content.length > minCharWarning;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* Title */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          タイトル <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="投稿の管理タイトル（SNSには表示されません）"
          className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Platforms */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          投稿先プラットフォーム <span className="text-red-500">*</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {PLATFORMS.map((p) => {
            const selected = form.platforms.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePlatform(p)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                  selected
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                    : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                }`}
              >
                <span>{PLATFORM_CONFIG[p].icon}</span>
                {PLATFORM_CONFIG[p].label}
                {selected && <span className="text-xs">✓</span>}
              </button>
            );
          })}
        </div>
        {form.platforms.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {form.platforms.map((p) => (
              <span key={p} className="text-xs text-gray-500">
                {PLATFORM_CONFIG[p].label}: 最大{PLATFORM_CONFIG[p].charLimit.toLocaleString()}文字
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="block text-sm font-medium text-gray-700">
            本文 <span className="text-red-500">*</span>
          </label>
          <span className={`text-xs ${isOverLimit ? "text-red-500 font-medium" : "text-gray-400"}`}>
            {form.content.length}文字
            {minCharWarning && ` / 制限 ${minCharWarning.toLocaleString()}文字`}
          </span>
        </div>
        <textarea
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          rows={6}
          placeholder="投稿内容を入力..."
          className={`w-full border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y ${
            isOverLimit ? "border-red-400" : "border-gray-200"
          }`}
        />
        {isOverLimit && (
          <p className="text-xs text-red-500 mt-1">
            文字数が制限を超えています。選択したプラットフォームの制限内に収めてください。
          </p>
        )}
      </div>

      {/* Hashtags */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">ハッシュタグ</label>
        <input
          type="text"
          value={form.hashtags}
          onChange={(e) => setForm({ ...form, hashtags: e.target.value })}
          placeholder="#タグ1 #タグ2 #タグ3"
          className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Image URL */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">画像URL</label>
        <input
          type="url"
          value={form.imageUrl}
          onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
          placeholder="https://..."
          className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Status & Scheduled At */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">ステータス</label>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as PostStatus })}
            className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            {(Object.keys(STATUS_CONFIG) as PostStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
            ))}
          </select>
        </div>
        {form.status === "scheduled" && (
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">予約日時</label>
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Note */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">メモ（内部用）</label>
        <textarea
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          rows={2}
          placeholder="担当者へのメモや注意事項など..."
          className="w-full border border-gray-200 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={(e) => handleSubmit(e, "draft")}
          disabled={saving}
          className="px-5 py-2.5 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
        >
          下書き保存
        </button>
        {form.status === "scheduled" ? (
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {saving ? "保存中..." : "予約する"}
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => handleSubmit(e, "published")}
            disabled={saving}
            className="px-5 py-2.5 rounded-lg bg-green-600 text-white text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {saving ? "保存中..." : "公開済みとして保存"}
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
        >
          {saving ? "保存中..." : "保存"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="text-sm text-gray-500 hover:text-gray-700 ml-auto"
        >
          キャンセル
        </button>
      </div>
    </form>
  );
}
