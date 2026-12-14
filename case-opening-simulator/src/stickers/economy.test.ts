import { describe, expect, it } from 'vitest'
import { decodeHex } from '@csfloat/cs2-inspect-serializer'
import { gameReducer } from '../data/gameReducer'
import { defaultGameState, type GameState } from '../data/gameState'
import { Rarity, WearCondition, type AppliedSticker, type SkinInstance } from '../data/models'
import { SKIN_DEFINITIONS } from '../data/skins'
import { getInstantSaleQuote } from '../marketplace/marketplace'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { generateVirtualListingPage } from '../marketplace/virtualMarket'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { parseGameSaveText, serializeGameState } from '../utils/save'
import { capsules, stickers } from './catalog'
import { capsuleTiers, craftPremium, licenseCost, openingCost, rollSticker, stickerAsk, stickerQuote } from './economy'
import { modelUrl } from './modelView'

const item: SkinInstance = {
  weapon: 'AK-47', finish: 'Asiimov', id: 'studio-test', instanceId: 'original',
  paintSeed: 661, paintIndex: 801, wear: WearCondition.FieldTested, floatValue: .178,
  isLocked:false, isFavorited:false, discoveredAt:1, marketValue:100, baseValue:100, rarity:Rarity.Covert,
  caseIds: [], image:'/test.png',
}
const design = stickers.find(s => s.price >= 30 && s.price < 60)!
const placement: AppliedSticker = { stickerId: design.id, x:.52, y:.33, side:'front', rotation:-32 }
function setup(): GameState {
  return {...defaultGameState, money:500, inventory:[item,{...item,instanceId:'other'}],
    economyLedger:{...defaultGameState.economyLedger,itemCostBasis:{original:100}},
    stickerBook:{...defaultGameState.stickerBook, counts:{[design.id]:6},basis:{[design.id]:180}},
  }
}
function apply(state:GameState, p=placement) {
  return gameReducer(state,{type:'APPLY_STICKER',instanceId:item.instanceId,revision:state.stickerBook.revision,placement:p})
}

describe('sticker progression, valuation and ownership',()=>{
  it('hydrates old saves without granting licenses, rerolling skins or losing progress',()=>{
    const old = JSON.parse(serializeGameState(setup()))
    delete old.state.stickerBook
    const saved = parseGameSaveText(JSON.stringify(old))
    expect(saved.inventory).toEqual(setup().inventory)
    expect(saved.money).toBe(500)
    expect(saved.stickerBook.counts).toEqual({})
    expect(saved.stickerBook.licenses).toEqual([])
    expect(saved.career).toMatchObject({currentRunXp:0})
  })
  it('charges once per license and per committed roll and rejects stale commands',()=>{
    const capsule = capsules[0], capsuleId=capsule.id
    const start=defaultGameState
    const unlock = {type:'LICENSE_CAPSULE' as const,capsuleId,revision:0}
    const open = {type:'OPEN_CAPSULE' as const,capsuleId,roll:.73,revision:1}
    expect(gameReducer(start,{...open,revision:0}).money).toBe(start.money)
    expect(gameReducer({...start,money:0},unlock).stickerBook.licenses).toEqual([])
    const licensed = gameReducer(start,unlock)
    expect(licensed.money).toBeCloseTo(start.money-licenseCost(capsule))
    expect(gameReducer(licensed,{...unlock,revision:1}).money).toBe(licensed.money)
    expect(gameReducer(licensed,{...open,roll:NaN}).money).toBe(licensed.money)
    const awarded=gameReducer(licensed,open)
    expect(awarded.money).toBeCloseTo(licensed.money-openingCost(capsule))
    const restored=parseGameSaveText(serializeGameState(awarded))
    expect(restored.stickerBook.counts).toEqual({[rollSticker(capsule,.73).id]:1})
    expect(restored.stickerBook.licenses).toEqual([capsuleId])
    expect(gameReducer(restored,open).money).toBe(restored.money)
  })
  it('normalizes grades even for skipped tiers, bounds returns and reaches every pool end',()=>{
    for (const c of capsules) {
      const tiers = capsuleTiers(c)
      expect(tiers.reduce((sum,t)=>sum+t.chance,0)).toBeCloseTo(1)
      const expected=tiers.reduce((sum,t)=>sum+t.chance*t.entries.reduce((v,s)=>v+s.price,0)/t.entries.length,0)
      expect(expected).toBeLessThanOrEqual(.75*openingCost(c)+.0001)
      expect(rollSticker(c,0)).toEqual(tiers[0].entries[0])
      expect(rollSticker(c,.99999999)).toEqual(tiers.at(-1)?.entries.at(-1))
    }
    const roles = capsules.find(c=>c.name.includes('Team Roles'))!
    expect(capsuleTiers(roles)[1].chance).toBeCloseTo(1/26)
  })
  it('uses the game market clock and rejects stale prices and empty-stack sales',()=>{
    const tick=1734000000000
    const initial={...defaultGameState,lastMarketTick:tick}
    const quote=stickerAsk(design,tick)
    const order={type:'BUY_STICKER' as const,revision:0,stickerId:design.id,quote}
    expect(stickerQuote(design,tick)).not.toBe(stickerQuote(design,tick+3600000))
    expect(gameReducer(initial,{...order,quote:.01}).money).toBe(initial.money)
    const bought=gameReducer(initial,order)
    expect(bought.money).toBeCloseTo(initial.money-quote)
    const sale={type:'SELL_STICKER' as const,revision:1,stickerId:design.id,quote:getInstantProceeds(stickerQuote(design,tick))}
    const sold=gameReducer(bought,sale)
    expect(sold.stickerBook.counts).toEqual({})
    expect(sold.money).toBeLessThan(initial.money)
    expect(gameReducer(sold,{...sale,revision:2}).money).toBe(sold.money)
  })
  it('limits five exact placements, rejects invalid surfaces and transfers acquisition cost',()=>{
    const start=setup()
    expect(apply(start,{...placement,x:Infinity}).stickerBook).toEqual(start.stickerBook)
    expect(apply({...start,inventory:[{...item,isLocked:true}]}).stickerBook).toEqual(start.stickerBook)
    expect(apply({...start,inventory:[{...item,weapon:'Karambit'}]}).stickerBook).toEqual(start.stickerBook)
    let state=start
    for(let i=0;i<6;i++) state=apply(state,{...placement,x:.3+.11*i,side:i%2?'back':'front'})
    expect(state.stickerBook.counts[design.id]).toBe(1)
    expect(state.economyLedger.itemCostBasis.original).toBe(250)
    const restored=parseGameSaveText(serializeGameState(state))
    expect(restored.inventory[0].appliedStickers).toHaveLength(5)
    expect(restored.inventory[1].appliedStickers).toBeUndefined()
    expect(restored.inventory[0].appliedStickers).toEqual(state.inventory[0].appliedStickers)
    expect(restored.inventoryValue).toBeCloseTo(200+craftPremium(state.inventory[0]))
    expect(restored.stickerBook.basis?.[design.id]).toBe(30)
  })
  it('values matching and separated placements, bounding the premium below loose value',()=>{
    const single=craftPremium({...item,appliedStickers:[placement]})
    const clear=craftPremium({...item,appliedStickers:[placement,{...placement,x:.64}]})
    expect(clear).toBeGreaterThan(2*single)
    expect(clear).toBeLessThan(design.price*.5)
    expect(craftPremium({...item,appliedStickers:[placement,{...placement}]})).toBeLessThan(clear)
  })
  it('keeps stickers in escrow and on the completed sale, without double counting',()=>{
    const state=apply(setup())
    const estimate=getCurrentItemMarketValue(state.inventory[0],state.marketValues)
    expect(estimate).toBeCloseTo(100+craftPremium(state.inventory[0]))
    expect(getInstantSaleQuote(state.inventory[0],state.marketValues).value).toBe(getInstantProceeds(estimate))
    const listed=gameReducer(state,{type:'LIST_ITEM_ON_MARKET',itemId:item.instanceId,askingPrice:100,requestId:'list-craft',now:1})
    expect(apply(listed).stickerBook.counts[design.id]).toBe(5)
    const restored=parseGameSaveText(serializeGameState(listed))
    expect(restored.marketplace.playerListings[0].item.appliedStickers).toEqual([placement])
    const sold=gameReducer(restored,{type:'TICK_MARKETPLACE',now:1000,prng:()=>0})
    expect(sold.marketplace.transactions[0].item.appliedStickers).toEqual([placement])
    expect(sold.money).toBe(599)
    expect(sold.economyLedger.currentRun.realizedTradingProfit).toBe(-31)
    expect(sold.stickerBook.counts[design.id]).toBe(5)
  })
  it('regenerates deterministic NPC crafts and honors them in a negotiated purchase',()=>{
    const skin=SKIN_DEFINITIONS.find(s=>s.weapon==='P250')!
    const state={...defaultGameState,money:10000}
    const {virtualMarketEpoch:epoch,virtualMarketSeed:seed}=state.marketplace
    const inputs={skin,marketValues:state.marketValues,epoch,seed,filters:{stickeredOnly:true}}
    const page=generateVirtualListingPage(inputs)
    expect(page.listings.length).toBeGreaterThan(0)
    expect(page.listings.every(l=>l.item.appliedStickers?.length)).toBe(true)
    const listing=page.listings[0],listingId=listing.id
    expect(generateVirtualListingPage(inputs).listings[0]).toEqual(listing)
    expect(listing.fairMarketValue).toBe(getCurrentItemMarketValue(listing.item,state.marketValues))
    const negotiated=gameReducer(state,{type:'NEGOTIATE_MARKET_LISTING',listing,listingId,offer:listing.askingPrice})
    const bought=gameReducer(negotiated,{type:'BUY_MARKET_LISTING',listingId,listing,requestId:'buy-craft',negotiatedPrice:listing.askingPrice})
    expect(bought.inventory[0].appliedStickers).toEqual(listing.item.appliedStickers)
    expect(bought.inventory[0].instanceId).toBe(listing.item.instanceId)
  })
  it('encodes only public model parameters in the external preview',()=>{
    const url=new URL(modelUrl({...item,appliedStickers:[placement]})!)
    const data=decodeHex(url.pathname.split('/').at(-1)!)
    expect(data).toMatchObject({defindex:7,paintindex:801,paintseed:661})
    expect(data.paintwear).toBeCloseTo(item.floatValue)
    expect(data.stickers[0].rotation).toBe(-32)
    expect(data.stickers[0].stickerId).toBe(Number(design.id.slice(8)))
    expect(data.accountid).toBeUndefined()
    expect(data.itemid).toBeUndefined()
  })
})
