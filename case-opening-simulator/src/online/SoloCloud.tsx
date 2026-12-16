import { useLayoutEffect, useRef, useState } from 'react'
import { createCloudSaveEnvelope, parseCloudSaveEnvelope, storeCloudConflictBackup } from '../cloud/cloudSave'
import { useGame } from '../hooks/useGame'
import type { GameState } from '../data/gameState'
import type { SaveEnvelope } from '../utils/save'
import { formatCurrency } from '../utils/format'
import { request, date } from './client'

type Slot = {actor:string;name:string;revision:number;updated?:number;hasPrevious?:number}
type Choice = 'local' | 'remote'
const button='min-h-11 border border-cs-border px-3 text-sm hover:border-rarity-special'

function Summary({title,state}:{title:string;state:GameState}) {
  return <div className="rounded border border-cs-border p-3">
    <strong>{title}</strong>
    <p>{formatCurrency(state.money)} · {state.statistics.casesOpened} <span>Cases Opened</span> · {state.inventory.length} <span>Items</span></p>
  </div>
}

export function SoloCloud() {
  const {state,dispatch}=useGame()
  const [slot,setSlot]=useState<Slot>()
  const [remote,setRemote]=useState<GameState>()
  const [previous,setPrevious]=useState(false)
  const [choice,choose]=useState<Choice>()
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const actions=useRef<HTMLDivElement>(null)
  // Keep the new choices visible when the comparison changes the height of the page.
  useLayoutEffect(()=>{
    if (slot) actions.current?.scrollIntoView?.({block:'nearest',behavior:'instant'})
  },[slot,choice])
  async function perform(action?:Choice,older=action==='remote' && previous) {
    if(busy)return
    setBusy(true)
    setMessage('')
    setError('')
    try {
      const current=await request<Slot>({op:'solo-info'})
      const version={actor:current.actor,slotRevision:current.revision}
      if((action || older) && (slot?.actor!==current.actor || current.revision!==slot?.revision))
        throw Error('Cloud progress changed. Check again.')
      if(action==='local') {
        const updated=await request<Slot>({op:'solo-save',...version,envelope:createCloudSaveEnvelope(state)})
        setSlot(updated)
        setRemote(state)
        setPrevious(false)
        setMessage('Solo progress saved')
      } else {
        let copy:GameState|undefined
        if(current.revision) {
          const {envelope}=await request<{envelope:SaveEnvelope}>({op:'solo-resume',...version,previous:older})
          try {copy=parseCloudSaveEnvelope(envelope)}
          catch {
            setError('This cloud copy cannot be loaded. Check the previous copy or save this device instead.')
            setSlot(current)
            setPrevious(older)
            setRemote(undefined)
            return
          }
        }
        setPrevious(older)
        if(action==='remote' && copy) {
          storeCloudConflictBackup(current.actor,'local',state)
          dispatch({type:'REPLACE_GAME_STATE',state:copy})
          setMessage('Solo progress restored')
        }
        setRemote(copy)
        setSlot(current)
      }
    } catch(e) {
      setError((e as Error).message)
      setSlot(undefined)
      setRemote(undefined)
    } finally {choose(undefined);setBusy(false)}
  }
  return <fieldset disabled={busy} className="mb-4 grid min-w-0 gap-2 rounded-lg border border-cs-border bg-cs-panel p-3">
    <h3 className="font-semibold">Solo cloud save</h3>
    <p className="text-sm text-cs-muted">Save your solo game before switching devices. This private copy never affects global rankings.</p>
    <div><button className={button} type="button" onClick={()=>void perform()}>Check cloud progress</button></div>
    {slot && <>
      <b translate="no">{slot.name} {slot.updated && !previous && ' · '+date(slot.updated)}</b>
      <div className="grid gap-2 md:grid-cols-2">
        <Summary title="This device" state={state}/>
        {remote && <Summary title={previous?'Previous cloud copy':'Cloud save'} state={remote}/>}
      </div>
      {choice ? <>
        <strong role="status">{choice==='local'?'Replace the cloud copy with this device?':previous?'Replace this device’s solo game with the previous copy?':'Replace this device’s solo game with the cloud copy?'}</strong>
        <p>Money and items will never be combined. Saving keeps one previous cloud copy.</p>
        <div ref={actions} className="flex flex-wrap gap-2 scroll-m-6">
          <button type="button" className={button} onClick={()=>choose(undefined)}>Cancel</button>
          <button type="button" className={button+' text-rarity-special'} onClick={()=>void perform(choice)}>Confirm replacement</button>
        </div>
      </> : <div ref={actions} className="flex flex-wrap gap-2 scroll-m-6">
        {previous
          ? <button type="button" className={button} onClick={()=>void perform()}>Back to latest copy</button>
          : <button type="button" className={button} onClick={()=>slot.revision?choose('local'):void perform('local')}>Save solo progress</button>}
        {remote && <button type="button" className={button} onClick={()=>choose('remote')}>{previous?'Restore previous copy':'Continue from cloud'}</button>}
        {!!slot.hasPrevious && !previous && <button type="button" className={button} onClick={()=>void perform(undefined,true)}>Review previous copy</button>}
      </div>}
    </>}
    {message && <p role="status" className="text-cs-green">{message}</p>}
    {error && <p role="alert" className="text-rarity-special">{error}</p>}
  </fieldset>
}
