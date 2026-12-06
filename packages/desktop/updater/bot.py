"""Publish signed WarmCode updater releases sent by the authorized developers."""

import base64
import hashlib
import json
import logging
import os
import pathlib
import struct
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

from cryptography.hazmat.primitives.serialization import load_pem_private_key


ALLOWED_USERS = {7855956385, 8505382601, 2119222951}
MAX_SIZE = 20_000_000  # Telegram's hosted Bot API getFile limit.
ROOT = pathlib.Path("/var/www/warmcode-updater")
STATE = pathlib.Path("/var/lib/warmcode-updater")
KEY = pathlib.Path("/etc/warmcode-updater/signing-key.pem")
TOKEN = os.environ["WARMCODE_BOT_TOKEN"]
API = f"https://api.telegram.org/bot{TOKEN}/"
FILES = f"https://api.telegram.org/file/bot{TOKEN}/"


def call(method, **params):
    request = urllib.request.Request(
        API + method,
        data=urllib.parse.urlencode(params).encode(),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    try:
        with urllib.request.urlopen(request, timeout=45) as response:
            result = json.load(response)
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"Telegram API HTTP {error.code}") from None
    except urllib.error.URLError:
        raise RuntimeError("Telegram API connection failed") from None
    if not result.get("ok"):
        raise RuntimeError(f"Telegram API rejected {method}: {result.get('description', 'unknown error')}")
    return result["result"]


def download(file_id):
    info = call("getFile", file_id=file_id)
    if info.get("file_size", 0) > MAX_SIZE:
        raise ValueError("File is larger than 20 MB")
    url = FILES + urllib.parse.quote(info["file_path"], safe="/")
    try:
        with urllib.request.urlopen(url, timeout=60) as response:
            data = response.read(MAX_SIZE + 1)
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"Telegram file download HTTP {error.code}") from None
    except urllib.error.URLError:
        raise RuntimeError("Telegram file download failed") from None
    if not data or len(data) > MAX_SIZE:
        raise ValueError("File is empty or larger than 20 MB")
    return data


def require_executable(data):
    if len(data) < 64 or data[:2] != b"MZ":
        raise ValueError("Expected a Windows executable")
    offset = struct.unpack_from("<I", data, 0x3C)[0]
    if offset > len(data) - 4 or data[offset : offset + 4] != b"PE\0\0":
        raise ValueError("Expected a Windows PE executable")


def publish(data):
    require_executable(data)
    key = load_pem_private_key(KEY.read_bytes(), password=None)
    digest = hashlib.sha256(data).hexdigest()
    name = f"Updater-{digest}.exe"
    signature = base64.b64encode(key.sign(data)).decode("ascii")
    manifest = {"file": name, "sha256": digest, "signature": signature, "size": len(data)}

    with tempfile.NamedTemporaryFile(dir=ROOT, prefix="upload-", delete=False) as stream:
        stream.write(data)
        temporary = pathlib.Path(stream.name)
    temporary.chmod(0o644)
    os.replace(temporary, ROOT / name)

    with tempfile.NamedTemporaryFile(dir=ROOT, prefix="manifest-", mode="w", delete=False) as stream:
        json.dump(manifest, stream, separators=(",", ":"))
        temporary = pathlib.Path(stream.name)
    temporary.chmod(0o644)
    os.replace(temporary, ROOT / "current.json")
    return digest


def handle(update):
    message = update.get("message") or {}
    sender = message.get("from") or {}
    chat = message.get("chat") or {}
    if sender.get("id") not in ALLOWED_USERS or chat.get("type") != "private":
        return

    chat_id = chat["id"]
    document = message.get("document")
    if not document or document.get("file_name") != "Updater.exe":
        call("sendMessage", chat_id=chat_id, text="Send Updater.exe as a document (up to 20 MB).")
        return

    if not 0 < document.get("file_size", 0) <= MAX_SIZE:
        call("sendMessage", chat_id=chat_id, text="Updater.exe must be between 1 byte and 20 MB.")
        return

    try:
        digest = publish(download(document["file_id"]))
    except (ValueError, RuntimeError) as error:
        call("sendMessage", chat_id=chat_id, text=f"Update rejected: {error}")
        return
    call("sendMessage", chat_id=chat_id, text=f"Published Updater.exe ({digest[:12]}). New WarmCode launches will use it.")
    logging.info("Published updater %s from developer %s", digest, sender["id"])


def main():
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    STATE.mkdir(parents=True, exist_ok=True)
    offset_file = STATE / "offset"
    offset = int(offset_file.read_text()) if offset_file.exists() else 0
    call("deleteWebhook", drop_pending_updates="false")
    logging.info("WarmCode updater bot started")

    while True:
        try:
            updates = call("getUpdates", offset=offset, timeout=30, allowed_updates='["message"]')
            for update in updates:
                handle(update)
                offset = update["update_id"] + 1
                offset_file.write_text(str(offset))
        except (RuntimeError, OSError, KeyError, ValueError):
            logging.exception("Updater bot loop failed")
            time.sleep(5)


if __name__ == "__main__":
    main()
