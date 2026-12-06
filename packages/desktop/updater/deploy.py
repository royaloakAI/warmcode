"""Upload a signed Updater.exe and expose its directory through the existing HTTPS site."""

import getpass
import hashlib
import json
import pathlib
import sys

import paramiko

HOST = "95.85.251.240"
ROOT = "/var/www/warmcode-updater"
SITE = "/etc/nginx/sites-enabled/webkam.online"
BACKUP = "/root/webkam.online.warmcode-backup"
LOCATION = '''    location ^~ /warmcode-updater/ {
        alias /var/www/warmcode-updater/;
        default_type application/octet-stream;
        add_header Cache-Control "no-store" always;
    }
'''


def command(client, text):
    _, stdout, stderr = client.exec_command(text)
    if stdout.channel.recv_exit_status() != 0:
        raise RuntimeError(stderr.read().decode())


def main():
    executable = pathlib.Path(sys.argv[1]).resolve()
    signature = pathlib.Path(str(executable) + ".sig")
    if not executable.is_file() or not signature.is_file():
        raise SystemExit("Expected Updater.exe and Updater.exe.sig")

    client = paramiko.SSHClient()
    client.load_host_keys(str(pathlib.Path.home() / ".ssh" / "known_hosts"))
    client.set_missing_host_key_policy(paramiko.RejectPolicy())
    client.connect(
        HOST,
        username="root",
        password=getpass.getpass("SSH password: "),
        look_for_keys=False,
        allow_agent=False,
        timeout=10,
    )
    try:
        command(client, f"install -d -m 755 {ROOT}")
        with client.open_sftp() as sftp:
            # An earlier deployment placed this backup inside sites-enabled, where nginx loads it.
            try:
                sftp.remove(SITE + ".warmcode-backup")
            except FileNotFoundError:
                pass
            for local in (executable, signature):
                remote = f"{ROOT}/{local.name}"
                sftp.put(str(local), remote)
                sftp.chmod(remote, 0o644)

            digest = hashlib.sha256(executable.read_bytes()).hexdigest()
            versioned = f"Updater-{digest}.exe"
            sftp.put(str(executable), f"{ROOT}/{versioned}")
            sftp.chmod(f"{ROOT}/{versioned}", 0o644)
            manifest = {
                "file": versioned,
                "sha256": digest,
                "signature": signature.read_text().strip(),
                "size": executable.stat().st_size,
            }
            with sftp.open(f"{ROOT}/current.json.tmp", "w") as stream:
                stream.write(json.dumps(manifest, separators=(",", ":")))
            sftp.chmod(f"{ROOT}/current.json.tmp", 0o644)
            sftp.posix_rename(f"{ROOT}/current.json.tmp", f"{ROOT}/current.json")

            with sftp.open(SITE, "r") as stream:
                original = stream.read().decode()
            if LOCATION not in original:
                marker = "    location / { return 404; }"
                if original.count(marker) != 1:
                    raise RuntimeError("Nginx site layout changed; add the updater location manually")
                with sftp.open(BACKUP, "w") as stream:
                    stream.write(original)
                with sftp.open(SITE, "w") as stream:
                    stream.write(original.replace(marker, LOCATION + marker))
                try:
                    command(client, "nginx -t && systemctl reload nginx")
                except Exception:
                    with sftp.open(SITE, "w") as stream:
                        stream.write(original)
                    command(client, "nginx -t && systemctl reload nginx")
                    raise
        print(f"Deployed signed updater to {ROOT}")
    finally:
        client.close()


if __name__ == "__main__":
    main()
