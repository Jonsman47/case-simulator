import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Blocks, Flag, ShieldCheck, X } from 'lucide-react'
import { AutoSellRulesPanel } from '../components/AutoSellRulesPanel'
import { useGame } from '../hooks/useGame'
import { formatCurrency } from '../utils/format'
import { getRarityLabel, getWearLabel } from '../utils/itemLabels'
import { getAutomationSaleValue } from '../data/gameReducer'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { shouldAutoSell, validBranches } from '../utils/autoSell'
import { AutoSellRuleType, Rarity, WearCondition, type AutoSellRule, type SellBranch, type SellTest } from '../data/models'

const fields = {estimate:'Estimate ($)', quality:'Quality', float:'Float', copies:'Other copies', totalCopies:'Total owned copies', rarity:'Rarity', wear:'Wear'}
function test(field: SellTest['field']): SellTest {
  switch(field){
    case 'wear': return { field, op:'=', value:WearCondition.BattleScarred }
    case 'rarity': return { field, op:'=', value:Rarity.MilSpec }
    case 'totalCopies': return { field, op:'>=', value:'2' }
    case 'copies': return { field, op:'>', value:'0' }
    case 'quality': return { field, op:'<', value:'30' }
    case 'float': return { field, op:'>', value:'0.45' }
    default: return { field, op:'<', value:'1' }
  }
}
function branch(action: SellBranch['action']): SellBranch {
  return { action, join:'all', tests:action==='sell'?[test('estimate')]:[{...test('quality'),op:'>',value:'49'}] }
}
const comparisons = {'<':'<', '<=':'≤', '=':'=', '>=':'≥', '>':'>'}
function describe(t:SellTest) {
  const v=t.field==='wear'?getWearLabel(t.value as WearCondition):t.field==='rarity'?getRarityLabel(t.value as Rarity):t.value
  return fields[t.field]+' '+comparisons[t.op]+' '+v
}

export function AutoSellView() {
  const { state, dispatch, updateSettings, addAutoSellRule, removeAutoSellRule, reorderAutoSellRules, updateAutoSellRule } = useGame()
  const saved=state.autoSellRules.find(r=>r.type===AutoSellRuleType.Program)
  const legacy=!saved && state.autoSellRules.length>0
  const on=state.settings.autoSellEnabled && state.autoSellRules.some(r=>r.enabled)
  const [draft,setDraft]=useState<SellBranch[]>(()=>validBranches(saved?.branches)?saved.branches:[branch('sell')])
  const [fallback,setFallback]=useState<SellBranch['action']>(saved?.fallback ?? 'keep')
  const unchanged=saved?.branches===draft && (saved.fallback ?? 'keep')===fallback
  const [confirm,setConfirm]=useState(false)
  const valid=validBranches(draft)
  const rule=useMemo<AutoSellRule>(()=>({id:'blocks',enabled:true,type:AutoSellRuleType.Program,branches:draft,fallback,
    excludedIds:state.autoSellRules.flatMap(r=>r.excludedIds??[])}),[draft,fallback,state.autoSellRules])
  const preview=useMemo(()=>{
    const protectedIds=new Set(Object.values(state.trophyAssignments).map(a=>a?.itemId))
    const items=state.inventory.filter(item=>!protectedIds.has(item.instanceId) &&
      !state.stickerBook.page?.includes(item.id) &&
      (!state.stickerBook.protectFirst || state.inventory.some(other=>other.id===item.id && other.instanceId!==item.instanceId)) &&
      shouldAutoSell({...item,marketValue:getCurrentItemMarketValue(item,state.marketValues)},[rule],state.inventory))
    const totalValue=items.reduce((sum,item)=>sum+getAutomationSaleValue(state,item),0)
    return {items,totalValue}
  },[state,rule])
  function apply(next:SellBranch[]){ setConfirm(false); setDraft(next) }
  function change(i:number,part:Partial<SellBranch>){ apply(draft.map((b,k)=>k===i?{...b,...part}:b)) }
  function move(i:number,j:number){
    const copy=draft.slice()
    copy.splice(j,0,...copy.splice(i,1))
    apply(copy)
  }
  function save(enable:boolean){
    dispatch({type:'SAVE_SELL_PROGRAM',rule,enable})
    setConfirm(false)
  }
  const sales=state.marketplace.transactions.filter(t=>t.source==='auto-sell').slice(0,10)
  const total=sales.reduce((sum,sale)=>sum+sale.price,0)
  return <section className="mx-auto max-w-5xl space-y-4 pb-8" aria-label="Auto-Sell">
    <header className="flex flex-wrap items-center gap-3"><Blocks className="text-amber-300"/><h1 className="text-xl font-bold">Auto-Sell</h1>
      <span role="status" className={'rounded-full border px-3 py-1 text-sm font-bold '+(on?'border-cs-green bg-cs-green/10 text-cs-green':'border-cs-border text-cs-muted')}>{on?'On':'Off'} · {legacy?'Classic rules':unchanged?'Saved':'Editing draft'}</span>
      {on && <button className="ml-auto text-sm text-amber-300" onClick={()=>updateSettings({autoSellEnabled:false})}>Disable Auto-Sell</button>}</header>
    {legacy && <details className="text-sm p-3 bg-cs-panel"><summary>Manage existing rules · Saving blocks will replace these rules</summary>
      <AutoSellRulesPanel inventory={state.inventory} onAddRule={addAutoSellRule} onRemoveRule={removeAutoSellRule} onReorderRules={reorderAutoSellRules} onUpdateRule={updateAutoSellRule} rules={state.autoSellRules}/></details>}
    {on && !legacy && !unchanged && <p className="text-sm text-amber-300">Saved blocks are still running while you edit.</p>}
    <div className="grid md:grid-cols-[1.4fr_1fr] gap-4 items-start text-sm">
      <div className="block-board">
        <div className="puzzle trigger"><Flag size={16}/> When a case drops a skin</div>
        {draft.map((b,i)=><div key={i} className="puzzle branch" draggable onDragStart={e=>e.dataTransfer.setData('text/branch',String(i))} onDragOver={e=>e.preventDefault()} onDrop={e=>{ const from=e.dataTransfer.getData('text/branch'); if(from && draft[+from]) move(+from,i) }}>
          <div className="flex flex-wrap gap-2 items-center">{i?'Else if':'If'} {b.tests.length===1 ? 'this condition matches' : <select aria-label="Match conditions" value={b.join} onChange={e=>change(i,{join:e.target.value as SellBranch['join']})}><option value="all">All conditions match (AND)</option><option value="any">At least one matches (OR)</option></select>}
            <button className="ml-auto" disabled={!i} aria-label="Move up" onClick={()=>move(i,i-1)}><ArrowUp size={16}/></button>
            <button disabled={i===draft.length-1} aria-label="Move down" onClick={()=>move(i,i+1)}><ArrowDown size={16}/></button>
            <button aria-label="Delete rule" onClick={()=>apply(draft.filter((_,k)=>k!==i))}><X size={16}/></button></div>
          {b.tests.map((t,j)=>{
            const patch=(part:Partial<SellTest>)=>change(i,{tests:b.tests.map((old,k)=>k===j?{...old,...part}:old)})
            return <div key={j} className="predicate">
              <select aria-label="Condition" value={t.field} onChange={e=>patch(test(e.target.value as SellTest['field']))}>{Object.entries(fields).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>
              {t.field==='rarity'||t.field==='wear'?<>is<select aria-label="Match" value={t.value} onChange={e=>patch({value:e.target.value})}>{t.field==='rarity'?Object.values(Rarity).map(r=><option key={r} value={r}>{getRarityLabel(r)}</option>):Object.values(WearCondition).map(w=><option key={w} value={w}>{getWearLabel(w)}</option>)}</select></>:<>
                <select aria-label="Compare" value={t.op} onChange={e=>patch({op:e.target.value as SellTest['op']})}>{Object.entries(comparisons).map(([op,symbol])=><option key={op} value={op}>{symbol}</option>)}</select>
                <input aria-label="Threshold" inputMode="decimal" value={t.value} onChange={e=>patch({value:e.target.value})}/></>}
              {b.tests.length>1 && <button aria-label="Remove condition" onClick={()=>change(i,{tests:b.tests.filter((_,k)=>k!==j)})}><X size={16}/></button>}
            </div>})}
          <div className="flex gap-2 items-center flex-wrap"><button onClick={()=>change(i,{tests:[...b.tests,test('copies')]})}>+ Condition</button>
            <select className={'ml-auto '+b.action} aria-label="Action" value={b.action} onChange={e=>change(i,{action:e.target.value as SellBranch['action']})}><option value="sell">Sell instantly</option><option value="keep">Keep skin</option></select></div>
        </div>)}
        <div className="puzzle end"><select aria-label="Fallback action" value={fallback} className={fallback}
          onChange={e=>{setConfirm(false);setFallback(e.target.value as SellBranch['action'])}}>
          <option value="keep">Otherwise Keep</option><option value="sell">Otherwise Sell</option>
        </select></div>
        {draft.some(b=>b.tests.some(t=>t.field==='copies'||t.field==='totalCopies')) && <p className="mt-4 text-xs">Total owned copies includes the new drop. Other copies excludes it. All wear levels count. Each drop is checked in opening order.</p>}
        <div className="flex gap-3 mt-6"><button className="chip-btn" onClick={()=>apply([...draft,branch('sell')])}>+ Sell rule</button><button className="chip-btn" onClick={()=>apply([branch('keep'),...draft])}>+ Keep first</button></div>
      </div>
      <aside className="grid gap-3 bg-cs-panel p-4 rounded-lg">
        <h2 className="font-semibold text-base">Preview · first match wins</h2>
        {draft.map((b,i)=><p key={i}><strong className={b.action==='sell'?'text-amber-300':'text-cyan-300'}>{i+1} · {b.action==='sell'?'Sell':'Keep'}</strong> if {b.tests.map(describe).join(b.join==='all'?' and ':' or ')}</p>)}
        <p className={fallback==='sell'?'font-semibold text-amber-300':'text-cyan-300'}>{fallback==='sell'?'Sell every other eligible drop.':'Keep all other drops.'}</p>
        <p className="text-cs-muted flex gap-2"><ShieldCheck size={18} className="shrink-0 text-cs-green"/>Always keep locked items, favorites, stickered skins, trophies, exceptional patterns, Factory New, special items, StatTrak and Souvenirs. Personal page protections also apply.</p>
        {valid?<details className="border-y border-cs-border py-3"><summary className="cursor-pointer">Test on inventory · {preview.items.length} sales · {formatCurrency(preview.totalValue)}</summary>
          <p className="text-xs text-cs-muted">Each skin is tested as a new drop against the rest of your inventory.</p><div className="max-h-44 overflow-auto">{preview.items.map(s=><p key={s.instanceId}>{s.weapon} | {s.finish} · {s.floatValue.toFixed(5)}</p>)}</div></details>:<p role="alert">Add a valid rule. Use positive numbers or zero, float up to 1 and quality up to 100.</p>}
        <p className="text-cs-muted">Only future case drops can sell. You receive 85% of each estimated value after a 15% deduction. Current inventory stays untouched.</p>
        {confirm?<><p className="text-amber-300">{legacy?'Replace all classic rules? ':''}{fallback==='sell'?'Sell even when no rule matches?':'Start selling matching drops immediately?'}</p><button className="prime-btn" onClick={()=>save(true)}>Confirm &amp; activate</button><button onClick={()=>setConfirm(false)}>Cancel</button></>:<>
          {on && unchanged ? <p role="status" className="rounded-lg border border-cs-green bg-cs-green/10 p-3 font-semibold text-cs-green">✓ Auto-Sell is active for future openings</p> : <>
            <button disabled={!valid} className="prime-btn" onClick={()=>setConfirm(true)}>Review &amp; activate</button>
            <button disabled={!valid} onClick={()=>save(false)}>{legacy?'Replace classic rules and switch off':'Save with Auto-Sell off'}</button>
          </>}
        </>}
      </aside>
    </div>
    <section className="border border-cs-border bg-cs-panel p-4"><h2 className="font-semibold">Recent Auto-Sales</h2><p className="mt-1 text-sm text-cs-muted">Total Cash Received from recent recorded sales: {formatCurrency(total)}</p>{sales.length ? <ul className="mt-3 divide-y divide-cs-border text-sm">{sales.map((sale) => <li className="flex flex-wrap justify-between gap-2 py-2" key={sale.id}><span>{sale.item.weapon} | {sale.item.finish}</span><span>{formatCurrency(sale.price)} · {new Date(sale.createdAt).toLocaleString()}</span></li>)}</ul> : <p className="mt-3 text-sm text-cs-muted">No automatic sales yet.</p>}</section>
  </section>
}
