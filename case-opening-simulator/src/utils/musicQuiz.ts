export type Kit = {
  id: string
  number: number
  title: string
  artist: string
  alternateChance?: number
}

export type KitLibrary = {
  kits: Kit[]
  read: (id: string, kind: 'clip' | 'alternate' | 'cover') => Promise<ArrayBuffer>
}

// Pick once per kit per game so studying the kit and replaying a round
// always play the same version, including kits with two official cues.
export function chooseAnthems(kits: Kit[], random = Math.random) {
  return new Set(kits.filter(k => k.alternateChance && random()<k.alternateChance).map(k=>k.id))
}

export function shuffle<T>(values: readonly T[], random = Math.random) {
  const result = [...values]
  for (let i = result.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export function dealMusicGame(kits: Kit[], random = Math.random) {
  // Valve shipped two recordings of the same default kit. Either can play,
  // but there must never be two indistinguishable choices or rounds.
  const pool = [...new Map(shuffle(kits,random).map(k => [k.title.toLowerCase(), k])).values()]
  if (pool.length < 5) throw Error('Not enough distinct music kits')
  return shuffle(pool,random).slice(0,5).map(answer => ({
    answer,
    choices: shuffle([answer, ...shuffle(pool.filter(kit=>kit!==answer),random).slice(0,3)],random),
  }))
}
