"""Install the restricted Telegram release bot on the WarmCode update server."""

import getpass
import pathlib

import paramiko


HOST = "95.85.251.240"
ROOT = "/opt/warmcode-updater"
KEY = pathlib.Path("U:/warmcode-secrets/updater-signing-key.pem")
BOT = pathlib.Path(__file__).with_name("bot.py")
UNIT = """[Unit]
Description=WarmCode updater release bot
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=warmcode-updater
Group=warmcode-updater
EnvironmentFile=/etc/warmcode-updater/bot.env
ExecStart=/opt/warmcode-updater/venv/bin/python /opt/warmcode-updater/bot.py
Restart=always
RestartSec=5
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/var/lib/warmcode-updater /var/www/warmcode-updater

[Install]
WantedBy=multi-user.target
"""


def command(client, text):
    _, stdout, stderr = client.exec_command(text)
    status = stdout.channel.recv_exit_status()
    if status:
        raise RuntimeError(f"Remote command failed ({status}): {stderr.read().decode().strip()}")
    return stdout.read().decode().strip()


def main():
    if not KEY.is_file() or not BOT.is_file():
        raise SystemExit("Missing signing key or bot.py")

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
        token = getpass.getpass("Telegram bot token: ")
        if not token or "\n" in token:
            raise ValueError("Invalid bot token")
        command(client, "id -u warmcode-updater >/dev/null 2>&1 || useradd --system --home /var/lib/warmcode-updater --shell /usr/sbin/nologin warmcode-updater")
        command(client, "install -d -o root -g root -m 755 /opt/warmcode-updater")
        command(client, "install -d -o root -g warmcode-updater -m 750 /etc/warmcode-updater")
        command(client, "install -d -o warmcode-updater -g warmcode-updater -m 700 /var/lib/warmcode-updater")
        command(client, "chown warmcode-updater:www-data /var/www/warmcode-updater && chmod 750 /var/www/warmcode-updater")

        with client.open_sftp() as sftp:
            sftp.put(str(BOT), f"{ROOT}/bot.py")
            sftp.chmod(f"{ROOT}/bot.py", 0o644)
            sftp.put(str(KEY), "/etc/warmcode-updater/signing-key.pem")
            sftp.chmod("/etc/warmcode-updater/signing-key.pem", 0o600)
            with sftp.open("/etc/warmcode-updater/bot.env", "w") as stream:
                stream.write(f"WARMCODE_BOT_TOKEN={token}\n")
            sftp.chmod("/etc/warmcode-updater/bot.env", 0o600)
            with sftp.open("/etc/systemd/system/warmcode-updater-bot.service", "w") as stream:
                stream.write(UNIT)
        command(client, "chown warmcode-updater:warmcode-updater /etc/warmcode-updater/signing-key.pem")
        command(client, f"python3 -m venv {ROOT}/venv")
        command(client, f"{ROOT}/venv/bin/pip install --quiet 'cryptography==49.0.0'")
        command(client, "systemctl daemon-reload && systemctl enable --now warmcode-updater-bot.service && systemctl restart warmcode-updater-bot.service")
        print(command(client, "systemctl is-active warmcode-updater-bot.service"))
    finally:
        client.close()


if __name__ == "__main__":
    main()
