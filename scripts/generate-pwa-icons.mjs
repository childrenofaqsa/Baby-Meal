/**
 * Rasterize public/favicon.svg into PWA / Apple touch PNG icons.
 * Usage: node scripts/generate-pwa-icons.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const svg = readFileSync(path.join(root, 'public', 'favicon.svg'), 'utf8')

const targets = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'pwa-192x192.png', size: 192 },
  { file: 'pwa-512x512.png', size: 512 },
]

async function launchBrowser() {
  const channel = process.env.PW_CHANNEL
  if (channel) return chromium.launch({ channel })
  try {
    return await chromium.launch({ channel: 'msedge' })
  } catch {
    return chromium.launch()
  }
}

const browser = await launchBrowser()
const page = await browser.newPage()

for (const { file, size } of targets) {
  await page.setViewportSize({ width: size, height: size })
  const html = `<!doctype html><html><head><style>
    html,body{margin:0;width:${size}px;height:${size}px;background:#8A2BE2}
    svg{display:block;width:100%;height:100%}
  </style></head><body>${svg}</body></html>`
  await page.setContent(html, { waitUntil: 'load' })
  const buf = await page.screenshot({ type: 'png' })
  const out = path.join(root, 'public', file)
  writeFileSync(out, buf)
  console.log(`wrote ${file} (${buf.length} bytes)`)
}

await browser.close()
