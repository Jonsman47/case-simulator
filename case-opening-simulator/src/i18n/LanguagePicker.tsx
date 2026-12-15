import { useState } from 'react'
import { activate, languages, useLanguage, type Language } from './language'
export function LanguagePicker(){
  const language=useLanguage()
  const [failed,setFailed]=useState(false)
  return <label className="flex flex-wrap items-center justify-between gap-2 text-sm text-cs-text">
    Language
    <select value={language} className="min-h-10 rounded border border-cs-border bg-cs-surface px-3 text-cs-text" onChange={event=>void activate(event.target.value as Language).catch(()=>setFailed(true))}>
      {Object.entries(languages).map(([id,name])=><option translate="no" key={id} value={id}>{name}</option>)}
    </select>
    {failed && <span role="alert">Language download failed. Try again.</span>}
  </label>
}
