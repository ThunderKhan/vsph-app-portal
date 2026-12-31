"""Own and reap the actual local test listener, rather than its npm wrapper."""
import subprocess


def preview_command(frontend, port):
    return ["node", str(frontend / "node_modules" / "vite" / "bin" / "vite.js"),
            "preview", "--host", "127.0.0.1", "--port", str(port), "--strictPort"]


def stop_process(process):
    if process is None or process.poll() is not None:
        return
    process.terminate()
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        process.kill()
        process.wait()
