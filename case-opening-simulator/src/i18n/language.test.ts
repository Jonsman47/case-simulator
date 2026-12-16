/** @vitest-environment jsdom */
import { afterEach, describe, expect, it } from 'vitest'
import { activate, languages, localProps, message, translate, type Language } from './language'

afterEach(()=>activate('en',false))

describe('player-facing translations',()=>{
  it.each(Object.keys(languages) as Language[])('keeps actionable text and stable tutorial labels in %s', async lang=>{
    await activate(lang,false)
    const source = 'Open 5'
    const props = localProps('button',{'aria-label':source})
    expect(props['data-ui-label']).toBe(source)
    expect(props['aria-label']).toBe(message('Open {0}',5))
    expect(message('Select {0}, case {1}','AK-47 | Test',2)).toContain('AK-47 | Test')
    expect(message('Sold one item for {0}.','$1.25')).toContain('$1.25')
    expect(translate('Discover every catalog AK-47 finish.')).toBe(message('Discover every catalog {0} finish.', 'AK-47'))
    if(lang==='en')return
    for(const text of ['Cash paid','Automatic rewards','Opening Funds cover part or all of the price.',
      'Back to rankings','Back to latest copy','Previous cloud copy','Restore previous copy','Review previous copy','New cases and capsules',
      'Skip guide','Last Backup','Review Tutorial','Try again','Undo','Search inventory','Case opening','Find item',
      'Play Flap Finch','Play Guess the Music Kit','Next round','Choose CS2 folder','Kit or artist','Replay clip','Value change','Match the symbol or color.','WHICH SKIN COSTS MORE?', 'Finish','Industrial Grade','Consumer Grade',
      'Collection Book','Previous card','New in your book','Pin to Home','Over spending limit','Short by {0}']) {
      expect(translate(text),text).not.toBe(text)
    }
  })
})
