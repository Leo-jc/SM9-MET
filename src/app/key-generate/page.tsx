'use client';

import { useState } from 'react';
import { Key, AlertCircle, CheckCircle2, Download, Copy, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';

interface KeyResult {
  privateKey: string;
  userId: string;
  timestamp: number;
}

export default function KeyGeneratePage() {
  const [userId, setUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [keyResult, setKeyResult] = useState<KeyResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!userId.trim()) {
      toast.error('请输入用户ID');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/keygen/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userId.trim() }),
      });

      const data = await response.json();
      
      if (data.success) {
        setKeyResult({
          privateKey: data.data.privateKey,
          userId: userId.trim(),
          timestamp: Date.now(),
        });
        toast.success('私钥生成成功');
      } else {
        toast.error(data.message || '私钥生成失败');
      }
    } catch (error) {
      console.error('Key generation error:', error);
      toast.error('私钥生成失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadKey = () => {
    if (!keyResult) return;
    
    const content = keyResult.privateKey;
    
    const fileName = `private_key_${keyResult.userId}_${keyResult.timestamp}.txt`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('私钥文件已下载');
  };

  const handleCopy = async () => {
    if (!keyResult) return;
    
    await navigator.clipboard.writeText(keyResult.privateKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('私钥已复制到剪贴板');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* 页面标题区 */}
      <div className="bg-white border-b border-[#e2e8f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#1e3a5f] flex items-center justify-center">
              <Key className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1e3a5f]">SM9密钥生成</h1>
              <p className="text-sm text-[#64748b]">SM9 Key Generation</p>
            </div>
          </div>
          <p className="text-[#475569] mt-4 max-w-3xl">
            输入用户ID，系统将为您生成SM9密钥。密钥用于解密数据，请妥善保管。
          </p>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左侧：输入表单 */}
          <div className="space-y-6">
            <Card className="gov-card">
              <CardHeader>
                <CardTitle className="text-[#1e3a5f] flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  生成密钥
                </CardTitle>
                <CardDescription>
                  请输入用户标识信息，系统将基于此生成唯一的密钥
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#1e3a5f]">
                    用户ID <span className="text-[#dc2626]">*</span>
                  </label>
                  <Input
                    placeholder="请输入用户ID，例如：user_001"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="border-[#e2e8f0] focus:border-[#1e3a5f] text-[#1e3a5f]"
                    disabled={loading}
                  />
                  <p className="text-xs text-[#94a3b8]">
                    用户ID将作为密钥生成的种子，确保不同用户拥有不同的私钥
                  </p>
                </div>

                <Button 
                  onClick={handleGenerate}
                  disabled={loading || !userId.trim()}
                  className="w-full bg-[#1e3a5f] hover:bg-[#2d5a8a] text-white"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      生成中...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      生成密钥
                    </span>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* 安全提示 */}
            <Alert className="border-[#fef3c7] bg-[#fefbeb]">
              <AlertCircle className="h-4 w-4 text-[#f59e0b]" />
              <AlertDescription className="text-[#92400e]">
                <strong>安全提示：</strong>私钥是解密数据的唯一凭证，请务必妥善保管，切勿泄露给他人。
                丢失私钥将导致无法解密相关数据。
              </AlertDescription>
            </Alert>

            {/* 接口说明 */}
            <Card className="gov-card">
              <CardHeader>
                <CardTitle className="text-base text-[#1e3a5f]">接口说明</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-[#3b82f6] border-[#3b82f6]">POST</Badge>
                    <code className="text-sm text-[#1e3a5f]">/api/keygen/generate</code>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-[#475569]">请求参数：</div>
                  <div className="code-block text-xs">
                    <pre>{JSON.stringify({ userId: "string" }, null, 2)}</pre>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-[#475569]">响应示例：</div>
                  <div className="code-block text-xs">
                    <pre>{JSON.stringify({
                      success: true,
                      message: "私钥生成成功",
                      data: {
                        privateKey: "PRV_xxx_private"
                      }
                    }, null, 2)}</pre>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：结果显示 */}
          <div className="space-y-6">
            {keyResult ? (
              <>
                {/* 密钥卡片 */}
                <Card className="gov-card border-[#7c3aed]/20 shadow-lg">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7c3aed] to-[#6d28d9] flex items-center justify-center shadow-md">
                          <Key className="h-5 w-5 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-xl font-semibold text-[#1e3a5f]">密钥</CardTitle>
                          <p className="text-sm text-[#64748b]">Private Key</p>
                        </div>
                      </div>
                      <Badge variant="destructive" className="bg-[#dc2626] hover:bg-[#b91c1c]">请勿泄露</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Alert className="mb-6 border-[#fef3c7] bg-[#fefbeb]">
                      <AlertCircle className="h-4 w-4 text-[#f59e0b]" />
                      <AlertDescription className="text-sm text-[#92400e]">
                        密钥是解密数据的唯一凭证，请务必妥善保管！
                      </AlertDescription>
                    </Alert>
                    <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-4 mb-6 shadow-inner">
                      <pre className="whitespace-pre-wrap break-all text-sm font-mono text-[#1e3a5f]">{keyResult.privateKey}</pre>
                    </div>
                    <div className="flex gap-3">
                      <Button 
                        variant="default" 
                        size="sm" 
                        className="flex-1 bg-[#7c3aed] hover:bg-[#6d28d9] text-white"
                        onClick={handleCopy}
                      >
                        {copied ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                        {copied ? '已复制' : '复制密钥'}
                      </Button>
                      <Button 
                        variant="default" 
                        size="sm" 
                        className="flex-1 bg-[#10b981] hover:bg-[#059669] text-white"
                        onClick={handleDownloadKey}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        下载密钥
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* 下载按钮 */}
                <Button 
                  className="w-full bg-[#10b981] hover:bg-[#059669] text-white"
                  onClick={handleDownloadKey}
                >
                  <Download className="h-4 w-4 mr-2" />
                  下载密钥文件
                </Button>
              </>
            ) : (
              <Card className="gov-card h-96 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#f1f5f9] to-[#e2e8f0] flex items-center justify-center mx-auto mb-6 shadow-inner">
                    <Key className="h-10 w-10 text-[#94a3b8]" />
                  </div>
                  <p className="text-lg text-[#64748b] mb-2">请在左侧输入用户ID并点击生成</p>
                  <p className="text-base text-[#94a3b8]">生成的密钥将显示在这里</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
