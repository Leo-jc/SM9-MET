'use client';

import { useState } from 'react';
import { Lock, FileText, Download, Copy, CheckCircle2, Trash2, FolderOpen, Key } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileInput } from '@/components/common/FileInput';
import { FileResultViewer } from '@/components/common/FileResultViewer';
import { toast } from 'sonner';

interface Ciphertext {
  id: number;
  content: string;
  timestamp: number;
}

export default function EncryptPage() {
  const [inputMode, setInputMode] = useState<'text' | 'file'>('text');
  const [message, setMessage] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [userId, setUserId] = useState('');
  const [cipherCount, setCipherCount] = useState(1);  // 本次生成的密文数量
  const [sParam, setSParam] = useState(1);           // 加密参数s
  const [privateKey, setPrivateKey] = useState('');   // 后端自动生成的私钥
  const [loading, setLoading] = useState(false);
  const [ciphertexts, setCiphertexts] = useState<Ciphertext[]>([]);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [executionTime, setExecutionTime] = useState<string>('');

  // 从私钥中提取Token（逗号后面的部分）
  const extractToken = (pk: string): string => {
    const commaIndex = pk.indexOf(',');
    return commaIndex >= 0 ? pk.slice(commaIndex + 1).trim() : pk.trim();
  };

  const handleFileContent = (content: string, name: string) => {
    setFileContent(content);
    setFileName(name);
    if (content) {
      setMessage(content);
    }
  };

  const handleEncrypt = async () => {
    const messageToEncrypt = inputMode === 'text' ? message : fileContent;
    
    if (!userId.trim()) {
      toast.error('请输入用户ID');
      return;
    }
    
    if (!messageToEncrypt.trim()) {
      toast.error('请输入待加密消息或上传文件');
      return;
    }

    if (cipherCount < 1 || cipherCount > 100) {
      toast.error('密文数量必须在1-100之间');
      return;
    }

    if (sParam < 1 || sParam > 100) {
      toast.error('加密参数s必须在1-100之间');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/encrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId.trim(),
          message: messageToEncrypt,
          count: cipherCount,
          s: sParam,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // 保存后端返回的令牌
        if (data.data?.privateKey) {
          setPrivateKey(data.data.privateKey);
        }
        
        const newCiphertexts = data.data.ciphertexts.map((c: string, index: number) => ({
          id: Date.now() + index,
          content: c,
          timestamp: Date.now(),
        }));
        setCiphertexts(newCiphertexts);
        setExecutionTime(data.executionTime || '');
        toast.success(`成功生成${newCiphertexts.length}个密文，令牌已自动生成`);
      } else {
        toast.error(data.message || '加密失败');
      }
    } catch (error) {
      console.error('Encryption error:', error);
      toast.error('加密失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (ciphertext: Ciphertext) => {
    await navigator.clipboard.writeText(ciphertext.content);
    setCopiedId(ciphertext.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('密文已复制到剪贴板');
  };

  const handleDownload = (ciphertext: Ciphertext) => {
    // 从私钥中提取Token
    const token = privateKey ? extractToken(privateKey) : '';
    
    // 将Token放在密文文件末尾
    let content = `===== 密文文件 =====\n用户ID: ${userId}\n生成时间: ${new Date(ciphertext.timestamp).toLocaleString()}\n密文序号: ${ciphertext.id}\n\n${ciphertext.content}`;
    
    if (token) {
      content += `\n\n===== 令牌 =====\n${privateKey}`;
    }
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ciphertext_${userId}_${ciphertext.id}_${ciphertext.timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('密文文件已下载');
  };

  const handleDownloadAll = () => {
    // 从私钥中提取Token
    const token = privateKey ? extractToken(privateKey) : '';
    
    const allContent = ciphertexts.map((c, index) => 
      `===== 密文 ${index + 1} =====\n${c.content}${token ? `\n\n===== 令牌 =====\n${privateKey}` : ''}`
    ).join('\n\n');
    
    let content = `===== 密文结果池 =====\n用户ID: ${userId}\n生成时间: ${new Date().toLocaleString()}\n密文数量: ${ciphertexts.length}\n加密参数s: ${sParam}\n\n${allContent}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ciphertext_pool_${userId}_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('密文池文件已下载');
  };

  const handleClear = () => {
    setCiphertexts([]);
    setPrivateKey('');
    toast.success('已清空密文结果池');
  };

  const files = ciphertexts.map((c, index) => ({
    name: `ciphertext_${index + 1}.txt`,
    content: c.content,
    type: 'cipher' as const,
  }));

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* 页面标题区 */}
      <div className="bg-white border-b border-[#e2e8f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#0891b2] flex items-center justify-center">
              <Lock className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1e3a5f]">SM9加密</h1>
              <p className="text-sm text-[#64748b]">SM9 Encryption</p>
            </div>
          </div>
          <p className="text-[#475569] mt-4 max-w-3xl">
            输入待加密消息或上传文件，系统将自动生成私钥并生成指定数量的SM9密文。
            私钥会自动附加在密文文件末尾，用于等值测试。
          </p>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左侧：输入表单 */}
          <div className="space-y-6">
            {/* 用户ID */}
            <Card className="gov-card">
              <CardHeader>
                <CardTitle className="text-[#1e3a5f] text-base">基本信息</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[#1e3a5f]">
                    用户ID <span className="text-[#dc2626]">*</span>
                  </label>
                  <Input
                    placeholder="请输入用户ID"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="border-[#e2e8f0] focus:border-[#1e3a5f]"
                    disabled={loading}
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[#1e3a5f]">
                      密文数量 <span className="text-[#dc2626]">*</span>
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      placeholder="1-100"
                      value={cipherCount}
                      onChange={(e) => setCipherCount(parseInt(e.target.value) || 1)}
                      className="border-[#e2e8f0] focus:border-[#1e3a5f]"
                      disabled={loading}
                    />
                    <p className="text-xs text-[#94a3b8]">
                      本次生成密文个数
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[#1e3a5f]">
                      加密参数 (s) <span className="text-[#dc2626]">*</span>
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      placeholder="1-100"
                      value={sParam}
                      onChange={(e) => setSParam(parseInt(e.target.value) || 1)}
                      className="border-[#e2e8f0] focus:border-[#1e3a5f]"
                      disabled={loading}
                    />
                    <p className="text-xs text-[#94a3b8]">
                      加密算法参数
                    </p>
                  </div>
                </div>
                
                {/* 令牌显示（仅在生成后显示） */}
                {privateKey && (
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-[#1e3a5f] flex items-center gap-2">
                      <Key className="h-4 w-4 text-[#10b981]" />
                      令牌（已自动生成）
                    </label>
                    <div className="p-3 bg-[#f0fdf4] rounded-lg border border-[#10b981]/20">
                      <code className="text-xs font-mono text-[#166534] break-all">
                        {privateKey.substring(0, 50)}...
                      </code>
                    </div>
                    <p className="text-xs text-[#10b981]">
                      令牌已自动生成，将附加在密文文件末尾
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 消息输入 */}
            <Card className="gov-card">
              <CardHeader>
                <CardTitle className="text-[#1e3a5f] text-base">待加密内容</CardTitle>
                <CardDescription>
                  输入要加密的文本消息或上传文件
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Tabs value={inputMode} onValueChange={(v) => setInputMode(v as 'text' | 'file')}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="text" className="data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-white">
                      <FileText className="h-4 w-4 mr-2" />
                      文本输入
                    </TabsTrigger>
                    <TabsTrigger value="file" className="data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-white">
                      <FolderOpen className="h-4 w-4 mr-2" />
                      文件上传
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="text" className="mt-4">
                    <Textarea
                      placeholder="请输入待加密的消息内容..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="min-h-[150px] border-[#e2e8f0] focus:border-[#1e3a5f] resize-none"
                      disabled={loading}
                    />
                  </TabsContent>
                  
                  <TabsContent value="file" className="mt-4">
                    <FileInput
                      label=""
                      description=""
                      accept=".txt,.json,.csv"
                      onFileContent={handleFileContent}
                      placeholder="支持 .txt, .json, .csv 格式"
                    />
                    {fileName && (
                      <div className="mt-3 p-3 bg-[#f8fafc] rounded-lg border border-[#e2e8f0]">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[#10b981]">
                            {fileName}
                          </Badge>
                          <span className="text-xs text-[#64748b]">
                            ({(fileContent.length / 1024).toFixed(2)} KB)
                          </span>
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>

                <Button 
                  onClick={handleEncrypt}
                  disabled={loading || !userId.trim() || (!message.trim() && !fileContent.trim())}
                  className="w-full bg-[#0891b2] hover:bg-[#0e7490] text-white"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      加密中...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Lock className="h-4 w-4" />
                      加密并生成 {cipherCount} 个密文
                    </span>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* 右侧：密文结果池 */}
          <div className="space-y-6">
            {ciphertexts.length > 0 && (
              <div className="mb-4 p-3 bg-[#10b981]/10 rounded-lg border border-[#10b981]/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Badge className="bg-[#10b981] text-white px-3 py-1">
                      {ciphertexts.length} 个密文
                    </Badge>
                    <span className="text-sm text-[#64748b]">密文结果池</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-[#64748b]">运行时间：</span>
                    <span className="font-mono text-[#10b981] font-medium">{executionTime}</span>
                  </div>
                </div>
              </div>
            )}

                {/* 密文列表 */}
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
              {ciphertexts.map((cipher, index) => (
                <Card key={cipher.id} className="gov-card border-[#0891b2]/10 shadow-md hover:shadow-lg transition-shadow duration-300">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-3">
                          <Badge className="bg-[#0891b2] text-white px-3 py-1">
                            密文 #{index + 1}
                          </Badge>
                          <span className="text-sm text-[#64748b]">
                            {new Date(cipher.timestamp).toLocaleString()}
                          </span>
                        </div>
                        <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-4 max-h-32 overflow-auto shadow-inner">
                          <pre className="whitespace-pre-wrap break-all text-sm font-mono text-[#1e3a5f]">{cipher.content}</pre>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Button 
                          variant="default" 
                          size="sm"
                          onClick={() => handleCopy(cipher)}
                          className="h-9 w-9 p-0 bg-[#10b981] hover:bg-[#059669] text-white"
                        >
                          {copiedId === cipher.id ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                        <Button 
                          variant="default" 
                          size="sm"
                          onClick={() => handleDownload(cipher)}
                          className="h-9 w-9 p-0 bg-[#0891b2] hover:bg-[#0e7490] text-white"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleDownloadAll}
                disabled={ciphertexts.length === 0}
                className="flex-1 border-[#0891b2] text-[#0891b2] hover:bg-[#0891b2] hover:text-white"
              >
                <Download className="h-4 w-4 mr-1" />
                全部下载
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleClear}
                disabled={ciphertexts.length === 0}
                className="flex-1 border-[#dc2626] text-[#dc2626] hover:bg-[#dc2626] hover:text-white"
              >
                <Trash2 className="h-4 w-4 mr-1" />
                清空
              </Button>
            </div>

            {/* 文件预览组件 */}
            <FileResultViewer
              title="密文结果池"
              description="生成的密文文件列表"
              files={files}
              badge={`${files.length} 个文件`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
