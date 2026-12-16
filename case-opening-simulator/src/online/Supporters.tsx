import {useEffect,useState} from 'react'
import {Heart} from 'lucide-react'
import {request} from './client'

export function Supporters(){
  const [names,setNames]=useState<string[]>()
  useEffect(()=>{
    let current=true
    const load=()=>void request<string[]>({op:'credits'}).then(list=>{if(current)setNames(list)}).catch(()=>{if(current)setNames([])})
    load()
    const timer=setInterval(load,60000)
    return ()=>{current=false;clearInterval(timer)}
  },[])
  return <section className="rounded-xl border border-cs-amber/40 bg-gradient-to-br from-cs-amber/10 to-cs-surface p-6 text-center">
    <Heart className="mx-auto mb-2 text-cs-amber" size={22}/>
    <h2 className="text-xl font-semibold">Our supporters</h2>
    <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-cs-muted">Thank you for giving me more time to build this game. Every new collection and every little improvement owes something to you.</p>
    {!!names?.length && <ul className="mt-4 flex flex-wrap justify-center gap-3">{names.map(n=><li className="rounded-full border border-cs-amber/30 bg-cs-bg px-4 py-2 font-semibold text-cs-amber" key={n} translate="no">{n}</li>)}</ul>}
  </section>
}
