#!/bin/bash

# Get the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$SCRIPT_DIR"

echo "🚀 Starting development environment..."

# 1. Stop existing servers to ensure a clean state
if [ -f "./stop_dev.sh" ]; then
    ./stop_dev.sh
else
    echo "⚠️  Warning: stop_dev.sh not found. Proceeding anyway..."
fi

# Give the OS a moment to release the ports
sleep 1

# 2. Start the Backend
echo "📦 Starting Rust Backend..."
nohup cargo run > backend.log 2>&1 &
echo "  - Backend running in background (Logs: backend.log)"

# 3. Start the Frontend
echo "📦 Starting Vite Frontend..."
cd www/static
nohup npm run dev > frontend.log 2>&1 &
echo "  - Frontend running in background (Logs: www/static/frontend.log)"

# 4. Wait for initialization and show status
echo ""
echo "⏳ Waiting for services to initialize..."
sleep 5

echo "------------------------------------------------"
echo "✨ Environment is UP!"
echo "------------------------------------------------"
echo "🚀 Backend:  http://localhost:3000"
echo "🚀 Frontend: http://localhost:5173"
echo "------------------------------------------------"
echo "💡 To stop everything, run: ./stop_dev.sh"
echo "------------------------------------------------"
