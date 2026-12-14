// Draw at logical size. Cache the scenery and repeated traffic, so each
// crossing frame only needs blits, the player and a few landing sparks.
export function arcadeArt(screen:CanvasRenderingContext2D) {
  let c=screen
  function box(x:number,y:number,w:number,h:number,color:string,r=0){
    c.fillStyle=color
    if(!r){c.fillRect(x,y,w,h);return}
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
  }
  function dot(x:number,y:number,w:number,h:number,color:string){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
  }
  function sprite(w:number,h:number,paint:()=>void){
    const sheet=document.createElement('canvas')
    sheet.width=w*2;sheet.height=h*2
    c=sheet.getContext('2d')!
    c.scale(2,2);paint();c=screen
    return (x:number,y:number)=>screen.drawImage(sheet,x,y,w,h)
  }
  const ink='#393246', cream='#fff8db'
  const day=sprite(360,320,()=>{
    const g=c.createLinearGradient(0,0,0,320)
    g.addColorStop(0,'#5ac5f4');g.addColorStop(.72,'#b8f5fb');g.addColorStop(1,'#ffeeae')
    c.fillStyle=g;c.fillRect(0,0,360,320)
    dot(249,63,34,34,'#fff9d44d');dot(249,63,26,26,'#fff6b8')
    for(let i=0;i<10;i++) dot(i*42,260,55,49+i*17%44,'#88dfd7')
    for(let i=0;i<13;i++) dot(i*32,290,42,38+i*11%38,'#4fc4bc')
    box(0,274,360,46,'#81e3ed')
    for(let i=0;i<40;i++) box(i*73%360,276+i*19%44,12,2,'#cffbff',1)
  })
  const cloud=sprite(98,42,()=>{
    dot(28,26,20,14,'white');dot(48,21,21,21,'white');dot(72,28,16,13,'white')
    box(1,30,96,11,'white',6)
  })
  function sky(offset:number,t:number){
    day(0,0)
    for(let i=0;i<4;i++)cloud(((i*138-offset*.18-t*3)%540+540)%540-100,25+i*37)
  }
  function gate(x:number,mid:number,gap:number){
    for(const dir of [-1,1]){
      c.save();c.translate(x,mid+dir*gap);c.scale(1,dir)
      box(3,3,28,290,'#8e4835',3);box(6,5,19,290,'#d8773f');box(8,7,5,290,'#f99e54')
      for(let j=40;j<295;j+=42)box(4,j,25,4,'#a95035',2)
      box(0,0,34,20,'#125d51',5);box(1,1,32,14,'#24ac67',5);box(2,2,30,6,'#a0ed61',4)
      dot(24,16,5,10,'#18794e');dot(23,14,3,8,'#62cd50')
      dot(8,11,4,4,cream);dot(8,11,2,2,'#ffa833')
      c.restore()
    }
  }
  function finch(y:number,vy:number,t:number){
    c.save();c.translate(84,y);c.rotate(Math.min(.7,vy/520))
    dot(-12,-1,7,4,ink);dot(-13,-1,5,2,'#e56b40')
    dot(-4,-10,3,5,ink);dot(-4,-10,1.5,3,'#ffb238')
    dot(0,0,15,13,ink);dot(0,0,13,11,'#ffb52e');dot(2,4,10,6,cream)
    dot(7,-3,6,7,ink);dot(7,-3,5,6,'white');dot(9,-3,2,3,ink)
    dot(9,-4,1,1,'white');dot(14,2,6,3.8,ink);dot(14,2,4.5,2,'#f9683b')
    c.translate(-6,1);c.rotate(Math.sin(t*21)*.82)
    dot(-6,1,8,5.4,ink);dot(-6,1,6.6,4,'#ffe382');dot(-8,0,3,1,cream)
    c.restore()
  }
  const road=sprite(360,41,()=>{
    box(0,0,360,41,'#535875')
    for(let i=0;i<10;i++){ box(i*40,0,21,2,'#ece8d5');box(i*43,11+i%3*8,9,2,'#494f6c') }
  })
  const meadow=sprite(360,41,()=>{
    box(0,0,360,41,'#a3dc62');box(0,0,360,4,'#d9f788');box(0,35,360,6,'#62aa57')
    for(let i=0;i<29;i++){
      const x=i*79%360,y=8+i*23%24
      box(x,y,5,3,'#7ec457',1)
      if(i%4===0){dot(x,y,3,3,i%8?'white':'#ff8295');dot(x,y,1.5,1.5,'#ffbe3c')}
    }
  })
  function street(lane:number,top:number,safe:boolean){ (safe?meadow:road)(0,Math.floor(top))
    if(lane===0 || lane>0 && safe)box(0,Math.floor(top)+38,360,2,'#448865')
  }
  const cars=['#ff6355','#ffca45','#43c9ed','#c68afa','#fa92ba'].map(color=>sprite(60,40,()=>{
    box(1,10,58,27,'#25234170',9)
    for(const x of [10,41]){box(x,4,10,32,ink,3);box(x-5,9,4,22,ink,2)}
    box(0,6,59,27,ink,8);box(1,7,57,24,color,7);box(4,8,48,3,'#ffffff60',2)
    box(9,8,36,22,'#1c3559',5);box(34,10,9,16,'#5489af',3)
    box(16,7,18,23,color,4);box(18,9,14,3,'#ffffff70',2)
    for(const y of [10,22]){box(53,y,5,6,cream,2);box(1,y,4,6,'#bf2844',1)}
  }))
  function car(a:number,top:number,dir:number,lane:number){
    c.save();c.translate(a+(dir<0?59:0),top);c.scale(dir,1);cars[lane%cars.length](0,0);c.restore()
  }
  function runner(x:number,y:number,t:number){
    dot(x,266,13,5,'#272e4866')
    c.save();c.translate(x,y);const leap=Math.min(1,(256-y)/12)
    c.scale(1-leap*.12,1+leap*.13)
    for(const side of [-1,1]){
      const a=side*6
      dot(a,-10,4.8,10,ink);dot(a,-10,3,8,cream);dot(a,-11,1.5,5,'#ff9b96')
      dot(a,9,5,4,ink);dot(a,9,3,2,cream)
    }
    box(-11,-9,22,20,ink,7);box(-9,-7,18,16,cream,6)
    box(-11,5,22,4,'#ee503e',2);box(-14,6,7,4,'#ff7445',2)
    for(const side of [-1,1]){
      dot(side*5,-1,1.5,t%3<.12?.4:2,ink);dot(side*6,2,2,1.3,'#fda29a')
    }
    dot(0,1,1.3,1,ink);c.restore()
  }
  return {sky,gate,finch,street,car,runner,glow:(x:number,y:number,r:number,color:string)=>dot(x,y,r,r,color)}
}
