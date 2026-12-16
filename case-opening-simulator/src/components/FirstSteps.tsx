import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, PackageOpen, Sparkles } from 'lucide-react'
import { confirmLanguage } from '../i18n/language'
import { LanguagePicker } from '../i18n/LanguagePicker'
import { useGame } from '../hooks/useGame'
import { canOpenCaseFromSelection } from '../utils/caseSelection'
import { getInstantSaleQuote } from '../marketplace/marketplace'
import { getOpeningCreditQuote } from '../rewards/dailyRewards'
import { formatCurrency as cash } from '../utils/format'
import { getRarityLabel } from '../utils/itemLabels'
import { AssetImage } from './AssetImage'
import { SortBoxes } from './SortBoxes'
import './firstSteps.css'

export function FirstSteps() {
  const {state, availableCases, openCase, sellItems, dispatch, updateOnboardingState} = useGame()
  const navigate=useNavigate()
  const [picked,setPicked]=useState('')
  const [review,setReview]=useState('')
  const [working,setWorking]=useState(false)
  const kept=state.ui.onboarding.keptItemId
  const [choice,setChoice]=useState('')
  const {casesOpened:count,itemsSold,workJobsCompleted}=state.statistics
  const boxes=availableCases.filter(c=>canOpenCaseFromSelection(c,state)).sort((a,b)=>a.cost-b.cost).slice(0,count>=2?3:1)
  const box=boxes.find(c=>c.id===choice) ?? boxes[0]
  const quote=box && getOpeningCreditQuote(box.cost,state.dailyRewards.openingCredits)
  const latest=state.lastOpenedItems[0]
  const item=state.inventory.find(i=>i.instanceId===(picked || latest?.instanceId))
  const show=!!item && (!!picked || item.instanceId!==kept)
  const value=item && getInstantSaleQuote(item,state.marketValues)
  const receipt=item && item.instanceId===state.openingReceipt?.instanceId ? state.openingReceipt : undefined
  const canPay=quote && quote.cashCost<=state.money
  const milestone=count===0?0:count<3?1:count<5?2:3
  const complete=milestone===3
  function leave(path:string,guided=true) {
    confirmLanguage()
    updateOnboardingState({isDismissed:true,isReviewing:false,isPaused:false,guided})
    dispatch({type:'UPDATE_FEATURE_UNLOCK_STATE',featureUnlocks:{presentedIds:[...state.ui.featureUnlocks.unlockedIds]}})
    navigate(path)
  }
  function work() {
    if(workJobsCompleted>0) leave('/work')
    else setWorking(true)
  }
  return <main className="first-run" data-testid="first-steps">
    <header>
      <strong><PackageOpen size={22}/> Case Opening Simulator</strong>
      <LanguagePicker/>
    </header>
    <div className="first-journey">
      <div className="first-heading"><span>Solo play</span><strong data-onboarding-target="wallet-balance">{cash(state.money)} · <span>Virtual balance</span></strong></div>
      {working ? <section className="first-job"><h2>Sort Boxes</h2><SortBoxes onClose={()=>setWorking(false)}/>{!workJobsCompleted && <button onClick={()=>setWorking(false)}>Back</button>}</section> :
      <section className="first-hero">
        <div className="first-art">
          <div className="first-halo"/>
          <AssetImage key={show?item.instanceId:box?.id} loading="eager" src={show?item.image:box?.image} alt={show?item.finish:box?.name}/>
          <strong>{show?item.weapon+' | '+item.finish:box?.name}</strong>
          {show && <small><span>Rarity</span> · {getRarityLabel(item.rarity)}</small>}
        </div>
        <div className="first-action" aria-live="polite">
          <div className="first-kicker"><Sparkles size={16}/> {show?'Saved in Inventory':complete?'New places to explore':count?'Keep collecting':'Your first case'}</div>
          {show && value ? <>
            <h1>{review===item.instanceId?'Confirm Sale':'Keep or sell?'}</h1>
            {review===item.instanceId ? <>
              <p>Selling removes this copy. Your discovery stays in the Collection Book.</p>
              <button className="first-primary" onClick={()=>{sellItems([item.instanceId],value.value);setReview('');setPicked('')}}>Confirm Sale · {cash(value.value)}</button>
              <button onClick={()=>setReview('')}>Cancel</button>
            </> : <>
              {receipt && <div className="first-receipt" data-testid="opening-receipt">
                <span><span>Cash paid</span> <b>{cash(receipt.cash)}</b></span>
                {receipt.funds>0 && <span><span>Opening Funds</span> <b>{cash(receipt.funds)}</b></span>}
                {receipt.bonus>0 && <span><span>Automatic rewards</span> <b>+{cash(receipt.bonus)}</b></span>}
              </div>}
              <p>A skin is a collectible design. Keep it for your collection or sell it for virtual money.</p>
              <p><span>Estimated value</span> <b>{cash(value.fairMarketValue)}</b></p>
              <button className="first-primary" onClick={()=>{updateOnboardingState({keptItemId:latest?.instanceId});setPicked('')}}>Keep My Skin <Check size={18}/></button>
              <button disabled={item.isLocked} onClick={()=>setReview(item.instanceId)}>Preview sale · {cash(value.value)}</button>
            </>}
          </> : <>
            <h1>{!count?'Start a collection':complete?'Choose your path':count===1?'Your book is open':'Find a new design'}</h1>
            <p>{!count?'Each case gives you one random design. It may be worth less than you spend.':complete?'Try a quest or explore the full case catalog.':count===1?'Every design you find stays in your book, even after a sale.':'Open five cases to discover more ways to collect.'}</p>
            {complete && <button className="first-primary" onClick={()=>leave('/')}>Explore Home <ArrowRight size={18}/></button>}
            {boxes.length>1 && <div className="first-choices">{boxes.map(c=><button key={c.id} aria-pressed={c===box} onClick={()=>setChoice(c.id)}>{c.name} · {cash(c.cost)}</button>)}</div>}
            {canPay && box ? <button className={complete?'':'first-primary'} onClick={()=>{confirmLanguage();setPicked('');setReview('');openCase(box.id,1,{inlineResult:true})}}>Open 1 · {cash(quote.cashCost)} <ArrowRight size={18}/></button> :
              <button className="first-primary" onClick={work}>Earn cash in Work</button>}
            {quote?.creditUsed>0 && <small><span>Opening Funds cover part or all of the price.</span> <b>{cash(quote.creditUsed)}</b></small>}
            {itemsSold>0 && <small>Items sold · {itemsSold}</small>}
          </>}
          {state.lastError && <p role="alert">{state.lastError}</p>}
        </div>
      </section>}
      {!working && <>
      <nav className="first-track" aria-label="Progression">
        {[['Collection Book',1,'/collection-book'],['Quests',3,'/quests'],['Case Licenses',5,'/cases']].map(([label,n,path])=>
          <button key={label} disabled={count<Number(n)} onClick={()=>leave(String(path))}>
            <span>{count>=Number(n)?<Check size={16}/>:Math.min(count,Number(n))+'/'+n}</span>{label}
          </button>)}
      </nav>
      {count>0 && <div className="first-shelf">
        <div className="first-heading"><strong>Inventory · {state.inventory.length}</strong>{(canPay || show) && <button onClick={work}>Earn cash in Work</button>}</div>
        <div className="first-row">{state.inventory.slice(-12).map(i=><button key={i.instanceId} aria-label={i.finish} onClick={()=>{setPicked(i.instanceId);setReview('');setWorking(false)}}><AssetImage alt="" src={i.image}/></button>)}</div>
      </div>}
      <footer>
        <button data-testid="tour" onClick={()=>{confirmLanguage();updateOnboardingState({isReviewing:true})}}>Guided tour</button>
        <button aria-label="Skip beginner tutorial" onClick={()=>leave('/',false)}>Full interface</button>
        <Link to="/online">Online play</Link>
      </footer>
      </>}
    </div>
  </main>
}
