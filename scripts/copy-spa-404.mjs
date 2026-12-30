import { copyFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const distDir = join(import.meta.dirname, '..', 'dist')
const indexPath = join(distDir, 'index.html')
const destPath = join(distDir, '404.html')

if (!existsSync(indexPath)) {
  console.error('copy-spa-404: dist/index.html not found — run vite build first')
  process.exit(1)
}

copyFileSync(indexPath, destPath)
console.log('copy-spa-404: wrote dist/404.html from dist/index.html')
