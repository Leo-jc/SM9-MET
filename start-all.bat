@echo off
start "Frontend" cmd /k "npx next dev -p 5000 -H 0.0.0.0"
timeout /t 2 /nobreak > nul
start "Backend" cmd /k "cd /d sm9-backend/target && java -jar sm9-ibe-backend-1.0.0.jar"