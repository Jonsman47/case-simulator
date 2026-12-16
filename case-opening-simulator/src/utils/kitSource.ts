import type { KitLibrary } from './musicQuiz'
import { openMusicLibrary, type ReadRange } from './musicVpk'

// A selected folder is remembered in this tab only, never in the save.
let selected: KitLibrary | undefined

export function currentLibrary() {
  return selected
}

async function fromFolder(read: ReadRange) {
  const library=await openMusicLibrary(read)
  selected=library
  return library
}

export async function connectFolder(folder: FileSystemDirectoryHandle) {
  // Accept the game's root, game/ or game/csgo.
  if (folder.name!=='csgo') {
    if (folder.name!=='game') folder=await folder.getDirectoryHandle('game')
    folder=await folder.getDirectoryHandle('csgo')
  }
  return fromFolder(async(name,start,n)=>{
    const file=await (await folder.getFileHandle(name)).getFile()
    return file.slice(start,start+n).arrayBuffer()
  })
}

export function connectFiles(files: FileList) {
  const parts=new Map(Array.from(files).filter(f=>
    /(?:^|\/)csgo\/pak01_(?:dir|\d+)\.vpk$/i.test(f.webkitRelativePath)
  ).map(f=>[f.name,f]))
  return fromFolder(async(name,start,n)=>{
    const file=parts.get(name)
    if (!file) throw Error()
    return file.slice(start,start+n).arrayBuffer()
  })
}

export async function developerLibrary(): Promise<KitLibrary | undefined> {
  if (!import.meta.env.DEV || import.meta.env.MODE==='test') return
  async function request(path: string) {
    const response=await fetch('/__local_music/'+path,{method:'POST',cache:'no-store',credentials:'omit'})
    if (!response.ok) throw Error()
    return response
  }
  try {
    const kits=await (await request('catalogue')).json()
    if (!Array.isArray(kits) || kits.length<5) return
    return {kits, read:async(id,kind)=>(await request(kind+'/'+id)).arrayBuffer()}
  } catch {
    return undefined
  }
}
