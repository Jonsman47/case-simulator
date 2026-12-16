import { expect, test } from '@playwright/test'

const key = 'case-opening-simulator:game-state'
test.use({launchOptions:{args:['--enable-unsafe-swiftshader']}})

test('place on the mesh, rotate, flip, apply, reload and inspect a market craft', async ({page},info) => {
  if (process.env.STUDIO_ONLINE) test.setTimeout(300000)
  const capture = async (label:string) => {
    if (process.env.STUDIO_SHOTS) await page.screenshot({path:info.outputPath(label+'.png')})
  }
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  if (process.env.STUDIO_SHOTS) page.on('console',m=>{ if (m.type()==='error') console.log(m.text().slice(0,200)) })
  await page.setViewportSize({width:1366,height:850})
  await page.goto('/')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)??'{}').state?.ui?.onboarding?.isDismissed,key)
  const fixture = await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)
  const s = fixture.state
  s.inventory = [1,2].map(n=>({
    id:'skin-09205674e246', weapon:'AK-47',finish:'Asiimov',baseValue:30,marketValue:30,rarity:'Covert',
    instanceId:'test-skin-'+n, caseIds:[], isLocked:false, isFavorited:false,discoveredAt:Date.now()-n,
    image:'/assets/cs2/skins/skin-09205674e246_ak_47_asiimov.png',paintIndex:801,paintSeed:554,floatValue:.21867,wear:'FieldTested',
  }))
  s.stickerBook.counts = {'sticker-34':2,'sticker-60':1}
  s.money = 100000
  Object.assign(s.ui.featureUnlocks,{unlockedIds:['cswear'],acknowledgedIds:['cswear'],presentedIds:['cswear'],introducedIds:['cswear']})
  await page.addInitScript(({key,fixture})=>{
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(key,JSON.stringify(fixture))
      sessionStorage.setItem('seeded','1')
    }
  },{key,fixture})
  await page.goto('/inventory')
  const cards = page.getByTestId('inventory-item-card')
  await cards.first().click()
  await capture('detail')
  await page.getByRole('button',{name:/Inspect in 3D/}).click()
  const modal = page.getByRole('dialog',{name:'3D inspection'})
  await expect(modal).toBeVisible()
  const canvas = modal.locator('canvas')
  await expect(modal.getByText('Preparing finish…')).toHaveCount(0,{timeout:30000})
  await expect(canvas).toBeVisible()
  // A static host can have missing textures. Keep placement active and disclose the substitute.
  await page.route('**/sticker-art/sticker-34.png',route=>route.fulfill({status:404}))
  await modal.getByRole('button',{name:/Banana/}).click()
  await expect(modal.getByText('Sticker art is offline. Numbered badges show placement.')).toBeVisible({timeout:15000})
  await expect(canvas).toBeVisible()
  await modal.locator('input[type=range]').fill('32')
  const box = (await canvas.boundingBox())!
  await page.mouse.move(box.x+box.width*.51,box.y+box.height*.35)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.46,box.y+box.height*.354,{steps:5})
  await page.mouse.up()
  await modal.getByRole('button',{name:'Back',exact:true}).click()
  await expect(modal.locator('.ins-choice img')).toHaveJSProperty('complete',true,{timeout:15000})
  await capture('placement')
  await modal.getByRole('button',{name:'Apply sticker'}).click()
  await modal.getByRole('button',{name:'Confirm application'}).click()
  await expect(modal.getByText('Banana applied')).toBeVisible()
  await modal.getByRole('button',{name:/iBUYPOWER/}).click()
  await modal.getByRole('button',{name:'Front',exact:true}).click()
  await modal.getByRole('button',{name:'Position 3'}).click()
  await modal.getByRole('button',{name:'Apply sticker'}).click()
  await modal.getByRole('button',{name:'Confirm application'}).click()
  await expect(modal.locator('.ins-slots img')).toHaveCount(2)
  await modal.getByRole('button',{name:'Zoom in'}).click()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.61,box.y+box.height*.53,{steps:10})
  await page.mouse.up()
  await capture('rotated')
  await page.setViewportSize({width:375,height:812})
  await expect.poll(()=>modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1)).toBe(true)
  await capture('mobile')
  await page.setViewportSize({width:1366,height:850})
  const read = () => page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).state,key)
  await expect.poll(async()=>(await read()).inventory[0].appliedStickers?.length).toBe(2)
  const state = await read()
  expect(state.inventory.filter((i: {id:string})=>i.id==='sticker-34')).toHaveLength(1)
  expect(state.inventory[0].appliedStickers[0]).toMatchObject({stickerId:'sticker-34',side:'back',rotation:32})
  expect(state.inventory[0].appliedStickers[0].x).not.toBe(135/240)
  expect(state.inventory[1].appliedStickers).toBeUndefined()
  if (process.env.STUDIO_ONLINE) {
    await modal.getByRole('button',{name:'3D model'}).click()
    await expect(modal.locator('iframe')).toBeVisible()
    await page.waitForTimeout(30000)
    await capture('model')
  }
  await page.keyboard.press('Escape')
  await expect(modal).toHaveCount(0)
  await expect(page.getByTestId('item-detail-backdrop')).toBeVisible()
  await page.reload()
  await expect(cards.first().locator('.applied-art img')).toHaveCount(2)
  await page.goto('/cswear?skin=skin-09205674e246')
  await page.getByLabel('Stickered skins only').check()
  const listing = page.getByTestId('cswear-listing-card').first()
  await expect(listing.locator('.applied-art')).toBeVisible()
  await listing.scrollIntoViewIfNeeded()
  await capture('market')
  await listing.getByRole('button',{name:'3D'}).click()
  await expect(modal.locator('.ins-slots img').first()).toBeVisible()
  await expect(modal.getByText(/View only/)).toBeVisible()
  await expect(modal.getByText('My stickers')).toHaveCount(0)
  expect(errors).toEqual([])
})
