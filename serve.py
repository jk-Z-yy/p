#!/usr/bin/env python3
"""Serve this portfolio folder at a local address.

Usage:
    python serve.py
    python serve.py --port 9000

Open the printed address in a browser. Stop with Ctrl+C.
"""

from __future__ import annotations

import argparse
import http.server
import mimetypes
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class PortfolioHandler(http.server.SimpleHTTPRequestHandler):
    """Simple static handler rooted at this folder."""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)


class PortfolioServer(http.server.ThreadingHTTPServer):
    allow_reuse_address = True


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve the 2027 portfolio locally.")
    parser.add_argument("--host", default="127.0.0.1", help="Bind address (default: 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8787, help="Port (default: 8787)")
    args = parser.parse_args()

    mimetypes.add_type("image/webp", ".webp")
    mimetypes.add_type("text/javascript", ".js")

    with PortfolioServer((args.host, args.port), PortfolioHandler) as server:
        print(f"Portfolio 2027 is running at http://{args.host}:{args.port}/", flush=True)
        print("Press Ctrl+C to stop.", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.", flush=True)


if __name__ == "__main__":
    main()
