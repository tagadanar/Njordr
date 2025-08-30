#!/bin/bash

# Budget 101 - École IT Financial Simulator
# Startup script for easy launch

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PORT=8000
APP_NAME="Budget 101"
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PID_FILE="$APP_DIR/.server.pid"
LOG_FILE="$APP_DIR/server.log"

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Function to check if port is in use
check_port() {
    if lsof -Pi :$PORT -sTCP:LISTEN -t >/dev/null 2>&1; then
        return 0  # Port is in use
    else
        return 1  # Port is free
    fi
}

# Function to kill existing server and clean 800x ports
kill_existing_server() {
    print_status "Cleaning up existing servers on ports 8000-8009..."
    
    # Clean up all ports in 800x range
    for port in {8000..8009}; do
        if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
            print_warning "Port $port is in use. Stopping processes..."
            local pids=$(lsof -ti:$port 2>/dev/null || true)
            if [ -n "$pids" ]; then
                echo "$pids" | xargs kill -9 2>/dev/null || true
            fi
        fi
    done
    
    # Clean up PID file if exists
    if [ -f "$PID_FILE" ]; then
        rm -f "$PID_FILE"
    fi
    
    # Wait for ports to be freed
    sleep 2
    
    print_success "Port cleanup completed"
}

# Function to start the server
start_server() {
    print_status "Starting $APP_NAME server on port $PORT..."
    
    cd "$APP_DIR"
    
    # Start Cache-Busting HTTP server in background
    print_status "Using cache-busting server to prevent caching issues..."
    nohup python3 cache-busting-server.py $PORT > "$LOG_FILE" 2>&1 &
    local server_pid=$!
    
    # Save PID to file
    echo "$server_pid" > "$PID_FILE"
    
    # Wait for server to start
    local max_attempts=10
    local attempt=0
    while [ $attempt -lt $max_attempts ]; do
        if check_port; then
            print_success "Server started successfully (PID: $server_pid)"
            return 0
        fi
        sleep 1
        ((attempt++))
    done
    
    print_error "Failed to start server after $max_attempts attempts"
    return 1
}

# Function to open browser
open_browser() {
    local url="http://localhost:$PORT"
    print_status "Opening $APP_NAME in browser..."
    
    # Try different browser commands based on system
    if command -v xdg-open > /dev/null 2>&1; then
        xdg-open "$url" 2>/dev/null &
    elif command -v open > /dev/null 2>&1; then  # macOS
        open "$url" 2>/dev/null &
    elif command -v start > /dev/null 2>&1; then  # Windows
        start "$url" 2>/dev/null &
    else
        print_warning "Could not auto-open browser. Please navigate to: $url"
        return 1
    fi
    
    sleep 2
    print_success "Browser opened at $url"
}

# Function to check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    # Check Python 3
    if ! command -v python3 > /dev/null 2>&1; then
        print_error "Python 3 is required but not installed"
        exit 1
    fi
    
    local python_version=$(python3 --version 2>&1 | cut -d' ' -f2)
    print_success "Python 3 found: $python_version"
    
    # Check if we're in the right directory
    if [ ! -f "index.html" ]; then
        print_error "index.html not found. Please run this script from the Budget 101 directory"
        exit 1
    fi
    
    if [ ! -f "app.js" ]; then
        print_error "app.js not found. Please run this script from the Budget 101 directory"
        exit 1
    fi
    
    print_success "All prerequisites met"
}

# Function to display help
show_help() {
    echo "Usage: $0 [OPTIONS]"
    echo ""
    echo "Options:"
    echo "  --help, -h      Show this help message"
    echo "  --port PORT     Use custom port (default: $PORT)"
    echo "  --no-browser    Don't open browser automatically"
    echo "  --stop          Stop the running server"
    echo "  --status        Check server status"
    echo "  --logs          Show server logs"
    echo ""
    echo "Examples:"
    echo "  $0              Start server and open browser"
    echo "  $0 --port 9000  Start on port 9000"
    echo "  $0 --stop       Stop running server"
}

# Function to stop server
stop_server() {
    print_status "Stopping $APP_NAME server..."
    
    if [ -f "$PID_FILE" ]; then
        local pid=$(cat "$PID_FILE")
        if kill -0 "$pid" 2>/dev/null; then
            kill "$pid"
            rm -f "$PID_FILE"
            print_success "Server stopped (PID: $pid)"
        else
            print_warning "Server process not found"
            rm -f "$PID_FILE"
        fi
    else
        print_warning "No PID file found"
    fi
    
    # Clean up any remaining processes
    kill_existing_server
}

# Function to check server status
check_status() {
    if check_port; then
        if [ -f "$PID_FILE" ]; then
            local pid=$(cat "$PID_FILE")
            print_success "Server is running on port $PORT (PID: $pid)"
            echo "Access: http://localhost:$PORT"
        else
            print_warning "Server running on port $PORT but no PID file found"
        fi
    else
        print_status "Server is not running"
    fi
}

# Function to show logs
show_logs() {
    if [ -f "$LOG_FILE" ]; then
        print_status "Server logs:"
        tail -50 "$LOG_FILE"
    else
        print_warning "No log file found"
    fi
}

# Signal handler for graceful shutdown
cleanup() {
    echo ""
    print_status "Received interrupt signal, shutting down..."
    stop_server
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Main script logic
main() {
    local open_browser=true
    
    # Parse command line arguments
    while [[ $# -gt 0 ]]; do
        case $1 in
            --help|-h)
                show_help
                exit 0
                ;;
            --port)
                PORT="$2"
                shift 2
                ;;
            --no-browser)
                open_browser=false
                shift
                ;;
            --stop)
                stop_server
                exit 0
                ;;
            --status)
                check_status
                exit 0
                ;;
            --logs)
                show_logs
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                show_help
                exit 1
                ;;
        esac
    done
    
    # ASCII Art Banner
    echo -e "${BLUE}"
    echo "╔══════════════════════════════════════╗"
    echo "║            BUDGET 101                ║"
    echo "║     École IT Financial Simulator     ║"
    echo "║          2026-2031 Projections       ║"
    echo "╚══════════════════════════════════════╝"
    echo -e "${NC}"
    
    check_prerequisites
    kill_existing_server
    
    if start_server; then
        if [ "$open_browser" = true ]; then
            open_browser
        fi
        
        print_status "Server is running. Access the application at: http://localhost:$PORT"
        print_status "Press Ctrl+C to stop the server"
        
        # Keep script running and monitor server
        while true; do
            if ! check_port; then
                print_error "Server stopped unexpectedly"
                break
            fi
            sleep 5
        done
    else
        print_error "Failed to start server"
        exit 1
    fi
}

# Run main function
main "$@"