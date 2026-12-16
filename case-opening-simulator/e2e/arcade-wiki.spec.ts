import { expect, test } from '@playwright/test'

test('Flap Finch scores a gate and banks once', async ({page}) => {
  await page.goto('/work')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  await page.evaluate(()=>{ Math.random=()=>0 })
  await page.clock.install()
  await page.getByRole('button',{name:'Play Flap Finch'}).click()
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1200)))
  const game = page.getByTestId('packageDelivery-game')
  for(let n=0;n<4;n++){
    await page.keyboard.press('Space')
    await page.clock.runFor(720)
  }
  // Leave a few frames beyond the trailing edge of the first gate.
  await page.clock.runFor(100)
  await expect(game).toContainText('Gates · 1')
  await game.getByText('Bank earnings').dispatchEvent('click')
  await expect(game).toContainText('Cash added')
  await expect(game.getByText('Bank earnings')).toHaveCount(0)
  await game.getByText('Play again · Score only').dispatchEvent('click')
  await expect(game).toContainText('No cash')
  await page.keyboard.press('Space')
  await page.clock.runFor(1600)
  await expect(game).toContainText('Try again')
})

test('Quests walkthrough finds each target and mobile wiki searches article contents', async ({page})=>{
  await page.goto('/')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  const key='case-opening-simulator:game-state'
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)??'{}').state?.ui.onboarding.isDismissed,key)
  const fixture = await page.evaluate(k=>{
    const save=JSON.parse(localStorage.getItem(k)!)
    Object.assign(save.state.ui.featureUnlocks,{unlockedIds:['quests'],acknowledgedIds:[],presentedIds:[],introducedIds:[]})
    return JSON.stringify(save)
  },key)
  await page.addInitScript(({key,fixture})=>localStorage.setItem(key,fixture),{key,fixture})
  await page.goto('/quests')
  await expect(page.locator('[data-demo="track"] video')).toBeVisible()
  await page.getByRole('button',{name:'Show me around'}).click()
  const guide=page.getByTestId('feature-walkthrough')
  for(const [index,name] of ['Next','Next','Finish'].entries()){
    await expect(guide).toContainText('Quests · '+(index+1)+'/3')
    await expect(page.getByTestId('walkthrough-spotlight')).toBeVisible()
    await guide.getByRole('button',{name}).click()
  }
  await expect(guide).toBeHidden()
  await page.setViewportSize({width:375,height:812})
  await page.goto('/help')
  await page.getByRole('searchbox').fill('finch gravity')
  await page.getByRole('button',{name:'Flap Finch'}).click()
  await expect(page.getByTestId('help-article')).toContainText('Fly the finch')
  await page.getByRole('link',{name:'Bunny Boulevard'}).click()
  await expect(page.getByTestId('help-article')).toContainText('Cross the expressway')
})
test('Progression exposes every upgrade with a distinct badge and usable details', async ({page})=>{
  await page.goto('/career')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  const badges = new Set<string>()
  for(const name of ['Case Opening','Trading','Collecting','Trade-Ups','Business']){
    const tab=page.getByRole('tab',{name:new RegExp(name)})
    await tab.click()
    await expect(tab).toHaveAttribute('aria-selected','true')
    const cards=page.locator('[data-upgrade-id]')
    await expect(cards.first()).toBeVisible()
    for(const card of await cards.all()){
      const symbol=card.locator('[data-insignia] svg')
      await expect(symbol).toBeVisible()
      badges.add(await symbol.innerHTML())
    }
    await cards.first().getByRole('button',{expanded:false}).click()
    await expect(cards.first()).toContainText('Current effect')
  }
  expect(badges.size).toBe(18) // Four pairs share one effective upgrade each.
  await page.getByText('More Career details').click()
  await expect(page.getByText('Career rank path')).toBeVisible()
})

test('Mobile Work supports touch, pause and sideways digging',async({browser},testInfo)=>{
  const page=await browser.newPage({baseURL:testInfo.project.use.baseURL,viewport:{width:390,height:844},hasTouch:true})
  await page.goto('/work')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).tap()
  await page.getByRole('button',{name:'Play Bunny Boulevard'}).tap()
  await page.getByLabel('Move Left').tap()
  await page.getByRole('button',{name:'Pause'}).tap()
  await expect(page.getByText('Paused',{exact:true})).toBeVisible()
  await page.screenshot({path:testInfo.outputPath('paused.png')})
  await page.getByRole('button',{name:'Resume'}).tap()
  await page.getByLabel('Close Bunny Boulevard').tap()
  await page.getByRole('button',{name:'Play Diamond Miner'}).tap()
  await page.getByText('Start mining').tap()
  const blocks=page.getByLabel('Mining grid').getByRole('button')
  for(const i of [0,6,7]){
    const cell=blocks.nth(i)
    await expect(cell).toBeEnabled()
    while(await cell.isEnabled()) await cell.tap()
    await expect(cell).toHaveAttribute('data-dug','true')
  }
  await page.screenshot({path:testInfo.outputPath('mine.png')})
  await page.getByText('Cash out safely').tap()
  await expect(page.getByText('Mining Complete')).toBeVisible()
  await page.close()
})

test('Bunny Boulevard moves sideways, advances, pauses and pays once',async ({page})=>{
  await page.goto('/work')
  await page.getByRole('button',{name:'Skip beginner tutorial'}).click()
  await page.clock.install()
  await page.evaluate(()=>{ Math.random=()=>0 })
  await page.getByRole('button',{name:'Play Bunny Boulevard'}).click()
  await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now()+1200)))
  const game=page.getByTestId('warehouseRush-game')
  await page.keyboard.press('ArrowRight')
  await page.clock.runFor(190)
  await expect(game).toContainText('Best row · 0')
  // The passing cars repeat every 220 pixels. A failed first hop is free.
  for(let i=0;i<3 && !await game.getByText('Best row · 1').count();i++){
    await page.keyboard.press('ArrowUp')
    await page.clock.runFor(175)
  }
  await expect(game).toContainText('Best row · 1')
  await page.keyboard.press('p')
  await page.clock.runFor(1000)
  await expect(game).toContainText('Paused')
  await page.keyboard.press('p')
  await game.getByText('Bank earnings').dispatchEvent('click')
  await expect(game).toContainText('Cash added')
  await expect(game.getByText('Bank earnings')).toHaveCount(0)
})
