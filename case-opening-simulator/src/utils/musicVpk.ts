import type { Kit, KitLibrary } from './musicQuiz'

// The same bounded reader works with File.slice in a browser and with the
// optional local Vite server. Only the VPK index and requested ranges are read.
export type ReadRange = (name: string, offset: number, length: number) => Promise<ArrayBuffer>
type Entry = {file: string; offset: number; length: number}
const items = 'scripts/items/items_game.txt'
const english = 'resource/csgo_english.txt'
const decoder = new TextDecoder()
const indexName = 'pak01_dir.vpk'

function check(ok: unknown): asserts ok {
  if (!ok) throw Error('Missing or unsupported CS2 music data')
}

async function indexVpk(read: ReadRange) {
  const header = new DataView(await read(indexName,0,28))
  check(header.getUint32(0,true)===0x55aa1234 && header.getUint32(4,true)===2)
  const size = header.getUint32(8,true)
  check(size>0 && size<32*1024*1024)
  const tree = new Uint8Array(await read(indexName,28,size))
  const view = new DataView(tree.buffer)
  const entries = new Map<string,Entry>()
  let p = 0
  function string(needed = true) {
    const end = tree.indexOf(0,p)
    check(end>=p)
    const result = needed ? decoder.decode(tree.subarray(p,end)) : end!==p ? '-' : ''
    p=end+1
    return result
  }
  for (let ext; (ext=string());) {
    const supported = ['txt','vsnd_c','vsndevts_c','vtex_c'].includes(ext)
    for (let dir; (dir=string(supported));) {
      const match = dir==='scripts/items' || dir==='resource' || dir==='panorama/images/econ/music_kits' ||
        /^(sounds|soundevents)\/music\/\w+$/.test(dir)
      for (let base; (base=string(match));) {
        const preload = view.getUint16(p+4,true)
        check(view.getUint16(p+16,true)===0xffff)
        if (match && !preload) {
          const part = view.getUint16(p+6,true)
          if (part!==0x7fff) entries.set(dir+'/'+base+'.'+ext,{
            file:'pak01_'+String(part).padStart(3,'0')+'.vpk',
            offset:view.getUint32(p+8,true),length:view.getUint32(p+12,true),
          })
        }
        p+=18+preload
      }
    }
  }
  return entries
}

// Each Valve item points to an English credit, an inventory image and a
// music event namespace. Never join these tables by position or fuzzy title.
export function kitDefinitions(schema: string, language: string) {
  const names = new Map<string,string>()
  for (const [,key,value] of language.matchAll(/"(musickit_\w+)"\s*"((?:[^"\\]|\\.)*)"/gi)) {
    names.set(key.toLowerCase(),value.replace(/\\"/g,'"'))
  }
  const result: Kit[] = []
  for (const section of schema.split('"music_definitions"').slice(1)) {
    const block=section.split(/^[ \t]*\}[ \t]*$/m) // definitions contain flat key/value pairs
    for (const part of block) {
      const fields = part.match(/^\s*(?:\{\s*)?"(\d+)"\s*\{([^{}]*)$/)
      if (!fields) break
      const number=Number(fields[1])
      const row = new Map([...fields[2].matchAll(/"(\w+)"\s*"([^"]+)"/g)].map(m=>[m[1],m[2]]))
      const id=row.get('name')
      const key=row.get('loc_name')?.slice(1).toLowerCase()
      if (!id || !key || !/^\w+$/.test(id) || row.get('image_inventory')!=='econ/music_kits/'+id) continue
      // The English file uses one CS:GO label for the two default recordings.
      const label = names.get(key) ?? (id==='valve_02' && key==='musickit_valve_csgo_02'
        ? names.get('musickit_valve_csgo_01') : undefined)
      if (!label) continue
      // King, Scar and Work Hard, Play Hard contain commas in the title.
      const split=label.indexOf(id==='scarlxrd_01' || id==='laurashigihara_01' ? ': ' : ', ')
      if (split>0 && split+2<label.length) {
        result.push({id,number,artist:label.slice(0,split),title:label.slice(split+2)})
      }
    }
  }
  return result.sort((a,b)=>a.number-b.number)
}

// Checked against both Music.MVPPreview and Music.MVPAnthem in CS2's
// game_sounds_music events. Other kits also contain unused _02/_03 files.
// Never select an alternate merely because it exists in the archive.
const alternateOdds = new Map<string,number>([
  ['alrt_01',.2], ['altare_01',.2], ['borne_01',.2], ['pirapus_01',.2],
  ['repiet_01',.2], ['shockone_01',.2], ['starjunk95_01',.2],
  ['alleycvt_01',.5], ['arcando_01',.5], ['djdiesel_01',.5], ['fool_01',.5],
  ['noisestorm_01',.5], ['pegboardnerds_01',.5], ['tristam_braken_01',.5], ['vicetone_01',.5],
])

function anthem(id:string, alternate=false) {
  return 'sounds/music/'+id+'/roundmvpanthem_'+(alternate?'02':'01')+'.vsnd_c'
}

export async function openMusicLibrary(read: ReadRange): Promise<KitLibrary> {
  const index = await indexVpk(read)
  async function bytes(path: string, limit: number) {
    const ref=index.get(path)
    check(ref && ref.length>0 && ref.length<=limit)
    const data=await read(ref.file,ref.offset,ref.length)
    check(data.byteLength===ref.length)
    return data
  }
  const [schema,language] = await Promise.all([items,english].map(async f=>decoder.decode(await bytes(f,20*1024*1024))))
  const cover=(id:string)=>'panorama/images/econ/music_kits/'+id+'_png.vtex_c'
  const kits=kitDefinitions(schema,language).filter(({id})=>index.has(anthem(id)) && index.has(cover(id)) &&
    index.has('soundevents/music/'+id+'/game_sounds_music.vsndevts_c'))
  for (const kit of kits) {
    const chance=alternateOdds.get(kit.id)
    if (chance && index.has(anthem(kit.id,true))) kit.alternateChance=chance
  }
  const ids=new Set(kits.map(k=>k.id))
  check(ids.size===kits.length && new Set(kits.map(k=>k.title.toLowerCase())).size>=5)
  return {kits, async read(id,kind) {
    check(ids.has(id))
    if (kind!=='cover') {
      const alternate=kind==='alternate'
      check(!alternate || alternateOdds.has(id))
      // The VSND payload is the standalone MVP cue. Preserve the opening
      // transient and the natural ending, even on very short anthems.
      const sound=await bytes(anthem(id,alternate),1024*1024)
      const view=new DataView(sound)
      const start=view.getUint32(0,true)
      check(start>=16 && (view.getUint16(start)&0xfffe)===0xfffa)
      return sound.slice(start)
    }
    const texture=await bytes(cover(id),1024*1024)
    const view=new DataView(texture)
    const start=view.getUint32(0,true)
    check(view.getUint32(start)===0x89504e47 && view.getUint32(start+4)===0x0d0a1a0a)
    return texture.slice(start)
  }}
}
