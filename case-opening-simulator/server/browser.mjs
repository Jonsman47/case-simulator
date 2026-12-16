// Exercise a production build on loopback with isolated accounts. No operator secrets are read.
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { chromium, expect } from '@playwright/test'
import { previewGame } from '../scripts/previewGame.mjs'

const {origin, config, close}=await previewGame(4289)
config.adminKey=randomUUID()
const out='node_modules/.tmp/admin-check'
mkdirSync(out,{recursive:true})
let browser
try {
  browser=await chromium.launch()
  async function account(name,width) {
    const page=await browser.newPage({serviceWorkers:'block',viewport:{width,height:820}})
    page.setDefaultTimeout(15000)
    const password=randomUUID()
    const result=await page.request.post(origin+'/api/game',{headers:{origin,'x-simulator':'1'},data:{op:'register',name,password}})
    expect(result.status()).toBe(200)
    return {page,password,id:(await result.json()).me.id}
  }
  const {page:a,id}=await account('OperatorFixture',1366)
  const {page:b,password}=await account('CollectorFixture',375)
  config.adminId=id
  await a.goto(origin+'/admin')
  const button=(page,name)=>page.getByRole('button',{name,exact:typeof name==='string'})
  await button(a,/CollectorFixture/).click()
  await a.getByText('Moderation and recovery',{exact:true}).click()
  const date=new Date(Date.now()+36*3600000).toISOString().slice(0,16)
  await a.getByLabel('VIP until').fill(date)
  await a.locator('form').filter({hasText:'VIP until'}).getByRole('button',{name:'Set'}).click()
  async function confirm(action) {
    await a.locator('input[name=reason]').fill('In-memory browser verification')
    await a.locator('input[name=confirm]').fill(action)
    await a.locator('input[name=key]').fill(config.adminKey)
    await button(a,'Confirm change').click()
    await expect(a.locator('input[name=key]')).toHaveCount(0)
    await expect(a.getByText('Change recorded')).toBeVisible()
  }
  await confirm('vip')
  await expect(a.getByText(/VIP until /).first()).toBeVisible()
  await a.screenshot({path:out+'/admin.png',fullPage:true})
  await b.goto(origin+'/profile')
  await button(b,'Northern light').click()
  await expect(b.locator('main.online')).toHaveAttribute('data-style','aurora')
  const agree=b.getByLabel('Show my username in the public credits')
  async function setConsent(enabled) {
    await expect(agree).toBeChecked({checked:!enabled})
    const saved=b.waitForResponse(r=>r.url()===origin+'/api/game' && r.request().postDataJSON().op==='settings')
    await agree.click()
    const result=await saved
    expect(result.status()).toBe(200)
    expect((await result.json()).me.credits).toBe(enabled)
    await expect(agree).toBeChecked({checked:enabled})
  }
  await setConsent(true)
  await expect(b.locator('body')).not.toContainText(/checkout|tebex|subscribe now/i)
  expect(await b.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await b.screenshot({path:out+'/supporter.png',fullPage:true})
  await b.goto(origin+'/credits')
  await expect(b.getByRole('listitem').filter({hasText:'CollectorFixture'})).toBeVisible()
  await b.goto(origin+'/profile')
  await setConsent(false)
  await b.reload()
  await expect(button(b,'Northern light')).toHaveAttribute('aria-pressed','true')
  await expect(agree).not.toBeChecked()
  await button(a,'Operations').click()
  await button(a,'Start maintenance').click()
  await confirm('maintenance')
  await b.reload()
  await expect(b.getByRole('heading',{name:'Maintenance'})).toBeVisible()
  await button(a,'Resume service').click()
  await confirm('maintenance')
  await b.reload()
  await expect(agree).toBeVisible()
  await b.goto(origin+'/')
  await button(b,/Open 1 ·/).first().click()
  await button(b,'Skip opening animation').click()
  await button(b,'Keep My Skin').click()
  await b.goto(origin+'/settings')
  await button(b,'Check cloud progress').click()
  await button(b,'Save solo progress').click()
  await expect(b.getByText('Solo progress saved',{exact:true})).toBeVisible()
  const second=await browser.newPage({serviceWorkers:'block'})
  const headers={origin,'x-simulator':'1'}
  const login=await second.request.post(origin+'/api/game',{headers,data:{op:'login',name:'CollectorFixture',password}})
  expect((await login.json()).me.inventory).toEqual([])
  await second.goto(origin+'/settings')
  await button(second,'Check cloud progress').click()
  await button(second,'Continue from cloud').click()
  await button(second,'Confirm replacement').click()
  await expect(second.getByText('Solo progress restored',{exact:true})).toBeVisible()
  await second.waitForFunction(()=>JSON.parse(localStorage.getItem('case-opening-simulator:game-state')||'{}').state?.inventory.length===1)
  await second.reload()
  const inventory=await second.evaluate(()=>JSON.parse(localStorage.getItem('case-opening-simulator:game-state')).state.inventory)
  expect(inventory.length).toBe(1)
  const online=await second.request.post(origin+'/api/game',{headers,data:{op:'sync'}})
  expect((await online.json()).me.inventory).toEqual([])
  console.log('Solo cloud resume confirmed on a second sign-in with unchanged online ownership.')
  console.log('Operator confirmation, timed cosmetics, mobile profile, credits consent and maintenance passed.')
} finally {
  await browser?.close()
  await close()
}
