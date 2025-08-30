#!/usr/bin/env python3
"""
Cache-Busting HTTP Server for Budget 101
Serves files with aggressive cache-busting headers to prevent caching issues
"""

import os
import sys
import socketserver
from http.server import SimpleHTTPRequestHandler
import mimetypes
from datetime import datetime, timezone

class CacheBustingHTTPRequestHandler(SimpleHTTPRequestHandler):
    """HTTP Request Handler with aggressive cache-busting headers"""
    
    def end_headers(self):
        """Add cache-busting headers to every response"""
        # Get current timestamp
        now = datetime.now(timezone.utc)
        
        # Aggressive cache-busting headers
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', 'Thu, 01 Jan 1970 00:00:00 GMT')
        self.send_header('Last-Modified', now.strftime('%a, %d %b %Y %H:%M:%S GMT'))
        self.send_header('ETag', f'"no-cache-{now.timestamp()}"')
        
        # Additional headers for specific file types
        path = self.path.split('?')[0]  # Remove query parameters
        
        if path.endswith(('.js', '.css', '.html')):
            # Extra aggressive caching prevention for critical files
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0, s-maxage=0, proxy-revalidate')
            self.send_header('X-Cache-Control', 'no-cache')
            
        if path.endswith('.html'):
            # HTML files should never be cached
            self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0, s-maxage=0')
            
        # CORS headers for development
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        
        # Custom header to indicate cache-busting is active
        self.send_header('X-Cache-Buster', 'active')
        self.send_header('X-Server', 'Budget101-CacheBusting-Server')
        
        super().end_headers()
    
    def do_GET(self):
        """Handle GET requests with logging"""
        print(f"📡 Serving: {self.path}")
        super().do_GET()
    
    def do_OPTIONS(self):
        """Handle CORS preflight requests"""
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
    
    def log_message(self, format, *args):
        """Custom logging to show cache-busting status"""
        timestamp = datetime.now().strftime('%H:%M:%S')
        print(f"[{timestamp}] 🚫📦 {format % args}")

class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    """Threaded TCP server for better performance"""
    allow_reuse_address = True
    daemon_threads = True

def main():
    """Start the cache-busting HTTP server"""
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    
    print(f"""
🚫📦 CACHE-BUSTING SERVER STARTING
══════════════════════════════════
Port: {port}
Directory: {os.getcwd()}
Cache Headers: AGGRESSIVE NO-CACHE
Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
══════════════════════════════════
""")
    
    # Change to the directory where the script is located
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    try:
        with ThreadedTCPServer(("", port), CacheBustingHTTPRequestHandler) as httpd:
            print(f"✅ Cache-busting server started at http://localhost:{port}")
            print("🚫 All files will be served with no-cache headers")
            print("📡 Server ready - Press Ctrl+C to stop")
            print()
            
            httpd.serve_forever()
            
    except KeyboardInterrupt:
        print("\n🛑 Server stopped by user")
    except OSError as e:
        if e.errno == 98:  # Address already in use
            print(f"❌ Port {port} is already in use")
            print(f"💡 Try: sudo lsof -ti:{port} | xargs sudo kill -9")
            sys.exit(1)
        else:
            print(f"❌ Server error: {e}")
            sys.exit(1)
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()