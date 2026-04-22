# SM9多密文等值测试系统

## 项目概览

基于SM9国密算法的安全测试平台，包含 Next.js 前端和 Java Spring Boot 后端。

## 技术栈

### 前端
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4

### 后端
- **Framework**: Spring Boot 3.2
- **Language**: Java 17
- **Library**: JPBC (Java Pairing-Based Cryptography)
- **Port**: 5001

## 目录结构

```
├── projects/                      # Next.js 前端项目
│   ├── src/
│   │   ├── app/                   # 页面和 API 路由
│   │   │   ├── api/
│   │   │   │   ├── keygen/generate/  # 私钥生成 API
│   │   │   │   ├── encrypt/          # 加密 API
│   │   │   │   ├── decrypt/          # 解密 API
│   │   │   │   ├── auth/token/       # 测试授权 API
│   │   │   │   └── test/equality/    # 等值测试 API
│   │   │   ├── page.tsx             # 首页
│   │   │   ├── key-generate/        # 私钥生成页面
│   │   │   ├── encrypt/             # 加密页面
│   │   │   ├── decrypt/             # 解密页面
│   │   │   ├── auth/                # 测试授权页面
│   │   │   └── test-equality/       # 等值测试页面
│   │   └── components/
│   │       ├── layout/              # 布局组件
│   │       └── common/              # 通用组件
│   └── package.json
│
├── sm9-backend/                     # Java Spring Boot 后端
│   ├── src/main/java/com/sm9/ibe/
│   │   ├── Sm9IbeApplication.java   # 主应用入口
│   │   ├── controller/
│   │   │   └── SM9Controller.java   # REST API 控制器
│   │   └── service/
│   │       └── SM9Service.java      # SM9 算法核心服务
│   ├── src/main/resources/
│   │   ├── application.yml          # 应用配置
│   │   └── f.properties             # JPBC 配对参数
│   ├── pom.xml                     # Maven 依赖
│   └── start.bat / start.sh        # 启动脚本
│
└── assets/
    └── Solution.java               # 原始 Java SM9 实现
```

## API 接口

### 后端 API (端口 5001)

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 初始化 | POST | `/api/sm9/setup` | 初始化 SM9 系统参数 |
| 密钥生成 | POST | `/api/sm9/keygen` | 生成用户私钥 {userId} |
| 加密 | POST | `/api/sm9/encrypt` | 加密消息 |
| 解密 | POST | `/api/sm9/decrypt` | 解密密文 |
| 等值测试 | POST | `/api/sm9/test` | 测试多个密文是否等值 |
| 状态 | GET | `/api/sm9/status` | 服务状态 |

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

## 开发命令

### 前端
```bash
cd projects
pnpm install
pnpm dev        # 开发环境
pnpm build      # 构建生产版本
pnpm start      # 启动生产服务器
```

### 后端
```bash
cd sm9-backend
mvn clean package -DskipTests  # 构建
java -jar target/sm9-ibe-backend-1.0.0.jar  # 运行

# 或使用启动脚本
./start.sh      # Linux/macOS
start.bat       # Windows
```

## 功能模块

1. **首页** (`/`) - 系统介绍和功能入口
2. **私钥生成** (`/key-generate`) - 输入用户ID生成SM9公私钥对
3. **正常加密** (`/encrypt`) - 输入消息和用户ID生成指定数量密文
4. **正常解密** (`/decrypt`) - 使用私钥解密密文
5. **测试授权** (`/auth`) - 获取等值测试Token
6. **多密文等值测试** (`/test-equality`) - 验证多个密文对应的明文是否相等

## 注意事项

- **配对参数文件**：`sm9-backend/src/main/resources/f.properties` 是必需的
- **端口**：
  - 前端：5000
  - 后端：5001
- **消息格式**：支持字母和整数输入
- **等值测试**：需要先加密相同消息生成多个密文

## 环境变量

| 变量 | 说明 | 默认值 |
|------|------|--------|
| SM9_SERVICE_URL | 后端服务地址 | http://localhost:5001 |

## 常见问题

1. **后端启动失败**：检查 JDK 版本（需要 17+）和 f.properties 文件
2. **前端无法连接后端**：确保后端服务运行在 5001 端口
3. **加密失败**：检查配对参数文件是否正确配置
