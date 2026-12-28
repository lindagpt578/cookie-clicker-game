#!/bin/bash

# Get the absolute path to the directory where this script is located
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
# We want to be in the project root (cookie-clicker-game) for all commands
cd "$SCRIPT_DIR"

echo "Current directory: $SCRIPT_DIR"
echo "🚀 Starting Deployment Process..."

# 1. Stop any existing processes
if [ -f "./stop_dev.sh" ]; then
    echo "🧹 Cleaning up existing processes..."
    ./stop_dev.sh
else
    echo "⚠️  Warning: stop_dev.sh not found."
fi

# Give the OS a moment to release the ports
sleep 1

# 2. Build the Frontend
echo "📦 Building Frontend (Vite + React)..."
# Move to the frontend directory
cd "$SCRIPT_DIR/www/static"
if npm run build; then
    echo "✅ Frontend build successful."
else
    echo "❌ Frontend build failed. Aborting."
    exit 1
fi

# 3. Run the Backend
echo "🦀 Starting Production Backend (Rust)..."
# Move back to the project root
cd "$SCRIPT_DIR"
nohup cargo run > production.log 2>&1 &

echo "------------------------------------------------"
echo "✨ Deployment Complete!"
echo "------------------------------------------------"
echo "🚀 Production App: http://localhost:3000"
echo "------------------------------------------------"
echo "💡 To stop the server, run: ./stop_dev.sh"
echo "------------------------------------------------"
echo "📝 Logs are being written to: $SCRIPT_DIR/production.log"
echo "------------------------------------------------"
