import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'

// The footage is mostly stationary between clicks. Render the cursor on a fixed
// clock so slow test machines and asset loading never change the timing.
export async function encode(studio, name, shots) {
  const dir = 'src/assets/tutorial'
  await mkdir(dir, { recursive: true })
  const fps = 24
  const frames = await studio.evaluate(async ({ shots, fps }) => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 256
    const ctx = canvas.getContext('2d')
    ctx.scale(2, 2)
    ctx.imageSmoothingQuality = 'high'
    const scenes = await Promise.all(shots.map(async ({ image, point, hold }) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + image
      await img.decode()
      const scale = Math.min(300 / img.width, 110 / img.height, .92)
      const w = Math.round(img.width * scale)
      const h = Math.round(img.height * scale)
      const x = (320 - w) / 2
      const y = (128 - h) / 2
      const target = point && [x + w * point[0], y + h * point[1]]
      return { img, x, y, w, h, target, duration: Math.round(fps * (hold ?? (point ? shots.length > 2 ? 1.5 : 1.8 : 1.55))) }
    }))
    const smooth = n => {
      const v = Math.max(0, Math.min(n, 1))
      return v * v * (3 - 2 * v)
    }
    const backdrop = ctx.createRadialGradient(160, 68, 0, 160, 68, 178)
    backdrop.addColorStop(0, '#1c2737')
    backdrop.addColorStop(1, '#090e16')
    function draw(scene, time) {
      const { img, x, y, w, h, target } = scene
      ctx.fillStyle = backdrop
      ctx.fillRect(0, 0, 320, 128)
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, 5)
      ctx.clip()
      ctx.drawImage(img, x, y, w, h)
      ctx.restore()
      if (!target) return
      const [tx, ty] = target
      const t = smooth((time - .13) / .86)
      const age = time - 1.04
      const reach = tx < 160 ? 78 : -78
      ctx.save()
      ctx.translate(tx + (1 - t) * reach, ty + (1 - t) * (ty < 76 ? 31 : -28) - 6 * Math.sin(Math.PI * t))
      if (age >= 0 && age < .42) {
        ctx.save()
        ctx.globalAlpha *= 1 - smooth(age / .42)
        ctx.beginPath()
        ctx.arc(0, 0, 5 + 21 * smooth(age / .42), 0, 2 * Math.PI)
        ctx.fillStyle = '#ffcb4433'
        ctx.fill()
        ctx.strokeStyle = '#ffdc6b'
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.restore()
      }
      const press = 1 - .24 * (1 - smooth(Math.abs(age) / .18))
      ctx.scale(press, press)
      ctx.shadowBlur = 7
      ctx.shadowColor = '#000b'
      ctx.shadowOffsetY = 3
      ctx.lineWidth = 1.65
      ctx.lineJoin = 'round'
      const pointer = new Path2D('M0 0 L3 20 L8 15 L12 23 L16 21 L12 13 L19 12 Z')
      ctx.strokeStyle = '#060b13'
      ctx.fillStyle = '#fff'
      ctx.fill(pointer)
      ctx.stroke(pointer)
      ctx.restore()
    }
    window.drawFrame = frame => {
      let i = 0
      while (frame >= scenes[i].duration) frame -= scenes[i++].duration
      const scene = scenes[i]
      draw(scene, frame / fps)
      const remaining = scene.duration - frame
      const fade = Math.min(scene.duration / 2, i === scenes.length - 1 ? 8 : 5)
      if (remaining < fade) {
        ctx.globalAlpha = smooth(1 - remaining / fade)
        draw(scenes[(i + 1) % scenes.length], 0)
        ctx.globalAlpha = 1
      }
      return canvas.toDataURL().split(',')[1]
    }
    return scenes.reduce((n, scene) => n + scene.duration, 0)
  }, { shots, fps })
  const ffmpeg = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps),
    '-i', '-', '-an', '-c:v', 'libvpx-vp9', '-threads', '4', '-row-mt', '1', '-speed', '4',
    '-b:v', '0', '-crf', '30', '-pix_fmt', 'yuv420p', dir + '/' + name + '.webm'],
    { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true })
  const done = once(ffmpeg, 'close')
  for (let i = 0; i < frames; i++) {
    const data = await studio.evaluate(i => window.drawFrame(i), i)
    if (!ffmpeg.stdin.write(Buffer.from(data, 'base64'))) await once(ffmpeg.stdin, 'drain')
  }
  ffmpeg.stdin.end()
  if ((await done)[0] !== 0) throw new Error('Encoding failed for ' + name)
  console.log(name, frames, 'frames')
}
