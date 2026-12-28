import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "今年の目標、勝手に決めちゃうメーカー（仮）",
  description:
    "タグを選ぶだけ（選ばなくてもOK）で、AIがユーモアと実用性のある「今年の目標」を4案勝手に決めてくれるジェネレーター。シェア画像作成・X投稿にも対応。",
  openGraph: {
    title: "今年の目標、勝手に決めちゃうメーカー（仮）",
    description:
      "自分で考えるのが面倒な今年の目標を、直感的なタグ選択とランダム性で面白く生成！",
    images: [
      {
        url: "/api/og",
        width: 1200,
        height: 630,
        alt: "今年の目標、勝手に決めちゃうメーカー（仮）",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "今年の目標、勝手に決めちゃうメーカー（仮）",
    description:
      "自分で考えるのが面倒な今年の目標を、直感的なタグ選択とランダム性で面白く生成！",
    images: ["/api/og"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fffaf5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="min-h-screen bg-[#fffaf5] text-stone-900 antialiased selection:bg-orange-200 selection:text-orange-950">
        {children}
      </body>
    </html>
  );
}
