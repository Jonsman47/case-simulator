import {check} from './store.mjs'

// A private single-player slot. Nothing here issues currency, items, XP or permissions.
// Treat the contents as untrusted, even on retrieval. Only the solo client parses saves.
export function privateSlot(store,p,d,now,maxVersion) {
  const {get,run}=store
  const meta=()=>({actor:p.id,name:p.name,revision:0,...get('SELECT revision,updated,previous IS NOT NULL AS hasPrevious FROM solo WHERE player=?',p.id)})
  if(d.op==='solo-info')return meta()
  check(d.slotRevision===meta().revision,'Cloud progress changed. Check again.',409)
  if(d.op==='solo-resume') {
    const payload=get(d.previous===true?'SELECT previous AS payload FROM solo WHERE player=?':'SELECT payload FROM solo WHERE player=?',p.id)?.payload
    return {envelope:JSON.parse(check(payload,'No cloud progress',404))}
  }
  check(d.op==='solo-save')
  const s=d.envelope
  check(s && Number.isSafeInteger(s.version) && s.version>0 && s.version<=maxVersion && Number.isSafeInteger(s.savedAt) && s.savedAt>=0 &&
    Array.isArray(s.state?.inventory) && Number.isFinite(s.state.money) && s.state.money>=0 &&
    Number.isSafeInteger(s.state.statistics?.casesOpened) && s.state.statistics.casesOpened>=0,'Invalid solo progress')
  const ids=s.state.inventory.map(i=>i?.instanceId)
  check(ids.every(i=>typeof i==='string' && i.length>0) && ids.length===new Set(ids).size,'Invalid solo inventory')
  let payload
  try {payload=JSON.stringify(s)} catch {check(false,'Invalid solo progress')}
  check(Buffer.byteLength(payload)<=4194304,'Cloud slot full',413)
  run(`INSERT INTO solo(player,revision,updated,payload) VALUES(?,1,?,?)
       ON CONFLICT(player) DO UPDATE SET revision=revision+1,updated=excluded.updated,previous=payload,payload=excluded.payload`,
    p.id,now,payload)
  return meta()
}
