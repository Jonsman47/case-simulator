import {
  CanvasTexture, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, OrthographicCamera,
  Raycaster, Scene, SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three'
import { TrackballControls } from 'three/addons/controls/TrackballControls.js'
import type { AppliedSticker, SkinInstance } from '../data/models'
import { resolvePublicAssetUrl } from '../utils/publicAsset'
import { appliedArt, stickerWidth } from '../utils/stickerArt'
import { stickerBadgeUrl } from './fallbackArt'
import { hasStickerArt, stickerTextureUrl } from './catalog'
import { bitmap, buildSurface } from './surface'

export type Position = Pick<AppliedSticker, 'x' | 'y' | 'side'>
const load = async (url: string) => {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

export async function createScene(
  canvas: HTMLCanvasElement, item: SkinInstance, move: (p: Position) => void,
  fail: (message: string) => void, signal: AbortSignal, showBadge: (visible: boolean) => void,
) {
  const image = await load(resolvePublicAssetUrl(item.image))
  if (signal.aborted) return
  const gl = canvas.getContext('webgl2', { alpha:true, antialias:true })
  if (!gl) throw new Error('WebGL 2 unavailable')
  const renderer = new WebGLRenderer({canvas, context:gl, alpha:true, antialias:true})
  const scene = new Scene()
  const camera = new OrthographicCamera(-1,1,1,-1,.01,10)
  camera.position.set(0,0,2)
  const controls = new TrackballControls(camera, canvas)
  controls.staticMoving = true
  controls.rotateSpeed = 2.4
  controls.zoomSpeed = 1.15
  controls.minZoom = .55
  controls.maxZoom = 6
  const {geometry,art,aspect} = buildSurface(image,item)
  const layers = ['front','back'].map(side => {
    const ctx = bitmap(Math.max(1024,art.width),Math.round(Math.max(1024,art.width)*aspect))
    const texture = new CanvasTexture(ctx.canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy())
    const material = new MeshStandardMaterial({map:texture,roughness:.65,metalness:.1,alphaTest:.16})
    return {side,ctx,texture,material}
  })
  const edge = new MeshStandardMaterial({color:new Color('#454952'),metalness:.5,roughness:.66})
  const mesh = new Mesh(geometry,[...layers.map(l=>l.material),edge])
  const key = new DirectionalLight(0xffefd9,1.35)
  key.position.set(-2,3,4)
  const rim = new DirectionalLight(0xd1e8ff,1.45)
  rim.position.set(1,2,-3)
  scene.add(mesh,key,rim,new HemisphereLight(0xffffff,0xc0c9d9,2.38))

  let frame = 0
  function redraw() {
    if (!frame && !signal.aborted) frame = requestAnimationFrame(() => {
      frame = 0
      controls.update()
      renderer.render(scene,camera)
    })
  }
  const resize = new ResizeObserver(() => {
    const w=canvas.clientWidth, h=canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(w,h,false)
    const halfWidth = Math.max(.59, aspect * .72 * w/h)
    camera.left = -halfWidth
    camera.right = halfWidth
    // Reserve room below the model for camera tools at the default zoom.
    const halfHeight = halfWidth * h/w
    camera.top = halfHeight * .885
    camera.bottom = -halfHeight * 1.115
    camera.updateProjectionMatrix()
    controls.handleResize()
    redraw()
  })
  resize.observe(canvas)

  let placing = false
  let drag: number | undefined
  const ray = new Raycaster()
  function pick(e: PointerEvent) {
    const box = canvas.getBoundingClientRect()
    ray.setFromCamera(new Vector2(2*(e.clientX-box.left)/box.width-1, 1-2*(e.clientY-box.top)/box.height),camera)
    const hit = ray.intersectObject(mesh,false)[0]
    if (!hit?.uv || hit.face?.materialIndex === 2) return
    move({x:hit.uv.x, y:1-hit.uv.y, side:hit.face?.materialIndex === 1 ? 'back' : 'front'})
  }
  // TrackballControls updates only during input. An idle inspector draws no frames.
  const listen = {signal}
  canvas.addEventListener('pointerdown', e => {
    if (!placing || e.button !== 0) return
    e.stopImmediatePropagation()
    canvas.setPointerCapture(e.pointerId)
    drag = e.pointerId
    pick(e)
  },{capture:true,signal})
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === drag && placing) pick(e)
    else redraw()
  },listen)
  canvas.addEventListener('lostpointercapture', () => {drag=undefined},listen)
  canvas.addEventListener('pointerup', redraw,listen)
  canvas.addEventListener('wheel', redraw,listen)
  canvas.addEventListener('webglcontextlost', () => fail('The 3D context was lost. Reopen inspection to retry.'),listen)
  controls.addEventListener('change',redraw)
  controls.addEventListener('start',redraw)

  const textures = new Map<string,HTMLImageElement>()
  const pending = new Set<string>()
  const marked = new Set<string>()
  async function textureFor(sticker: {id:string}) {
    if (!hasStickerArt(sticker.id)) {
      marked.add(sticker.id)
      return load(stickerBadgeUrl(sticker.id))
    }
    try {
      const result = await fetch(stickerTextureUrl(sticker), {signal, mode:'same-origin', credentials:'omit'})
      if (result.ok && result.headers.get('content-type')?.split(';')[0] === 'image/png') {
        const source = URL.createObjectURL(await result.blob())
        try { return await load(source) } finally { URL.revokeObjectURL(source) }
      }
      await result.body?.cancel()
    } catch (error) {
      if (signal.aborted) throw error
    }
    marked.add(sticker.id)
    return load(stickerBadgeUrl(sticker.id))
  }
  let latest: AppliedSticker[] = []
  function paint(placements: AppliedSticker[]) {
    latest = placements
    const decals = appliedArt({...item,appliedStickers:placements})
    showBadge(decals.some(({sticker}) => marked.has(sticker.id)))
    for (const {side,ctx,texture} of layers) {
      const {width:w,height:h} = ctx.canvas
      ctx.clearRect(0,0,w,h)
      ctx.drawImage(art,0,0,w,h)
      for (const {sticker,placement:p} of decals) {
        if (p.side !== side) continue
        const img = textures.get(sticker.id)
        if (!img) {
          if (!pending.has(sticker.id)) {
            pending.add(sticker.id)
            textureFor(sticker).then(result => {
              if (signal.aborted) return
              textures.set(sticker.id,result)
              paint(latest)
            }).catch(() => { if (!signal.aborted) fail('Sticker art unavailable. Check your connection.') })
          }
          continue
        }
        ctx.save()
        ctx.globalCompositeOperation = 'source-atop'
        ctx.translate(p.x*w,p.y*h)
        if (side === 'back') ctx.scale(-1,1)
        ctx.rotate(p.rotation * Math.PI / 180)
        const dw = stickerWidth(item) * w, dh = dw * img.height/img.width
        ctx.drawImage(img,-dw/2,-dh/2,dw,dh)
        ctx.restore()
      }
      texture.needsUpdate = true
    }
    redraw()
  }

  signal.addEventListener('abort', () => {
    resize.disconnect()
    cancelAnimationFrame(frame)
    controls.removeEventListener('change',redraw)
    controls.removeEventListener('start',redraw)
    controls.dispose()
    geometry.dispose()
    edge.dispose()
    for (const layer of layers) { layer.material.dispose(); layer.texture.dispose() }
    renderer.dispose()
  }, {once:true})
  return {
    paint,
    place(enabled: boolean) {
      placing = enabled
      controls.noRotate = enabled
      canvas.style.cursor = enabled ? 'crosshair' : 'grab'
    },
    view(face: 'front'|'back') {
      controls.target.set(0,0,0)
      camera.position.set(0,0,face === 'front' ? 2 : -2)
      camera.up.set(0,1,0)
      camera.lookAt(controls.target)
      redraw()
    },
    zoom(factor: number) {
      camera.zoom = factor ? Math.min(6,Math.max(.55,camera.zoom * factor)) : 1
      camera.updateProjectionMatrix()
      redraw()
    },
  }
}
