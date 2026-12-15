import { Fragment, useSyncExternalStore } from 'react'
import patterns from './patterns.json'

export const languages = {en:'English',fr:'Français',de:'Deutsch',es:'Español',pt:'Português',ru:'Русский'}
export type Language = keyof typeof languages
const key = 'simulator.language'
const listeners = new Set<()=>void>()
const packs = import.meta.glob<Record<string,string>>('./messages/*.json',{import:'default'})
let locale:Language = 'en'
let dictionary:Record<string,string> = {}
let request = 0
const cache = new Map<string,string>()
function subscribe(fn:()=>void) {
  listeners.add(fn)
  return ()=>{listeners.delete(fn)}
}
export function useLanguage() {return useSyncExternalStore(subscribe,()=>locale,()=>'en' as Language)}
export function preferredLanguage():Language {
  try {
    const saved = localStorage.getItem(key)
    if(saved && Object.hasOwn(languages,saved))return saved as Language
  } catch { /* Saving disabled */ }
  for(const name of navigator.languages ?? [navigator.language]){
    const language = name.toLowerCase().split('-')[0]
    if(Object.hasOwn(languages,language))return language as Language
  }
  return 'en'
}
export function confirmLanguage() {
  try { localStorage.setItem(key,locale) } catch { /* Session only */ }
}
export async function activate(next:Language, persist=true) {
  const token = ++request
  const pack = next==='en'?{}:await packs['./messages/'+next+'.json']()
  if (token!==request) return
  locale=next
  dictionary=pack
  cache.clear()
  document.documentElement.lang=next
  document.title=translate('Case Opening Simulator')
  if(persist)confirmLanguage()
  for(const fn of listeners)fn()
}

// Match the literal parts of authored template strings. Amounts, catalog
// names and user-entered values stay intact and are never sent off device.
const catalogTemplates = new Set([
  '{0} Specialist', '{0} Complete', 'Discover every catalog {0} finish.', 'Discover every skin in {0}.',
])
const templates = patterns.map(pattern=>{
  const parts=pattern.split('@@')
  const escaped=parts.map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))
  const key = parts.map((p,i)=>i===0?p:'{'+(i-1)+'}'+p).join('')
  return {parts, key, re:new RegExp('^'+escaped.join('(.{1,100}?)')+'$'), prefix:parts[0]}
}).sort((a,b)=>b.prefix.length-a.prefix.length || b.parts.at(-1)!.length-a.parts.at(-1)!.length)
const templateGroups = new Map<string,typeof templates>()
for(const template of templates) {
  const key = template.prefix.slice(0,1)
  const group = templateGroups.get(key) ?? []
  group.push(template)
  templateGroups.set(key,group)
}
function lookup(text:string) {
  const key = text.trim().replace(/\s+/g,' ')
  const entry=Object.hasOwn(dictionary,key)?dictionary[key]:undefined
  if(!entry) return text
  return text.replace(text.trim(),()=>entry)
}
export function message(template: string, ...args: (string|number)[]) {
  return lookup(template).replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)]))
}
export function translate(text:string): string {
  if(locale==='en'||!/[a-zA-Z]{2}/.test(text))return text
  if(cache.has(text))return cache.get(text)!
  // Some controls wrap a dynamic title. Translate the whole label in the
  // language's own word order, while keeping data-ui-label stable for guides.
  const normalized = text.trim()
  if(Object.hasOwn(dictionary,normalized)) return lookup(text)
  const opening = normalized.match(/^Open (\d+)$/)
  if (opening) return message('Open {0}', opening[1])
  const job = normalized.match(/^(Play |Close )(.+)$|^(.+) minigame$/)
  if(job && Object.hasOwn(dictionary,job[2] ?? job[3])) {
    const template = job[3] ? '{0} minigame' : job[1]+'{0}'
    return message(template,lookup(job[2] ?? job[3]))
  }
  if(normalized.includes(' | ') && !/^(Select|Inspect|Sell) /.test(normalized)) return text
  let result=lookup(text)
  if(result===text && !Object.hasOwn(dictionary,text) && text.length<500){
    const candidates = templateGroups.get(text[0]) ?? []
    const generic = templateGroups.get('') ?? []
    for(const {parts,key,re,prefix} of [...candidates,...generic]){
      if(!text.startsWith(prefix))continue
      const match=re.exec(text)
      if(!match)continue
      if (Object.hasOwn(dictionary,key)) {
        const values = match.slice(1)
        result=message(key,...(catalogTemplates.has(key) ? values : values.map(lookup)))
        break
      }
      result=parts.map((p,i)=>lookup(p)+(match[i+1]?lookup(match[i+1]):'')).join('')
      if(result!==text) break
    }
    if(result===text) result=text.replace(/^(\s*(?:[$€]?\d[\d,.]*%?\s+)?)([A-Za-z].*?)(\s*[·→:]?\s*)$/,(_,before,word,after)=>before+lookup(word)+after)
    if(result===text) result=text.split(/( · | — | \| |: |\n)/).map(lookup).join('')
  }
  if(cache.size>=10000)cache.clear()
  cache.set(text,result)
  return result
}

// Translate at the native element boundary. Values, keys and component inputs
// remain in the original language, including player names and form state.
export function localProps(type:unknown, props:Record<string,unknown>) {
  if(!props || props.translate==='no')return props
  if(typeof type!=='string'){
    // Link renders its children directly. Fragments have no host element.
    if(locale==='en' || (type!==Fragment && !(typeof type==='object' && type && 'render' in type)))return props
    const literal=(v:unknown)=>typeof v==='string'?translate(v):v
    return {...props,children:Array.isArray(props.children)?props.children.map(literal):literal(props.children)}
  }
  const source=props['aria-label']
  if(locale==='en' && !source && !props.placeholder)return props
  const out={...props}
  if(source)out['data-ui-label']=source
  if(props.placeholder)out['data-ui-placeholder']=props.placeholder
  if(locale==='en')return out
  for(const field of ['title','placeholder','aria-label','alt','aria-description']){
    if(typeof out[field]==='string')out[field]=translate(out[field])
  }
  if(type==='option' && props.value===undefined && typeof props.children==='string')out.value=props.children
  const child=(v:unknown)=>typeof v==='string'?translate(v):v
  out.children=Array.isArray(props.children)?props.children.map(child):child(props.children)
  return out
}
