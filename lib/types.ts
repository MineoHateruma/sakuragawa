export type Platform = "twitter" | "instagram" | "facebook" | "linkedin" | "tiktok";
export type PostStatus = "draft" | "scheduled" | "published" | "failed";

export interface Post {
  id: string;
  title: string;
  content: string;
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string | null;
  publishedAt: string | null;
  hashtags: string;
  imageUrl: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface PostFormData {
  title: string;
  content: string;
  platforms: Platform[];
  status: PostStatus;
  scheduledAt: string;
  hashtags: string;
  imageUrl: string;
  note: string;
}

export const PLATFORM_CONFIG: Record<Platform, { label: string; color: string; charLimit: number; icon: string }> = {
  twitter: { label: "X (Twitter)", color: "bg-black text-white", charLimit: 280, icon: "𝕏" },
  instagram: { label: "Instagram", color: "bg-gradient-to-r from-purple-500 to-pink-500 text-white", charLimit: 2200, icon: "📷" },
  facebook: { label: "Facebook", color: "bg-blue-600 text-white", charLimit: 63206, icon: "f" },
  linkedin: { label: "LinkedIn", color: "bg-blue-700 text-white", charLimit: 3000, icon: "in" },
  tiktok: { label: "TikTok", color: "bg-black text-white", charLimit: 2200, icon: "♪" },
};

export const STATUS_CONFIG: Record<PostStatus, { label: string; color: string }> = {
  draft: { label: "下書き", color: "bg-gray-100 text-gray-700" },
  scheduled: { label: "予約済み", color: "bg-blue-100 text-blue-700" },
  published: { label: "公開済み", color: "bg-green-100 text-green-700" },
  failed: { label: "失敗", color: "bg-red-100 text-red-700" },
};

// Procurement types
export interface Vendor {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceId: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface Invoice {
  id: string;
  vendorId: string;
  vendor: Vendor;
  invoiceDate: string;
  totalAmount: number;
  imageUrl: string;
  note: string;
  items: InvoiceItem[];
  createdAt: string;
  updatedAt: string;
}

export interface OcrResult {
  vendorName: string | null;
  invoiceDate: string | null;
  items: Array<{
    productName: string;
    quantity: number | null;
    unitPrice: number | null;
    amount: number | null;
  }>;
  totalAmount: number | null;
  note: string | null;
}
