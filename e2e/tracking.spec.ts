import { expect, test } from '@playwright/test'
import { fileURLToPath } from 'node:url'

test('real MediaPipe on a synthetic camera stream', async ({ page }) => {
  const supported = await page.evaluate(() => !!HTMLCanvasElement.prototype.captureStream && typeof OffscreenCanvas !== 'undefined')
  test.skip(!supported, 'Browser build lacks the synthetic camera or worker canvas API')
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  await page.route('**/fixture.webp', route => route.fulfill({
    path: fileURLToPath(new URL('./hands.webp', import.meta.url)), contentType: 'image/webp',
  }))
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const image = new Image()
      image.src = '/fixture.webp'
      await image.decode()
      const input = document.createElement('canvas')
      input.width = 960
      input.height = 540
      const ctx = input.getContext('2d')!
      const stream = input.captureStream(15)
      const draw = () => {
        const pose = document.body.dataset.pose
        const w = image.height
        ctx.fillStyle = '#a4a4a4'
        ctx.fillRect(0, 0, 960, 540)
        if (pose === 'pair') {
          ctx.drawImage(image, w * 1.24, 0, w * 0.52, w, 210, 0, 270, 540)
          ctx.save()
          ctx.translate(960, 0)
          ctx.scale(-1, 1)
          ctx.drawImage(image, w * 1.24, 0, w * 0.52, w, 210, 0, 270, 540)
          ctx.restore()
        } else if (pose !== 'blank') {
          ctx.drawImage(image, pose === 'closed' ? w : 0, 0, w, w, 210, 0, 540, 540)
        }
        if (stream.active) requestAnimationFrame(draw)
        else document.body.dataset.released = 'yes'
      }
      draw()
      return stream
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start camera' }).click()
  const title = page.getByRole('heading', { level: 1 })
  const status = page.getByText('Camera live')
  try {
    await expect(status.or(page.getByRole('dialog'))).toBeVisible({ timeout: 25000 })
    await expect(status).toBeVisible({ timeout: 1000 })
  } catch (error) {
    const context = await page.evaluate(() => ({
      graphics: !!new OffscreenCanvas(8, 8).getContext('webgl2'),
      video: document.querySelector('video')?.readyState,
      feedback: document.querySelector('dialog')?.textContent,
    }))
    console.error('Synthetic camera startup failed', context, errors)
    throw error
  }
  await expect(title).toHaveText('Arcane Shield')
  for (const [pose, expected] of [['closed', 'Void Charge'], ['pair', 'Nova Burst'], ['blank', 'Show an open palm to start']]) {
    await page.evaluate(pose => { document.body.dataset.pose = pose }, pose)
    await expect(title).toHaveText(expected)
  }
  await page.getByRole('button', { name: 'Stop camera' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-released', 'yes')
  await expect(page.getByText('Preview mode')).toBeVisible()
  expect(errors).toEqual([])
})
