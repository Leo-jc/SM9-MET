'use client';

import { useCallback, useState } from 'react';
import { Upload, File, X } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface FileInputProps {
  label: string;
  description?: string;
  accept?: string;
  onFileContent: (content: string, fileName: string) => void;
  placeholder?: string;
}

export function FileInput({ 
  label, 
  description, 
  accept = '.txt,.json',
  onFileContent,
  placeholder 
}: FileInputProps) {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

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
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      processFile(file);
    }
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      onFileContent(content, file.name);
    };
    reader.readAsText(file);
  };

  const handleRemove = () => {
    setSelectedFile(null);
    onFileContent('', '');
  };

  return (
    <Card className="gov-card">
      <CardHeader>
        <CardTitle className="text-[#1e3a5f] text-base">{label}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>
        {selectedFile ? (
          <div className="flex items-center justify-between p-4 bg-[#f8fafc] rounded-lg border border-[#e2e8f0]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#1e3a5f]/10 flex items-center justify-center">
                <File className="h-5 w-5 text-[#1e3a5f]" />
              </div>
              <div>
                <div className="text-sm font-medium text-[#1e3a5f]">{selectedFile.name}</div>
                <div className="text-xs text-[#64748b]">
                  {(selectedFile.size / 1024).toFixed(2)} KB
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-[#10b981] border-[#10b981]">
                已上传
              </Badge>
              <Button variant="ghost" size="sm" onClick={handleRemove}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div
            className={`
              relative border-2 border-dashed rounded-lg p-8 text-center transition-colors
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
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Upload className="mx-auto h-10 w-10 text-[#64748b] mb-3" />
            <p className="text-sm text-[#475569] mb-1">
              <span className="text-[#1e3a5f] font-medium">点击上传</span> 或拖拽文件到这里
            </p>
            <p className="text-xs text-[#94a3b8]">
              {placeholder || `支持 ${accept} 格式`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
