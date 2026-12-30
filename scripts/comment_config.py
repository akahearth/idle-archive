import json
import os
import re
from pathlib import Path

# Public, owner-protected Worker URL; no API keys are exposed.
url = os.environ.get("COMMENTS_WORKER_URL", "").strip() or "https://idle-comments.184y0302.workers.dev"
if url and not re.fullmatch(r"https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev/?", url, re.I):
    raise SystemExit("COMMENTS_WORKER_URL must be a production HTTPS workers.dev URL.")
Path("dist/comment-config.json").write_text(json.dumps({"workerUrl": url}), encoding="utf-8")
