export async function capture(video: HTMLVideoElement, effects: HTMLCanvasElement,
  background: HTMLImageElement, live: boolean, mirrored: boolean) {
  const output = document.createElement('canvas')
  const width = output.width = effects.width
  const height = output.height = effects.height
  const ctx = output.getContext('2d')!
  const source = live ? video : background
  const w = live ? video.videoWidth : background.naturalWidth
  const h = live ? video.videoHeight : background.naturalHeight
  if (!w || !h || !width || !height) throw Error('Frame unavailable')
  const scale = Math.max(width / w, height / h)
  ctx.save()
  ctx.translate(width / 2, height / 2)
  ctx.scale(live && mirrored ? -scale : scale, scale)
  ctx.drawImage(source, -w / 2, -h / 2)
  ctx.restore()
  ctx.drawImage(effects, 0, 0)
  const blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve))
  if (!blob) throw Error('Encoding failed')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'ordinary-hud-' + Date.now() + '.png'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
