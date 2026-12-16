import {backup, DatabaseSync} from 'node:sqlite'
import {existsSync,chmodSync,mkdirSync} from 'node:fs'
import {resolve,dirname,join,isAbsolute} from 'node:path'
import {connect,check} from './store.mjs'
let [, , task, input, destination]=process.argv
if(task==='scheduled') {
  input=process.env.GAME_DB
  check(input && isAbsolute(input) && existsSync(input),'Set GAME_DB')
  const dir=join(dirname(input),'snapshots')
  mkdirSync(dir,{mode:0o700,recursive:true})
  destination=join(dir,new Date().toISOString().replaceAll(':','-')+'.sqlite')
  task='backup'
}
check(input && ['init','migrate','backup','restore','verify'].includes(task),'Use init|migrate|verify PATH or backup|restore SOURCE NEW_PATH')
const file=resolve(input)
function verify(path) {
  const db=new DatabaseSync(path,{readOnly:true})
  try {
    check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok','Integrity check failed')
    check(db.prepare('PRAGMA user_version').get().user_version===3 && !db.prepare('PRAGMA foreign_key_check').get(),'Wrong schema or broken reference')
    check(!db.prepare('SELECT p.id FROM players p WHERE p.balance<>(SELECT coalesce(sum(delta),0) FROM activity WHERE player=p.id) LIMIT 1').get(),'Ledger mismatch')
    console.log('Verified',db.prepare('SELECT count(*) accounts FROM players').get())
  } finally {db.close()}
}
if(task==='init') {
  check(!['','-wal','-shm','-journal'].some(s=>existsSync(file+s)),'Refusing to overwrite')
  connect(file).db.close()
  chmodSync(file,0o600)
  verify(file)
} else if(task==='migrate') {
  check(existsSync(file),'Database missing')
  connect(file).db.close()
  verify(file)
} else {
  verify(file)
  if(task!=='verify') {
    check(destination && !['','-wal','-shm','-journal'].some(s=>existsSync(resolve(destination)+s)),'Use a new destination')
    const db=new DatabaseSync(file,{readOnly:true})
    try {await backup(db,resolve(destination))} finally {db.close()}
    chmodSync(resolve(destination),0o600)
    if(task==='backup') {
      // Keep the entire snapshot portable as one file. Never change the live journal mode.
      const copy=new DatabaseSync(resolve(destination))
      try {check(copy.prepare('PRAGMA journal_mode=DELETE').get().journal_mode==='delete','Snapshot not portable')}
      finally {copy.close()}
    }
    if(task==='restore') {
      const restored=connect(resolve(destination))
      restored.db.exec('DELETE FROM sessions; UPDATE players SET challenge=NULL, revision=revision+1; UPDATE solo SET revision=revision+1; UPDATE controls SET maintenance=1;')
      restored.db.close()
    }
    verify(resolve(destination))
  }
}
