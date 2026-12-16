export interface Collectible {
  key:string; name:string; sticker:boolean; rarity:string; image:string; value:number
}
export interface Item extends Collectible {id:string}
export type Player={name:string;id:string;xp:number;level:number;opened:number;sold:number;jobs:number;vip:boolean;style:string}
export interface Entry {seq:number;kind:string;detail:string;balance:number;delta:number;created:number}
export interface SeasonEvent {id:string;name:string;start:number;end:number;cancelled:number;leaders:{name:string;score:number}[]}
export type Account=Player & {
  inventory:Item[]
  balance:number;revision:number;public:boolean;credits:boolean;expires:number
  work:number;daily:number;challenge?:{codes:number[];start:number;descending?:boolean};readAt:number
  notes:{seq:number;text:string;created:number}[]
  book:Collectible[];activity:Entry[]
}
export interface Snapshot {
  version?:string;unchanged?:boolean
  me?:Account;admin?:boolean;now:number;announcement:string;maintenance:number;events:SeasonEvent[];recovery?:string
}
export type Command={op:string;[key:string]:unknown}
export type Run=(command:Command)=>Promise<Snapshot|undefined>
export type Query=<T>(d:Command)=>Promise<T>
export const money=(n:number)=>(n<0?'−$':'$')+(Math.abs(n)/100).toFixed(2)
export const rarityName=(name:string)=>name==='MilSpec'?'Mil-Spec':name==='SpecialItem'?'Special Item':name
export const date=(n:number)=>new Date(n).toLocaleString()
export function cents(text:string) {
  return /^\d{1,9}(\.\d{1,2})?$/.test(text)?Math.round(Number(text)*100):NaN
}
export async function request<T>(command:Command):Promise<T> {
  const res=await fetch('/api/game',{method:'POST',credentials:'same-origin',cache:'no-store',
    headers:{'Content-Type':'application/json','X-Simulator':'1',...(command.op==='solo-save'?{'X-Private-Solo':'1'}:{})},body:JSON.stringify(command),signal:AbortSignal.timeout(15000)})
  if(!res.headers.get('content-type')?.includes('application/json')) throw Error('Online service unavailable')
  const result=await res.json()
  if(!res.ok) throw Error(result.error||'Online service unavailable')
  return result
}
