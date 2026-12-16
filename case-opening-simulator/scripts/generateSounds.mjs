// Original game sounds. No samples, recordings, external libraries or network.
// Run with --check to verify the committed PCM files without writing anything.
import { readFileSync, writeFileSync } from 'node:fs'

const sampleRate=24000
const tau=2*Math.PI
const target=new URL('../public/sounds/',import.meta.url)

function render(name,duration,score) {
  const size=Math.round(sampleRate*duration)
  const mix=new Float64Array(size)
  let seed=74539
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/2147483648-1
  }
  // Pitch, glide, attack and ring time for each mallet or mechanical strike.
  function note(offset,hz,length,peak,glide=0,grain=0,attack=.004) {
    const start=Math.round(offset*sampleRate)
    for(let i=0;i<length*sampleRate && i+start<size;i++) {
      const t=i/sampleRate
      const phase=tau*t*(hz+glide*t/(2*length))
      const env=Math.min(1,t/attack)*Math.exp(-5*t/length)*Math.min(1,(length-t)*200)
      const bell=Math.sin(phase)+.23*Math.sin(2.01*phase)+.08*Math.sin(3.96*phase)
      mix[start+i]+=peak*env*(bell+grain*noise()*Math.exp(-110*t))
    }
  }
  score(note)
  const data=Buffer.alloc(44+2*size)
  data.write('RIFF',0)
  data.writeUInt32LE(data.length-8,4)
  data.write('WAVEfmt ',8)
  data.writeUInt32LE(16,16)
  data.writeUInt16LE(1,20)
  data.writeUInt16LE(1,22)
  data.writeUInt32LE(sampleRate,24)
  data.writeUInt32LE(2*sampleRate,28)
  data.writeUInt16LE(2,32)
  data.writeUInt16LE(16,34)
  data.write('data',36)
  data.writeUInt32LE(size*2,40)
  let peak=0
  for(let i=0;i<size;i++){
    peak=Math.max(peak,Math.abs(mix[i]))
    data.writeInt16LE(Math.round(32767*mix[i]),44+2*i)
  }
  if(peak>.8 || peak<.03)throw Error('Invalid level for '+name)
  const file=new URL(name+'.wav',target)
  if(process.argv.includes('--check')){
    if(!readFileSync(file).equals(data))throw Error('Audio mismatch for '+name)
  } else writeFileSync(file,data)
  console.log(name,duration+' s',peak.toFixed(3)+' peak')
}

render('case-opening',8,n=>{
  // The latch, a hollow wooden knock, then the wheel slowing into its slot.
  n(.02,168,.32,.28,-45,1.3)
  n(.117,490,.15,.13,-130,1)
  n(.37,106,.62,.22,-34,.4)
  n(.74,238,.5,.1,95,0,.045)
  for(let i=0;i<58;i++){
    const u=i/58
    const t=1.25+6.46*(.44*u+.56*u**3.8)
    n(t,670-250*u,.065+.035*u,.083+.042*u,-110,.8,.001)
    n(t+.006,180,.084,.085,-48,.12)
  }
  n(7.74,129,.25,.24,-28,1.2)
  n(7.785,587,.21,.115,0,.19)
})
render('ui-click',.085,n=>n(0,690,.083,.1,-235,.32,.001))
render('item-lock',.22,n=>{n(0,404,.09,.16,-88,1);n(.072,189,.146,.2,-38,.8)})
render('item-sell',.32,n=>{n(0,784,.21,.135,0,.32);n(.085,1175,.23,.112)})
render('item-favorite',.38,n=>{n(0,659,.28,.13);n(.07,988,.31,.095)})
render('event-start',.49,n=>{n(0,392,.35,.15);n(.105,587,.38,.14)})
render('event-end',.58,n=>{n(0,440,.35,.12);n(.12,294,.46,.135)})
render('trade-up-result',.77,n=>{n(0,179,.35,.18,95,.5);n(.09,494,.4,.14);n(.21,740,.56,.14)})
render('achievement-fanfare',.98,n=>[392,494,587,784].forEach((hz,i)=>n(.096*i,hz,.66,.145)))
render('prestige',1.45,n=>[196,294,392,494,587,880,1175].forEach((hz,i)=>n(.104*i,hz,.8,.145-.008*i)))
