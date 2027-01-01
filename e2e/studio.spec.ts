import { test, expect, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const byTitle = (page: Page) => page.getByRole('heading', { level: 1 })

test('local preview, controls, keyboard, dialog focus and settings persistence', async ({ page }) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', request => requests.push(request.url()))
  const response = await page.goto('/')
  expect(response?.headers()['permissions-policy']).toContain('microphone=()')
  expect(response?.headers()['content-security-policy']).toContain("connect-src 'self'")
  await expect(byTitle(page)).toHaveText('Arcane Shield')
  await button(page, 'Previous spell').click()
  await expect(byTitle(page)).toHaveText('Nova Burst')
  await page.keyboard.press('ArrowRight')
  await expect(byTitle(page)).toHaveText('Arcane Shield')
  await button(page, 'Gesture guide').click()
  await button(page, 'Preview Void Charge').click()
  await expect(byTitle(page)).toHaveText('Void Charge')
  await button(page, 'Pause animation').click()
  await button(page, 'Settings').click()
  await page.getByRole('switch', { name: 'Particles' }).click()
  await button(page, 'Dark theme, switch to light').click()
  await page.getByRole('slider').press('ArrowLeft')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(button(page, 'Settings')).toBeFocused()
  await page.reload()
  await expect(button(page, 'Play animation')).toBeVisible()
  await expect(page.locator('main')).toHaveClass(/light/)
  await button(page, 'Settings').click()
  await expect(page.getByRole('slider')).toHaveValue('95')
  await expect(page.getByRole('switch', { name: 'Particles' })).not.toBeChecked()
  expect(requests.every(url => url.startsWith('http://127.0.0.1:4189/'))).toBe(true)
  expect(requests.some(url => /\.task|\.wasm|detector\.worker/.test(url))).toBe(false)
  expect(errors).toEqual([])
})

test('camera denial, retry and preview recovery', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: {
      getUserMedia: async () => { throw new DOMException('Blocked', 'NotAllowedError') },
    } })
  })
  await page.goto('/')
  await button(page, 'Start camera').click()
  await expect(page.getByRole('dialog')).toContainText('blocked')
  await button(page, 'Try again').click()
  await expect(page.getByRole('dialog')).toContainText('blocked')
  await button(page, 'Stay in preview').click()
  await expect(page.getByText('Preview mode')).toBeVisible()
  await button(page, 'Next spell').click()
  await expect(byTitle(page)).toHaveText('Void Charge')
})

test('without camera support the preview remains usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined })
  })
  await page.goto('/')
  await button(page, 'Start camera').click()
  await expect(page.getByRole('dialog')).toContainText('supported browser')
  await page.keyboard.press('Escape')
  await button(page, 'Nova Burst').click()
  await expect(byTitle(page)).toHaveText('Nova Burst')
})

test('reduced motion and responsive controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(button(page, 'Play animation')).toBeVisible()
  for (const [width, height] of [[320,568], [390,844], [768,1024], [844,390], [1366,768]]) {
    await page.setViewportSize({ width, height })
    await button(page, 'Next spell').click()
    await expect(button(page, 'Start camera')).toBeInViewport({ ratio: 1 })
    const fits = await page.evaluate(() => document.body.scrollWidth <= innerWidth &&
      document.body.scrollHeight <= innerHeight &&
      Array.from(document.querySelectorAll('button')).every(b => {
        const { x, y, width, height } = b.getBoundingClientRect()
        return !width || b.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      }))
    expect(fits, width + ' × ' + height).toBe(true)
  }
})

test('downloads a composed snapshot with the effect visible', async ({ page }) => {
  await page.goto('/')
  // A bright center distinguishes an actual composite from a blank frame or backdrop.
  await expect.poll(() => page.evaluate(() => {
    const surface = document.querySelector('canvas')
    if (!surface || surface.width < 1) return 0
    const pixel = document.createElement('canvas').getContext('2d')!
    pixel.drawImage(surface, surface.width / 2, surface.height * 0.407, 2, 2, 0, 0, 1, 1)
    return pixel.getImageData(0, 0, 1, 1).data[0]
  })).toBeGreaterThan(180)
  const event = page.waitForEvent('download', { timeout: 12000 })
  await button(page, 'Save snapshot').click()
  const file = await event
  expect(file.suggestedFilename()).toMatch(/^ordinary-hud-\d+\.png$/)
  expect(await file.failure()).toBeNull()
})

test('axe checks the stage, gesture guide and settings', async ({ page }) => {
  await page.goto('/')
  const audit = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(v => [v.id, v.nodes.map(n => n.failureSummary)])).toEqual([])
  }
  await audit()
  await button(page, 'Gesture guide').click()
  await audit()
  await page.keyboard.press('Escape')
  await button(page, 'Settings').click()
  await audit()
  await button(page, 'Dark theme, switch to light').click()
  await audit()
})
