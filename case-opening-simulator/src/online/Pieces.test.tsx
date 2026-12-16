/** @vitest-environment jsdom */
import '@testing-library/jest-dom/vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {afterEach,expect,it} from 'vitest'
import {Grid,Ledger} from './Pieces'
import type {Item} from './client'

afterEach(cleanup)

it('keeps search reachable when a sale removes the only match at the search threshold',()=>{
  const items:Item[]=Array.from({length:13},(_,i)=>({
    id:String(i),key:String(i),name:i===12?'Indigo':'Azure',rarity:'MilSpec',value:125,image:'/assets/placeholder.png',sticker:false
  }))
  const {rerender}=render(<Grid items={items}/>)
  const search=screen.getByRole('searchbox',{name:'Search inventory'})
  fireEvent.change(search,{target:{value:'Indigo'}})
  expect(screen.getByText('Indigo')).toBeVisible()
  rerender(<Grid items={items.slice(0,12)}/>)
  expect(screen.getByText('No matching items')).toBeVisible()
  fireEvent.change(search,{target:{value:''}})
  expect(screen.getAllByText('Azure')).toHaveLength(12)
  expect(screen.getAllByText(/Mil-Spec/)).toHaveLength(12)
})

it('labels expenses and formats the debit before the currency symbol',()=>{
  render(<Ledger entries={[{kind:'open',seq:1,detail:'fixture',created:123,delta:-169,balance:331}]}/>)
  expect(screen.getByText('Case opening')).toBeVisible()
  expect(screen.getByText('−$1.69')).toBeVisible()
  expect(screen.getByText('$3.31')).toBeVisible()
})
