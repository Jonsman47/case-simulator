import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, FolderOpen, Headphones, Pause, Play, RotateCcw, Search, Volume2, VolumeX, X } from 'lucide-react'
import { useGame } from '../hooks/useGame'
import { useKitPlayer } from '../hooks/useKitPlayer'
import { dealMusicGame, type Kit, type KitLibrary } from '../utils/musicQuiz'
import { connectFiles, connectFolder, currentLibrary, developerLibrary } from '../utils/kitSource'
import { formatCurrency } from '../utils/format'
import { playCue } from '../utils/collectibleSound'
import { KitCover } from './KitCover'
import './musicQuiz.css'

type Picker = {showDirectoryPicker?:()=>Promise<FileSystemDirectoryHandle>}

export function MusicQuiz({onClose}:{onClose:()=>void}) {
  const [library,setLibrary]=useState(currentLibrary)
  const [busy,setBusy]=useState(!library && import.meta.env.DEV && import.meta.env.MODE!=='test')
  const [error,setError]=useState(false)
  const input=useRef<HTMLInputElement>(null)
  useEffect(()=>{
    if (library || !import.meta.env.DEV || import.meta.env.MODE==='test') return
    let live=true
    void developerLibrary().then(result=>{
      if(live) {setLibrary(result); setBusy(false)}
    })
    return ()=>{live=false}
  },[library])

  async function connect(files?:FileList) {
    const picker=(window as Window & Picker).showDirectoryPicker
    if (!files && !picker) { input.current?.click(); return }
    setError(false)
    setBusy(true)
    try {
      setLibrary(files ? await connectFiles(files) : await connectFolder(await picker!.call(window)))
    } catch (e) {
      if (!(e instanceof DOMException && e.name==='AbortError')) setError(true)
    } finally {setBusy(false)}
  }
  if (library) return <Quiz library={library} onClose={onClose}/>
  return <section className="kit-game kit-connect" data-testid="musicQuiz-game">
    <Headphones size={38}/>
    <h3>CS2 music kits</h3>
    <p>Choose your CS2 folder to play clips locally. No files are uploaded.</p>
    <code translate="no">Counter-Strike Global Offensive / game / csgo</code>
    <input type="file" ref={input} hidden multiple {...{webkitdirectory:''}} onChange={event=>{
      const files=event.currentTarget.files
      if (files?.length) void connect(files)
      event.currentTarget.value=''
    }}/>
    <button className="kit-action" disabled={busy} onClick={()=>void connect()}>
      <FolderOpen/>{busy?'Finding music kits…':'Choose CS2 folder'}
    </button>
    {error && <p role="alert">Couldn’t read the kits. Select the game/csgo folder in your Steam library.</p>}
  </section>
}

function Shelf({library,current,preview}:{library:KitLibrary;current?:Kit;preview:(kit:Kit)=>void}) {
  const [search,setSearch]=useState('')
  const [page,setPage]=useState(0)
  const term=search.trim().toLowerCase()
  const matches=library.kits.filter(k=>(k.title+' '+k.artist).toLowerCase().includes(term))
  const pages=Math.max(1,Math.ceil(matches.length/4))
  return <>
    <div className="kit-search">
      <label><Search size={16}/><input type="search" aria-label="Kit or artist" placeholder="Kit or artist"
        value={search} onChange={e=>{setSearch(e.target.value); setPage(0)}}/></label>
      <button aria-label="Previous kits" disabled={pages===1} onClick={()=>setPage((page+pages-1)%pages)}><ChevronLeft/></button>
      <small aria-live="polite">{page+1}/{pages}</small>
      <button aria-label="Next kits" disabled={pages===1} onClick={()=>setPage((page+1)%pages)}><ChevronRight/></button>
    </div>
    <div className="kit-shelf">
      {matches.slice(page*4,page*4+4).map(kit=><button key={kit.id}
        aria-pressed={current===kit} onClick={()=>preview(kit)}>
        <KitCover id={kit.id} library={library}/>
        <span translate="no">{kit.title}<small translate="no">{kit.artist} · #{kit.number}</small></span>
      </button>)}
      {!matches.length && <p role="status">No kits found</p>}
    </div>
  </>
}

function Quiz({library,onClose}:{library:KitLibrary;onClose:()=>void}) {
  const {state,dispatch} = useGame()
  const {settings} = state
  const audio = useKitPlayer(library,settings.soundVolume,!settings.soundEnabled)
  const [game] = useState(()=>dealMusicGame(library.kits))
  const [index,setIndex] = useState(-1)
  const [choice,setChoice] = useState<Kit>()
  const [score,setScore] = useState(0)
  const lock = useRef(false)
  const next = useRef<HTMLButtonElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const round = game[index]
  const last = index===game.length-1
  const playing = audio.status==='playing'
  const cover = round ? choice && round.answer : audio.current
  const paid = state.workSettlement?.id==='musicQuiz' ? state.workSettlement.paid : undefined
  const ready = audio.heard && audio.status!=='loading' && audio.status!=='error' && !choice
  function advance() {
    if(last) return onClose()
    lock.current=false
    setIndex(index+1)
    setChoice(undefined)
    void audio.play(game[index+1].answer)
    requestAnimationFrame(()=>first.current?.focus({preventScroll:true}))
  }
  function guess(kit:Kit) {
    if(lock.current || !ready || audio.current!==round.answer) return
    lock.current=true
    audio.pause()
    const correct = kit===round.answer
    const points = score+Number(correct)
    setScore(points)
    setChoice(kit)
    playCue({...settings,soundEnabled:settings.soundEnabled && !audio.silent,soundVolume:audio.level},
      points===game.length?'perfect':correct?'correct':'miss')
    if(last) dispatch({type:'COMPLETE_WORK_MINIGAME',gameId:'musicQuiz',performance:points/game.length})
    requestAnimationFrame(()=>next.current?.focus())
  }
  function toggle() {
    if (audio.silent) audio.adjust(audio.level)
    else if (playing) audio.pause()
    else void audio.play()
  }
  return <section className="kit-game" data-testid="musicQuiz-game"
    data-motion={settings.animationsEnabled && !settings.simplifiedAnimations && settings.animationSpeed!=='skip'}>
    <header>
      {round?<><b>Round {index+1} / 5</b><span>Score {score} / 5</span></>:<><b><Headphones size={18}/>CS2 music kits</b><span>{library.kits.length} · 5 × MVP</span></>}
    </header>
    <div className="kit-console">
      <div className="kit-record" data-playing={playing} data-cover={!!cover}>
        {cover?<KitCover key={cover.id} id={cover.id} library={library}/>:<><i/><span>?</span></>}
      </div>
      <div className="kit-controls">
        <div className="kit-credit" aria-live="polite">
          <h3>{cover ? <span translate="no">{cover.title}</span> : round ? 'Which kit is playing?' : 'Pick a cover to listen'}</h3>
          {cover && <small translate="no">{cover.artist}</small>}
        </div>
        <div className="kit-wave" aria-hidden="true">
          {(audio.wave.length?audio.wave:Array(64).fill(.12)).map((h,i)=><i key={i} style={{height:Math.round(h*100)+'%'}} data-past={audio.duration>0 && i<64*audio.position/audio.duration}/>)}
        </div>
        <div className="kit-transport">
          <button aria-label={playing && !audio.silent?'Pause clip':'Play clip'} disabled={!audio.current || audio.status==='loading'} onClick={toggle}>
            {playing && !audio.silent?<Pause/>:<Play/>}
          </button>
          <button aria-label="Replay clip" disabled={!audio.current || audio.silent} onClick={()=>void audio.play(undefined,true)}><RotateCcw/></button>
          <span>{audio.position===audio.duration?Math.ceil(audio.duration):Math.floor(audio.position)} / {audio.duration?Math.ceil(audio.duration):'–'} s</span>
          <button aria-label={audio.silent?'Enable sound':'Mute clip'} onClick={()=>audio.adjust(audio.silent?audio.level:0)}>{audio.silent?<VolumeX/>:<Volume2/>}</button>
          <input type="range" min="0" max="1" step=".05" aria-label="Clip volume" value={audio.silent?0:audio.level} onChange={e=>audio.adjust(Number(e.target.value))}/>
        </div>
        {audio.status==='error'?<p role="alert">Clip unavailable. Press play to retry.</p>:audio.silent?<p role="status">Sound is off. Enable it here to listen.</p>:null}
      </div>
    </div>
    {!round ? <>
      <Shelf library={library} current={audio.current} preview={kit=>void audio.play(kit)}/>
      <button className="kit-action" onClick={advance}>Start quiz <ArrowRight/></button>
    </> : <>
      <div key={index} className="kit-choices">{round.choices.map((kit,i)=><button key={kit.id} ref={i===0?first:undefined}
        disabled={!!choice} aria-disabled={!ready}
        data-mark={!choice?'':kit===round.answer?'right':choice===kit?'wrong':''} onClick={()=>guess(kit)}>
        <span>{choice && kit===round.answer?<Check/>:kit===choice?<X/>:String.fromCharCode(65+i)}</span>
        <strong translate="no">{kit.title}</strong>
      </button>)}</div>
      <footer>
        <div role="status">{choice && <>
          <b>{choice===round.answer?'Correct!':'Not quite'}</b>
          {last && <span>Final score · {score}/5 {paid!==undefined && <b> +{formatCurrency(paid)}</b>}</span>}
        </>}</div>
        {choice && <button className="kit-action" ref={next} onClick={advance}>{last?'Finish':'Next round'}<ArrowRight/></button>}
      </footer>
    </>}
  </section>
}
