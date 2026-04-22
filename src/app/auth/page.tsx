'use client';

import { useState } from 'react';
import { BadgeCheck, Download, Copy, CheckCircle2, Key, Shield, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FileInput } from '@/components/common/FileInput';
import { toast } from 'sonner';

interface TokenInfo {
  token: string;
  timestamp: number;
}

export default function AuthPage() {
  const [privateKey, setPrivateKey] = useState('');
  const [privateKeyFileContent, setPrivateKeyFileContent] = useState('');
  const [privateKeyFileName, setPrivateKeyFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [tokenInfo, setTokenInfo] = useState<TokenInfo | null>(null);
  const [copied, setCopied] = useState(false);

  const handlePrivateKeyFileContent = (content: string, name: string) => {
    setPrivateKeyFileContent(content);
    setPrivateKeyFileName(name);
    if (content) {
      setPrivateKey(content);
    }
  };

  const handleGenerateToken = async () => {
    const keyToUse = privateKey || privateKeyFileContent;
    
    if (!keyToUse.trim()) {
      toast.error('请输入私钥或上传私钥文件');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          privateKey: keyToUse,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setTokenInfo({
          token: data.data.token,
          timestamp: Date.now(),
        });
        toast.success('Token生成成功');
      } else {
        toast.error(data.message || 'Token生成失败');
      }
    } catch (error) {
      console.error('Token generation error:', error);
      toast.error('Token生成失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (tokenInfo) {
      await navigator.clipboard.writeText(tokenInfo.token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Token已复制到剪贴板');
    }
  };

  const handleDownload = () => {
    if (!tokenInfo) return;
    
    const content = `===== 测试授权Token =====\n生成时间: ${new Date(tokenInfo.timestamp).toLocaleString()}\nToken有效期: 24小时\n\n${tokenInfo.token}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `token_${tokenInfo.timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Token文件已下载');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* 页面标题区 */}
      <div className="bg-white border-b border-[#e2e8f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#7c3aed] flex items-center justify-center">
              <BadgeCheck className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1e3a5f]">SM9测试授权</h1>
              <p className="text-sm text-[#64748b]">SM9 Authorization</p>
            </div>
          </div>
          <p className="text-[#475569] mt-4 max-w-3xl">
            输入私钥获取SM9测试Token，用于多密文等值测试功能。Token有效期为24小时。
          </p>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="space-y-6">
          {/* 私钥输入 */}
          <Card className="gov-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-[#1e3a5f] flex items-center gap-2">
                    <Key className="h-5 w-5" />
                    输入私钥
                  </CardTitle>
                  <CardDescription>
                    请提供用于生成测试Token的私钥
                  </CardDescription>
                </div>
                <Badge variant="destructive">必填</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="请输入私钥..."
                value={privateKey}
                onChange={(e) => {
                  setPrivateKey(e.target.value);
                  setPrivateKeyFileContent('');
                  setPrivateKeyFileName('');
                }}
                className="min-h-[120px] border-[#e2e8f0] focus:border-[#1e3a5f] resize-none font-mono text-sm"
                disabled={loading}
              />
              
              <div className="flex items-center gap-4">
                <div className="flex-1 border-t border-[#e2e8f0]" />
                <span className="text-sm text-[#94a3b8]">或</span>
                <div className="flex-1 border-t border-[#e2e8f0]" />
              </div>
              
              <FileInput
                label=""
                description=""
                accept=".txt"
                onFileContent={handlePrivateKeyFileContent}
                placeholder="上传私钥文件"
              />
              
              {privateKeyFileName && (
                <Alert className="border-[#10b981] bg-[#f0fdf4]">
                  <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
                  <AlertDescription className="text-[#166534] text-sm">
                    已加载私钥文件: {privateKeyFileName}
                  </AlertDescription>
                </Alert>
              )}

              <Button 
                onClick={handleGenerateToken}
                disabled={loading || (!privateKey.trim() && !privateKeyFileContent.trim())}
                className="w-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white"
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
                    <BadgeCheck className="h-4 w-4" />
                    生成Token
                  </span>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Token结果 */}
          {tokenInfo && (
            <Card className="gov-card border-[#7c3aed]/30">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-[#7c3aed]/10 flex items-center justify-center">
                      <Shield className="h-4 w-4 text-[#7c3aed]" />
                    </div>
                    <div>
                      <CardTitle className="text-[#1e3a5f] text-base">测试Token</CardTitle>
                      <p className="text-xs text-[#64748b]">Test Authorization Token</p>
                    </div>
                  </div>
                  <Badge className="bg-[#7c3aed]">有效</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Alert className="border-[#fef3c7] bg-[#fefbeb]">
                  <AlertCircle className="h-4 w-4 text-[#f59e0b]" />
                  <AlertDescription className="text-[#92400e] text-sm">
                    Token有效期为24小时，请妥善保管，切勿泄露给他人。
                  </AlertDescription>
                </Alert>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#64748b]">生成时间</span>
                    <span className="text-[#1e3a5f] font-medium">
                      {new Date(tokenInfo.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#64748b]">有效期至</span>
                    <span className="text-[#1e3a5f] font-medium">
                      {new Date(tokenInfo.timestamp + 24 * 60 * 60 * 1000).toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#1e3a5f]">Token值</label>
                  <div className="code-block">
                    <pre className="whitespace-pre-wrap break-all text-sm">{tokenInfo.token}</pre>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    className="flex-1 border-[#7c3aed] text-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                    onClick={handleCopy}
                  >
                    {copied ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        已复制
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-2" />
                        复制Token
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="outline" 
                    className="flex-1 border-[#7c3aed] text-[#7c3aed] hover:bg-[#7c3aed] hover:text-white"
                    onClick={handleDownload}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    下载Token
                  </Button>
                </div>

                <Button 
                  className="w-full bg-[#10b981] hover:bg-[#059669] text-white mt-4"
                  onClick={() => {
                    window.location.href = '/test-equality';
                  }}
                >
                  <Shield className="h-4 w-4 mr-2" />
                  使用Token进行多密文等值测试
                </Button>
              </CardContent>
            </Card>
          )}

          {/* 接口说明 */}
          <Card className="gov-card">
            <CardHeader>
              <CardTitle className="text-base text-[#1e3a5f]">接口说明</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[#7c3aed] border-[#7c3aed]">POST</Badge>
                  <code className="text-sm text-[#1e3a5f]">/api/auth/token</code>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-[#475569]">请求参数：</div>
                <div className="code-block text-xs">
                  <pre>{JSON.stringify({ privateKey: "string" }, null, 2)}</pre>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-sm font-medium text-[#475569]">响应示例：</div>
                <div className="code-block text-xs">
                  <pre>{JSON.stringify({
                    success: true,
                    message: "Token生成成功",
                    data: {
                      token: "TOKEN_xxx_timestamp"
                    }
                  }, null, 2)}</pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
