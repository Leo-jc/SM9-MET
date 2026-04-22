'use client';

import { Shield, Key, FileKey, ScanSearch, BadgeCheck, CheckCircle2, XCircle } from 'lucide-react';
import Link from 'next/link';



const features = [
  {
    title: '密钥生成',
    titleEn: 'Key Generation',
    desc: '基于用户ID生成SM9唯一公私钥对',
    href: '/key-generate',
    icon: Key,
    gradient: 'bg-gradient-to-br from-blue-500 to-blue-600',
    hoverBg: 'group-hover:bg-gradient-to-br group-hover:from-blue-600 group-hover:to-blue-700',
  },
  {
    title: '加密',
    titleEn: 'Encryption',
    desc: '支持批量加密生成多个密文副本',
    href: '/encrypt',
    icon: FileKey,
    gradient: 'bg-gradient-to-br from-cyan-500 to-cyan-600',
    hoverBg: 'group-hover:bg-gradient-to-br group-hover:from-cyan-600 group-hover:to-cyan-700',
  },
  {
    title: '解密',
    titleEn: 'Decryption',
    desc: '使用私钥快速解密单个或批量密文',
    href: '/decrypt',
    icon: BadgeCheck,
    gradient: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
    hoverBg: 'group-hover:bg-gradient-to-br group-hover:from-emerald-600 group-hover:to-emerald-700',
  },
  {
    title: '多密文等值测试',
    titleEn: 'Equality Testing',
    desc: '在不泄露明文下验证密文是否相等',
    href: '/test-equality',
    icon: ScanSearch,
    gradient: 'bg-gradient-to-br from-rose-500 to-rose-600',
    hoverBg: 'group-hover:bg-gradient-to-br group-hover:from-rose-600 group-hover:to-rose-700',
  },
];

export function HomeContent() {
  return (
    <div className="min-h-screen">
      {/* Hero 区域 */}
      <section className="relative overflow-hidden">
        {/* 背景装饰 */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#1e3a5f] via-[#152a45] to-[#0f172a]" />
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-10 w-72 h-72 bg-[#3b82f6] rounded-full filter blur-[128px]" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-[#0ea5e9] rounded-full filter blur-[128px]" />
        </div>
        
        {/* 装饰线条 */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-[#3b82f6] to-transparent" />
        
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm mb-6">
              <Shield className="h-4 w-4 text-[#3b82f6]" />
              <span className="text-sm text-white/90">SM9国密算法 · 安全可靠</span>
            </div>
            
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 tracking-tight">
              基于SM9的多密文等值测试系统
            </h1>
            
            <p className="max-w-3xl mx-auto text-lg sm:text-xl text-white/80 leading-relaxed">
              基于SM9国密算法的安全测试平台，支持密钥生成、加密、解密以及在不解密的前提下验证多个密文对应的明文是否相等。
            </p>
          </div>
        </div>
      </section>



      {/* 功能模块 */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-[#1e3a5f] mb-4">
            核心功能
          </h2>
          <p className="text-[#64748b] max-w-2xl mx-auto">
            提供完整的SM9密码学测试能力，支持多种加密场景下的密文等值验证
          </p>
        </div>
        
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Link
                key={feature.href}
                href={feature.href}
                className="group gov-card gov-card-hover p-0 overflow-hidden block"
              >
                {/* 彩色顶部装饰条 */}
                <div className={`h-1 ${feature.gradient} transition-all duration-300`} />
                
                <div className="p-6">
                  {/* 图标区域 */}
                  <div className="flex justify-center mb-6">
                    <div className={`w-16 h-16 rounded-2xl ${feature.gradient} flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110`}>
                      <Icon className="h-8 w-8 text-white" />
                    </div>
                  </div>
                  
                  {/* 文字内容 */}
                  <h3 className="text-2xl font-semibold text-[#1e3a5f] mb-2 group-hover:text-[#3b82f6] transition-colors text-center">
                    {feature.title}
                  </h3>
                  <p className="text-base text-[#64748b] mb-3 text-center">{feature.titleEn}</p>
                  <p className="text-base text-[#475569] leading-relaxed text-center">
                    {feature.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 技术说明 */}
      <section className="bg-[#f8fafc] border-t border-[#e2e8f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h3 className="text-2xl font-bold text-[#1e3a5f] mb-4">
                SM9国密算法 · 安全可靠
              </h3>
              <p className="text-[#475569] leading-relaxed mb-6">
                本系统基于国家密码管理局发布的SM9标识密码算法实现多密文等值测试。该算法允许测试方在不解密的情况下，验证两个或多个密文是否由相同的明文加密生成。
              </p>
              <ul className="space-y-3">
                {[
                  '数据安全：明文零泄露，解密与测试权限分离',
                  '高效验证：支持批量密文一次性比对',
                  '国密合规：基于SM9标识密码算法构造',
                ].map((item, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0 mt-0.5">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-sm text-[#475569]">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-xl p-6 border border-[#e2e8f0]">
                {/* 密文比较区域标题 */}
                <div className="text-sm font-medium text-[#1e3a5f] mb-4 text-center">
                  密文等值测试示意
                </div>
                {/* 密文比较区域 - 简化为横向排列 */}
                <div className="space-y-4">
                  {/* 第一组 - 相等 */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <div className="px-3 py-2 bg-[#f1f5f9] rounded-lg border border-[#e2e8f0]">
                        <div className="text-xs font-mono text-[#64748b]">密文 A</div>
                        <div className="text-xs font-mono text-[#1e3a5f]">ENC_7f3a...</div>
                      </div>
                      <div className="px-3 py-2 bg-[#f1f5f9] rounded-lg border border-[#e2e8f0]">
                        <div className="text-xs font-mono text-[#64748b]">密文 B</div>
                        <div className="text-xs font-mono text-[#1e3a5f]">ENC_7f3a...</div>
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#10b981] flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  
                  {/* 第二组 - 不相等 */}
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <div className="px-3 py-2 bg-[#f1f5f9] rounded-lg border border-[#e2e8f0]">
                        <div className="text-xs font-mono text-[#64748b]">密文 C</div>
                        <div className="text-xs font-mono text-[#1e3a5f]">ENC_9c4d...</div>
                      </div>
                      <div className="px-3 py-2 bg-[#f1f5f9] rounded-lg border border-[#e2e8f0]">
                        <div className="text-xs font-mono text-[#64748b]">密文 D</div>
                        <div className="text-xs font-mono text-[#1e3a5f]">ENC_1a2b...</div>
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-[#dc2626] flex items-center justify-center flex-shrink-0">
                      <XCircle className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 页脚 */}
      <footer className="bg-[#1e3a5f] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Shield className="h-6 w-6 text-[#3b82f6]" />
              <span className="font-semibold">基于SM9的多密文等值测试系统</span>
            </div>
            <p className="text-sm text-white/60">
              © 2026 基于SM9国密算法的安全测试平台
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
