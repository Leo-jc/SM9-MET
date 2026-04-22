'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Key, 
  Lock, 
  Unlock, 
  BadgeCheck, 
  FileSearch,
  Shield,
  Menu,
  X
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

const navItems = [
  { href: '/', label: '首页', icon: Shield },
  { href: '/key-generate', label: '密钥生成', icon: Key },
  { href: '/encrypt', label: '加密', icon: Lock },
  { href: '/decrypt', label: '解密', icon: Unlock },
  { href: '/test-equality', label: '等值测试', icon: FileSearch },
];

export function Navigation() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-[#152a45] shadow-lg">
      {/* 顶部装饰条 */}
      <div className="h-1 bg-gradient-to-r from-[#1e3a5f] via-[#3b82f6] to-[#1e3a5f]" />
      
      {/* 主导航栏 */}
      <div className="gradient-navy">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            {/* Logo 区域 */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 backdrop-blur-sm">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div className="hidden lg:block">
                <h1 className="text-base font-semibold text-white tracking-tight">
                  基于SM9的多密文等值测试系统
                </h1>
              </div>
              <div className="sm:hidden">
                <h1 className="text-base font-semibold text-white">SM9等值测试</h1>
              </div>
            </div>

            {/* 桌面端导航 */}
            <nav className="hidden lg:flex items-center gap-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`
                      nav-item flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium
                      transition-all duration-200
                      ${isActive 
                        ? 'bg-white/20 text-white' 
                        : 'text-white/80 hover:bg-white/10 hover:text-white'}
                    `}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* 移动端菜单按钮 */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden text-white hover:bg-white/20"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </Button>
          </div>
        </div>

        {/* 移动端导航菜单 */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#152a45]">
            <nav className="px-4 py-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`
                      flex items-center gap-2 px-3 py-2.5 rounded-md text-sm font-medium
                      transition-all duration-200
                      ${isActive 
                        ? 'bg-white/20 text-white' 
                        : 'text-white/80 hover:bg-white/10 hover:text-white'}
                    `}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
