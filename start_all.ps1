<#
.SYNOPSIS
启动SM9多密文等值测试系统的前端和后端服务

.DESCRIPTION
此脚本会同时启动后端Spring Boot服务和前端Next.js开发服务器，并自动打开浏览器访问前端页面
#>

# 配置参数
$backendDir = "sm9-backend"
$frontendPort = 5000
$backendPort = 5001
$frontendUrl = "http://localhost:$frontendPort"
$backendJar = "$backendDir/target/sm9-ibe-backend-1.0.0.jar"

# 函数：检查端口是否被占用
function Test-Port {
    param([int]$Port)
    try {
        $listener = New-Object System.Net.Sockets.TCPClient
        $listener.Connect("localhost", $Port)
        $listener.Close()
        return $true
    } catch {
        return $false
    }
}

# 函数：停止占用端口的进程
function Stop-ProcessOnPort {
    param([int]$Port)
    $process = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
    if ($process) {
        Write-Host "   终止占用端口 $Port 的进程 (PID: $($process.OwningProcess))..." -ForegroundColor Yellow
        Stop-Process -Id $process.OwningProcess -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    }
}

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   SM9多密文等值测试系统启动脚本" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# 检查Java版本
Write-Host "[1/4] 检查Java环境..." -ForegroundColor Yellow
try {
    $javaVersion = java -version 2>&1 | Select-Object -First 1
    if ($javaVersion -match "17") {
        Write-Host "   ✓ Java 17+ 已安装: $javaVersion" -ForegroundColor Green
    } else {
        Write-Host "   ⚠️ 警告: 检测到Java版本: $javaVersion" -ForegroundColor Yellow
        Write-Host "      请确保安装Java 17或更高版本" -ForegroundColor Yellow
    }
} catch {
    Write-Host "   ✗ Java未安装或未配置环境变量" -ForegroundColor Red
    Write-Host "      请安装Java 17+并配置环境变量" -ForegroundColor Red
    exit 1
}

# 检查Maven
Write-Host "[2/4] 检查Maven环境..." -ForegroundColor Yellow
try {
    $mvnVersion = mvn -v 2>&1 | Select-Object -First 1
    Write-Host "   ✓ Maven 已安装: $mvnVersion" -ForegroundColor Green
} catch {
    Write-Host "   ✗ Maven未安装或未配置环境变量" -ForegroundColor Red
    Write-Host "      请安装Maven并配置环境变量" -ForegroundColor Red
    exit 1
}

# 检查Node.js
Write-Host "[3/4] 检查Node.js环境..." -ForegroundColor Yellow
try {
    $nodeVersion = node -v
    Write-Host "   ✓ Node.js 已安装: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "   ✗ Node.js未安装或未配置环境变量" -ForegroundColor Red
    Write-Host "      请安装Node.js并配置环境变量" -ForegroundColor Red
    exit 1
}

# 编译后端
Write-Host "[4/4] 编译后端服务..." -ForegroundColor Yellow
Set-Location $backendDir
try {
    Write-Host "   正在编译Spring Boot项目..."
    mvn clean package -DskipTests -q
    if ($LASTEXITCODE -eq 0) {
        Write-Host "   ✓ 后端编译成功" -ForegroundColor Green
    } else {
        Write-Host "   ✗ 后端编译失败" -ForegroundColor Red
        exit 1
    }
} catch {
    Write-Host "   ✗ 后端编译异常: $_" -ForegroundColor Red
    exit 1
}
Set-Location ..

# 停止占用端口的进程
Write-Host ""
Write-Host "释放端口..." -ForegroundColor Yellow
Stop-ProcessOnPort -Port $frontendPort
Stop-ProcessOnPort -Port $backendPort

Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "           启动服务..." -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# 启动后端服务
Write-Host "启动后端服务 (端口 $backendPort)..." -ForegroundColor Yellow
$backendJob = Start-Job -ScriptBlock {
    Set-Location $using:backendDir
    java -jar $using:backendJar
}

# 等待后端启动
Write-Host "等待后端服务启动..." -ForegroundColor Yellow
$timeout = 0
$maxTimeout = 30
while (-not (Test-Port -Port $backendPort) -and $timeout -lt $maxTimeout) {
    Start-Sleep -Seconds 1
    $timeout++
    Write-Host "   等待中... ($timeout/$maxTimeout秒)" -NoNewline
    Write-Host "`r" -NoNewline
}
Write-Host ""

if (Test-Port -Port $backendPort) {
    Write-Host "   ✓ 后端服务启动成功" -ForegroundColor Green
} else {
    Write-Host "   ✗ 后端服务启动超时" -ForegroundColor Red
    Stop-Job $backendJob
    exit 1
}

# 启动前端服务
Write-Host "启动前端服务 (端口 $frontendPort)..." -ForegroundColor Yellow
$frontendJob = Start-Job -ScriptBlock {
    npx next dev -p $using:frontendPort -H 0.0.0.0
}

# 等待前端启动
Write-Host "等待前端服务启动..." -ForegroundColor Yellow
$timeout = 0
$maxTimeout = 30
while (-not (Test-Port -Port $frontendPort) -and $timeout -lt $maxTimeout) {
    Start-Sleep -Seconds 1
    $timeout++
    Write-Host "   等待中... ($timeout/$maxTimeout秒)" -NoNewline
    Write-Host "`r" -NoNewline
}
Write-Host ""

if (Test-Port -Port $frontendPort) {
    Write-Host "   ✓ 前端服务启动成功" -ForegroundColor Green
} else {
    Write-Host "   ✗ 前端服务启动超时" -ForegroundColor Red
    Stop-Job $backendJob
    Stop-Job $frontendJob
    exit 1
}

# 打开浏览器
Write-Host "打开前端页面..." -ForegroundColor Yellow
Start-Process $frontendUrl

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "           服务启动完成!" -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Write-Host "前端地址: $frontendUrl" -ForegroundColor Cyan
Write-Host "后端地址: http://localhost:$backendPort" -ForegroundColor Cyan
Write-Host ""
Write-Host "按任意键停止服务..." -ForegroundColor Yellow
Read-Host

# 停止服务
Write-Host ""
Write-Host "停止服务..." -ForegroundColor Yellow
Stop-Job $backendJob
Stop-Job $frontendJob
Write-Host "✓ 服务已停止" -ForegroundColor Green
