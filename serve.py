# http.server bawaan hanya mengantre 5 koneksi; browser meminta belasan modul sekaligus.
# Pakai: python3 serve.py [port] [host]   (host 0.0.0.0 = bisa dibuka teman di Wi-Fi yang sama)
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")  # jangan campur modul lama dan baru
        super().end_headers()

    # hanya file game: tanpa file tersembunyi dan tanpa daftar isi folder
    def send_head(self):
        if "/." in unquote(self.path):
            self.send_error(404)
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)


ThreadingHTTPServer.request_queue_size = 128
port = int(sys.argv[1]) if len(sys.argv) > 1 else 5178
ThreadingHTTPServer((sys.argv[2] if len(sys.argv) > 2 else "127.0.0.1", port), Handler).serve_forever()
