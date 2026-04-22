@echo off
chcp 65001 >nul
echo ========================================
echo SM9 IBE Backend Service
echo ========================================
echo.

cd /d "%~dp0"

echo Checking Java installation...
java -version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Java is not installed or not in PATH
    echo Please install JDK 17 or higher
    pause
    exit /b 1
)

echo.
echo Checking Maven installation...
mvn -version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Maven is not installed or not in PATH
    echo Please install Apache Maven
    pause
    exit /b 1
)

echo.
echo [1/2] Building project...
call mvn clean package -DskipTests
if errorlevel 1 (
    echo ERROR: Build failed
    pause
    exit /b 1
)

echo.
echo [2/2] Starting SM9 Backend Service on port 5001...
echo Service URL: http://localhost:5001
echo Press Ctrl+C to stop
echo.

java -jar target\sm9-ibe-backend-1.0.0.jar
