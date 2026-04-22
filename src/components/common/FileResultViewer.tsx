'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download, Eye, Copy, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';

interface ResultFile {
  name: string;
  content: string;
  type: 'text' | 'json' | 'key' | 'cipher';
}

interface FileResultViewerProps {
  title: string;
  description?: string;
  files: ResultFile[];
  onDownloadAll?: () => void;
  badge?: string;
}

export function FileResultViewer({ 
  title, 
  description, 
  files, 
  onDownloadAll,
  badge 
}: FileResultViewerProps) {
  const [selectedFile, setSelectedFile] = useState<ResultFile | null>(
    files.length > 0 ? files[0] : null
  );
  const [copied, setCopied] = useState(false);

  const handleDownload = (file: ResultFile) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAll = () => {
    if (onDownloadAll) {
      onDownloadAll();
    } else {
      files.forEach((file) => handleDownload(file));
    }
  };

  const handleCopy = async () => {
    if (selectedFile) {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (files.length === 0) {
    return (
      <Card className="gov-card">
        <CardHeader>
          <CardTitle className="text-[#1e3a5f] flex items-center gap-2">
            {title}
            {badge && <Badge variant="secondary">{badge}</Badge>}
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
        <CardContent>
          <div className="text-center py-12 text-[#64748b]">
            <p>暂无结果文件</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="gov-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-[#1e3a5f] flex items-center gap-2">
              {title}
              {badge && <Badge variant="secondary">{badge}</Badge>}
            </CardTitle>
            {description && <CardDescription>{description}</CardDescription>}
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleDownloadAll}
            className="border-[#1e3a5f] text-[#1e3a5f] hover:bg-[#1e3a5f] hover:text-white"
          >
            <Download className="h-4 w-4 mr-2" />
            下载全部
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="preview" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="preview" className="data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-white">
              <Eye className="h-4 w-4 mr-2" />
              预览
            </TabsTrigger>
            <TabsTrigger value="files" className="data-[state=active]:bg-[#1e3a5f] data-[state=active]:text-white">
              文件列表 ({files.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="preview" className="mt-4">
            {selectedFile ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#1e3a5f]">
                      {selectedFile.name}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      {selectedFile.type}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={handleCopy}>
                      {copied ? (
                        <Check className="h-4 w-4 mr-1 text-[#10b981]" />
                      ) : (
                        <Copy className="h-4 w-4 mr-1" />
                      )}
                      {copied ? '已复制' : '复制'}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDownload(selectedFile)}>
                      <Download className="h-4 w-4 mr-1" />
                      下载
                    </Button>
                  </div>
                </div>
                <div className="code-block max-h-96 overflow-auto">
                  <pre className="whitespace-pre-wrap break-all">{selectedFile.content}</pre>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-[#64748b]">请选择一个文件</div>
            )}
          </TabsContent>
          
          <TabsContent value="files" className="mt-4">
            <div className="space-y-2">
              {files.map((file, index) => (
                <div
                  key={index}
                  className={`
                    flex items-center justify-between p-3 rounded-lg cursor-pointer
                    transition-colors
                    ${selectedFile?.name === file.name 
                      ? 'bg-[#1e3a5f]/10 border border-[#1e3a5f]/20' 
                      : 'bg-[#f8fafc] hover:bg-[#f1f5f9]'}
                  `}
                  onClick={() => setSelectedFile(file)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`
                      w-8 h-8 rounded-lg flex items-center justify-center text-sm font-semibold
                      ${file.type === 'key' ? 'bg-[#7c3aed]/10 text-[#7c3aed]' : 
                        file.type === 'cipher' ? 'bg-[#0891b2]/10 text-[#0891b2]' :
                        'bg-[#1e3a5f]/10 text-[#1e3a5f]'}
                    `}>
                      {file.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#1e3a5f]">{file.name}</div>
                      <div className="text-xs text-[#64748b]">
                        {(file.content.length / 1024).toFixed(2)} KB
                      </div>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" onClick={(e) => {
                    e.stopPropagation();
                    handleDownload(file);
                  }}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
