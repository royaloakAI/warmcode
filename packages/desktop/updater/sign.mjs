import { readFileSync, writeFileSync } from "node:fs"
import { sign } from "node:crypto"

const [keyPath, executablePath] = process.argv.slice(2)
if (!keyPath || !executablePath) {
  console.error("Usage: node sign.mjs <private-key.pem> <Updater.exe>")
  process.exit(1)
}

const signature = sign(null, readFileSync(executablePath), readFileSync(keyPath))
writeFileSync(`${executablePath}.sig`, signature.toString("base64") + "\n")
console.log(`Signed ${executablePath}`)
