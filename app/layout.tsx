import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "さくらがわ管理",
  description: "SNS投稿・仕入管理アプリ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className={`${geist.className} h-full`}>
      <body className="bg-gray-50 min-h-screen">
        <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-gray-900 shrink-0">
              <span className="text-2xl">🌸</span>
              さくらがわ
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link href="/" className="text-gray-600 hover:text-gray-900 transition-colors">
                SNS投稿
              </Link>
              <Link href="/procurement" className="text-gray-600 hover:text-gray-900 transition-colors">
                仕入管理
              </Link>
            </nav>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/posts/new"
                className="border border-indigo-300 text-indigo-700 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-indigo-50 transition-colors"
              >
                + 投稿
              </Link>
              <Link
                href="/procurement/new"
                className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
              >
                + 納品書
              </Link>
            </div>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
