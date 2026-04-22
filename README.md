# SM9多密文等值测试系统

基于SM9国密算法的安全测试平台，支持多密文等值验证功能。

## 项目概览

本系统用于测试SM9标识加密算法在多密文等值验证场景下的应用。前端采用Next.js构建，后端基于Spring Boot实现SM9算法核心逻辑。

## 技术栈

### 前端
- **框架**: Next.js 16 (App Router)
- **核心**: React 19
- **语言**: TypeScript 5
- **UI组件**: shadcn/ui (基于 Radix UI)
- **样式**: Tailwind CSS 4

### 后端
- **框架**: Spring Boot 3.2
- **语言**: Java 17
- **密码学库**: JPBC (Java Pairing-Based Cryptography)
- **端口**: 5001

## 快速开始

### 前端

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start
```

前端访问地址: http://localhost:5000

### 后端

```bash
cd sm9-backend

# 构建项目
mvn clean package -DskipTests

# 启动后端服务
java -jar target/sm9-ibe-backend-1.0.0.jar

# 或使用启动脚本
./start.sh      # Linux/macOS
start.bat       # Windows
```

后端访问地址: http://localhost:5001

### 一键启动

```bash
# Windows
start-all.bat

# PowerShell
./start_all.ps1
```

## 项目结构

```
├── src/                          # Next.js 前端源码
│   ├── app/                      # 页面和 API 路由
│   │   ├── api/                 # API 路由（代理到后端）
│   │   │   ├── keygen/generate/  # 私钥生成 API
│   │   │   ├── encrypt/          # 加密 API
│   │   │   ├── decrypt/          # 解密 API
│   │   │   ├── auth/token/       # 测试授权 API
│   │   │   └── test/equality/    # 等值测试 API
│   │   ├── page.tsx             # 首页
│   │   ├── key-generate/        # 私钥生成页面
│   │   ├── encrypt/             # 加密页面
│   │   ├── decrypt/             # 解密页面
│   │   ├── auth/                # 测试授权页面
│   │   └── test-equality/       # 多密文等值测试页面
│   ├── components/              # React 组件
│   │   ├── layout/              # 布局组件
│   │   ├── common/              # 通用业务组件
│   │   └── ui/                  # shadcn/ui 基础组件
│   └── lib/                     # 工具函数
│
├── sm9-backend/                  # Java Spring Boot 后端
│   ├── src/main/java/com/sm9/ibe/
│   │   ├── controller/          # REST API 控制器
│   │   ├── service/             # SM9 算法核心服务
│   │   └── Sm9IbeApplication.java
│   ├── src/main/resources/
│   │   ├── application.yml      # 应用配置
│   │   └── f.properties         # JPBC 配对参数
│   └── pom.xml                  # Maven 依赖配置
│
└── assets/                       # 资源文件
    └── Solution.java            # 原始 Java SM9 实现参考
```

## 功能模块

| 模块 | 路径 | 说明 |
|------|------|------|
| 首页 | `/` | 系统介绍和功能入口 |
| 私钥生成 | `/key-generate` | 输入用户ID生成SM9公私钥对 |
| 加密 | `/encrypt` | 输入消息和用户ID生成指定数量密文 |
| 解密 | `/decrypt` | 使用私钥解密密文 |
| 测试授权 | `/auth` | 获取等值测试Token |
| 多密文等值测试 | `/test-equality` | 验证多个密文对应的明文是否相等 |

## API 接口

### 后端 API (端口 5001)

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 初始化 | POST | `/api/sm9/setup` | 初始化 SM9 系统参数 |
| 密钥生成 | POST | `/api/sm9/keygen` | 生成用户私钥 |
| 加密 | POST | `/api/sm9/encrypt` | 加密消息 |
| 解密 | POST | `/api/sm9/decrypt` | 解密密文 |
| 等值测试 | POST | `/api/sm9/test` | 测试多个密文是否等值 |
| 状态检查 | GET | `/api/sm9/status` | 服务状态 |

### 前端 API 路由 (端口 5000)

前端 API 路由代理到后端服务，响应格式统一为：

```typescript
{
  success: boolean,
  message: string,
  data?: any,
  executionTime?: string
}
```

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| SM9_SERVICE_URL | 后端服务地址 | http://localhost:5001 |

## 重要提示

1. **配对参数文件**：`sm9-backend/src/main/resources/f.properties` 是JPBC必需的配对参数文件
2. **端口要求**：
   - 前端：5000
   - 后端：5001
3. **消息格式**：支持字母和整数输入
4. **等值测试**：需要先使用相同消息加密生成多个密文，再进行等值验证
5. **JDK版本**：后端需要 Java 17+
6. **包管理器**：前端必须使用 pnpm

## 技术说明

### SM9算法

SM9是中国国家密码管理局发布的标识加密算法标准，基于双线性对（Pairing）实现。本系统使用JPBC库实现SM9算法核心功能，包括：

- 系统参数初始化
- 用户密钥生成
- 加密/解密操作
- 多密文等值验证

### 多密文等值测试

多密文等值测试是一种零知识证明技术，允许验证者检查多个密文是否对应于相同的明文，而无需暴露明文内容。这在隐私保护和数据验证场景中有重要应用。

## 开发规范

### 组件开发

优先使用 shadcn/ui 基础组件：

```tsx
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
```

### 样式开发

使用 Tailwind CSS v4 和 shadcn 主题变量：

```tsx
<div className="bg-background text-foreground">
  <Button className="bg-primary">主要按钮</Button>
</div>
```

### 依赖管理

```bash
# 安装依赖
pnpm install

# 添加新依赖
pnpm add package-name
```

## 参考文档

- [Next.js 官方文档](https://nextjs.org/docs)
- [shadcn/ui 组件文档](https://ui.shadcn.com)
- [JPBC Library](https://gasparini.github.io/jpbc/)
- [SM9 国密标准](http://www.gmbz.org.cn/home/online-detail/822.html)
