# SM9 多密文等值测试系统 - 本地部署指南

## 项目结构

```
SM9IBE/
├── projects/                      # Next.js 前端项目
│   ├── src/
│   │   └── app/
│   │       └── api/              # API 路由
│   │           ├── encrypt/      # 加密接口
│   │           ├── decrypt/      # 解密接口
│   │           ├── keygen/       # 密钥生成接口
│   │           ├── auth/         # 授权接口
│   │           └── test/         # 等值测试接口
│   ├── package.json
│   └── .coze
│
└── sm9-backend/                   # Java Spring Boot 后端项目
    ├── src/main/java/com/sm9/ibe/
    │   ├── Sm9IbeApplication.java
    │   ├── controller/
    │   │   └── SM9Controller.java
    │   └── service/
    │       └── SM9Service.java
    ├── src/main/resources/
    │   ├── application.yml
    │   └── f.properties          # JPBC 配对参数文件
    ├── pom.xml
    └── start.bat / start.sh
```

---

## 环境要求

| 依赖 | 版本要求 |
|------|----------|
| JDK | 17+ |
| Maven | 3.6+ |
| Node.js | 18+ |
| pnpm | 最新版 |

---

## 部署步骤

### 步骤 1：准备配对参数文件

SM9 算法需要配对参数文件。请将 `f.properties` 文件复制到：

```
sm9-backend/src/main/resources/f.properties
```

> **提示**：`f.properties` 是 JPBC 库使用的配对参数文件，通常由密码学实验室提供。

---

### 步骤 2：构建 Java 后端

#### Windows

```bash
cd sm9-backend
start.bat
```

#### Linux / macOS

```bash
cd sm9-backend
chmod +x start.sh
./start.sh
```

#### 或者手动构建

```bash
cd sm9-backend
mvn clean package -DskipTests
java -jar target/sm9-ibe-backend-1.0.0.jar
```

启动成功后会显示：
```
========================================
SM9 IBE Backend Service
========================================
...
2026-xx-xx xx:xx:xx.xxx  INFO xxx - Started Sm9IbeApplication in x.xxx seconds
```

后端服务地址：**http://localhost:5001**

---

### 步骤 3：启动前端

```bash
cd projects
pnpm install
pnpm dev
```

或直接使用：

```bash
cd projects
npx next dev -p 5000
```

前端访问地址：**http://localhost:5000**

---

### 步骤 4：验证服务

#### 检查后端服务

```bash
curl http://localhost:5001/api/sm9/status
```

响应示例：
```json
{"success":true,"message":"SM9 service is running"}
```

#### 测试加密接口

```bash
curl -X POST http://localhost:5001/api/sm9/encrypt \
  -H "Content-Type: application/json" \
  -d '{"userId":"test@example.com","index":0,"message":"42","s":10,"originalMessage":"42","isNumeric":true}'
```

---

## API 接口说明

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 初始化 | POST | `/api/sm9/setup` | 初始化 SM9 系统参数 |
| 密钥生成 | POST | `/api/sm9/keygen` | 生成用户私钥 |
| 加密 | POST | `/api/sm9/encrypt` | 加密消息 |
| 解密 | POST | `/api/sm9/decrypt` | 解密密文 |
| 等值测试 | POST | `/api/sm9/test` | 测试多个密文是否等值 |
| 状态 | GET | `/api/sm9/status` | 服务状态 |

---

## 常见问题

### 1. Java 编译失败

**错误**：找不到 JPBC 类

**解决**：
```bash
cd sm9-backend
mvn clean install
```

### 2. 端口被占用

```bash
# Windows 查找占用端口的进程
netstat -ano | findstr :5001

# 终止进程
taskkill /F /PID <进程ID>
```

### 3. 前端无法连接后端

检查后端是否正常运行：
```bash
curl http://localhost:5001/api/sm9/status
```

确保前端配置的后端地址正确（在 `src/app/api/*/route.ts` 中配置）。

### 4. 缺少 f.properties 文件

`f.properties` 是 JPBC 配对参数文件，需要从可信来源获取。常见来源：
- 实验室提供的标准参数
- PBC Library 官方提供的示例参数

示例参数（用于测试）：
```properties
type a
q 87846407987938758132713050183958251372662783562896123121380749145227138980109913700202324700413739450106956700937762076620159724842394873
h 17095586938245491112006775505415555120999379205961845579217529957813582194929086127144350655294869780598364451427349784938747173085017
r 58451665166996479227802008679452242305084813122134746896286741281737787641
a 17221004954778501073109928996543688884951872334343641628904166390173885121
b 1392717072556466034364056799266048237987310227724376835894190474749394851
g1 50766119597566538008117414543811855715534090720565594853177543627594680123 4772039244549241262538897963639697530211279096729890760048606324437446555
g2 10036131930782260711207487021144572410687451888666756491227586701683391084 11392777284470344880569445875319200196073088952152166966793087504564493992
```

---

## 开发说明

### 前端开发

前端代码位于 `projects/` 目录，API 路由会自动调用后端服务。

### 后端开发

后端代码位于 `sm9-backend/` 目录，使用 Spring Boot 框架。

修改代码后重新构建：
```bash
cd sm9-backend
mvn clean package
java -jar target/sm9-ibe-backend-1.0.0.jar
```

---

## 注意事项

1. **生产环境**：请使用生产级 WSGI 服务器（如 Undertow）替代嵌入式服务器
2. **安全**：本系统仅用于测试，生产环境请添加认证和授权
3. **配对参数**：确保使用符合国密标准的配对参数
