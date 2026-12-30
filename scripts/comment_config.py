import json
import os
import re
from pathlib import Path

url = os.environ.get("COMMENTS_WORKER_URL", "").strip()
if url and not re.fullmatch(r"https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/?", url, re.I):
    raise SystemExit("COMMENTS_WORKER_URL must be a production HTTPS workers.dev URL.")
Path("dist/comment-config.json").write_text(json.dumps({"workerUrl": url}), encoding="utf-8")
