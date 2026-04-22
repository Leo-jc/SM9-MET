'use client';

import { useState, useRef } from 'react';
import { FileSearch, Plus, Trash2, Upload, CheckCircle2, XCircle, AlertCircle, FileText, Files } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BatchFileInput, ParsedFile } from '@/components/common/BatchFileInput';
import { toast } from 'sonner';

interface CiphertextItem {
  id: number;
  content: string;
  source: 'text' | 'file';
  fileName?: string;
}

interface TestResult {
  isEqual: boolean;
  message: string;
  timestamp: number;
  executionTime?: string;
  error?: boolean;
}

export default function TestEqualityPage() {
  const [ciphertextInputMode, setCiphertextInputMode] = useState<'text' | 'file'>('text');
  const [ciphertextText, setCiphertextText] = useState('');
  const [ciphertexts, setCiphertexts] = useState<CiphertextItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const [extractedToken, setExtractedToken] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCiphertextFileContent = (content: string, name: string) => {
    // 解析文件内容，每行作为一个密文
    const lines = content.split('\n').filter(line => line.trim());
    const newItems: CiphertextItem[] = lines.map((line, index) => ({
      id: Date.now() + index,
      content: line.trim(),
      source: 'file' as const,
      fileName: name,
    }));
    
    if (newItems.length > 0) {
      setCiphertexts(prev => [...prev, ...newItems]);
      toast.success(`已从文件添加 ${newItems.length} 个密文`);
    }
  };

  // 处理批量导入的密文文件
  const handleBatchFilesParsed = (files: ParsedFile[]) => {
    if (files.length === 0) return;
    
    let tokenFound: string | undefined;
    const newItems: CiphertextItem[] = [];
    
    files.forEach((file, index) => {
      if (file.cipherText) {
        let content = file.cipherText;
        
        // 如果文件包含Token，将其合并到密文JSON中
        if (file.token) {
          try {
            const cipherJson = JSON.parse(file.cipherText);
            cipherJson.token = file.token;
            content = JSON.stringify(cipherJson);
            tokenFound = file.token;
          } catch (e) {
            console.error('Failed to parse ciphertext JSON:', e);
          }
        }
        
        newItems.push({
          id: Date.now() + index,
          content: content,
          source: 'file' as const,
          fileName: file.fileName,
        });
      }
    });
    
    if (newItems.length > 0) {
      setCiphertexts(prev => [...prev, ...newItems]);
      toast.success(`已从 ${files.length} 个文件添加 ${newItems.length} 个密文`);
    }
    
    // 如果找到Token，记录下来用于显示
    if (tokenFound) {
      setExtractedToken(tokenFound);
      toast.success('已从密文文件中提取并添加Token到密文');
    }
  };

  const handleAddCiphertext = () => {
    if (ciphertextInputMode === 'text' && ciphertextText.trim()) {
      setCiphertexts(prev => [
        ...prev,
        {
          id: Date.now(),
          content: ciphertextText.trim(),
          source: 'text',
        },
      ]);
      setCiphertextText('');
    }
  };

  const handleRemoveCiphertext = (id: number) => {
    setCiphertexts(prev => prev.filter(item => item.id !== id));
  };

  const handleClearAll = () => {
    setCiphertexts([]);
    setResult(null);
    toast.success('已清空所有密文');
  };

  const handleTest = async () => {
    if (ciphertexts.length < 2) {
      toast.error('至少需要2个密文进行等值测试');
      return;
    }

    setLoading(true);
    setResult(null);
    
    try {
      const response = await fetch('/api/test/equality', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ciphertexts: ciphertexts.map(c => c.content),
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setResult({
          isEqual: data.data.isEqual,
          message: data.message,
          timestamp: Date.now(),
          executionTime: data.executionTime,
        });
        if (data.data.isEqual) {
          toast.success('等值测试通过');
        } else {
          toast.info('等值测试结果：密文不完全相等');
        }
      } else {
        setResult({
          isEqual: false,
          message: data.message || '等值测试失败',
          timestamp: Date.now(),
          error: true,
        });
        toast.error(data.message || '等值测试失败');
      }
    } catch (error) {
      console.error('Equality test error:', error);
      const errorMessage = error instanceof Error ? error.message : '网络错误，请稍后重试';
      setResult({
        isEqual: false,
        message: errorMessage,
        timestamp: Date.now(),
        error: true,
      });
      toast.error('等值测试失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      {/* 页面标题区 */}
      <div className="bg-white border-b border-[#e2e8f0]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-[#dc2626] flex items-center justify-center">
              <FileSearch className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#1e3a5f]">SM9多密文等值测试</h1>
              <p className="text-sm text-[#64748b]">SM9 Multi-Ciphertext Equality Testing</p>
            </div>
          </div>
          <p className="text-[#475569] mt-4 max-w-3xl">
            在不泄露明文内容的前提下，验证多个SM9密文是否由相同的明文加密生成。
            密文文件中已附带Token信息。
          </p>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左侧：输入区域 */}
          <div className="space-y-6">
            {/* 密文输入 */}
            <Card className="gov-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-[#1e3a5f]">待测试密文</CardTitle>
                    <CardDescription>
                      添加至少2个密文进行等值测试
                    </CardDescription>
                  </div>
                  <Badge className="bg-[#dc2626]">
                    {ciphertexts.length} 个
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Tabs value={ciphertextInputMode} onValueChange={(v) => setCiphertextInputMode(v as 'text' | 'file')}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="text" className="data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-white">
                      <Plus className="h-4 w-4 mr-2" />
                      手动添加
                    </TabsTrigger>
                    <TabsTrigger value="file" className="data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-white">
                      <Upload className="h-4 w-4 mr-2" />
                      文件导入
                    </TabsTrigger>
                  </TabsList>
                  
                  <TabsContent value="text" className="mt-4">
                    <div className="space-y-3">
                      <Textarea
                        placeholder="请输入密文内容..."
                        value={ciphertextText}
                        onChange={(e) => setCiphertextText(e.target.value)}
                        className="min-h-[80px] border-[#e2e8f0] focus:border-[#1e3a5f] resize-none font-mono text-sm"
                        disabled={loading}
                      />
                      <Button 
                        variant="outline"
                        className="w-full border-[#dc2626] text-[#dc2626] hover:bg-[#dc2626] hover:text-white"
                        onClick={handleAddCiphertext}
                        disabled={!ciphertextText.trim()}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        添加密文
                      </Button>
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="file" className="mt-4">
                    <BatchFileInput
                      label=""
                      description=""
                      accept=".txt"
                      onFilesParsed={handleBatchFilesParsed}
                      placeholder="支持批量导入多个密文文件，自动提取Token"
                    />
                  </TabsContent>
                </Tabs>

                {/* 密文列表 */}
                {ciphertexts.length > 0 && (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {ciphertexts.map((item, index) => (
                      <div
                        key={item.id}
                        className="flex items-start gap-2 p-3 bg-[#f8fafc] rounded-lg border border-[#e2e8f0]"
                      >
                        <Badge variant="outline" className="flex-shrink-0 mt-0.5">
                          #{index + 1}
                        </Badge>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs text-[#64748b] mb-1 truncate">
                            {item.source === 'file' ? `文件: ${item.fileName}` : '手动输入'}
                          </div>
                          <div className="text-xs font-mono text-[#1e3a5f] truncate">
                            {item.content}
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          className="h-6 w-6 p-0 text-[#dc2626] hover:text-white hover:bg-[#dc2626]"
                          onClick={() => handleRemoveCiphertext(item.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {ciphertexts.length > 0 && (
                  <Button 
                    variant="outline"
                    size="sm"
                    className="w-full border-[#dc2626] text-[#dc2626] hover:bg-[#dc2626] hover:text-white"
                    onClick={handleClearAll}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    清空全部
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* 测试按钮 */}
            <Button 
              onClick={handleTest}
              disabled={loading || ciphertexts.length < 2}
              className="w-full bg-[#dc2626] hover:bg-[#b91c1c] text-white"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  测试中...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <FileSearch className="h-4 w-4" />
                  开始多密文等值测试
                </span>
              )}
            </Button>

            {/* 提示信息 */}
            <Alert className="border-[#3b82f6] bg-[#eff6ff]">
              <AlertCircle className="h-4 w-4 text-[#3b82f6]" />
              <AlertDescription className="text-[#1e40af] text-sm">
                <strong>测试说明：</strong>多密文等值测试允许在不泄露明文内容的情况下，
                验证多个密文是否由相同的明文加密生成。测试过程完全隐私保护。
              </AlertDescription>
            </Alert>

            {/* Token自动提取提示 */}
            {extractedToken && (
              <Alert className="border-[#10b981] bg-[#f0fdf4]">
                <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
                <AlertDescription className="text-[#166534] text-sm">
                  <strong>Token已自动提取：</strong>已从导入的密文文件中提取Token，将用于等值测试验证。
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* 右侧：结果显示 */}
          <div className="space-y-6">
            {/* 测试结果 */}
            {result ? (
              <Card className={`gov-card border-2 shadow-lg transition-all duration-300 hover:shadow-xl ${
                result.error 
                  ? 'border-[#dc2626]' 
                  : result.isEqual 
                    ? 'border-[#10b981]' 
                    : 'border-[#f59e0b]'
              }`}>
                <CardHeader>
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center shadow-md ${
                      result.error 
                        ? 'bg-[#dc2626]/10' 
                        : result.isEqual 
                          ? 'bg-[#10b981]/10' 
                          : 'bg-[#f59e0b]/10'
                    }`}>
                      {result.error ? (
                        <AlertCircle className="h-8 w-8 text-[#dc2626]" />
                      ) : result.isEqual ? (
                        <CheckCircle2 className="h-8 w-8 text-[#10b981]" />
                      ) : (
                        <XCircle className="h-8 w-8 text-[#f59e0b]" />
                      )}
                    </div>
                    <div>
                      <CardTitle className="text-2xl font-bold text-[#1e3a5f]">
                        {result.error ? '测试错误' : '测试结果'}
                      </CardTitle>
                      <div className="flex items-center gap-3 mt-2">
                        <p className="text-sm text-[#64748b]">
                          {new Date(result.timestamp).toLocaleString()}
                        </p>
                        {result.executionTime && (
                          <>
                            <span className="text-sm text-[#94a3b8]">|</span>
                            <p className="text-sm font-mono text-[#10b981] font-medium">
                              运行时间：{result.executionTime}
                            </p>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className={`p-6 rounded-xl shadow-inner ${
                    result.error 
                      ? 'bg-[#fef2f2] border border-[#dc2626]/20' 
                      : result.isEqual 
                        ? 'bg-[#f0fdf4] border border-[#10b981]/20' 
                        : 'bg-[#fffbeb] border border-[#f59e0b]/20'
                  }`}>
                    <div className={`text-2xl font-bold mb-3 ${
                      result.error 
                        ? 'text-[#dc2626]' 
                        : result.isEqual 
                          ? 'text-[#10b981]' 
                          : 'text-[#f59e0b]'
                    }`}>
                      {result.error 
                        ? '✗ 测试错误' 
                        : result.isEqual 
                          ? '✓ 明文相等' 
                          : '✗ 明文不相等'
                      }
                    </div>
                    <p className={`text-base ${
                      result.error 
                        ? 'text-[#991b1b]' 
                        : result.isEqual 
                          ? 'text-[#166534]' 
                          : 'text-[#92400e]'
                    }`}>
                      {result.message}
                    </p>
                  </div>

                  {result.error ? (
                    <Alert className="border-[#dc2626] bg-[#fef2f2] shadow-sm">
                      <AlertCircle className="h-4 w-4 text-[#dc2626]" />
                      <AlertDescription className="text-[#991b1b] text-sm">
                        测试过程中遇到错误，请检查密文格式和Token是否正确。
                      </AlertDescription>
                    </Alert>
                  ) : result.isEqual ? (
                    <Alert className="border-[#10b981] bg-[#f0fdf4] shadow-sm">
                      <CheckCircle2 className="h-4 w-4 text-[#10b981]" />
                      <AlertDescription className="text-[#166534] text-sm">
                        所有 {ciphertexts.length} 个密文对应的明文内容相同。
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <Alert className="border-[#f59e0b] bg-[#fffbeb] shadow-sm">
                      <XCircle className="h-4 w-4 text-[#f59e0b]" />
                      <AlertDescription className="text-[#92400e] text-sm">
                        在 {ciphertexts.length} 个密文中，存在不相等的明文。
                      </AlertDescription>
                    </Alert>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="gov-card h-96 flex items-center justify-center shadow-md">
                <div className="text-center">
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#f1f5f9] to-[#e2e8f0] flex items-center justify-center mx-auto mb-6 shadow-inner">
                    <FileSearch className="h-10 w-10 text-[#94a3b8]" />
                  </div>
                  <p className="text-lg text-[#64748b] mb-2">测试结果将显示在这里</p>
                  <p className="text-base text-[#94a3b8]">
                    请添加密文后点击测试按钮
                  </p>
                </div>
              </Card>
            )}

            {/* 密文预览 */}
            {ciphertexts.length > 0 && (
              <Card className="gov-card shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl font-semibold text-[#1e3a5f] flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        密文预览
                      </CardTitle>
                      <CardDescription>
                        待测试的密文内容
                      </CardDescription>
                    </div>
                    <Badge className="bg-[#dc2626] text-white">
                      {ciphertexts.length} 个
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-80 overflow-y-auto">
                    {ciphertexts.map((item, index) => (
                      <div
                        key={item.id}
                        className="p-4 bg-[#f8fafc] rounded-lg border border-[#e2e8f0] shadow-sm"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <Badge className="bg-[#dc2626] text-white px-3 py-1">
                            密文 #{index + 1}
                          </Badge>
                          <span className="text-sm text-[#64748b]">
                            {item.source === 'file' ? `文件: ${item.fileName}` : '手动输入'}
                          </span>
                        </div>
                        <div className="bg-white border border-[#e2e8f0] rounded-lg p-4 max-h-24 overflow-auto shadow-inner">
                          <pre className="whitespace-pre-wrap break-all text-sm font-mono text-[#1e3a5f]">{item.content}</pre>
                        </div>
                      </div>
                    ))}
                  </div>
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
                    <Badge variant="outline" className="text-[#dc2626] border-[#dc2626]">POST</Badge>
                    <code className="text-sm text-[#1e3a5f]">/api/test/equality</code>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-[#475569]">请求参数：</div>
                  <div className="code-block text-xs">
                    <pre>{JSON.stringify({
                      ciphertexts: ["string", "string"]
                    }, null, 2)}</pre>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium text-[#475569]">响应示例：</div>
                  <div className="code-block text-xs">
                    <pre>{JSON.stringify({
                      success: true,
                      message: "密文等值测试通过",
                      data: { isEqual: true }
                    }, null, 2)}</pre>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
