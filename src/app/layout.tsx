import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "保育園見学チェックリスト",
  description: "保育園見学のチェックリスト・採点・比較アプリ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
