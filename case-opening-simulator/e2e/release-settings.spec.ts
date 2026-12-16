import {test, expect} from '@playwright/test'

const key='case-opening-simulator:game-state'

test('all solo preferences round-trip on mobile and cancelling reset preserves progress',async({page},info)=>{
  await page.setViewportSize({width:375,height:812})
  await page.goto('/')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('Skip beginner tutorial').click()
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)??'{}').state?.ui.onboarding.isDismissed,key)
  await page.goto('/settings')
  const labels=['Gradual menus','Weekly Backup Prompt','Sound Effects','Opening Animations','Recent Drop Motion',
    'Auto-Sell Notifications','Market Event Banner','Market Simulation','High Contrast','Simplified Animations','Large Text']
  const values=new Map<string,boolean>()
  const control=(name:string)=>page.getByRole('checkbox',{name:new RegExp('^'+name)})
  const autosave=control('Autosave')
  await autosave.uncheck()
  await expect(autosave).not.toBeChecked()
  await autosave.check()
  for(const name of labels) {
    const checkbox=control(name)
    const value=!await checkbox.isChecked()
    await checkbox.setChecked(value)
    await expect(checkbox).toBeChecked({checked:value})
    values.set(name,value)
  }
  for(const name of ['Fast','Normal','Skip','Light','Dark','Light']){
    await button(name).click()
    await expect(button(name)).toHaveAttribute('aria-pressed','true')
  }
  const volume=page.getByRole('slider',{name:'Sound Volume'})
  await volume.press('End')
  await volume.press('ArrowLeft')
  await expect(volume).toHaveValue('0.95')
  const colors=page.locator('input[type=color]')
  const initial=await colors.evaluateAll(cs=>cs.map(c=>(c as HTMLInputElement).value))
  expect(initial.length).toBeGreaterThan(3)
  for(const c of await colors.all())await c.fill('#1e82a8')
  await page.waitForFunction(k=>Object.values(JSON.parse(localStorage.getItem(k)!).state.settings.rarityColors).every(c=>c==='#1e82a8'),key)
  await page.reload()
  for(const [name,value] of values)await expect(control(name)).toBeChecked({checked:value})
  for(const name of ['Skip','Light'])await expect(button(name)).toHaveAttribute('aria-pressed','true')
  await expect(volume).toHaveValue('0.95')
  for(const c of await colors.all())await expect(c).toHaveValue('#1e82a8')
  await button('Reset Colours').click()
  for(const [i,c] of initial.entries())await expect(colors.nth(i)).toHaveValue(c)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  await page.screenshot({path:info.outputPath('mobile-accessibility.png'),fullPage:true})
  await page.getByRole('button',{name:/Reset Progress/}).click()
  await button('Cancel').click()
  await expect(button('Light')).toHaveAttribute('aria-pressed','true')
  await expect(page.getByText('Reset Progress?',{exact:true})).toHaveCount(0)
})
