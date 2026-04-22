import type { Metadata } from 'next';
import './globals.css';
import { Navigation } from '@/components/layout/Navigation';
import { Toaster } from '@/components/ui/sonner';

export const metadata: Metadata = {
  title: '基于SM9的多密文等值测试系统',
  description: '基于SM9国密算法的安全测试平台，支持密钥生成、加密、解密以及多密文等值测试',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.cn" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.gstatic.cn" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-[#f8fafc]" suppressHydrationWarning>
        <Navigation />
        <main>{children}</main>
        <Toaster />
      </body>
    </html>
  );
}
