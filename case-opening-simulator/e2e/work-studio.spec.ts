import { connectTestKits } from './music-library'
import { expect, test } from '@playwright/test'

const key = 'case-opening-simulator:game-state'

test('music previews, pause, replay, five answers and the persisted perfect payout', async ({page})=>{
  test.setTimeout(180000)
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    const clips: number[][]=[]
    Object.assign(window,{clips})
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(when,offset,duration){
      if(this.buffer && this.buffer.duration>1 && duration!=null) {
        const data=this.buffer.getChannelData(0)
        clips.push([offset??0,duration,this.buffer.duration,...[.1,.25,.5,.75].map(t=>data[Math.floor(t*data.length)])])
      }
      start.call(this,when,offset,duration)
    }
  })
  const starts=()=>page.evaluate(()=>(window as Window & typeof globalThis & {clips:number[][]}).clips)
  await page.goto('/work')
  await page.locator('[data-ui-label="Skip beginner tutorial"]').click()
  await page.locator('[data-job=musicQuiz] button').click()
  if (!await connectTestKits(page)) {
    await expect(page.locator('.kit-connect')).toContainText('No files are uploaded.')
    await expect(page.locator('.kit-choices')).toHaveCount(0)
    expect(await starts()).toHaveLength(0)
    return
  }
  const recordings=new Map<string,{title:string;artist:string}>()
  const shelf=page.locator('.kit-shelf button')
  const count=Number((await page.locator('.kit-game header span').innerText()).split(' ')[0])
  expect(count).toBeGreaterThanOrEqual(5)
  for(let i=0;i<count;i++) {
    if(i>0 && i%4===0) await page.getByRole('button',{name:'Next kits'}).click()
    const button=shelf.nth(i%4)
    await button.click()
    await expect(page.locator('.kit-record')).toHaveAttribute('data-playing','true')
    const title=await page.locator('.kit-credit h3').innerText()
    const artist=await page.locator('.kit-credit small').innerText()
    await expect(button).toContainText(title)
    await expect(button).toContainText(artist)
    await expect(page.locator('.kit-record img')).toBeVisible()
    const [offset,length,fullLength,...samples]=(await starts()).at(-1)!
    expect(offset).toBe(0)
    expect(length).toBe(fullLength)
    expect(recordings.has(samples.join())).toBe(false)
    recordings.set(samples.join(),{title,artist})
  }
  expect(await starts()).toHaveLength(count)
  const lastAnthem=(await starts()).at(-1)!
  await page.getByRole('button',{name:'Pause clip'}).click()
  await expect(page.locator('.kit-record')).toHaveAttribute('data-playing','false')
  await page.getByRole('button',{name:'Play clip',exact:true}).click()
  await expect(page.locator('.kit-record')).toHaveAttribute('data-playing','true')
  await page.getByRole('button',{name:'Replay clip'}).click()
  await expect.poll(async()=>(await starts()).at(-1)).toEqual(lastAnthem)
  await page.getByRole('button',{name:'Start quiz'}).click()
  const played=new Set<string>()
  for(let i=0;i<5;i++){
    await expect(page.locator('.kit-record')).toHaveAttribute('data-playing','true')
    const [offset,length,fullLength,...samples]=(await starts()).at(-1)!
    expect(offset).toBe(0)
    expect(length).toBe(fullLength)
    const track=recordings.get(samples.join())!
    expect(track).toBeDefined()
    await expect(page.locator('.kit-record .kit-cover')).toHaveCount(0)
    const buttons=page.locator('.kit-choices button')
    const titles=await buttons.locator('strong').allInnerTexts()
    expect(new Set(titles).size).toBe(4)
    const winner=titles.findIndex(t=>t===track.title)
    expect(winner).toBeGreaterThanOrEqual(0)
    played.add(track.title)
    await buttons.nth(winner).click()
    await expect(page.locator('.kit-record .kit-cover')).toBeVisible()
    await expect(page.locator('.kit-controls h3')).toHaveText(titles[winner])
    await expect(page.locator('.kit-credit small')).toHaveText(track.artist)
    await expect(page.locator('.kit-game footer')).toContainText('Correct!')
    await expect(buttons.nth(winner)).toBeDisabled()
    if(i<4) await page.locator('.kit-action').click()
  }
  expect(played.size).toBe(5)
  await expect(page.locator('.kit-game footer')).toContainText('5/5')
  await expect(page.locator('.kit-game footer')).toContainText('+$20.00')
  await page.locator('.kit-action').click()
  await expect(page.locator('[data-job=musicQuiz] button')).toBeDisabled()
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)??'{}').state?.statistics.musicQuizGames===1,key)
  await page.reload()
  await expect(page.locator('[data-job=musicQuiz] button')).toBeDisabled()
  const stats=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!).state.statistics,key)
  expect(stats).toMatchObject({workJobsCompleted:1,musicQuizGames:1,musicQuizBest:5,musicQuizCorrect:5})
})

test('drag, wrong dock, touch and keyboard sort four crates exactly once', async ({page})=>{
  await page.setViewportSize({width:375,height:720})
  await page.goto('/work')
  await page.locator('[data-ui-label="Skip beginner tutorial"]').click()
  await page.locator('[data-job=sortBoxes] button').click()
  const crate=(c:string)=>page.locator('[data-crate="'+c+'"]')
  const dock=(c:string)=>page.locator('[data-dock="'+c+'"]')
  await crate('red').dragTo(dock('blue'))
  await expect(page.locator('.sort-error')).toBeVisible()
  await expect(crate('red')).toBeEnabled()
  await crate('red').dragTo(dock('red'))
  await expect(dock('red')).toHaveAttribute('data-loaded','true')
  const session=await page.context().newCDPSession(page)
  const a=(await crate('blue').boundingBox())!,b=(await dock('blue').boundingBox())!
  const from={x:a.x+a.width/2,y:a.y+a.height/2}
  const to={x:b.x+b.width/2,y:b.y+b.height/2}
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[from]})
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[to]})
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await expect(dock('blue')).toHaveAttribute('data-loaded','true')
  await crate('green').press('Enter')
  await dock('green').press('Space')
  await expect(dock('green')).toBeDisabled()
  await crate('yellow').click()
  await dock('yellow').click()
  await expect(page.locator('.sort-floor footer')).toContainText('+$20')
  await expect(page.locator('.sort-floor button[data-dock]:disabled')).toHaveCount(4)
  await page.locator('.sort-floor footer button').click()
  await expect(page.locator('[data-job=sortBoxes] button')).toBeDisabled()
})
