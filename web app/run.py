#!/usr/bin/env python3
"""
Simple Eye Disease Detection Launcher
"""
import os
import sys
import webbrowser
from threading import Timer

print("🚀 Starting Eye Disease Detection System...")

try:
    # Add current directory to path
    sys.path.insert(0, os.path.dirname(__file__))
    
    from app import app
    print("✅ Flask app imported successfully!")
    
    # Open browser after 1 second
    Timer(1, lambda: webbrowser.open("http://localhost:5000")).start()
    
    print("🌐 Starting server at http://localhost:5000")
    print("⏹️  Press Ctrl+C to stop the server")
    
    app.run(debug=True, host='0.0.0.0', port=5000)
    
except Exception as e:
    print(f"❌ Error: {e}")
    print("\n💡 Try running: python app.py")
    input("Press Enter to exit...")