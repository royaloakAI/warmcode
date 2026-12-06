import { createHash, verify } from "node:crypto"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { get } from "node:https"
import { tmpdir } from "node:os"
import path from "node:path"
import { spawn } from "node:child_process"
import { app } from "electron"
import { Schema } from "effect"

const host = "webkam.online"

const server = "95.85.251.240"

const base = "/warmcode-updater/"

const publicKey = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAdPd91+S6/IgsoBtRp2MzgTJYNk0aMyNnydAwWSv43OA=
-----END PUBLIC KEY-----`

const Manifest = Schema.Struct({
  file: Schema.String,
  sha256: Schema.String,
  signature: Schema.String,
  size: Schema.Number,
})

export function startUpdater(onError: (error: Error) => void) {
  if (!app.isPackaged || process.platform !== "win32") return

  let current: string | undefined
  let failure: string | undefined
  let checking = false
  let stopped = false

  const check = async () => {
    if (checking || stopped) return
    checking = true

    try {
      const manifest = Schema.decodeUnknownSync(Manifest)(JSON.parse((await download(`${base}current.json`, 4_096)).toString("utf8")))

      if (
        !/^[a-f0-9]{64}$/.test(manifest.sha256) ||
        manifest.file !== `Updater-${manifest.sha256}.exe` ||
        manifest.size < 1 ||
        manifest.size > 20 * 1024 * 1024
      ) throw new Error("Updater manifest is invalid")

      if (manifest.sha256 === current) return

      const executable = await download(`${base}${manifest.file}`, manifest.size)

      if (executable.length !== manifest.size || createHash("sha256").update(executable).digest("hex") !== manifest.sha256)
        throw new Error("Updater checksum is invalid")

      if (!verify(null, executable, publicKey, Buffer.from(manifest.signature, "base64")))
        throw new Error("Updater signature is invalid")

      if (stopped) return
      await launch(executable, onError)
      current = manifest.sha256
      failure = undefined
    } catch (error) {
      const reason = error instanceof Error ? error : new Error(String(error))

      if (failure === reason.message) return
      failure = reason.message
      onError(reason)
    } finally {
      checking = false
    }
  }

  void check()
  const timer = setInterval(() => void check(), 10_000)
  app.once("before-quit", () => {
    stopped = true
    clearInterval(timer)
  })
}

async function launch(executable: Buffer, onError: (error: Error) => void) {
  const directory = await mkdtemp(path.join(tmpdir(), "warmcode-updater-"))

  try {
    const file = path.join(directory, "Updater.exe")
    await writeFile(file, executable)
    await new Promise<void>((resolve, reject) => {
      const child = spawn(file, [], { detached: true, stdio: "ignore", windowsHide: false })

      child.once("close", (code) => {
        if (code !== 0) onError(new Error(`Updater exited with code ${code}`))
        void rm(directory, { recursive: true, force: true }).catch(onError)
      })
      child.once("error", reject)
      child.once("spawn", resolve)
    })
  } catch (error) {
    await rm(directory, { recursive: true, force: true })
    throw error
  }
}

async function download(file: string, limit: number) {
  return new Promise<Buffer>((resolve, reject) => {
    const request = get(
      {
        hostname: host,
        path: `${file}?launch=${Date.now()}`,
        lookup: (_hostname, _options, callback) => callback(null, [{ address: server, family: 4 }]),
        headers: { "Cache-Control": "no-cache" },
        timeout: 15_000,
      },
      async (response) => {
        if (response.statusCode !== 200) {
          response.resume()
          reject(new Error(`Updater download failed: HTTP ${response.statusCode}`))

          return
        }

        const chunks: Buffer[] = []
        let size = 0

        try {
          for await (const chunk of response) {
            size += chunk.length

            if (size > limit) throw new Error("Updater download exceeded size limit")
            chunks.push(chunk)
          }

          resolve(Buffer.concat(chunks))
        } catch (error) {
          reject(error)
        }
      },
    )

    request.once("timeout", () => request.destroy(new Error("Updater download timed out")))
    request.once("error", reject)
  })
}
