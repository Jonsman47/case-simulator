import { useEffect, useState } from 'react'
import { Disc3 } from 'lucide-react'
import type { KitLibrary } from '../utils/musicQuiz'

export function KitCover({id,library}:{id:string;library:KitLibrary}) {
  const [cover,setCover]=useState<{id:string;url:string}>()
  useEffect(()=>{
    let live=true, url=''
    void library.read(id,'cover').then(bytes=>{
      if (!live) return
      url=URL.createObjectURL(new Blob([bytes],{type:'image/png'}))
      setCover({id,url})
    }).catch(()=>{ /* Keep the disc icon if the local folder is disconnected. */ })
    return ()=>{
      live=false
      if(url) URL.revokeObjectURL(url)
    }
  },[library,id])
  return cover?.id===id ? <img className="kit-cover" alt="" src={cover.url}/> : <Disc3 aria-hidden="true"/>
}
