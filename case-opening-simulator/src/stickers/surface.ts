import { BufferGeometry, Float32BufferAttribute } from 'three'
import type { SkinInstance } from '../data/models'
import { definitionIndex } from './definitions'
import { stickerWidth } from '../utils/stickerArt'

export function bitmap(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas.getContext('2d', { willReadFrequently: true })!
}

function crop(image: HTMLImageElement) {
  const src = bitmap(image.naturalWidth, image.naturalHeight)
  src.drawImage(image, 0, 0)
  const { width, height } = src.canvas
  const { data } = src.getImageData(0,0,width,height)
  let x0 = width, x1 = 0, y0 = height, y1 = 0
  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      if (data[(y*width+x)*4+3]<32) continue
      x0 = Math.min(x0,x); x1 = Math.max(x1,x)
      y0 = Math.min(y0,y); y1 = Math.max(y1,y)
    }
  }
  if (x1 <= x0 || y1 <= y0) throw new Error('Empty artwork')
  const box = bitmap(x1-x0+1,y1-y0+1)
  box.drawImage(image,-x0,-y0)
  return box
}

// Chamfer distance to the nearest transparent pixel. The field rounds the
// cross sections and preserves holes, without shipping a mesh for every finish.
function silhouette(ctx: CanvasRenderingContext2D) {
  const { width: w, height: h } = ctx.canvas
  const { data } = ctx.getImageData(0,0,w,h)
  const dist = new Float32Array(w*h)
  for (let i=0;i<dist.length;i++) dist[i] = data[i*4+3] >= 100 ? w : 0
  for (const step of [1,-1]) {
    const row = w * step
    for (let y=1;y<h-1;y++) {
      for (let x=1;x<w-1;x++) {
        const i = step === 1 ? y*w+x : dist.length-1-y*w-x
        dist[i] = Math.min(dist[i], 1+dist[i-step], 1+dist[i-row], 1.414+dist[i-row-1], 1.414+dist[i-row+1])
      }
    }
  }
  return dist
}

function agedFinish(ctx: CanvasRenderingContext2D, item: SkinInstance) {
  const { width: w, height: h } = ctx.canvas
  const pixels = ctx.getImageData(0,0,w,h)
  const {data} = pixels
  let seed = 9847 + (item.paintSeed ?? 0)
  const noise = () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const wear = item.floatValue
  // Small stable scuffs with increased paint loss along exposed contours.
  for (let y=1;y<h-1;y++) {
    for (let x=1;x<w-1;x++) {
      const i = (y*w+x)*4
      if (data[i+3] < 32) continue
      const edge = Math.min(data[i-1],data[i+7],data[i+3-4*w],data[i+3+4*w]) < 200
      const grain = noise()
      const scratch = grain < wear * (edge ? .85 : .042)
      const loss = wear * .21 + (scratch ? .24 + noise() * .46 : 0)
      const metal = scratch ? 106 + noise()*88 : 62
      for (let c=0;c<3;c++) data[i+c] = data[i+c]*(1-loss) + metal*loss
    }
  }
  ctx.putImageData(pixels,0,0)
}

export function buildSurface(image: HTMLImageElement, item: SkinInstance) {
  const art = crop(image)
  const aspect = art.canvas.height / art.canvas.width
  const size = Math.min(360, art.canvas.width, Math.ceil(300/aspect))
  const rows = Math.max(12, Math.round(size*aspect))
  const stride = size + 2
  const ctx = bitmap(stride, rows + 2)
  ctx.drawImage(art.canvas, 1, 1, size, rows)
  const distance = silhouette(ctx)
  const { data } = ctx.getImageData(0,0,stride,rows+2)
  const points: number[] = [], uvs: number[] = []
  const front: number[] = [], back: number[] = [], edges: number[] = []
  const vertices = new Map<number, number>()
  const def = definitionIndex[item.weapon]
  const radius = size * (def >= 4000 ? .067 : def >= 500 ? .021 : stickerWidth(item) * .27)
  function vertex(i: number) {
    const existing = vertices.get(i)
    if (existing !== undefined) return existing
    const index = points.length / 3
    vertices.set(i,index)
    const x = i % stride - 1
    const y = Math.floor(i/stride)-1
    const d = (distance[i] + distance[i-1]+distance[i-stride]+distance[i-stride-1]) / 4
    const t = Math.min(1,d/radius)
    const round = Math.sqrt(t*(2-t))
    const z = (radius * round * (.92 + .08 * Math.min(1,d/(radius*2))) + data[i*4+1] / 1500) / size
    const u = x / size, v = 1 - y / rows
    points.push(u-.5,(v-.5)*aspect,z, u-.5,(v-.5)*aspect,-z)
    uvs.push(u,v,u,v)
    return index
  }
  const boundary = new Map<number, number[]>()
  function wall(a:number,b:number) {
    edges.push(a,b,b+1,a,b+1,a+1)
    for (const [from,to] of [[a,b],[b,a]]) {
      const previous = boundary.get(from) ?? []
      previous.push(to)
      boundary.set(from,previous)
    }
  }
  for (let y=1;y<=rows;y++) {
    for (let x=1;x<=size;x++) {
      const i = y*stride+x
      if (!distance[i]) continue
      const a = vertex(i), b = vertex(i+1), c = vertex(i+stride), d = vertex(i+stride+1)
      front.push(a,c,b,b,c,d)
      back.push(a+1,b+1,c+1,b+1,d+1,c+1)
      if (!distance[i-stride]) wall(a,b)
      if (!distance[i+1]) wall(b,d)
      if (!distance[i+stride]) wall(d,c)
      if (!distance[i-1]) wall(c,a)
    }
  }
  // Smooth the silhouette while preserving narrow regions and all cutouts.
  for (let pass=0; pass<3; pass++) {
    const source = points.slice()
    for (const [a,neighbours] of boundary) {
      if (neighbours.length !== 2) continue
      const [b,c] = neighbours
      for (let i=0; i<6; i++) {
        points[a*3+i] = .5*source[a*3+i] + .25*(source[b*3+i] + source[c*3+i])
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(points,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uvs,2))
  geometry.setIndex([...front,...back,...edges])
  geometry.addGroup(0,front.length,0)
  geometry.addGroup(front.length,back.length,1)
  geometry.addGroup(front.length+back.length,edges.length,2)
  geometry.computeVertexNormals()
  agedFinish(art,item)
  return { geometry, art:art.canvas, aspect }
}
