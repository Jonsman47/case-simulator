import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'

export class Failure extends Error {
  constructor(message, status=400) { super(message); this.status=status }
}
export function check(value, message='Invalid request', status=400) {
  if (!value) throw new Failure(message,status)
  return value
}
export function integer(n, max=10000000000) {
  check(Number.isSafeInteger(n) && n>=0 && n<=max,'Invalid amount')
  return n
}
export function word(s, max=120) {
  check(typeof s==='string' && s.trim().length && s.length<=max && !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(s))
  return s.trim()
}
export function connect(path) {
  const db=new DatabaseSync(path)
  db.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA busy_timeout=5000; PRAGMA trusted_schema=OFF')
  const store={
    db,
    get:(sql,...args)=>db.prepare(sql).get(...args),
    all:(sql,...args)=>db.prepare(sql).all(...args),
    run:(sql,...args)=>db.prepare(sql).run(...args),
    atomic(fn) {
      db.exec('BEGIN IMMEDIATE')
      try {
        const value=fn()
        if (value?.then) throw Error('Async transaction')
        db.exec('COMMIT')
        return value
      } catch(e) { db.exec('ROLLBACK'); throw e }
    }
  }
  store.atomic(()=>{
    if (!store.get('PRAGMA user_version').user_version) db.exec(readFileSync(new URL('./001.sql',import.meta.url),'utf8'))
    if (store.get('PRAGMA user_version').user_version===1) db.exec(readFileSync(new URL('./002.sql',import.meta.url),'utf8'))
    if(store.get('PRAGMA user_version').user_version===2) {
      // Only pre-release databases have these columns. New installs skip legacy DDL.
      if(store.get("SELECT 1 FROM pragma_table_info('players') WHERE name='requests'"))
        db.exec(readFileSync(new URL('./003.sql',import.meta.url),'utf8'))
      db.exec('PRAGMA user_version=3')
    }
    check(store.get('PRAGMA user_version').user_version===3,'Unknown database version')
  })
  check(store.get('PRAGMA quick_check').quick_check==='ok','Storage failed integrity check')
  return store
}
