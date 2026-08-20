import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "上海地铁票价查询",
  description: "选择线路和车站，对比现行票价与两套听证方案。",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
