import {test,expect,type Page} from '@playwright/test'
import {randomUUID} from 'node:crypto'

test('two browsers rotate passwords and recovery codes without copying sessions or changing progress',async({browser,baseURL})=>{
  if(!baseURL || !/^http:\/\/127\.0\.0\.1:(?!5173)\d+$/.test(baseURL))throw Error('Use an isolated local test server')
  const name='R'+randomUUID().slice(0,8)
  const [a,b]=await Promise.all([375,1280].map(width=>browser.newPage({baseURL,viewport:{width,height:800},serviceWorkers:'block'})))
  const click=(p:Page,label:string)=>p.getByRole('button',{name:label,exact:true}).click()
  const oldPassword=randomUUID(),nextPassword=randomUUID(),finalPassword=randomUUID()
  const code=async(p:Page)=>{
    const text=await p.locator('code').innerText({timeout:15000})
    await click(p,'I saved my code')
    return text
  }
  async function recover(token:string) {
    await click(b,'Recover')
    await b.getByLabel('Player name').fill(name)
    await b.getByLabel('Recovery code',{exact:true}).fill(token)
    await b.getByLabel('New password').fill(finalPassword)
    await click(b,'Reset password')
  }
  try {
    await a.goto('/online')
    await click(a,'Create account')
    await a.getByLabel('Player name').fill(name)
    await a.getByLabel('Password',{exact:true}).fill(oldPassword)
    await click(a,'Start online')
    const original=await code(a)
    await click(a,'Start shift')
    const tickets=a.getByRole('button',{name:/^\d\d$/})
    await expect(tickets).toHaveCount(5)
    for(const n of (await tickets.allTextContents()).sort())await click(a,n)
    await click(a,'Finish shift')
    await expect(a.locator('.on-status')).toContainText('$5.00')
    await click(a,'My Profile')
    await a.getByText('Account security',{exact:true}).click()
    await a.getByLabel('Current password').fill(oldPassword)
    await a.getByLabel('New password').fill(nextPassword)
    await click(a,'Change password')
    const replacement=await code(a)
    expect(replacement!==original).toBe(true)
    await b.goto('/online')
    await recover(original)
    await expect(b.getByRole('alert')).toContainText('Invalid credentials')
    await recover(replacement)
    const last=await code(b)
    expect(last!==replacement).toBe(true)
    await expect(b.locator('.on-status')).toContainText('$5.00')
    await expect(b.getByRole('button',{name:'Administration'})).toHaveCount(0)
    await click(a,'Refresh')
    await expect(a.getByRole('button',{name:'Sign in'})).toBeVisible()
    await expect(a.locator('.on-status')).not.toContainText(name)
  } finally {await Promise.all([a.close(),b.close()])}
})
