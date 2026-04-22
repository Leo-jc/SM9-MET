'use client';

import { useState } from 'react';
import { Unlock, FileText, Download, Copy, CheckCircle2, FolderOpen, Key, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FileInput } from '@/components/common/FileInput';
import { FileResultViewer } from '@/components/common/FileResultViewer';
import { toast } from 'sonner';

interface DecryptionResult {
  id: number;
  ciphertext: string;
  plaintext: string;
  timestamp: number;
}

export default function DecryptPage() {
  const [inputMode, setInputMode] = useState<'text' | 'file'>('text');
  const [ciphertext, setCiphertext] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileName, setFileName] = useState('');
  const [privateKey, setPrivateKey] = useState('');
  const [privateKeyFileContent, setPrivateKeyFileContent] = useState('');
  const [privateKeyFileName, setPrivateKeyFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DecryptionResult[]>([]);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [executionTime, setExecutionTime] = useState<string>('');

  const handleCiphertextFileContent = (content: string, name: string) => {
    setFileContent(content);
    setFileName(name);
    if (content) {
      setCiphertext(content);
    }
  };

  const handlePrivateKeyFileContent = (content: string, name: string) => {
    setPrivateKeyFileContent(content);
    setPrivateKeyFileName(name);
    if (content) {
      setPrivateKey(content);
    }
  };

  const handleDecrypt = async () => {
    const ciphertextToDecrypt = inputMode === 'text' ? ciphertext : fileContent;
    const privateKeyToUse = privateKey || privateKeyFileContent;
    
    if (!ciphertextToDecrypt.trim()) {
      toast.error('请输入待解密的密文或上传密文文件');
      return;
    }
    
    if (!privateKeyToUse.trim()) {
      toast.error('请输入私钥或上传私钥文件');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/decrypt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ciphertext: ciphertextToDecrypt,
          privateKey: privateKeyToUse,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        const newResults = data.data.plaintexts.map((p: string, index: number) => ({
          id: Date.now() + index,
          ciphertext: ciphertextToDecrypt.split('\n')[index] || ciphertextToDecrypt,
          plaintext: p,
          timestamp: Date.now(),
        }));
        setResults(newResults);
        setExecutionTime(data.executionTime || '');
        toast.success(`成功解密${newResults.length}个密文`);
      } else {
        toast.error(data.message || '解密失败');
      }
    } catch (error) {
      console.error('Decryption error:', error);
      toast.error('解密失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (result: DecryptionResult) => {
    await navigator.clipboard.writeText(result.plaintext);
    setCopiedId(result.id);
    setTimeout(() => setCopiedId(null), 2000);
    toast.success('解密结果已复制到剪贴板');
  };

  const handleDownload = (result: DecryptionResult) => {
    const content = `===== 解密结果 =====\n解密时间: ${new Date(result.timestamp).toLocaleString()}\n\n===== 原密文 =====\n${result.ciphertext}\n\n===== 解密结果 =====\n${result.plaintext}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `decrypted_${result.id}_${result.timestamp}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('解密文件已下载');
  };

  const handleDownloadAll = () => {
    const allContent = results.map((r, index) => 
      `===== 解密结果 ${index + 1} =====\n原密文: ${r.ciphertext}\n解密结果: ${r.plaintext}`
    ).join('\n\n');
    
    const content = `===== 解密结果汇总 =====\n解密时间: ${new Date().toLocaleString()}\n解密数量: ${results.length}\n\n${allContent}`;
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `decryption_results_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('解密结果已全部下载');
  };

  const files = results.map((r, index) => ({
    name: `decrypted_${index + 1}.txt`,
    content: `原密文:\n${r.ciphertext}\n\n解密结果:\n${r.plaintext}`,
    type: 'text' as const,
  }));

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* 页面标题区 */}
      <div className="bg-white border-b border-[#e2e8f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#059669] flex items-center justify-center">
              <Unlock className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1e3a5f]">SM9解密</h1>
              <p className="text-sm text-[#64748b]">SM9 Decryption</p>
            </div>
          </div>
          <p className="text-[#475569] mt-4 max-w-3xl">
            输入待解密的密文和私钥，系统将为您解密并显示明文结果。支持单个或批量解密。
          </p>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左侧：输入表单 */}
          <div className="space-y-6">
            {/* 密文输入 */}
            <Card className="gov-card">
              <CardHeader>
                <CardTitle className="text-[#1e3a5f] text-base">待解密内容</CardTitle>
                <CardDescription>
                  输入要解密的密文文本或上传密文文件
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
                      placeholder="请输入待解密的密文..."
                      value={ciphertext}
                      onChange={(e) => setCiphertext(e.target.value)}
                      className="min-h-[120px] border-[#e2e8f0] focus:border-[#1e3a5f] resize-none font-mono text-sm"
                      disabled={loading}
                    />
                  </TabsContent>
                  
                  <TabsContent value="file" className="mt-4">
                    <FileInput
                      label=""
                      description=""
                      accept=".txt"
                      onFileContent={handleCiphertextFileContent}
                      placeholder="支持 .txt 格式"
                    />
                    {fileName && (
                      <div className="mt-3 p-3 bg-[#f8fafc] rounded-lg border border-[#e2e8f0]">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[#059669]">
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
              </CardContent>
            </Card>

            {/* 私钥输入 */}
            <Card className="gov-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-[#1e3a5f] text-base flex items-center gap-2">
                      <Key className="h-4 w-4" />
                      私钥
                    </CardTitle>
                    <CardDescription>
                      输入解密用的私钥
                    </CardDescription>
                  </div>
                  <Badge variant="destructive" className="text-xs">必填</Badge>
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
                  className="min-h-[100px] border-[#e2e8f0] focus:border-[#1e3a5f] resize-none font-mono text-sm"
                  disabled={loading || !!privateKeyFileContent}
                />
                
                <div className="text-center text-[#94a3b8] text-sm">或</div>
                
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
              </CardContent>
            </Card>

            {/* 解密按钮 */}
            <Button 
              onClick={handleDecrypt}
              disabled={loading || (!ciphertext.trim() && !fileContent.trim()) || (!privateKey.trim() && !privateKeyFileContent.trim())}
              className="w-full bg-[#059669] hover:bg-[#047857] text-white"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  解密中...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Unlock className="h-4 w-4" />
                  解密
                </span>
              )}
            </Button>
          </div>

          {/* 右侧：解密结果 */}
          <div className="space-y-6">
            {results.length > 0 && (
              <div className="mb-4 p-3 bg-[#059669]/10 rounded-lg border border-[#059669]/20">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Badge className="bg-[#059669] text-white px-3 py-1">
                      {results.length} 个结果
                    </Badge>
                    <span className="text-sm text-[#64748b]">解密结果</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-[#64748b]">运行时间：</span>
                    <span className="font-mono text-[#059669] font-medium">{executionTime}</span>
                  </div>
                </div>
              </div>
            )}
            
            {results.length > 0 ? (
              <>
                {/* 结果列表 */}
                <div className="space-y-4 max-h-[500px] overflow-y-auto">
                  {results.map((result, index) => (
                    <Card key={result.id} className="gov-card border-[#059669]/20 shadow-md hover:shadow-lg transition-shadow duration-300">
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Badge className="bg-[#059669] text-white px-3 py-1">
                              解密结果 #{index + 1}
                            </Badge>
                            <span className="text-sm text-[#64748b]">
                              {new Date(result.timestamp).toLocaleString()}
                            </span>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              variant="default" 
                              size="sm"
                              onClick={() => handleCopy(result)}
                              className="h-9 w-9 p-0 bg-[#10b981] hover:bg-[#059669] text-white"
                            >
                              {copiedId === result.id ? (
                                <CheckCircle2 className="h-4 w-4" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                            <Button 
                              variant="default" 
                              size="sm"
                              onClick={() => handleDownload(result)}
                              className="h-9 w-9 p-0 bg-[#059669] hover:bg-[#047857] text-white"
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <div className="text-base font-medium text-[#64748b] mb-2">原密文：</div>
                          <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-lg p-4 max-h-24 overflow-auto shadow-inner">
                            <pre className="whitespace-pre-wrap break-all text-sm font-mono text-[#1e3a5f]">{result.ciphertext}</pre>
                          </div>
                        </div>
                        <div className="border-t border-[#e2e8f0] pt-4">
                          <div className="text-base font-medium text-[#64748b] mb-2">解密结果：</div>
                          <div className="bg-[#f0fdf4] border border-[#10b981]/20 rounded-lg p-4 shadow-inner">
                            <pre className="whitespace-pre-wrap break-all text-sm text-[#166534]">{result.plaintext}</pre>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* 下载全部按钮 */}
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={handleDownloadAll}
                  className="w-full border-[#059669] text-[#059669] hover:bg-[#059669] hover:text-white"
                >
                  <Download className="h-4 w-4 mr-1" />
                  下载全部
                </Button>

                {/* 文件预览组件 */}
                <FileResultViewer
                  title="解密结果文件"
                  description="生成的解密结果文件列表"
                  files={files}
                  badge={`${files.length} 个文件`}
                />
              </>
            ) : (
              <Card className="gov-card h-96 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-[#f1f5f9] flex items-center justify-center mx-auto mb-4">
                    <Unlock className="h-8 w-8 text-[#94a3b8]" />
                  </div>
                  <p className="text-[#64748b]">解密结果为空</p>
                  <p className="text-sm text-[#94a3b8] mt-1">请输入密文和私钥并点击解密按钮</p>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
