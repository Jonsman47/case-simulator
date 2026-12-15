// Draw at 360 × 320 logical pixels. The two static landscapes are cached
// once per game. Moving objects share the same coordinates as their hit boxes.
export function arcadeArt(screen: CanvasRenderingContext2D) {
  let c = screen
  function rect(x:number,y:number,w:number,h:number,ink:string) {
    c.fillStyle=ink
    c.fillRect(x,y,w,h)
  }
  function poly(ink:string,...xy:number[]) {
    c.fillStyle=ink
    c.beginPath()
    c.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath()
    c.fill()
  }
  function disc(x:number,y:number,r:number,ink:string) {
    c.fillStyle=ink
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function layer(paint:()=>void) {
    const canvas=document.createElement('canvas')
    canvas.width=720
    canvas.height=640
    c=canvas.getContext('2d')!
    c.scale(2,2)
    paint()
    c=screen
    return canvas
  }
  const ridge=layer(()=>{
    const dusk=c.createLinearGradient(0,0,0,300)
    dusk.addColorStop(0,'#394065')
    dusk.addColorStop(.52,'#ba797a')
    dusk.addColorStop(.81,'#f8ba85')
    dusk.addColorStop(1,'#ae6672')
    c.fillStyle=dusk
    c.fillRect(0,0,360,320)
    disc(254,165,36,'#ffdea2')
    for(let i=0;i<32;i++)disc(i*59%359,i*71%95,.4+i%3*.13,'#fff6db99')
    poly('#925c6a',0,209,59,172,140,231,214,188,253,214,305,169,360,182,360,320,0,320)
    poly('#543e5b',0,185,87,244,140,216,224,259,323,205,360,222,360,320,0,320)
    poly('#302e4b',0,244,53,229,174,278,252,239,332,260,360,230,360,320,0,320)
  })
  const lowlands=layer(()=>{
    for(let i=0;i<96;i++){
      const x=i*4, y=284+Math.sin(i*.14)*9-(i*41%17)
      poly('#171f36',x-6,304,x,y,x+6,304)
    }
    rect(0,300,360,20,'#171f36')
  })
  function sky(offset:number) {
    c.drawImage(ridge,0,0,360,320)
    const x=-offset*.25%360
    c.drawImage(lowlands,x,0,360,320)
    c.drawImage(lowlands,x+360,0,360,320)
  }
  function gate(x:number,mid:number,gap:number) {
    for(const dir of [-1,1]){
      c.save()
      c.translate(x,mid+dir*gap)
      c.scale(1,dir)
      rect(0,0,34,320,'#152538')
      rect(2,0,4,320,'#274056')
      rect(29,0,3,320,'#0e1929')
      rect(0,0,34,3,'#ffdd9e')
      rect(0,4,34,3,'#cf7747')
      for(let y=15;y<300;y+=30)rect(8,y,18,1,'#263f52')
      c.restore()
    }
  }
  function finch(y:number,vy:number,t:number) {
    c.save()
    c.translate(84,y)
    c.rotate(Math.max(-.55,Math.min(.7,vy*.002)))
    poly('#162037',-8,-2,-18,-6,-12,4,0,6)
    poly('#ffeecd',-12,0,1,-6,9,-7,11,2,1,8,-6,5)
    poly('#fcad37',-10,0,3,-9,9,-8,12,0,0,4)
    poly('#132436',2,-4,9,-6,15,-2,8,0)
    disc(7,-4,.95,'#fff6da')
    const lift=Math.sin(t*17)*4+Math.min(5,vy*.02)
    poly('#172336',2,1,-5,-5+lift*.4,-16,-11+lift,-7,3)
    poly('#f4eee1',-3,0,-13,-8+lift,-6,1)
    c.restore()
  }
  function street(lane:number,top:number,safe:boolean) {
    rect(0,top,360,41,safe?'#24544f':lane%2?'#202c3c':'#263345')
    if(safe){
      for(const y of [0,36]){
        rect(0,top+y,360,3,'#64988b')
        for(let x=0;x<360;x+=30)rect(x,top+y,1,4,'#173943')
      }
      for(let x=18;x<360;x+=40)rect(x,top+19,4,2,'#90c9ae80')
    } else {
      for(let x=10;x<360;x+=36)rect(x,top,17,1,'#63707b')
      for(let x=24;x<360;x+=120) {
        const d=lane%2?1:-1
        poly('#425163',x,top+16,x+d*7,top+20,x,top+24,x+d*3,top+20)
      }
    }
  }
  function car(a:number,top:number,dir:number,lane:number) {
    c.save()
    c.translate(dir===1?a:a+58,top+8)
    c.scale(dir,1)
    const paint=['#d97951','#89afce','#c6bdab','#cd5661'][lane%4]
    rect(1,3,57,24,'#0d1627')
    poly(paint,0,3,4,0,53,0,58,4,58,20,53,24,4,24,0,21)
    rect(10,2,33,20,'#14283c')
    rect(16,3,19,18,paint)
    rect(5,1,47,1,'#ffffff77')
    for(const y of [3,16]){
      rect(55,y,3,5,'#fff4c2')
      rect(0,y,2,5,'#ff4c53')
    }
    c.restore()
  }
  function runner(x:number,y:number) {
    c.save()
    c.translate(x,y)
    disc(0,5,10,'#101e31')
    poly('#f5f2e8',-7,-3,-9,-18,-5,-20,-2,-6,2,-6,5,-20,9,-18,7,-3,9,5,5,11,-5,11,-9,5)
    poly('#c7d6de',-7,-13,-4,-4,-6,-6)
    poly('#c7d6de',7,-13,4,-4,6,-6)
    rect(-8,-1,16,4,'#ffa733')
    disc(0,10,3,'#fff')
    c.restore()
  }
  return {sky,gate,finch,street,car,runner}
}
