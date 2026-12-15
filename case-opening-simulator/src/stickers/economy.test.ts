import { resolveBuyableListing } from '../marketplace/buyOrders'
import { getInstantProceeds } from '../marketplace/sellingFees'
import { describe, expect, it } from 'vitest'
import { decodeHex } from '@csfloat/cs2-inspect-serializer'
import { gameReducer } from '../data/gameReducer'
import { defaultGameState, type GameState } from '../data/gameState'
import { Rarity, WearCondition, type AppliedSticker, type SkinInstance } from '../data/models'
import { SKIN_DEFINITIONS } from '../data/skins'
import { getInstantSaleQuote } from '../marketplace/marketplace'
import { stickerItems } from './items'
import { isTradeUpEligibleItem } from '../utils/tradeUp'
import { generateVirtualListingPage } from '../marketplace/virtualMarket'
import { getCurrentItemMarketValue } from '../utils/inventory'
import { parseGameSaveText, serializeGameState } from '../utils/save'
import { capsules, stickers } from './catalog'
import { capsuleTiers, craftPremium, licenseCost, openingCost, rollSticker } from './economy'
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
  return parseGameSaveText(serializeGameState(legacy()))
}
function legacy(): GameState {
  return {...defaultGameState, money:500, inventory:[item,{...item,instanceId:'other'}],
    economyLedger:{...defaultGameState.economyLedger,itemCostBasis:{original:100}},
    stickerBook:{...defaultGameState.stickerBook, counts:{[design.id]:6},basis:{[design.id]:180}},
  }
}
function apply(state:GameState, p=placement) {
  return gameReducer(state,{type:'APPLY_STICKER',instanceId:item.instanceId,stickerInstanceId:state.inventory.find(i=>i.id===design.id)?.instanceId ?? '',revision:state.stickerBook.revision,placement:p})
}

describe('sticker progression, valuation and ownership',()=>{
  it('hydrates old saves without granting licenses, rerolling skins or losing progress',()=>{
    const old = JSON.parse(serializeGameState(legacy()))
    delete old.state.stickerBook
    const saved = parseGameSaveText(JSON.stringify(old))
    expect(saved.inventory).toEqual(legacy().inventory)
    expect(saved.money).toBe(500)
    expect(saved.stickerBook.counts).toEqual({})
    expect(saved.stickerBook.licenses).toEqual([])
    expect(saved.career).toMatchObject({currentRunXp:0})
  })
  it('settles capsule batches with the same cap, ledger, discounts, credits and career as cases',()=>{
    const capsule = capsules[0], caseId=capsule.id
    const start={...defaultGameState,money:500,dailyRewards:{...defaultGameState.dailyRewards,openingCredits:.25}}
    const unlock = {type:'PURCHASE_CASE_LICENSE' as const,caseId}
    const open = {type:'OPEN_CASE' as const,payload:{caseId,quantity:15,openingEventId:'caps'}}
    expect(gameReducer(start,open).inventory).toHaveLength(0)
    expect(gameReducer({...start,money:0},unlock).casesUnlocked).not.toContain(caseId)
    const licensed = gameReducer(start,unlock)
    expect(licensed.money).toBeCloseTo(start.money-licenseCost(capsule))
    expect(gameReducer(licensed,unlock).money).toBe(licensed.money)
    const awarded=gameReducer(licensed,open)
    expect(awarded.inventory).toHaveLength(10)
    expect(awarded.statistics.casesOpened).toBe(10)
    expect(awarded.ui.featureUnlocks.unlockedIds).not.toContain('collection-book')
    expect(awarded.ui.featureUnlocks.unlockedIds).toContain('market')
    expect(awarded.career.specializations.caseOpening.currentRunXp).toBeGreaterThan(0)
    expect(awarded.economyLedger.currentRun.caseOpeningSpend).toBeCloseTo(openingCost(capsule)*10-.25)
    expect(awarded.inventory.every(i=>i.stickerGrade && !isTradeUpEligibleItem(i))).toBe(true)
    expect(gameReducer(awarded,open).inventory).toHaveLength(10)
    const restored=parseGameSaveText(serializeGameState(awarded))
    expect(restored.casesUnlocked).toContain(caseId)
    expect(restored.inventory).toEqual(awarded.inventory)
    const upgrades={...licensed.careerUpgrades,levels:{'case-opening.batch-controls':1}}
    expect(gameReducer({...licensed,careerUpgrades:upgrades},open).inventory).toHaveLength(15)
  })
  it('migrates loose stacks and licenses exactly once and preserves every cent',()=>{
    const state=legacy()
    state.stickerBook={...state.stickerBook,licenses:[capsules[0].id],basis:{[design.id]:180.03}}
    const restored=parseGameSaveText(serializeGameState(parseGameSaveText(serializeGameState(state))))
    expect(restored.casesUnlocked).toContain(capsules[0].id)
    const copies=restored.inventory.filter(i=>i.stickerGrade)
    expect(new Set(copies.map(i=>i.instanceId)).size).toBe(6)
    expect(copies.reduce((sum,i)=>sum+restored.economyLedger.itemCostBasis[i.instanceId],0)).toBeCloseTo(180.03)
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
  it('negotiates and lists a sticker through normal CSWEAR and preserves it in escrow',()=>{
    const skin=stickerItems.get(design.id)!
    const state={...defaultGameState,money:500}
    const {virtualMarketEpoch:epoch,virtualMarketSeed:seed}=state.marketplace
    const listing=generateVirtualListingPage({skin,marketValues:state.marketValues,epoch,seed}).listings[0]
    const listingId=listing.id, offer=listing.reservationPrice
    expect(listing.fairMarketValue).toBe(design.price)
    const negotiated=gameReducer(state,{type:'NEGOTIATE_MARKET_LISTING',listing,listingId,offer})
    const bought=gameReducer(negotiated,{type:'BUY_MARKET_LISTING',listingId,listing,requestId:'purchase',negotiatedPrice:offer})
    expect(bought.money).toBeCloseTo(500-offer)
    const itemId=bought.inventory[0].instanceId
    expect(bought.economyLedger.itemCostBasis[itemId]).toBe(offer)
    const listed=gameReducer(bought,{type:'LIST_ITEM_ON_MARKET',itemId,askingPrice:design.price,requestId:'sell'})
    const restored=parseGameSaveText(serializeGameState(listed))
    expect(restored.inventory).toHaveLength(0)
    expect(restored.marketplace.playerListings[0].item).toEqual(bought.inventory[0])
    const sold=gameReducer(restored,{type:'TICK_MARKETPLACE',now:Date.now()+60_000,prng:()=>0})
    expect(sold.statistics.marketSales).toBe(1)
    expect(sold.money).toBeGreaterThan(bought.money)
  })
  it('limits five exact placements, rejects invalid surfaces and transfers acquisition cost',()=>{
    const start=setup()
    expect(apply(start,{...placement,x:Infinity}).stickerBook).toEqual(start.stickerBook)
    expect(apply({...start,inventory:[{...item,isLocked:true}]}).stickerBook).toEqual(start.stickerBook)
    expect(apply({...start,inventory:[{...item,weapon:'Karambit'}]}).stickerBook).toEqual(start.stickerBook)
    let state=start
    for(let i=0;i<6;i++) state=apply(state,{...placement,x:.3+.11*i,side:i%2?'back':'front'})
    expect(state.inventory.filter(i=>i.id===design.id).length).toBe(1)
    expect(state.economyLedger.itemCostBasis.original).toBe(250)
    const restored=parseGameSaveText(serializeGameState(state))
    expect(restored.inventory[0].appliedStickers).toHaveLength(5)
    expect(restored.inventory[1].appliedStickers).toBeUndefined()
    expect(restored.inventory[0].appliedStickers).toEqual(state.inventory[0].appliedStickers)
    expect(restored.inventoryValue).toBeCloseTo(200+design.price+craftPremium(state.inventory[0]))
    expect(restored.economyLedger.itemCostBasis[restored.inventory[2].instanceId]).toBe(30)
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
    expect(apply(listed).inventory.filter(i=>i.id===design.id).length).toBe(5)
    const restored=parseGameSaveText(serializeGameState(listed))
    expect(restored.marketplace.playerListings[0].item.appliedStickers).toEqual([placement])
    const sold=gameReducer(restored,{type:'TICK_MARKETPLACE',now:1000,prng:()=>0})
    expect(sold.marketplace.transactions[0].item.appliedStickers).toEqual([placement])
    expect(sold.money).toBe(599)
    expect(sold.economyLedger.currentRun.realizedTradingProfit).toBe(-31)
    expect(sold.inventory.filter(i=>i.id===design.id).length).toBe(5)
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

it('refreshes a quote after a tick and never silently substitutes the full price', () => {
  const skin = stickerItems.get(design.id)!
  const { marketplace, marketValues } = defaultGameState
  const { virtualMarketEpoch: epoch, virtualMarketSeed: seed } = marketplace
  const original = generateVirtualListingPage({ skin, marketValues, epoch, seed }).listings[0]
  const listingId = original.id
  const updated = { ...marketValues, [skin.id]: design.price * .5 }
  const state = { ...defaultGameState, money: 500, marketValues: updated }
  const listing = resolveBuyableListing(marketplace, skin, updated, listingId, Date.now())!
  expect(listing.askingPrice).not.toBe(original.askingPrice)
  const send = { type: 'NEGOTIATE_MARKET_LISTING', listingId, offer: listing.reservationPrice } as const
  const stale = gameReducer(state, { ...send, listing: original })
  expect(stale.lastError).toMatch(/changed/)
  const chat = gameReducer(stale, { ...send, listing })
  expect(chat.marketplace.npcListings[0].negotiation?.round).toBe(1)
  const buy = { type: 'BUY_MARKET_LISTING', listingId, listing, negotiatedPrice: send.offer, requestId: 'tick' } as const
  expect(gameReducer(state, buy).money).toBe(500)
  expect(gameReducer(chat, buy).money).toBeCloseTo(500 - send.offer)
})
