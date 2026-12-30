/**
 * Card scan verification: OCR parse unit tests + optional image fixtures.
 *
 * Usage:
 *   npm run test:scan
 *   node scripts/verify-card-scan.mjs path.jpg:expectedNumber [...]
 *
 * Default image fixtures (when present on disk):
 *   Costco  → 900044931689
 *   La Comer → 9500000023906007
 */
import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(__dirname, '..')

const DEFAULT_FIXTURES = [
  {
    label: 'costco',
    path: '/home/ubuntu/.cursor/projects/agent/assets/F0045CF0-1097-4E7E-94FB-F5396CA8629B_L0_001.jpg',
    expected: '900044931689',
  },
  {
    label: 'la-comer',
    path: '/home/ubuntu/.cursor/projects/agent/assets/677DC571-0806-4726-99C5-155517DD82BC_L0_001.jpg',
    expected: '9500000023906007',
  },
  {
    label: 'la-comer-fallback',
    path: '/home/ubuntu/.cursor/projects/agent/assets/A6D07335-99CF-49B8-B640-D9CA30B68DD4_L0_001.jpg',
    expected: '9500000023906007',
  },
]

function parseArgvCases(argv) {
  const cases = []
  for (const arg of argv) {
    const idx = arg.lastIndexOf(':')
    if (idx <= 0) continue
    cases.push({
      label: path.basename(arg.slice(0, idx)),
      path: arg.slice(0, idx),
      expected: arg.slice(idx + 1),
    })
  }
  return cases
}

const { createServer } = await import('vite')
const vite = await createServer({ root, server: { port: 0, host: '127.0.0.1' } })
const server = await vite.listen()
const baseUrl = `http://127.0.0.1:${server.config.server.port}`

const browser = await chromium.launch()
const page = await browser.newPage()
await page.goto(`${baseUrl}/scripts/scan-harness.html`, { waitUntil: 'networkidle' })
await page.waitForFunction(() => typeof window.runTest === 'function', { timeout: 120_000 })

const parseResults = await page.evaluate(async () => {
  const {
    extractLabeledMembershipNumber,
    pickBestMembershipNumber,
    inferMerchantFromText,
    shouldPreferOcrNumberOverBarcode,
    extractMemberName,
    extractTier,
  } = await import('../src/lib/scan-parse.ts')

  const costcoOcr = `
COSTCO
Mi Cuenta
Número de membresía
900044931689
Vence Mayo 2027
Egor Test
7900044931689302
`
  const comerOcr = `
La Comer
Monedero Naranja
No. de socio
9500000023906007
`

  const latamOcr = `
LATAM PASS
Gold
EGOR KOROLEVITCH
Nro. Socio
400001047580
03/28
`

  return {
    costcoLabeled: extractLabeledMembershipNumber(costcoOcr),
    costcoBest: pickBestMembershipNumber(costcoOcr),
    costcoMerchant: inferMerchantFromText(costcoOcr)?.merchant,
    preferOcrOverGarbage: shouldPreferOcrNumberOverBarcode('7900044931689302', '900044931689'),
    comerBest: pickBestMembershipNumber(comerOcr),
    comerMerchant: inferMerchantFromText(comerOcr)?.merchant,
    latamBest: pickBestMembershipNumber(latamOcr),
    latamMerchant: inferMerchantFromText(latamOcr)?.merchant,
    latamNickname: inferMerchantFromText(latamOcr)?.nickname,
    latamName: extractMemberName(latamOcr),
    latamTier: extractTier(latamOcr),
  }
})

const parseOk =
  parseResults.costcoLabeled === '900044931689' &&
  parseResults.costcoBest === '900044931689' &&
  parseResults.costcoMerchant === 'Costco' &&
  parseResults.preferOcrOverGarbage === true &&
  parseResults.comerBest === '9500000023906007' &&
  parseResults.comerMerchant === 'La Comer' &&
  parseResults.latamBest === '400001047580' &&
  parseResults.latamMerchant === 'LATAM Pass' &&
  parseResults.latamNickname === 'LATAM Pass Gold' &&
  parseResults.latamName === 'EGOR KOROLEVITCH' &&
  parseResults.latamTier === 'Gold'

const imageCases =
  parseArgvCases(process.argv.slice(2)).length > 0
    ? parseArgvCases(process.argv.slice(2))
    : DEFAULT_FIXTURES.filter((f) => existsSync(f.path))

const imageResults = []
for (const fixture of imageCases) {
  const b64 = readFileSync(fixture.path).toString('base64')
  const dataUrl = `data:image/jpeg;base64,${b64}`
  const result = await page.evaluate(async (url) => window.runTest(url), dataUrl)
  const ok = result?.text === fixture.expected
  imageResults.push({ label: fixture.label, ok, expected: fixture.expected, result })
}

await browser.close()
await vite.close()

const imagesOk = imageResults.length === 0 ? true : imageResults.every((r) => r.ok)
const ok = parseOk && imagesOk

console.log(
  JSON.stringify(
    {
      ok,
      parseOk,
      parseResults,
      imageCasesRun: imageResults.length,
      imageResults,
      skippedImages: DEFAULT_FIXTURES.length - imageCases.length,
    },
    null,
    2,
  ),
)
process.exit(ok ? 0 : 1)