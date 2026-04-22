'use client';

import { useCallback, useState } from 'react';
import { Upload, File, X, Files } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export interface ParsedFile {
  fileName: string;
  cipherText: string;
  token?: string;
}

interface BatchFileInputProps {
  label: string;
  description?: string;
  accept?: string;
  onFilesParsed: (files: ParsedFile[]) => void;
  placeholder?: string;
}

// 从文件内容中解析Token（Token在===== 令牌 =====之后）
function parseTokenFromContent(content: string): string | undefined {
  const tokenMatch = content.match(/===== 令牌 =====\s*([\s\S]*?)$/);
  if (tokenMatch) {
    return tokenMatch[1].trim();
  }
  return undefined;
}

// 从文件内容中提取密文（Token之前的部分）
function extractCipherText(content: string): string {
  // 移除文件头部的元数据信息
  const lines = content.split('\n');
  const cipherLines: string[] = [];
  let inMetaSection = true;
  
  for (const line of lines) {
    if (inMetaSection) {
      // 跳过元数据部分
      if (line.startsWith('=====')) {
        inMetaSection = false;
      }
      continue;
    }
    cipherLines.push(line);
  }
  
  let cipherText = cipherLines.join('\n').trim();
  
  // 移除Token部分
  const tokenIndex = cipherText.indexOf('===== Token =====');
  if (tokenIndex !== -1) {
    cipherText = cipherText.substring(0, tokenIndex).trim();
  }
  
  return cipherText;
}

// 从文件内容中解析密文
function parseCipherTextFromContent(content: string): string {
  // 先移除元数据头部，保留JSON部分
  const lines = content.split('\n');
  let foundJson = false;
  const jsonLines: string[] = [];
  
  for (const line of lines) {
    if (line.trim().startsWith('{')) {
      foundJson = true;
    }
    if (foundJson && line.trim().endsWith('}')) {
      jsonLines.push(line);
      break;
    }
    if (foundJson) {
      jsonLines.push(line);
    }
  }
  
  let cipherText = jsonLines.join('\n').trim();
  
  // 移除Token部分
  const tokenIndex = cipherText.indexOf('===== 私钥(令牌) =====');
  if (tokenIndex !== -1) {
    cipherText = cipherText.substring(0, tokenIndex).trim();
  }
  
  return cipherText;
}

export function BatchFileInput({ 
  label, 
  description, 
  accept = '.txt',
  onFilesParsed,
  placeholder 
}: BatchFileInputProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files).filter(
        file => file.name.endsWith('.txt') || file.name.endsWith('.json')
      );
      if (files.length > 0) {
        processFiles(files);
      }
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      processFiles(files);
    }
  };

  const processFiles = async (files: File[]) => {
    setSelectedFiles(prev => [...prev, ...files]);
    
    const parsedFiles: ParsedFile[] = [];
    
    for (const file of files) {
      try {
        const content = await readFileAsText(file);
        const cipherText = parseCipherTextFromContent(content);
        const token = parseTokenFromContent(content);
        
        parsedFiles.push({
          fileName: file.name,
          cipherText: cipherText,
          token: token
        });
      } catch (error) {
        console.error(`Failed to parse file ${file.name}:`, error);
      }
    }
    
    onFilesParsed(parsedFiles);
  };

  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve(e.target?.result as string);
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  };

  const handleRemove = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    // 注意：由于我们使用累积方式，这里移除不会影响已解析的文件
    // 实际使用时应该在父组件中处理
  };

  const handleClearAll = () => {
    setSelectedFiles([]);
    onFilesParsed([]);
  };

  return (
    <Card className="gov-card">
      <CardHeader>
        <CardTitle className="text-[#1e3a5f] text-base">{label}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">
        {selectedFiles.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Badge className="bg-[#dc2626]">
                {selectedFiles.length} 个文件
              </Badge>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleClearAll}
                className="text-[#dc2626] hover:text-white hover:bg-[#dc2626]"
              >
                <X className="h-4 w-4 mr-1" />
                清空全部
              </Button>
            </div>
            <div className="max-h-40 overflow-y-auto space-y-2">
              {selectedFiles.map((file, index) => (
                <div 
                  key={`${file.name}-${index}`}
                  className="flex items-center justify-between p-3 bg-[#f8fafc] rounded-lg border border-[#e2e8f0]"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#1e3a5f]/10 flex items-center justify-center">
                      <File className="h-4 w-4 text-[#1e3a5f]" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#1e3a5f]">{file.name}</div>
                      <div className="text-xs text-[#64748b]">
                        {(file.size / 1024).toFixed(2)} KB
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => handleRemove(index)}
                    className="h-6 w-6 p-0"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#10b981]">
              已加载 {selectedFiles.length} 个文件，可继续添加更多
            </p>
          </div>
        ) : (
          <div
            className={`
              relative border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
              ${dragActive 
                ? 'border-[#1e3a5f] bg-[#1e3a5f]/5' 
                : 'border-[#e2e8f0] hover:border-[#1e3a5f]/50 hover:bg-[#f8fafc]'}
            `}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept={accept}
              onChange={handleFileChange}
              multiple
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Files className="mx-auto h-10 w-10 text-[#64748b] mb-3" />
            <p className="text-sm text-[#475569] mb-1">
              <span className="text-[#1e3a5f] font-medium">点击上传</span> 或拖拽文件到这里
            </p>
            <p className="text-xs text-[#94a3b8]">
              {placeholder || `支持多文件批量导入 (${accept})`}
            </p>
          </div>
        )}
        
        {selectedFiles.length > 0 && (
          <div
            className={`
              relative border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer
              ${dragActive 
                ? 'border-[#10b981] bg-[#10b981]/5' 
                : 'border-[#e2e8f0] hover:border-[#10b981]/50 hover:bg-[#f8fafc]'}
            `}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept={accept}
              onChange={handleFileChange}
              multiple
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="mx-auto h-6 w-6 text-[#64748b] mb-2" />
            <p className="text-xs text-[#64748b]">
              继续添加更多文件
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
