/**
 * Capture mobile UI screenshots with Microsoft Edge (channel: msedge).
 * Usage: pnpm screenshots  (expects a production build; starts vite preview)
 */
import { spawn } from 'node:child_process'
import { mkdir, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'docs', 'ui')
const PORT = 4173
const BASE = `http://127.0.0.1:${PORT}`
const VIEWPORT = { width: 390, height: 844 }

async function waitForServer(url, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url)
      if (res.ok || res.status === 404) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Preview server did not start at ${url}`)
}

function startPreview() {
  const child = spawn(
    process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
    ['preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    {
      cwd: root,
      stdio: ['ignore', 'pipe', 'pipe'],
      shell: process.platform === 'win32',
      env: { ...process.env },
    },
  )
  child.stdout?.on('data', () => {})
  child.stderr?.on('data', () => {})
  return child
}

async function shot(page, name) {
  const file = path.join(outDir, `${name}.png`)
  await page.screenshot({ path: file, fullPage: false })
  console.log(`wrote ${path.relative(root, file)}`)
}

async function waitAppReady(page) {
  await page.waitForFunction(
    () => !document.body.innerText.includes('Loading…'),
    undefined,
    { timeout: 30_000 },
  )
}

async function selectIngredientByName(page, name) {
  // Ingredient select control is a button whose accessible name is the ingredient name
  await page.getByRole('button', { name, exact: true }).click()
}

async function selectMealByName(page, name) {
  await page.getByRole('button', { name: `Select ${name}` }).click()
}

async function run() {
  await access(path.join(root, 'dist', 'index.html')).catch(() => {
    throw new Error('dist/ missing — run `pnpm build` first')
  })
  await mkdir(outDir, { recursive: true })

  const preview = startPreview()
  let browser
  const written = []

  try {
    await waitForServer(BASE)

    let launchError = null
    try {
      browser = await chromium.launch({
        channel: 'msedge',
        headless: true,
      })
      console.log('Using Microsoft Edge (channel: msedge)')
    } catch (err) {
      launchError = err
      console.error('Edge channel failed:', err instanceof Error ? err.message : err)
      console.error('Falling back to bundled Chromium…')
      try {
        browser = await chromium.launch({ headless: true })
        console.log('Using Chromium fallback')
      } catch (fallbackErr) {
        console.error('Chromium fallback also failed:', fallbackErr)
        throw launchError
      }
    }

    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    const page = await context.newPage()

    const goto = async (path) => {
      await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded' })
      await waitAppReady(page)
    }

    // Fresh DB + demo plan/logs
    await goto('/ingredients?demo=1')
    await page.getByRole('heading', { name: 'Ingredients', exact: true }).waitFor()
    // Let ingredient images settle briefly
    await page.waitForTimeout(800)
    await shot(page, '01-ingredients')
    written.push('01-ingredients.png')

    await selectIngredientByName(page, 'Chicken')
    await selectIngredientByName(page, 'Rice')
    await page.getByRole('button', { name: /See meals/ }).waitFor()
    await shot(page, '02-ingredients-selection')
    written.push('02-ingredients-selection.png')

    await page.getByRole('button', { name: /See meals/ }).click()
    await page.getByRole('heading', { name: 'Select Meals' }).waitFor()
    await page.waitForTimeout(500)
    await shot(page, '03-matching-meals')
    written.push('03-matching-meals.png')

    await goto('/meal')
    await page.getByRole('heading', { name: 'Meal', exact: true }).waitFor()
    await page.waitForTimeout(500)
    await shot(page, '04-meal-list')
    written.push('04-meal-list.png')

    await page.getByRole('button', { name: 'Add custom meal' }).click()
    await page.getByRole('dialog', { name: 'Custom meal' }).waitFor()
    await shot(page, '05-custom-meal-form')
    written.push('05-custom-meal-form.png')
    await page.getByRole('dialog', { name: 'Custom meal' }).getByRole('button', { name: 'Close' }).click()
    await page.getByRole('dialog', { name: 'Custom meal' }).waitFor({ state: 'hidden' })

    // Select a meal and open schedule
    await selectMealByName(page, 'Chicken Ball with Rice')
    await page.getByRole('button', { name: /Add to Planar/ }).click()
    await page.getByRole('heading', { name: 'Schedule', exact: true }).waitFor({ timeout: 15_000 })
    await page.waitForTimeout(400)
    await shot(page, '06-schedule')
    written.push('06-schedule.png')

    await goto('/planar')
    await page.waitForTimeout(600)
    await shot(page, '07-planar')
    written.push('07-planar.png')

    await goto('/feeding')
    await page.waitForTimeout(500)
    await shot(page, '08-feeding')
    written.push('08-feeding.png')

    await goto('/tracker')
    await page.waitForTimeout(700)
    await shot(page, '09-tracker')
    written.push('09-tracker.png')

    await goto('/baby')
    await page.waitForTimeout(500)
    await shot(page, '10-my-baby')
    written.push('10-my-baby.png')

    await goto('/settings')
    await page.getByText('Backup & Restore').waitFor()
    await shot(page, '11-settings-backup')
    written.push('11-settings-backup.png')

    console.log(`\nDone — ${written.length} screenshots in docs/ui/`)
  } finally {
    await browser?.close().catch(() => {})
    preview.kill('SIGTERM')
    // Ensure preview exits on Windows
    if (process.platform === 'win32' && preview.pid) {
      spawn('taskkill', ['/pid', String(preview.pid), '/T', '/F'], {
        stdio: 'ignore',
        shell: true,
      })
    }
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
