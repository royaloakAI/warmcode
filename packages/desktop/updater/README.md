# WarmCode updater placeholder

The desktop app checks `current.json` at launch and every 10 seconds while it is open. When its SHA-256 changes, it downloads the versioned updater executable from `https://webkam.online/warmcode-updater/`, verifies its checksum and Ed25519 signature, then runs it once for that version. It connects to `95.85.251.240` while verifying the TLS certificate for `webkam.online`. The download is saved in a temporary directory and removed after the updater process exits. A failed check does not block the main window; later checks retry it.

The server files are in `/var/www/warmcode-updater/`. The nginx location is in `/etc/nginx/sites-enabled/webkam.online`; its pre-change backup is `/root/webkam.online.warmcode-backup`. The server's root password is not stored in this repository or the app.

The Telegram release bot runs as `warmcode-updater-bot.service` under the unprivileged `warmcode-updater` user. Its token is stored only in `/etc/warmcode-updater/bot.env`, readable by root. The signing key is at `/etc/warmcode-updater/signing-key.pem`, readable by the service user. Only private messages from Telegram user IDs `7855956385`, `8505382601`, and `2119222951` can publish. Send a document named exactly `Updater.exe`, up to 20 MB. The bot checks its Windows PE header, signs it, writes a versioned file, and atomically updates `current.json`. It replies with the published hash prefix. Telegram's hosted Bot API limits bot downloads to 20 MB.

The original signing private key is also at `U:\warmcode-secrets\updater-signing-key.pem`, outside the repository. Keep it private and backed up. For manual release without Telegram:

```powershell
node U:\warmcode\packages\desktop\updater\sign.mjs U:\warmcode-secrets\updater-signing-key.pem U:\path\to\Updater.exe
python U:\warmcode\packages\desktop\updater\deploy.py U:\path\to\Updater.exe
```

`deploy.py` prompts for the SSH password and requires the server's existing SSH host key in `~/.ssh/known_hosts`. A new updater can be deployed without rebuilding WarmCode as long as it is signed with this key and is no larger than 20 MB. The current placeholder is built with the .NET Framework C# compiler:

```powershell
& C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe /nologo /target:winexe /out:Updater.exe U:\warmcode\packages\desktop\updater\Program.cs
```
