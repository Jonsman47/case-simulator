import {test,expect} from '@playwright/test'
import {readdir} from 'node:fs/promises'

test('every release effect decodes to non-silent unclipped audio and has a replayable duration',async({page})=>{
  const sounds=(await readdir('public/sounds')).filter(f=>/\.(wav|mp3|ogg)$/i.test(f))
  expect(sounds).toHaveLength(10)
  await page.goto('/')
  const levels=await page.evaluate(async files=>{
    const audio=new OfflineAudioContext(1,24000,24000)
    const levels=[]
    for(const file of files) {
      const response=await fetch('/sounds/'+file)
      const wave=await audio.decodeAudioData(await response.arrayBuffer())
      const samples=wave.getChannelData(0)
      let peak=0
      for(const value of samples)peak=Math.max(peak,Math.abs(value))
      levels.push({file,peak,duration:wave.duration})
    }
    return levels
  },sounds)
  for(const {file,peak,duration} of levels) {
    expect(peak,file).toBeGreaterThan(.03)
    expect(peak,file).toBeLessThan(.8)
    expect(duration,file).toBeGreaterThan(.07)
    if(file==='case-opening.wav')expect(duration).toBeCloseTo(8,3)
  }
})
