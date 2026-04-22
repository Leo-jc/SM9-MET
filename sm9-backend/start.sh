#!/bin/bash

echo "========================================"
echo "SM9 IBE Backend Service"
echo "========================================"
echo ""

cd "$(dirname "$0")"

echo "[1/2] Building project..."
mvn clean package -DskipTests

if [ $? -ne 0 ]; then
    echo "ERROR: Build failed"
    exit 1
fi

echo ""
echo "[2/2] Starting SM9 Backend Service on port 5001..."
echo "Service URL: http://localhost:5001"
echo "Press Ctrl+C to stop"
echo ""

java -jar target/sm9-ibe-backend-1.0.0.jar
