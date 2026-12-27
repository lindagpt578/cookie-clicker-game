#!/bin/bash

echo "🛑 Stopping development servers..."

# Function to kill process on a port
kill_port() {
    local port=$1
    local name=$2
    # Use -s TCP:LISTEN to only kill the server listening on the port, 
    # not the clients (like your browser) connected to it.
    local pid=$(lsof -t -i:$port -s TCP:LISTEN)

    if [ -n "$pid" ]; then
        echo "  - Killing $name (PID: $pid) on port $port..."
        # Use echo to handle potential multiple PIDs if multiple services are listening
        echo "$pid" | xargs kill -9
    else
        echo "  - No $name running on port $port."
    fi
}

# Kill backend on port 3000
kill_port 3000 "Rust Backend"

# Kill frontend on port 5173
kill_port 5173 "Vite Frontend"

echo "✅ Cleanup complete."
