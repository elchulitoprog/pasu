/**
 * Decode La Comer sample card in headless Chromium via Vite.
 * Usage: node scripts/verify-card-scan.mjs [path-to-jpg]
 */
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')
const defaultImage =
  '/home/ubuntu/.cursor/projects/agent/assets/A6D07335-99CF-49B8-B640-D9CA30B68DD4_L0_001.jpg'
const imagePath = process.argv[2] ?? defaultImage
const expected = '9500000023906007'

const { createServer } = await import('vite')
const vite = await createServer({ root, server: { port: 0, host: '127.0.0.1' } })
const server = await vite.listen()
const baseUrl = `http://127.0.0.1:${server.config.server.port}`

const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto(`${baseUrl}/scripts/scan-harness.html`, { waitUntil: 'networkidle' })
await page.waitForFunction(() => typeof window.runTest === 'function', { timeout: 120_000 })

const b64 = readFileSync(imagePath).toString('base64')
const dataUrl = `data:image/jpeg;base64,${b64}`

const result = await page.evaluate(async (url) => window.runTest(url), dataUrl)

await browser.close()
await vite.close()

const ok = result?.text === expected
console.log(JSON.stringify({ ok, expected, result }, null, 2))
process.exit(ok ? 0 : 1)