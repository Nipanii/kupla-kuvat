// Frostfront Alpha 0.3.1 — original Christmas-themed room TD.
// CPU or opt-in two-user match on the documented private script data channel. No real coins or packet modification.
// Room 1177, on the ordinary 64x32 room zoom when activated.
const VERSION='0.3.1';
const ROOM=1177;
const RE=window.NitroDevTools?.roomEngine;
if(!RE||RE.activeRoomId!==ROOM){console.warn('Avaa Frostfrontin testihuone #1177.');return;}
try{window.__frostfront?.stop?.();}catch(e){}
for(const id of ['ff-alpha-panel','ff02-panel']){const el=document.getElementById(id);if(el)el.remove();}
const POINT={x:8,y:12,z:0};
const BASE_PATH=[[-5,-10],[-5,-3],[-1,-3],[-1,-8],[4,-8],[4,-5],[0,-5],[0,-4]];
const BASE_SLOTS=[[-4,-8],[-4,-5],[-3,-2],[0,-7],[1,-10],[2,-6],[5,-7],[2,-3]];
const TEAM_COLORS=['#8cdaef','#eb9691'];
const cl=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function makeLane(side){
  const mirror=side===0?1:-1,path=BASE_PATH.map(([x,y])=>[x,y*mirror]),slots=BASE_SLOTS.map(([x,y])=>[x,y*mirror]);
  let len=0;const segments=[],tiles=[];
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],d=dist(a,b);segments.push({a,b,start:len,d});
    for(let n=i===1?0:1;n<=d;n++)tiles.push([a[0]+(b[0]-a[0])*n/d,a[1]+(b[1]-a[1])*n/d]);
    len+=d;
  }
  return {path,slots,segments,tiles,len,base:path.at(-1),start:path[0]};
}
const MAP=[makeLane(0),makeLane(1)];
function positionAt(side,s){
  const map=MAP[side],seg=map.segments.find(v=>s<=v.start+v.d)||map.segments.at(-1);
  const a=cl((s-seg.start)/seg.d,0,1);
  return [seg.a[0]+(seg.b[0]-seg.a[0])*a,seg.a[1]+(seg.b[1]-seg.a[1])*a];
}
const MACHINES=[
  {name:'Lumitykki',symbol:'❄',cost:100,color:'#a6eefd',desc:'Nopea perusvahinko',range:3.4,interval:.72,damage:1,targets:1},
  {name:'Karkkilinko',symbol:'✧',cost:175,color:'#f2a9ae',desc:'Osuu useaan palloon',range:4.0,interval:.96,damage:1,targets:3},
  {name:'Jäägeneraattori',symbol:'◇',cost:225,color:'#8ce5e0',desc:'Hidastaa ja vahingoittaa',range:3.4,interval:1.45,damage:1,targets:6,slow:.55},
  {name:'Lahjapommittaja',symbol:'🎁',cost:350,color:'#e6b486',desc:'Räjähtävä aluevahinko',range:4.25,interval:1.95,damage:3,splash:1.55,targets:1},
  {name:'Tähtireaktori',symbol:'✦',cost:500,color:'#f6db86',desc:'Raskaan pallon torjunta',range:4.85,interval:1.25,damage:6,targets:1},
  {name:'Tonttutehdas',symbol:'⚙',cost:400,color:'#a7d6a0',desc:'Tuottaa lumihiutaleita',range:0,interval:5.0,income:24}
];
const ATTACKS=[
  {name:'Nopea rykelmä',color:'green',cost:75,count:4,hp:1,speed:3.45,gap:.36,leak:7,reward:9},
  {name:'Jääpallot',color:'blue',cost:150,count:3,hp:3,speed:2.1,gap:.65,leak:12,reward:18,freezeResist:.75},
  {name:'Kultajättiläinen',color:'gold',cost:280,count:2,hp:9,speed:1.55,gap:1.0,leak:24,reward:34,freezeResist:.8}
];
const WAVE_PLAN=[
 [7,1,1.8,.85,'red'],[10,1,2.4,.70,'green'],[12,2,2.05,.72,'blue'],
 [14,2,2.65,.55,'green'],[16,4,2.12,.62,'gold'],[19,4,2.75,.47,'blue'],
 [19,5,2.9,.45,'blue'],[22,6,2.55,.45,'gold'],[24,7,2.75,.42,'green'],
 [25,8,2.7,.42,'blue'],[27,10,2.7,.40,'gold'],[29,11,2.9,.38,'red'],
 [30,12,2.9,.36,'blue'],[32,14,2.9,.35,'gold'],[34,16,3.0,.34,'gold']
];
const makeSide=()=>({hp:100,cash:500,pops:0,slots:Array(8).fill(null),enemies:[],queue:[],sendAt:0});
function createMatch(waveMax=6,cpu=true){
  return{phase:'ready',paused:false,seconds:0,wave:0,max:waveMax,next:waveMax===15?20:8,
    interval:waveMax===15?28:20,sides:[makeSide(),makeSide()],uid:0,shots:[],sparks:[],fx:[],fxid:0,cpu,cpuBuildAt:0,cpuSendAt:23,winner:null,notice:'Valitse puolustuskone ja klikkaa omaa rakennuspaikkaa.'};
}
let game=createMatch();
const upgradePrice=(t)=>Math.round(MACHINES[t.kind].cost*(t.level===1?.85:1.25)/5)*5;
function stats(t){
  const m=MACHINES[t.kind],lvl=t.level-1;
  return {...m,range:m.range+lvl*.35,interval:m.interval*(1-lvl*.16),damage:(m.damage||0)+lvl*(t.kind===4?2:1),income:m.income?m.income+lvl*14:0,targets:(m.targets||0)+(m.targets>1?lvl:0)};
}
function fail(message){return{ok:false,message};}
function success(message){return{ok:true,message};}
function applyAction(match,side,cmd){
  if(![0,1].includes(side)||!cmd||typeof cmd!=='object')return fail('Virheellinen komento.');
  if(match.phase==='over')return fail('Ottelu on päättynyt.');
  if(!['buy','upgrade','sell','send'].includes(cmd.action))return fail('Tuntematon komento.');
  const s=match.sides[side],other=match.sides[1-side];
  if(cmd.action==='send'){
    const a=ATTACKS[cmd.kind];
    if(!Number.isInteger(cmd.kind)||!a||match.phase!=='running'||match.wave<1)return fail('Lisäaallot avautuvat ensimmäisellä aallolla.');
    if(match.seconds<s.sendAt)return fail('Odota lähetysviiveen päättymistä.');
    if(s.cash<a.cost)return fail('Lumihiutaleita ei ole tarpeeksi.');
    if(other.enemies.length+other.queue.length+a.count>110)return fail('Vastustajan reitti on täynnä. Odota hetki.');
    s.cash-=a.cost;s.sendAt=match.seconds+4;
    for(let n=0;n<a.count;n++)other.queue.push({at:match.seconds+.25+n*a.gap,def:{...a,extra:true}});
    other.queue.sort((a,b)=>a.at-b.at);return success(a.name+' lähetetty!');
  }
  if(!Number.isInteger(cmd.slot)||cmd.slot<0||cmd.slot>=s.slots.length)return fail('Rakennuspaikka ei kelpaa.');
  let t=s.slots[cmd.slot];
  if(cmd.action==='buy'){
    const m=MACHINES[cmd.kind];
    if(!Number.isInteger(cmd.kind)||!m||t)return fail('Rakennuspaikka tai kone ei kelpaa.');
    if(s.cash<m.cost)return fail('Lumihiutaleita ei ole tarpeeksi.');
    s.cash-=m.cost;s.slots[cmd.slot]={kind:cmd.kind,level:1,spent:m.cost,cd:cmd.kind===5?m.interval:0,dir:1};
    return success(m.name+' rakennettu.');
  }
  if(!t)return fail('Rakennuspaikka on tyhjä.');
  if(cmd.action==='sell'){
    const value=Math.floor(t.spent*.65);s.cash+=value;s.slots[cmd.slot]=null;return success('Kone myyty: +'+value+' ❄.');
  }
  if(t.level>=3)return fail('Kone on maksimitasolla.');
  const price=upgradePrice(t);if(s.cash<price)return fail('Lumihiutaleita ei ole tarpeeksi.');
  s.cash-=price;t.spent+=price;t.level++;return success(MACHINES[t.kind].name+' taso '+t.level+'.');
}
function launch(match){
  if(match.phase!=='ready')return false;
  match.phase='running';match.notice='Ensimmäinen aalto alkaa '+match.next+' sekunnissa.';
  if(match.cpu){
    applyAction(match,1,{action:'buy',slot:0,kind:0});
    applyAction(match,1,{action:'buy',slot:3,kind:1});
    applyAction(match,1,{action:'buy',slot:7,kind:0});
  }
  return true;
}
function waveDef(wave){
  const [count,hp,speed,gap,color]=WAVE_PLAN[wave-1];
  return {count,hp,speed,gap,color,leak:Math.min(24,5+2*wave),reward:Math.min(36,10+wave*2)};
}
function finish(match){
  const [a,b]=match.sides;
  if(a.hp===0||b.hp===0){
    match.winner=a.hp===b.hp?-1:a.hp>0?0:1;match.phase='over';return;
  }
  if(match.wave===match.max&&a.enemies.length+b.enemies.length+a.queue.length+b.queue.length===0){
    match.winner=a.hp===b.hp?-1:a.hp>b.hp?0:1;match.phase='over';
  }
}
function cpuAct(match){
  if(!match.cpu||match.seconds<0)return;
  const s=match.sides[1];
  if(match.seconds>=match.cpuBuildAt){
    match.cpuBuildAt=match.seconds+7.5;
    const free=[2,5,1,4,6].find(i=>!s.slots[i]);
    if(free!==undefined){
      const kind=match.wave>=4&&s.cash>=350?3:match.wave>=2&&s.cash>=225?2:match.wave>=1&&s.cash>=175?1:0;
      if(s.cash>=MACHINES[kind].cost)applyAction(match,1,{action:'buy',slot:free,kind});
    }else{
      const i=s.slots.findIndex(t=>t&&t.level<3&&s.cash>=upgradePrice(t)+60);
      if(i>=0)applyAction(match,1,{action:'upgrade',slot:i});
    }
  }
  if(match.seconds>=match.cpuSendAt&&match.wave>=1){
    match.cpuSendAt=match.seconds+19+match.wave%3;
    const kind=match.wave>=4&&s.cash>=580?2:match.wave>=2&&s.cash>=320?1:0;
    if(s.cash>=ATTACKS[kind].cost+85){
      const res=applyAction(match,1,{action:'send',kind});if(res.ok)match.notice='Vastustaja lähetti lisäpalloja!';
    }
  }
}
function step(match,dt){
  if(match.phase!=='running'||match.paused)return;
  match.seconds+=dt;
  if(match.wave<match.max&&match.seconds>=match.next){
    match.wave++;const w=waveDef(match.wave);
    match.next+=match.interval;match.notice='Aalto '+match.wave+' saapuu molemmille reiteille!';
    for(const s of match.sides){
      for(let i=0;i<w.count;i++)s.queue.push({at:match.seconds+i*w.gap,def:w});
      s.queue.sort((a,b)=>a.at-b.at);
    }
  }
  cpuAct(match);
  for(let side=0;side<2;side++){
    const s=match.sides[side],map=MAP[side];
    while(s.queue.length&&s.queue[0].at<=match.seconds){
      const b=s.queue.shift().def;
      s.enemies.push({id:++match.uid,s:0,hp:b.hp,maxHp:b.hp,speed:b.speed,leak:b.leak,reward:b.reward,color:b.color,extra:!!b.extra,slow:0,freezeResist:b.freezeResist||1});
    }
    for(const b of s.enemies){b.slow=Math.max(0,b.slow-dt);b.s+=b.speed*(b.slow>0?(1-.45*b.freezeResist):1)*dt;}
    for(let i=0;i<s.slots.length;i++){
      const t=s.slots[i];if(!t)continue;
      const st=stats(t),spot=map.slots[i];t.cd=Math.max(0,t.cd-dt);if(t.cd>0)continue;
      if(st.income){t.cd=st.interval;s.cash+=st.income;match.sparks.push({side,p:spot,life:.8,color:'gold',income:st.income});continue;}
      const candidates=s.enemies.filter(b=>b.hp>0&&b.s<map.len&&dist(spot,positionAt(side,b.s))<=st.range).sort((a,b)=>b.s-a.s);
      if(!candidates.length)continue;
      const main=candidates[0],p=positionAt(side,main.s);
      const victims=st.splash?s.enemies.filter(b=>b.hp>0&&b.s<map.len&&dist(positionAt(side,b.s),p)<=st.splash):candidates.slice(0,st.targets);
      t.cd=st.interval;t.dir=p[0]-spot[0]-(p[1]-spot[1])>=0?1:-1;
      for(const b of victims){
        b.hp-=st.damage;if(st.slow)b.slow=1.6+t.level*.35;
        const shot={side,kind:t.kind,from:spot,to:positionAt(side,b.s),life:.16,id:++match.fxid,ts:match.seconds};match.shots.push(shot);match.fx.push(shot);
        if(b.hp<=0){s.pops++;s.cash+=b.reward;match.sparks.push({side,p:positionAt(side,b.s),life:.35,color:b.color});}
      }
    }
    s.enemies=s.enemies.filter(b=>{
      if(b.hp<=0)return false;
      if(b.s>=map.len){s.hp=Math.max(0,s.hp-b.leak);match.notice=(side===0?'Sininen hahmo':'Punainen hahmo')+' menetti '+b.leak+' HP.';return false;}
      return true;
    });
  }
  match.shots=match.shots.filter(v=>(v.life-=dt)>0);
  match.sparks=match.sparks.filter(v=>(v.life-=dt)>0);match.fx=match.fx.filter(v=>match.seconds-v.ts<1.2).slice(-40);
  finish(match);
}
const channel=window.kuplaScripts;
const apiFound=['subscribe','send','on'].every(k=>typeof channel?.[k]==='function');
let cachedCanvas=null,cachedRect=null,cacheAt=-Infinity;
function roomView(){
  if(RE.activeRoomId!==ROOM){cachedCanvas=null;cachedRect=null;return null;}
  try{
    const now=performance.now();
    if(!cachedCanvas||cachedCanvas.isConnected===false||now-cacheAt>=250){cachedCanvas=document.querySelector('.roomView-background > canvas');cachedRect=cachedCanvas?.getBoundingClientRect();cacheAt=now;}
    const surface=RE.getRoomInstanceRenderingCanvas(ROOM,1),own=RE._roomSessionManager?.getSession(ROOM)?.ownRoomIndex;
    if(!cachedCanvas||!surface||own==null||!cachedRect)return null;
    const obj=RE.getRoomObjectUser?.(ROOM,own)||(RE.getRoomObjects(ROOM,100)||[]).find(o=>o.id===own||o.getId?.()===own);
    const location=obj?.getLocation(),p=RE.getRoomObjectScreenLocation(ROOM,own,100,1),box=RE.getRoomObjectBoundingRectangle(ROOM,own,100,1);
    if(!location||!p||!Number.isFinite(location.x)||!Number.isFinite(location.y))return null;
    return {location,p,box,r:cachedRect,surface,canvas:cachedCanvas};
  }catch(e){return null;}
}
const initial=roomView();
if(!initial){console.warn('Odota, että huone ja hahmo latautuvat. Kytke sitten skripti uudelleen.');return;}
console.log('Frostfront kartta: keskus '+POINT.x+','+POINT.y+'; oma sijainti '+initial.location.x+','+initial.location.y+'; sininen maali 8,8, punainen 8,16.');
const normalHeight=initial.box?.height||60;
let axisX=[1,1],axisY=[-1,1];
try{
  const V=initial.location.constructor,geo=initial.surface.geometry,a=geo.getScreenPoint(new V(0,0,0)),x=geo.getScreenPoint(new V(1,0,0)),y=geo.getScreenPoint(new V(0,1,0));
  if(a&&x&&y&&Math.abs(x.x-a.x)>0&&Math.abs(y.x-a.x)>0){axisX=[Math.sign(x.x-a.x),Math.sign(x.y-a.y)];axisY=[Math.sign(y.x-a.x),Math.sign(y.y-a.y)];}
}catch(e){}
let selectedKind=-1,selectedSlot=-1,live=true,raf=0,prev=0,acc=0,uiTime=0;
// Verified public KuplaScript transport: topic, senderId, senderName, data.
// Only the two explicitly selected users and one unique match topic participate.
const PROTO='ff03', PALETTE=['red','green','blue','gold'];
const meName=String(RE._sessionDataManager?.userName||'');
const meId=String(RE._sessionDataManager?.userId??'');
const norm=x=>String(x??'').trim().toLowerCase();
const nonce=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>x.toString(16).padStart(2,'0')).join('');
const validToken=x=>typeof x==='string'&&/^[a-z0-9]{6,24}$/.test(x);
let net=null,mySide=0;
function findPeerAvatar(name){
  if(!name||RE.activeRoomId!==ROOM)return null;
  try{
    const mgr=RE._roomSessionManager?.getSession(ROOM)?.userDataManager;
    const ud=mgr?.getUserDataByName?.(name)||(mgr?.getRoomUserListSnapshot?.()||[]).find(x=>norm(x.name)===norm(name));
    if(!ud||ud.roomIndex==null)return null;
    const obj=RE.getRoomObjectUser?.(ROOM,ud.roomIndex)||(RE.getRoomObjects(ROOM,100)||[]).find(o=>o.id===ud.roomIndex);
    const location=obj?.getLocation(),p=RE.getRoomObjectScreenLocation(ROOM,ud.roomIndex,100,1);
    return location&&p?{location,p,box:RE.getRoomObjectBoundingRectangle(ROOM,ud.roomIndex,100,1)}:null;
  }catch(e){return null;}
}
function peerAtBase(n){
  const p=findPeerAvatar(n?.peerName||n?.expected);
  if(!p)return false;
  const goal=MAP[n.role==='host'?1:0].base;
  return Math.hypot(p.location.x-POINT.x-goal[0],p.location.y-POINT.y-goal[1])<.43;
}
function packState(match,n){
  const state={
    phase:match.phase,paused:!!match.paused,t:Math.round(match.seconds*1000),wave:match.wave,max:match.max,next:Math.round(match.next*1000),
    winner:match.winner,notice:String(match.notice||'').slice(0,160),hold:n.hold||'',remoteReady:!!n.remoteReady,
    lanes:match.sides.map(s=>[s.hp,s.cash,s.pops,Math.round(s.sendAt*1000),
      s.slots.map(t=>t?[t.kind,t.level,t.spent,Math.round(t.cd*100),t.dir]:null),
      s.enemies.map(b=>[b.id,Math.round(b.s*100),b.hp,b.maxHp,Math.round(b.speed*100),PALETTE.indexOf(b.color),Math.round(b.slow*100),b.extra?1:0])]),
    fx:(match.fx||[]).filter(f=>match.seconds-f.ts<1.1).slice(-18).map(f=>[f.id,f.side,f.kind,Math.round(f.from[0]*10),Math.round(f.from[1]*10),Math.round(f.to[0]*10),Math.round(f.to[1]*10)])
  };
  return state;
}
const finiteInt=(x,low,high)=>Number.isInteger(x)&&x>=low&&x<=high;
function decodeState(raw,n,oldGame){
  if(!raw||!['ready','running','over'].includes(raw.phase)||![6,15].includes(raw.max)||!finiteInt(raw.wave,0,raw.max)||!finiteInt(raw.t,0,10800000)||!finiteInt(raw.next,0,10800000)||!Array.isArray(raw.lanes)||raw.lanes.length!==2)return null;
  if(raw.winner!==null&&![-1,0,1].includes(raw.winner))return null;
  const m=createMatch(raw.max,false);
  m.phase=raw.phase;m.paused=!!raw.paused;m.seconds=raw.t/1000;m.wave=raw.wave;m.next=raw.next/1000;m.winner=raw.winner;
  m.notice=typeof raw.notice==='string'?raw.notice.slice(0,160):'';
  for(let side=0;side<2;side++){
    const a=raw.lanes[side],s=m.sides[side];
    if(!Array.isArray(a)||a.length!==6||!finiteInt(a[0],0,100)||!finiteInt(a[1],0,10000000)||!finiteInt(a[2],0,100000)||!finiteInt(a[3],0,10800000)||!Array.isArray(a[4])||a[4].length!==8||!Array.isArray(a[5])||a[5].length>180)return null;
    s.hp=a[0];s.cash=a[1];s.pops=a[2];s.sendAt=a[3]/1000;
    for(let i=0;i<8;i++){
      const t=a[4][i];if(t===null)continue;
      if(!Array.isArray(t)||t.length!==5||!finiteInt(t[0],0,5)||!finiteInt(t[1],1,3)||!finiteInt(t[2],100,2000)||!finiteInt(t[3],0,10000)||![-1,1].includes(t[4]))return null;
      s.slots[i]={kind:t[0],level:t[1],spent:t[2],cd:t[3]/100,dir:t[4]};
    }
    const ids=new Set(),previous=new Map((oldGame?.sides?.[side]?.enemies||[]).map(b=>[b.id,b]));
    for(const b of a[5]){
      if(!Array.isArray(b)||b.length!==8||!finiteInt(b[0],1,1000000)||ids.has(b[0])||!finiteInt(b[1],0,Math.ceil(MAP[side].len*100))||!finiteInt(b[2],1,1000)||!finiteInt(b[3],b[2],1000)||!finiteInt(b[4],1,1500)||!finiteInt(b[5],0,3)||!finiteInt(b[6],0,10000)||![0,1].includes(b[7]))return null;
      ids.add(b[0]);const prev=previous.get(b[0]),at=b[1]/100;
      s.enemies.push({id:b[0],s:at,vis:prev?cl(prev.vis??prev.s,0,MAP[side].len):at,hp:b[2],maxHp:b[3],speed:b[4]/100,color:PALETTE[b[5]],slow:b[6]/100,extra:!!b[7],freezeResist:1});
    }
  }
  m.shots=oldGame?.shots?.slice(-36)||[];
  if(Array.isArray(raw.fx)){
    for(const f of raw.fx.slice(-18)){
      if(!Array.isArray(f)||f.length!==7||!finiteInt(f[0],1,1000000)||!finiteInt(f[1],0,1)||!finiteInt(f[2],0,5)||!f.slice(3).every(x=>finiteInt(x,-250,250))||f[0]<=n.lastFx)continue;
      n.lastFx=Math.max(n.lastFx,f[0]);m.shots.push({side:f[1],kind:f[2],from:[f[3]/10,f[4]/10],to:[f[5]/10,f[6]/10],life:.16});
    }
  }
  n.hold=typeof raw.hold==='string'?raw.hold.slice(0,120):'';n.remoteReady=!!raw.remoteReady;
  return m;
}
function makeSession(role,code,expected,clock=performance.now()){
  return{role,code,expected:norm(expected),peerName:expected,peerId:'',client:nonce(),sid:role==='host'?nonce():'',remoteClient:'',
    topic:'frostfront-'+ROOM+'-'+code,joinedAt:clock,seen:0,connected:false,remoteReady:false,hold:'',
    lastSend:-Infinity,backoff:0,lastSnapQueued:-Infinity,lastHello:-Infinity,lastHb:-Infinity,lastReceive:0,snapCounter:0,lastSnapshot:0,
    epoch:1,seenEpoch:0,lastSeq:0,lastAck:null,cmdSeq:0,pending:null,lastFx:0,queue:new Map(),offs:[],timer:0,status:'Liittyminen…',closed:false};
}
function makePacket(n,t,extra={}){
  return {p:PROTO,v:3,r:ROOM,c:n.code,t,client:n.client,sid:n.sid,...extra};
}
function queuePacket(n,t,extra={},key=t,priority=1){
  if(n.closed)return false;
  const packet=makePacket(n,t,extra);
  if(n.queue.size>=14&&!n.queue.has(key)&&priority<3)return false;
  n.queue.set(key,{packet,priority});return true;
}
function queueSnapshot(n,now=performance.now()){
  if(n.role!=='host'||!n.remoteClient||n.closed)return;
  n.lastSnapQueued=now;
  let st=packState(game,n),extra={to:n.remoteClient,n:++n.snapCounter,epoch:n.epoch,ack:n.lastAck,st};
  if(JSON.stringify(makePacket(n,'snap',extra)).length>7600){st={...st,fx:[]};extra.st=st;}
  if(JSON.stringify(makePacket(n,'snap',extra)).length>7600){n.status='Tilannekuva ylittää viestirajan';return;}
  queuePacket(n,'snap',extra,'snapshot',1);
}
function commandGuest(cmd){
  const n=net;
  if(!n||n.role!=='guest'||!n.connected||performance.now()-n.seen>8000||n.pending)return fail('Odota verkkoyhteyttä tai edellisen komennon kuittausta.');
  const seq=++n.cmdSeq;n.pending={seq,cmd:{action:cmd.action,slot:cmd.slot,kind:cmd.kind},lastQueued:-Infinity,attempts:0};
  game.notice='Odotetaan isännän kuittausta…';return success(game.notice);
}
function receiveAck(n,ack){
  if(!ack||ack.client!==n.client||!finiteInt(ack.seq,1,1000000)||typeof ack.ok!=='boolean')return;
  if(n.pending&&ack.seq===n.pending.seq){
    n.pending=null;game.notice=typeof ack.message==='string'?ack.message.slice(0,160):ack.ok?'Komento hyväksytty.':'Komento hylätty.';
  }
  n.cmdSeq=Math.max(n.cmdSeq,ack.seq);
}
function onHostCommand(n,p,now){
  if(p.client!==n.remoteClient||p.sid!==n.sid||p.to&&p.to!==n.client||!finiteInt(p.seq,1,1000000))return;
  if(p.seq<=n.lastSeq){
    if(n.lastAck)queuePacket(n,'ack',{to:n.remoteClient,ack:n.lastAck},'ack',4);
    return;
  }
  if(p.seq!==n.lastSeq+1){
    if(n.lastAck)queuePacket(n,'ack',{to:n.remoteClient,ack:n.lastAck},'ack',4);return;
  }
  let result;
  if(p.cmd?.action==='ready'){
    if(game.phase!=='ready')result=fail('Ottelu on jo alkanut.');
    else if(!peerAtBase(n))result=fail('Pysy punaisella suojaruudulla.');
    else{n.remoteReady=true;result=success('Valmius vahvistettu. Odotetaan isäntää.');}
  }else if(p.cmd?.action==='send'&&(game.paused||n.hold))result=fail('Ottelu on tauolla.');
  else result=applyAction(game,1,p.cmd);
  n.lastSeq=p.seq;n.lastAck={seq:p.seq,client:n.remoteClient,ok:!!result.ok,message:result.message};
  queuePacket(n,'ack',{to:n.remoteClient,ack:n.lastAck},'ack',4);
  queueSnapshot(n,now);
}
function receiveMessage(n,e){
  if(n.closed||net!==n||!e||e.topic!==n.topic||norm(e.senderName)!==n.expected||norm(e.senderName)===norm(meName)||String(e.senderId)===meId||typeof e.data!=='string'||e.data.length>8000)return;
  let p;try{p=JSON.parse(e.data);}catch(err){return;}
  if(!p||p.p!==PROTO||p.v!==3||p.r!==ROOM||p.c!==n.code||!validToken(p.client)||typeof p.t!=='string')return;
  const id=String(e.senderId??'');if(!id||n.peerId&&n.peerId!==id)return;
  const now=performance.now();
  if(n.role==='host'){
    if(p.t==='hello'){
      const changed=n.remoteClient!==p.client;
      n.peerId=id;n.peerName=String(e.senderName);n.seen=now;n.connected=true;n.remoteClient=p.client;
      if(changed){n.lastSeq=0;n.lastAck=null;if(game.phase==='ready')n.remoteReady=false;n.queue.clear();}
      n.status='Yhteys: '+n.peerName;
      queuePacket(n,'welcome',{to:n.remoteClient,epoch:n.epoch,ack:n.lastAck},'welcome',5);
      queueSnapshot(n,now);return;
    }
    if(p.sid!==n.sid||p.client!==n.remoteClient||!n.remoteClient)return;
    n.seen=now;n.connected=true;n.peerName=String(e.senderName);
    if(p.t==='cmd')onHostCommand(n,p,now);
    else if(p.t==='bye'){n.connected=false;n.seen=0;n.hold='Vastustaja poistui';n.status=n.hold;}
  }else{
    if((p.t!=='welcome'&&p.t!=='snap'&&p.t!=='ack'&&p.t!=='bye')||p.to!==n.client||!validToken(p.sid))return;
    if(n.sid&&n.sid!==p.sid&&p.t!=='welcome')return;
    if(p.t==='welcome'){
      if(n.sid&&n.sid!==p.sid){n.lastSnapshot=0;n.lastFx=0;n.pending=null;n.cmdSeq=0;n.seenEpoch=0;game=createMatch(6,false);}
      n.sid=p.sid;n.remoteClient=p.client;n.peerId=id;n.peerName=String(e.senderName);n.connected=true;n.seen=now;n.status='Yhteys: '+n.peerName;
      receiveAck(n,p.ack);return;
    }
    if(p.t==='snap'){
      if(n.sid&&p.sid!==n.sid||n.remoteClient&&n.remoteClient!==p.client||!finiteInt(p.n,1,10000000)||p.n<=n.lastSnapshot||!finiteInt(p.epoch,1,10000))return;
      const changed=n.seenEpoch!==p.epoch;if(changed)n.lastFx=0;
      const state=decodeState(p.st,n,changed?null:game);if(!state)return;
      n.sid=p.sid;n.remoteClient=p.client;n.peerId=id;n.peerName=String(e.senderName);n.connected=true;n.seen=now;n.lastReceive=now;n.lastSnapshot=p.n;n.seenEpoch=p.epoch;
      game=state;receiveAck(n,p.ack);n.status='Yhteys: '+n.peerName;return;
    }
    if(p.sid!==n.sid||p.client!==n.remoteClient)return;
    n.seen=now;n.connected=true;
    if(p.t==='ack')receiveAck(n,p.ack);
    if(p.t==='bye'){n.connected=false;n.seen=0;n.hold='Isäntä poistui';n.status=n.hold;}
  }
}
function networkPump(n,now=performance.now()){
  if(!n||n.closed||net!==n)return;
  if(RE.activeRoomId!==ROOM){n.hold='Palaa testihuoneeseen';return;}
  if(n.role==='host'){
    const recent=n.remoteClient&&now-n.seen<8500;
    n.connected=!!recent;
    if(game.phase==='running'){
      n.hold=!recent?'Odotetaan vastustajan yhteyttä':document.hidden?'Isännän välilehti taustalla':!atBase(roomView(),0)?'Isäntä ei ole suojaruudulla':!peerAtBase(n)?'Vastustaja ei ole suojaruudulla':'';
    }else if(!recent)n.hold=n.remoteClient?'Odotetaan vastustajan yhteyttä':'';
    else n.hold='';
    if(n.remoteClient&&now-n.lastSnapQueued>=850)queueSnapshot(n,now);
  }else{
    if(!n.sid||!n.connected||now-n.seen>=6500){
      n.connected=false;
      if(now-n.lastHello>=1900){n.lastHello=now;queuePacket(n,'hello',{},'hello',4);}
    }else if(now-n.lastHb>=1700){
      n.lastHb=now;queuePacket(n,'hb',{},'hb',1);
    }
    if(n.connected&&n.sid&&n.pending&&now-n.pending.lastQueued>=1650){
      n.pending.lastQueued=now;n.pending.attempts++;
      queuePacket(n,'cmd',{to:n.remoteClient,seq:n.pending.seq,cmd:n.pending.cmd},'command',4);
    }
  }
  if(now-n.lastSend<420||now<n.backoff||!n.queue.size)return;
  let key='',highest=-Infinity;
  for(const [k,val] of n.queue)if(val.priority>highest){key=k;highest=val.priority;}
  const item=n.queue.get(key);n.queue.delete(key);
  let body;try{body=JSON.stringify(item.packet);}catch(e){return;}
  if(body.length>7600){n.status='Viestikokoraja';return;}
  n.lastSend=now;
  try{
    const accepted=channel.send(n.topic,body);
    if(accepted===false){n.backoff=now+1800;if(item.priority>=3&&!n.queue.has(key))n.queue.set(key,item);n.status='Lähetysviive, yritetään uudelleen';}
  }catch(e){n.backoff=now+2100;if(item.priority>=3&&!n.queue.has(key))n.queue.set(key,item);n.status='Lähetys ei onnistunut';}
}
function endNetwork(n=net,notify=true){
  if(!n)return;
  if(notify&&!n.closed&&n.remoteClient&&performance.now()-n.lastSend>=420){
    try{channel.send(n.topic,JSON.stringify(makePacket(n,'bye',{to:n.remoteClient})));}catch(e){}
  }
  n.closed=true;clearInterval(n.timer);for(const off of n.offs)try{off();}catch(e){}
  try{if(typeof channel.unsubscribe==='function')channel.unsubscribe(n.topic);}catch(e){}
  if(net===n)net=null;
}
function connectNetwork(role,code,expected){
  if(!apiFound||!meName||!meId)return fail('Kuplan verkkokanava tai oma hahmotunniste ei ole käytettävissä.');
  if(!['host','guest'].includes(role)||!validToken(code)||!norm(expected)||norm(expected)===norm(meName)||expected.length>40)return fail('Anna eri vastustajan nimi ja 6–24 merkin ottelukoodi.');
  if(RE.activeRoomId!==ROOM)return fail('Palaa testihuoneeseen.');
  endNetwork();
  const n=makeSession(role,code,expected);net=n;mySide=role==='host'?0:1;
  game=createMatch(Number(mode.value)||6,false);selectedKind=-1;selectedSlot=-1;acc=0;
  try{
    const a=channel.on('message',e=>receiveMessage(n,e));if(typeof a==='function')n.offs.push(a);
    const b=channel.on('error',e=>{
      if(net!==n||n.closed)return;const code=e?.code??e;
      if(code===1004||code===429){n.backoff=performance.now()+2200;n.status='Kanavan lähetysraja, hidastetaan';}
    });if(typeof b==='function')n.offs.push(b);
    channel.subscribe(n.topic);
    n.status=role==='host'?'Odotetaan pelaajaa '+expected:'Etsitään isäntää '+expected;
    n.timer=setInterval(()=>networkPump(n),100);
    if(role==='guest'){n.lastHello=performance.now();queuePacket(n,'hello',{},'hello',4);}
    console.log('Frostfront '+VERSION+' 1v1: '+role+' topic='+n.topic+' (ainoastaan valittu vastustaja)');
    refresh();return success('Verkko-ottelu avattu.');
  }catch(e){endNetwork(n,false);mySide=0;game=createMatch(Number(mode.value)||6,true);return fail('Datakanavan avaus epäonnistui.');}
}
function hostReset(){
  if(!net||net.role!=='host')return;
  game=createMatch(Number(mode.value)||game.max,false);selectedKind=-1;selectedSlot=-1;acc=0;net.epoch++;net.remoteReady=false;net.lastFx=0;net.hold='';queueSnapshot(net);
}
function guestAnimate(dt,now){
 if(!net||net.role!=='guest')return;
 const lag=Math.min(1,Math.max(0,(now-net.lastReceive)/1000));
 const moving=game.phase==='running'&&!game.paused&&!net.hold&&net.connected;
 for(let side=0;side<2;side++)for(const b of game.sides[side].enemies){
   const aim=cl(b.s+(moving?lag*b.speed*(b.slow>0?.55:1):0),0,MAP[side].len-.01);
   b.vis=(b.vis??b.s)+(aim-(b.vis??b.s))*Math.min(1,dt*9);
 }
 game.shots=game.shots.filter(s=>(s.life-=dt)>0);
}

let fpsText='FPS: mitataan',frames=0,fpsFrom=0,lastPerf=-Infinity;
const panel=document.createElement('section');panel.id='ff02-panel';
panel.innerHTML=`
<header class="ff-head"><span class="ff-crest">❄</span><div><b>FROSTFRONT</b><small data-format>ALPHA ${VERSION} · CPU-ottelu</small></div><b class="ff-wave" data-wave>0/6</b><button type="button" class="ff-fold" data-fold aria-label="Pienennä Frostfront" aria-expanded="true">−</button></header><div class="ff-minidata" data-minidata hidden></div><div class="ff-body">
<details class="ff-net"><summary>1v1-verkkopeli <span data-linkstate>CPU</span></summary>
<div class="ff-netfields"><label>Vastustaja<input type="text" maxlength="40" id="ff03-peer" placeholder="Kupla-nimi"></label>
<label>Ottelukoodi<input type="text" maxlength="24" id="ff03-code" placeholder="Luo tai syötä koodi"></label></div>
<div class="ff-three"><button type="button" data-host>Luo 1v1</button><button type="button" data-join>Liity</button><button type="button" data-cpu>CPU</button></div>
<small data-netinfo>Anna vastustajan nimi tai pelaa CPU:ta vastaan.</small></details>
<div class="ff-duel">
 <div class="ff-team blue" data-team0><div><b data-ownname>SINÄ</b><span data-hp0>100 HP</span></div><i><em data-bar0></em></i><small data-pop0>0 rikottu</small></div>
 <div class="ff-team red" data-team1><div><b data-othername>CPU</b><span data-hp1>100 HP</span></div><i><em data-bar1></em></i><small data-pop1>0 rikottu</small></div>
</div>
<div class="ff-economy"><b data-cash>❄ 500</b><span data-timer>Valmistelu</span></div>
<div class="ff-status" data-status>Siirry siniselle suojaruudulle</div>
<h3>Puolustus<span>Rakentaminen</span></h3>
<div class="ff-shop">${MACHINES.map((m,i)=>`<button type="button" class="ff-machine" data-kind="${i}"><canvas width="56" height="56" data-preview="${i}" aria-hidden="true"></canvas><span><b>${m.name}</b><small>${m.cost} ❄</small></span></button>`).join('')}</div>
<div class="ff-detail" data-detail hidden><div class="ff-row"><b data-level></b><small data-desc></small></div><div class="ff-two"><button type="button" data-upgrade>Päivitä</button><button type="button" data-sell>Myy</button></div></div>
<h3>Lähetä vastustajalle<span data-sendstatus>Aalto 1</span></h3>
<div class="ff-attacks">${ATTACKS.map((a,i)=>`<button type="button" class="ff-attack a${i}" data-attack="${i}"><i></i><b>${a.name}</b><small>${a.cost} ❄</small></button>`).join('')}</div>
<p class="ff-note" data-notice></p>
<div class="ff-mode"><label for="ff02-mode">Ottelun pituus</label><select id="ff02-mode"><option value="6">Pikakoe (6)</option><option value="15">Täysi (15)</option></select></div>
<div class="ff-two"><button type="button" class="ff-go" data-start>Aloita</button><button type="button" data-reset>Nollaa</button></div>
<div class="ff-bottom"><span data-fps>FPS: mitataan</span><span>${apiFound?'Verkko-API OK':'Verkko-API puuttuu'}</span></div><small class="ff-foot">Ei oikeita Kupla-kolikoita · testihuone #1177</small></div>
`;
dj.tyyli(`
#ff02-panel{position:fixed;right:clamp(6px,1vw,17px);top:clamp(72px,12vh,118px);width:clamp(278px,30vw,328px);box-sizing:border-box;z-index:9999;color:#edf8fb;background:#172832;border:1px solid #6d909e;border-radius:10px;padding:12px;font:12px/1.35 Arial,sans-serif;box-shadow:0 12px 40px #0009;max-height:calc(100dvh - clamp(72px,12vh,118px) - 12px);overflow:auto;scrollbar-width:thin;scrollbar-color:#577985 #192d37}
#ff02-panel *{box-sizing:border-box}#ff02-panel [hidden]{display:none!important}
#ff02-panel .ff-head{display:flex;align-items:center;gap:7px;margin-bottom:9px;position:sticky;top:-12px;background:#172832;padding:4px 0;z-index:2} #ff02-panel .ff-fold{flex:none;padding:2px 6px;font-size:15px;line-height:20px;min-width:28px} #ff02-panel .ff-minidata{font-size:11px;color:#c8e8ed;padding:4px 0 0} #ff02-panel.ff-folded{width:clamp(235px,25vw,300px)} #ff02-panel.ff-folded .ff-head{margin-bottom:0} #ff02-panel.ff-folded .ff-body{display:none}
#ff02-panel .ff-crest{font-size:25px;padding:3px 8px;border:1px solid #6d9fac;background:#2c4c57;color:#c9f3fb;border-radius:7px}
#ff02-panel .ff-head b{letter-spacing:1px;font-size:15px;display:block}
#ff02-panel small{display:block;color:#9eb4bf;font-size:10px}
#ff02-panel .ff-wave{margin-left:auto;color:#c8f2f5;background:#294653;border:1px solid #416575;padding:5px 7px;border-radius:5px}
#ff02-panel .ff-net{margin:0 0 7px;border:1px solid #416575;background:#223946;border-radius:6px;padding:5px 7px} #ff02-panel .ff-net summary{cursor:pointer;color:#c5e9f1;font-weight:bold} #ff02-panel .ff-net summary span{float:right;color:#c7e4c3;font-size:10px} #ff02-panel .ff-netfields{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px} #ff02-panel .ff-netfields label{font-size:10px;color:#a8bec8;min-width:0} #ff02-panel .ff-netfields input{display:block;width:100%;margin-top:3px;background:#172b37;color:#eef8fc;border:1px solid #456574;border-radius:4px;padding:5px;font:inherit} #ff02-panel .ff-three{display:flex;gap:4px;margin:6px 0} #ff02-panel .ff-three button{flex:1;padding:5px} #ff02-panel .ff-duel{display:grid;grid-template-columns:1fr 1fr;gap:6px}
#ff02-panel .ff-team{border:1px solid #476573;border-radius:6px;padding:7px;background:#223a47}
#ff02-panel .ff-team.red{background:#432f36;border-color:#78505a}
#ff02-panel .ff-team>div{display:flex;justify-content:space-between;font-size:11px}
#ff02-panel .ff-team i{display:block;height:6px;background:#425058;border-radius:3px;margin:6px 0;overflow:hidden}
#ff02-panel .ff-team em{display:block;width:100%;height:100%;background:#76d3e6}
#ff02-panel .ff-team.red em{background:#e68e91}
#ff02-panel .ff-economy{display:flex;justify-content:space-between;align-items:center;padding:8px 0 4px;color:#b9e8ee}
#ff02-panel .ff-economy b{font-size:21px;color:#d9f9ff}
#ff02-panel .ff-status{background:#294552;color:#b0d9e7;border-radius:5px;padding:7px;font-size:11px;font-weight:bold}
#ff02-panel h3{margin:11px 0 5px;display:flex;justify-content:space-between;align-items:center;font-size:13px}
#ff02-panel h3 span{font-size:10px;font-weight:normal;color:#a8bec8}
#ff02-panel button,#ff02-panel select{cursor:pointer;font:inherit;color:#e8f4f8;border:1px solid #4a6575;background:#29414f;border-radius:5px;padding:7px}
#ff02-panel button:hover:not(:disabled){background:#355d73;border-color:#94d8ed}
#ff02-panel button:disabled{opacity:.42;cursor:not-allowed}
#ff02-panel .ff-shop{display:grid;grid-template-columns:1fr 1fr;gap:5px}
#ff02-panel .ff-machine{display:flex;align-items:center;text-align:left;gap:5px;min-height:43px;padding:6px 5px}
#ff02-panel .ff-machine canvas{width:36px;height:36px;flex:none;image-rendering:pixelated}
#ff02-panel .ff-machine b{font-size:11px;display:block;line-height:1.15;overflow-wrap:anywhere} #ff02-panel .ff-machine>span{min-width:0}
#ff02-panel .ff-machine small{color:#c3edf1}
#ff02-panel .ff-selected{background:#4b4c42!important;border-color:#ebd39a!important}
#ff02-panel .ff-detail{margin-top:5px;padding:7px;border:1px solid #486876;background:#1a303b;border-radius:5px}
#ff02-panel .ff-row{display:flex;justify-content:space-between;gap:5px}
#ff02-panel .ff-attacks{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
#ff02-panel .ff-attack{padding:5px 3px;text-align:center;min-height:52px}
#ff02-panel .ff-attack i{display:block;margin:auto auto 3px;background:#75c8a4;width:10px;height:12px;border-radius:40%;border:1px solid #337b65;box-shadow:inset 2px 2px #c7ebcf}
#ff02-panel .ff-attack.a1 i{background:#85cfe7;border-color:#397eab;box-shadow:inset 2px 2px #d1f6fc}
#ff02-panel .ff-attack.a2 i{background:#f0c05e;border-color:#906534;box-shadow:inset 2px 2px #fff0bd}
#ff02-panel .ff-attack b{display:block;font-size:10px}
#ff02-panel .ff-note{margin:7px 0;color:#d2e6ef;background:#213a47;padding:6px;border-radius:5px;min-height:33px;font-size:11px}
#ff02-panel .ff-mode{display:flex;justify-content:space-between;align-items:center;margin-top:5px;color:#a8bec8}
#ff02-panel .ff-mode select{font-size:11px;padding:4px}
#ff02-panel .ff-two{display:flex;gap:6px;margin-top:6px}
#ff02-panel .ff-two button{flex:1}
#ff02-panel .ff-go{background:#347a70;border-color:#69b9a7;font-weight:bold}
#ff02-panel .ff-bottom{display:flex;justify-content:space-between;margin-top:7px;font-size:10px;color:#a9c5d3}
#ff02-panel .ff-foot{text-align:center;margin-top:3px;font-size:9px}
@media (max-height:850px){
#ff02-panel{padding:9px;top:clamp(48px,9vh,84px);max-height:calc(100dvh - clamp(48px,9vh,84px) - 8px)}
#ff02-panel .ff-head{top:-9px;margin-bottom:5px}
#ff02-panel .ff-crest{font-size:20px;padding:2px 6px}
#ff02-panel h3{margin:7px 0 4px;font-size:12px}
#ff02-panel .ff-team{padding:5px}
#ff02-panel .ff-team i{margin:4px 0}
#ff02-panel .ff-machine{min-height:37px;padding:4px 3px}
#ff02-panel .ff-machine canvas{width:31px;height:31px}
#ff02-panel .ff-attack{min-height:45px;padding:4px 2px}
#ff02-panel .ff-note{margin:5px 0;min-height:0;padding:5px}
#ff02-panel .ff-status{padding:5px}
#ff02-panel .ff-economy{padding:5px 0 3px}
#ff02-panel .ff-two{margin-top:4px}
#ff02-panel .ff-detail{padding:5px}
}
@media(max-width:720px){#ff02-panel{width:260px;right:5px} #ff02-panel .ff-head b{font-size:12px} #ff02-panel .ff-wave{padding:4px} #ff02-panel .ff-netfields{grid-template-columns:1fr}}

#ff02-slots{position:fixed;inset:0;pointer-events:none;z-index:3}
#ff02-slots button{position:absolute;pointer-events:auto;background:transparent;color:transparent;cursor:pointer;border:none;padding:0;border-radius:25%}
#ff02-slots button:hover{background:#b3e3ed22}
#ff02-slots button:focus-visible{outline:2px solid #ffe6a1}
`);
dj.lisaa(document.body,panel);
const overlay=document.createElement('canvas');overlay.id='ff02-canvas';
overlay.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2';
dj.lisaa(document.body,overlay);
let g=overlay.getContext('2d');if(!g){console.warn('Oma piirtoalusta ei käynnistynyt.');return;}
const slotLayer=document.createElement('div');slotLayer.id='ff02-slots';dj.lisaa(document.body,slotLayer);
const el=k=>panel.querySelector('[data-'+k+']');
const U=Object.fromEntries(['wave','hp0','hp1','bar0','bar1','pop0','pop1','cash','timer','status','detail','level','desc','upgrade','sell','sendstatus','notice','start','reset','fps','format','team0','team1','ownname','othername','linkstate','netinfo','host','join','cpu','fold','minidata'].map(k=>[k,el(k)]));
const mode=panel.querySelector('#ff02-mode'),peerInput=panel.querySelector('#ff03-peer'),codeInput=panel.querySelector('#ff03-code');
let folded=false,previousPhase='';
dj.kuuntele(U.fold,'click',()=>{
 folded=!folded;panel.classList.toggle('ff-folded',folded);U.minidata.hidden=!folded;U.fold.textContent=folded?'+':'−';
 U.fold.setAttribute('aria-expanded',String(!folded));U.fold.setAttribute('aria-label',folded?'Avaa Frostfront':'Pienennä Frostfront');
});
peerInput.value='';
dj.kuuntele(U.host,'click',()=>{codeInput.value=nonce().slice(0,8);const r=connectNetwork('host',codeInput.value,peerInput.value.trim());game.notice=r.message;refresh();});
dj.kuuntele(U.join,'click',()=>{const r=connectNetwork('guest',norm(codeInput.value),peerInput.value.trim());game.notice=r.message;refresh();});
dj.kuuntele(U.cpu,'click',()=>{endNetwork();mySide=0;game=createMatch(Number(mode.value)||6,true);selectedKind=-1;selectedSlot=-1;acc=0;refresh();});

const machineButtons=Array.from(panel.querySelectorAll('[data-kind]'));
const attackButtons=Array.from(panel.querySelectorAll('[data-attack]'));
const slotButtons=MAP[0].slots.map((p,i)=>{
 const b=document.createElement('button');b.type='button';b.textContent='Sininen rakennuspaikka '+(i+1);b.title=b.textContent;slotLayer.append(b);
 dj.kuuntele(b,'click',()=>pickSlot(i));return b;
});
function atBase(v,side=mySide){const base=MAP[side].base;return !!v&&Math.hypot(v.location.x-POINT.x-base[0],v.location.y-POINT.y-base[1])<.43;}
function dispatch(cmd){
 const r=net?.role==='guest'?commandGuest(cmd):(cmd.action==='send'&&net&&(game.paused||net.hold)?fail('Ottelu on tauolla.'):applyAction(game,mySide,cmd));
 game.notice=r.message;if(net?.role==='host'&&r.ok)queueSnapshot(net);refresh();return r.ok;
}
function pickSlot(i){
 selectedSlot=i;
 if(game.sides[mySide].slots[i]){selectedKind=-1;game.notice='Valittu '+MACHINES[game.sides[mySide].slots[i].kind].name+'.';}
 else if(selectedKind>=0){if(dispatch({action:'buy',slot:i,kind:selectedKind}))selectedKind=-1;}
 else{game.notice='Valitse ensin kone kaupasta.';}
 refresh();
}
machineButtons.forEach((b,i)=>dj.kuuntele(b,'click',()=>{selectedKind=selectedKind===i?-1:i;selectedSlot=-1;game.notice=selectedKind<0?'Rakentaminen peruttu.':'Valitse keltainen rakennuspaikka.';refresh();}));
attackButtons.forEach((b,i)=>dj.kuuntele(b,'click',()=>dispatch({action:'send',kind:i})));
dj.kuuntele(U.upgrade,'click',()=>dispatch({action:'upgrade',slot:selectedSlot}));
dj.kuuntele(U.sell,'click',()=>{if(dispatch({action:'sell',slot:selectedSlot}))selectedSlot=-1;});
function resetMatch(){
 if(net?.role==='guest')return;
 if(net?.role==='host'){if(game.phase!=='running')hostReset();refresh();return;}
 game=createMatch(Number(mode.value)||6,true);selectedKind=-1;selectedSlot=-1;acc=0;refresh();
}
dj.kuuntele(U.reset,'click',resetMatch);dj.kuuntele(mode,'change',()=>{if(game.phase==='ready')resetMatch();});
dj.kuuntele(U.start,'click',()=>{
 if(game.phase==='over'){resetMatch();return;}
 if(game.phase==='ready'){
   if(!atBase(roomView())){game.notice='Kävele omalle suojaruudullesi.';refresh();return;}
   if(net?.role==='guest'){if(net.connected&&!net.remoteReady)dispatch({action:'ready'});return;}
   if(net?.role==='host'&&(!net.connected||!net.remoteReady||!peerAtBase(net))){game.notice='Odotetaan vastustajan valmiutta ja suojaruutua.';refresh();return;}
   launch(game);if(net?.role==='host')queueSnapshot(net);
 }else if(net?.role!=='guest'){game.paused=!game.paused;if(net?.role==='host')queueSnapshot(net);}
 refresh();
});
function refresh(v=roomView()){
 const ready=game.phase==='ready',over=game.phase==='over',base=atBase(v),s=game.sides[mySide],o=game.sides[1-mySide],guest=net?.role==='guest',host=net?.role==='host',pending=!!net?.pending;
 const netReady=!net||!!net.connected;const blocked=!!net?.hold||!netReady;
 U.wave.textContent=game.wave+'/'+game.max;
 U.minidata.textContent=s.hp+' HP · '+o.hp+' HP   ❄ '+s.cash;
 if(game.phase!==previousPhase){
   if(game.phase==='running'&&net)panel.querySelector('.ff-net').open=false;
   if(game.phase==='over'&&folded){folded=false;panel.classList.toggle('ff-folded',false);U.minidata.hidden=true;U.fold.textContent='−';U.fold.setAttribute('aria-expanded','true');U.fold.setAttribute('aria-label','Pienennä Frostfront');}
   previousPhase=game.phase;
 }
 U.format.textContent='ALPHA '+VERSION+' · '+(net?(host?'1v1 isäntä':'1v1 vieras'):'CPU-ottelu');
 U.ownname.textContent='SINÄ';U.othername.textContent=net?(net.peerName||net.expected).slice(0,12):'CPU';
 U.team0.classList.toggle('blue',mySide===0);U.team0.classList.toggle('red',mySide===1);
 U.team1.classList.toggle('blue',mySide===1);U.team1.classList.toggle('red',mySide===0);
 [s,o].forEach((a,i)=>{U['hp'+i].textContent=a.hp+' HP';U['bar'+i].style.width=a.hp+'%';U['pop'+i].textContent=a.pops+' rikottu';});
 U.cash.textContent='❄ '+s.cash;U.fps.textContent=fpsText;
 U.linkstate.textContent=net?(net.connected?'Yhteys OK':'Odottaa'):'CPU';
 U.netinfo.textContent=net?'Koodi '+net.code.toUpperCase()+' · '+net.status+(guest&&pending?' · komento jonossa':'')+(net.connected?' · viimeisin viesti '+Math.max(0,Math.round((performance.now()-net.seen)/100)/10).toFixed(1)+' s sitten':''):'Anna vastustajan nimi tai pelaa CPU:ta vastaan.';
 U.host.disabled=!!net||game.phase==='running'||!apiFound;U.join.disabled=!!net||game.phase==='running'||!apiFound;
 peerInput.disabled=!!net;codeInput.disabled=!!net;U.cpu.disabled=!net;
 U.timer.textContent=over?'Ottelu päättynyt':ready?'Valmistelu':game.wave===game.max?'Viimeinen aalto':'Aalto '+(game.wave+1)+' · '+Math.max(0,Math.ceil(game.next-game.seconds))+' s';
 U.status.textContent=!v?'Palaa testihuoneeseen':over?(game.winner===-1?'TASAPELI':game.winner===mySide?'VOITTO!':'TAPPIO'):!netReady?'Odotetaan verkkoyhteyttä':!base?'Siirry omalle SINÄ-ruudulle':net?.hold?net.hold:game.paused?'Ottelu tauolla':ready?(host&&!net.remoteReady?'Odotetaan vastustajan valmiutta':guest&&net.remoteReady?'Valmis – odotetaan isäntää':'Valmis otteluun'):'Ottelu käynnissä';
 U.status.style.color=over?(game.winner===mySide?'#abebbd':game.winner===1-mySide?'#ff9292':'#ffe3a2'):'#b0d9e7';
 U.start.textContent=over?(guest?'Odotetaan isäntää':'Uusi ottelu'):ready?(guest?(net.remoteReady?'Valmis ✓':'Olen valmis'):host?'Aloita 1v1':'Aloita'):guest?'Isäntä ohjaa':game.paused?'Jatka':'Tauko';
 U.start.disabled=!v||!netReady||(ready&&!base)||(ready&&host&&(!net.remoteReady||!peerAtBase(net)))||(guest&&(!ready||net.remoteReady||pending));
 U.reset.disabled=!v||guest||(host&&game.phase==='running');mode.disabled=!ready||guest;
 if(guest)mode.value=String(game.max);
 U.notice.textContent=game.notice;
 machineButtons.forEach((b,i)=>{b.disabled=over||!v||!netReady||pending||s.cash<MACHINES[i].cost;b.classList.toggle('ff-selected',i===selectedKind);});
 const cooldown=Math.max(0,Math.ceil(s.sendAt-game.seconds));
 U.sendstatus.textContent=game.wave<1?'Aalto 1':cooldown?cooldown+' s':'Valmis';
 attackButtons.forEach((b,i)=>{b.disabled=game.phase!=='running'||game.wave<1||cooldown>0||s.cash<ATTACKS[i].cost||over||!v||blocked||game.paused||pending;});
 const t=s.slots[selectedSlot];U.detail.hidden=!t;
 if(t){const m=MACHINES[t.kind];U.level.textContent=m.name+' · taso '+t.level;U.desc.textContent=m.desc;U.upgrade.textContent=t.level<3?'Päivitä '+upgradePrice(t)+' ❄':'Maksimitaso';U.upgrade.disabled=over||pending||!netReady||t.level>=3||s.cash<upgradePrice(t);U.sell.textContent='Myy '+Math.floor(t.spent*.65)+' ❄';U.sell.disabled=over||pending||!netReady;}
}
function projectView(v){
 const ratio=v.box?.height/normalHeight,measured=Number.isFinite(ratio)&&ratio>.22&&ratio<3.2?ratio:1;
 const zoom=[.25,.5,.75,1,1.25,1.5,2,2.5,3].reduce((a,b)=>Math.abs(a-measured)<Math.abs(b-measured)?a:b);
 const w=32*zoom,h=16*zoom,p={x:v.r.left+v.p.x,y:v.r.top+v.p.y},cx=POINT.x-v.location.x,cy=POINT.y-v.location.y;
 return {zoom,w,h,foot:p,project(q){const dx=q[0]+cx,dy=q[1]+cy;return{x:p.x+(dx*axisX[0]+dy*axisY[0])*w,y:p.y+(dx*axisX[1]+dy*axisY[1])*h+(v.location.z-POINT.z)*32*zoom};}};
}
const colors={red:['#7a2434','#c84252','#f16e74','#ffb3a5'],green:['#18544a','#318c69','#73c99a','#d2f3c5'],blue:['#234e7c','#5096c2','#90d7ef','#e1faff'],gold:['#815522','#db9938','#f4c864','#fff0b4']};
function poly(pts,fill,stroke){
  g.beginPath();for(let i=0;i<pts.length;i++)i?g.lineTo(...pts[i]):g.moveTo(...pts[i]);
  g.closePath();if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}
}
function diamond(p,w,h,fill,stroke){poly([[p.x,p.y-h],[p.x+w,p.y],[p.x,p.y+h],[p.x-w,p.y]],fill,stroke);}
function shadow(x,y,rx,ry){g.fillStyle='rgba(20,36,47,.27)';g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();}
function drawBall(p,zoom,b){
  const c=colors[b.color],x=Math.round(p.x),y=Math.round(p.y-11*zoom);
  const bob=Math.round(Math.sin(game.seconds*7+b.id)*2*zoom),s=b.maxHp>=4?1.22:1;
  shadow(p.x,p.y+1,7*zoom*s,3*zoom);
  g.save();g.translate(x,y+bob);g.scale(zoom*s,zoom*s);
  const block=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);};
  block(-3,-8,6,1,c[0]);block(-6,-7,12,2,c[0]);block(-8,-5,16,10,c[0]);block(-6,5,12,2,c[0]);block(-3,7,6,2,c[0]);
  block(-5,-6,10,12,c[1]);block(-7,-4,14,7,c[1]);block(-5,-5,8,2,c[2]);block(-6,-3,3,5,c[2]);block(-4,-5,3,2,c[3]);
  block(-2,9,4,2,c[0]);block(-1,11,1,3,'#b3c9c4');
  if(b.maxHp>1){block(-8,-12,16,2,'#34505a');block(-8,-12,16*b.hp/b.maxHp,2,'#a5e8a9');}
  g.restore();
}
function drawTower(p,z,t){
  g.save();g.translate(Math.round(p.x),Math.round(p.y));g.scale(z,z);shadow(0,1,20,7);
  poly([[-17,-2],[0,-11],[17,-2],[0,7]],'#d9f0ee','#385b65');
  poly([[-17,-2],[0,7],[0,12],[-17,3]],'#759faa','#385b65');
  poly([[0,7],[17,-2],[17,3],[0,12]],'#4e7686','#385b65');
  poly([[-10,-11],[0,-16],[11,-11],[0,-5]],'#b1d6dc','#344d5a');
  poly([[-10,-11],[0,-5],[0,4],[-10,-2]],'#426c7c','#344d5a');
  poly([[0,-5],[11,-11],[11,-2],[0,4]],'#284e62','#344d5a');
  poly([[-8,-24],[0,-29],[9,-24],[0,-19]],'#edfaff','#31586a');
  poly([[-8,-24],[0,-19],[0,-9],[-8,-14]],'#72b7cf','#31586a');
  poly([[0,-19],[9,-24],[9,-14],[0,-9]],'#437c98','#31586a');
  g.save();g.scale(t.dir,1);
  poly([[2,-24],[14,-30],[20,-26],[8,-19]],'#e4f3f5','#344e5b');
  poly([[8,-19],[20,-26],[20,-20],[8,-13]],'#73a7b3','#344e5b');
  poly([[16,-28],[20,-30],[25,-27],[21,-25],[21,-20],[16,-23]],'#355363','#294652');
  g.fillStyle='#182a37';g.fillRect(19,-26,4,4);g.fillStyle='#d9faff';g.fillRect(18,-30,3,2);g.restore();
  g.fillStyle='#db5f58';g.fillRect(-6,-16,3,7);g.fillStyle='#f0d7b4';g.fillRect(-6,-16,3,2);
  for(let k=0;k<t.level;k++){g.fillStyle='#ffe0a2';g.fillRect(-7+k*6,8,4,3);}
  g.restore();
}
function drawPortal(p,z){
  g.save();g.translate(p.x,p.y);g.scale(z,z);shadow(0,0,19,6);
  poly([[-18,-2],[0,-11],[18,-2],[0,7]],'#a4c7cd','#3d5d68');
  poly([[-12,-5],[-12,-28],[0,-34],[12,-28],[12,-5],[0,1]],'#285665','#1d3948');
  poly([[-8,-7],[-8,-24],[0,-28],[8,-24],[8,-7],[0,-3]],'#162734','#608b9e');
  g.strokeStyle='#e07b71';g.lineWidth=3;g.beginPath();g.moveTo(-12,-27);g.lineTo(-5,-31);g.moveTo(6,-31);g.lineTo(12,-27);g.stroke();
  g.fillStyle='#b4edf2';g.fillRect(-2,-32,4,4);g.restore();
}
function rect(x,y,w,h,fill){g.fillStyle=fill;g.fillRect(x,y,w,h);}
function drawMachine(p,z,t){
  if(t.kind===0){drawTower(p,z,t);return;}
  g.save();g.translate(Math.round(p.x),Math.round(p.y));g.scale(z,z);shadow(0,1,20,7);
  poly([[-17,-2],[0,-11],[17,-2],[0,7]],'#d9f0ee','#385b65');
  poly([[-17,-2],[0,7],[0,12],[-17,3]],'#759faa','#385b65');
  poly([[0,7],[17,-2],[17,3],[0,12]],'#4e7686','#385b65');
  if(t.kind===1){
    // Candy slinger: original red-and-white spring, wooden launching arm.
    poly([[-10,-9],[0,-14],[12,-8],[0,-2]],'#ad6f51','#68483c');
    poly([[-10,-9],[0,-2],[0,5],[-10,-2]],'#8b563e','#68483c');
    poly([[0,-2],[12,-8],[12,-1],[0,5]],'#583d37','#68483c');
    rect(-8,-27,6,20,'#a13e4e');rect(-7,-27,4,20,'#fae3d6');rect(-7,-22,4,4,'#e56b6d');rect(-7,-13,4,4,'#e56b6d');
    poly([[-8,-29],[-3,-33],[8,-28],[10,-22],[5,-20],[2,-25],[-3,-28]],'#fbe5d8','#9f4f56');
    rect(2,-28,5,4,'#d94c58');poly([[1,-12],[12,-21],[16,-19],[5,-9]],'#c89e72','#5f4c38');
    rect(13,-22,6,4,'#5e3d38');rect(14,-22,3,2,'#f1a6a6');
  }else if(t.kind===2){
    // Faceted ice generator with striped brass base.
    poly([[-11,-6],[0,-12],[11,-6],[0,1]],'#7aa4a9','#345764');
    poly([[-11,-6],[0,1],[0,7],[-11,1]],'#437c85','#345764');
    poly([[0,1],[11,-6],[11,1],[0,7]],'#305d70','#345764');
    poly([[-3,-35],[6,-26],[11,-11],[1,-4],[-10,-12],[-9,-25]],'#83dfec','#3c819b');
    poly([[-3,-35],[-9,-25],[-10,-12],[1,-4],[-2,-16]],'#ddfbff','#6faab6');
    poly([[-3,-35],[6,-26],[11,-11],[1,-4],[2,-18]],'#499bb9','#40849d');
    rect(-3,-29,2,9,'#f6ffff');rect(-13,-12,3,3,'#bdf6f6');rect(12,-18,3,3,'#d9ffff');
  }else if(t.kind===3){
    // Gift bombarder: box, ribbon strips, large short mortar.
    poly([[-11,-14],[0,-21],[13,-14],[0,-7]],'#c67c66','#7e4442');
    poly([[-11,-14],[0,-7],[0,5],[-11,-2]],'#b95050','#7e4442');
    poly([[0,-7],[13,-14],[13,-2],[0,5]],'#783d45','#603742');
    poly([[-6,-17],[-2,-19],[9,-12],[5,-10]],'#ffde93',null);
    poly([[-6,-11],[-3,-9],[-3,3],[-6,1]],'#efd290',null);
    poly([[5,-10],[8,-12],[8,0],[5,2]],'#bd9b5b',null);
    poly([[-9,-28],[0,-33],[9,-28],[0,-23]],'#eec5a6','#754d4e');
    poly([[-9,-28],[0,-23],[0,-9],[-9,-14]],'#a76164','#754d4e');
    poly([[0,-23],[9,-28],[9,-14],[0,-9]],'#704b55','#754d4e');
    poly([[-6,-28],[0,-31],[6,-28],[0,-25]],'#382831','#f3dcc3');
  }else if(t.kind===4){
    // Star reactor: star on dark copper housing.
    poly([[-10,-11],[0,-17],[11,-11],[0,-4]],'#c49d57','#695333');
    poly([[-10,-11],[0,-4],[0,5],[-10,-1]],'#997144','#695333');
    poly([[0,-4],[11,-11],[11,-1],[0,5]],'#685541','#4b3b32');
    const star=[];for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2===0?13:5.2;star.push([Math.round(Math.cos(a)*r),Math.round(-25+Math.sin(a)*r)]);}
    poly(star,'#f3d17a','#a4793c');rect(-2,-30,3,5,'#fff6b8');rect(-4,-24,3,3,'#ffe9a5');
    rect(-7,-5,4,4,'#5fbcab');rect(5,-9,4,4,'#e7c263');
  }else{
    // Elf factory: shallow workshop with snowy gabled roof and gift conveyor.
    poly([[-12,-15],[0,-22],[13,-15],[0,-8]],'#adba91','#405e53');
    poly([[-12,-15],[0,-8],[0,5],[-12,-2]],'#5b876c','#405e53');
    poly([[0,-8],[13,-15],[13,-2],[0,5]],'#35664d','#314d43');
    poly([[-15,-16],[-6,-31],[7,-24],[1,-9]],'#d5f0e9','#587b74');
    poly([[-6,-31],[7,-24],[16,-16],[7,-11],[1,-9]],'#a3c6c1','#587b74');
    poly([[4,-25],[9,-28],[9,-37],[4,-34]],'#944f49','#573d41');rect(4,-36,5,2,'#dbccc3');
    rect(-9,-12,5,6,'#ffe3a2');rect(3,-9,6,5,'#283f35');
    poly([[3,-3],[11,-8],[20,-3],[11,2]],'#647e7a','#40595a');
    rect(10,-6,7,5,'#d45356');rect(12,-6,2,5,'#f3de95');
  }
  for(let k=0;k<t.level;k++)rect(-7+k*6,8,4,3,'#ffe0a2');
  g.restore();
}
function drawTree(p,z){
 g.save();g.translate(Math.round(p.x),Math.round(p.y));g.scale(z,z);shadow(0,1,18,6);
 rect(-3,-8,6,10,'#724b3b');rect(-3,-8,2,9,'#a87959');
 poly([[-17,-7],[0,-30],[17,-7],[0,2]],'#3a6956','#264b48');
 poly([[-14,-18],[0,-42],[14,-18],[0,-10]],'#4b866a','#2c554d');
 poly([[-9,-29],[0,-50],[9,-29],[0,-24]],'#77ac87','#385c51');
 poly([[-17,-7],[-12,-13],[-5,-10],[0,-13],[5,-7],[13,-11],[17,-7],[0,2]],'#dae9e6','#7fada6');
 poly([[-14,-18],[-10,-23],[-4,-20],[0,-23],[5,-17],[10,-20],[14,-18],[0,-10]],'#e3f2ef','#9abcb1');
 poly([[-9,-29],[-5,-35],[-1,-33],[0,-38],[4,-33],[9,-29],[0,-24]],'#ebf7f1','#a1bdb1');
 rect(-7,-23,4,4,'#a84545');rect(-6,-23,2,2,'#eea396');rect(4,-14,4,4,'#d7ad59');rect(5,-14,2,2,'#ffecb3');
 rect(1,-34,3,3,'#e6bb65');rect(-11,-9,3,3,'#d95d54');rect(8,-6,3,3,'#e6c982');
 // tiny star topper
 poly([[0,-57],[2,-53],[6,-53],[3,-50],[4,-46],[0,-49],[-4,-46],[-3,-50],[-6,-53],[-2,-53]],'#f6d789','#927341');
 g.restore();
}
function drawGift(p,z,color){
 g.save();g.translate(Math.round(p.x),Math.round(p.y));g.scale(z,z);shadow(0,0,9,4);
 const c=color?['#a8c9bc','#649586','#427568']:['#dd9b89','#b95d57','#823f46'];
 poly([[-9,-12],[0,-17],[10,-12],[0,-7]],c[0],'#64574b');
 poly([[-9,-12],[0,-7],[0,2],[-9,-3]],c[1],'#64574b');poly([[0,-7],[10,-12],[10,-3],[0,2]],c[2],'#64574b');
 poly([[-5,-14],[-2,-16],[7,-11],[4,-10]],'#e8c581');poly([[-5,-10],[-2,-9],[-2,1],[-5,-1]],'#efd391');
 poly([[4,-9],[7,-11],[7,-2],[4,0]],'#c4a060');
 rect(-2,-18,4,3,'#f5e1a3');g.restore();
}
function drawSnowbank(p,z){
 g.save();g.translate(Math.round(p.x),Math.round(p.y));g.scale(z,z);
 poly([[-16,1],[-12,-4],[-6,-6],[-3,-11],[2,-10],[7,-7],[11,-6],[15,-1],[9,4],[-4,6]],'#d9eeea','#9bb9b8');
 poly([[-12,-3],[-6,-5],[-3,-10],[2,-9],[7,-6],[1,-4],[-4,-1]],'#effafa');
 rect(-6,2,7,1,'#b7d1d1');g.restore();
}
function drawSnowman(p,z){
 g.save();g.translate(p.x,p.y);g.scale(z,z);shadow(0,2,16,6);
 poly([[-11,-5],[-15,-18],[-9,-28],[8,-28],[15,-18],[11,-5],[0,0]],'#d7ebed','#7296a5');
 poly([[-11,-34],[-6,-43],[6,-43],[12,-35],[7,-26],[-7,-26]],'#f0fbf8','#7d9ba4');
 rect(-7,-33,3,3,'#304b51');rect(4,-33,3,3,'#304b51');poly([[0,-32],[8,-30],[0,-28]],'#e7a264','#a9784b');
 rect(-11,-27,22,4,'#b74b4d');rect(5,-24,4,10,'#b74b4d');
 rect(-9,-46,19,4,'#384b55');rect(-6,-54,13,9,'#455b62');
 rect(-2,-20,3,3,'#54737e');rect(-2,-12,3,3,'#54737e');
 g.restore();
}
function drawLabel(p,z,text,color){
 const width=Math.max(42,38*z);
 g.save();g.font=Math.max(9,Math.round(11*z))+'px Arial';g.textAlign='center';g.textBaseline='middle';
 rect(p.x-width/2,p.y+12*z,width,15*z,'#19313b');g.fillStyle=color;g.fillText(text,p.x,p.y+19.5*z);g.restore();
}
function maskOwn(v,z,p=v.p){
 // Mask only a narrow avatar-shaped body rather than the old broad rectangle.
 // This preserves the route and adjacent objects, except under the avatar itself.
 const cx=v.r.left+p.x,cy=v.r.top+p.y;
 g.save();g.globalCompositeOperation='destination-out';
 poly([[cx-9*z,cy-58*z],[cx+9*z,cy-58*z],[cx+15*z,cy-43*z],[cx+10*z,cy-19*z],[cx+9*z,cy-5*z],[cx-9*z,cy-5*z],[cx-11*z,cy-20*z],[cx-15*z,cy-43*z]],'#000',null);
 g.restore();
}
function drawBoard(v){
 const {project,zoom:z,w,h}=projectView(v);
 for(let side=0;side<2;side++){
   const map=MAP[side],s=game.sides[side],c=TEAM_COLORS[side];
   for(let i=0;i<map.tiles.length;i++){
     const p=project(map.tiles[i]);const fill=side===0?(i%3===0?'#d9eaeadf':'#a9d8e2d9'):(i%3===0?'#f0e5dfdf':'#deb4b2d9');
     diamond(p,w-.7*z,h-.7*z,fill,side===0?'#7faab6a0':'#b68b8ba0');
   }
   g.strokeStyle='#fafdfdd0';g.lineWidth=Math.max(1,z);g.setLineDash([6*z,6*z]);g.beginPath();
   map.path.forEach((q,i)=>{const p=project(q);i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y);});g.stroke();g.setLineDash([]);
   diamond(project(map.base),w*.95,h*.95,side===0?'#57aee9b0':'#d86161a4',c);
   drawPortal(project(map.start),z);
   for(let i=0;i<map.slots.length;i++){
     const p=project(map.slots[i]),t=s.slots[i],isSelected=side===mySide&&selectedSlot===i,build=side===mySide&&selectedKind>=0&&!t;
     diamond(p,w*.87,h*.87,t?'#d6ece28c':build?'#ebd69dbf':side===0?'#62a6b87d':'#ba777b75',isSelected||build?'#ffe6a1':c);
     if(!t&&side===mySide){g.strokeStyle=build?'#fff5ce':'#e0f6ff';g.lineWidth=Math.max(1,2*z);g.beginPath();g.moveTo(p.x-5*z,p.y);g.lineTo(p.x+5*z,p.y);g.moveTo(p.x,p.y-4*z);g.lineTo(p.x,p.y+4*z);g.stroke();}
     if(isSelected&&t&&MACHINES[t.kind].range>0){
       const r=stats(t).range;g.strokeStyle='#ddf2fc91';g.lineWidth=2;g.beginPath();
       for(let j=0;j<=32;j++){const a=j*Math.PI/16,n=project([map.slots[i][0]+Math.cos(a)*r,map.slots[i][1]+Math.sin(a)*r]);j?g.lineTo(n.x,n.y):g.moveTo(n.x,n.y);}g.stroke();
     }
     if(side===mySide){
       const b=slotButtons[i];b.style.left=(p.x-Math.max(13,w*.65))+'px';
       b.style.top=(p.y-(t?Math.max(14,32*z):Math.max(8,h*.65)))+'px';
       b.style.width=Math.max(26,w*1.3)+'px';b.style.height=(t?Math.max(22,42*z):Math.max(16,h*1.3))+'px';
       const label=t?MACHINES[t.kind].name+' '+(i+1)+', taso '+t.level:(side===0?'Sininen':'Punainen')+' rakennuspaikka '+(i+1);
       if(b.title!==label){b.title=label;b.setAttribute('aria-label',label);}b.disabled=game.phase==='over'||!!net?.pending||!!net&&!net.connected;
     }
   }
 }
 const sorted=[];
 for(const a of [[-7,-9],[-7,9],[6,-10],[6,10]]){const p=project(a);sorted.push({p,paint:()=>drawTree(p,z)});}
 for(const [x,y,c] of [[-7,-8,0],[-7,8,1],[6,-9,1],[6,9,0],[-2,-10,0],[-2,10,1]]){const p=project([x,y]);sorted.push({p,paint:()=>drawGift(p,z,c)});}
 for(const a of [[-6,-10],[-6,10],[5,-11],[5,11],[-3,-11],[-3,11],[-2,-5],[-2,5]]){const p=project(a);sorted.push({p,paint:()=>drawSnowbank(p,z)});}
 for(let side=0;side<2;side++){
   const s=game.sides[side];
   for(let i=0;i<s.slots.length;i++)if(s.slots[i]){const p=project(MAP[side].slots[i]);sorted.push({p,paint:()=>drawMachine(p,z,s.slots[i])});}
   for(const b of s.enemies){const p=project(positionAt(side,net?.role==='guest'?b.vis??b.s:b.s));sorted.push({p,paint:()=>{drawBall(p,z,b);if(b.slow>0){g.strokeStyle='#a5e8ed';g.lineWidth=z;g.beginPath();g.ellipse(p.x,p.y,8*z,4*z,0,0,Math.PI*2);g.stroke();}}});}
 }
 if(!net){const rival=project(MAP[1].base);sorted.push({p:rival,paint:()=>drawSnowman(rival,z)});}
 sorted.sort((a,b)=>a.p.y-b.p.y);sorted.forEach(a=>a.paint());
 for(const s of game.shots){
   const a=project(s.from),b=project(s.to),f=1-s.life/.16,color=MACHINES[s.kind].color;
   g.strokeStyle=color;g.lineWidth=Math.max(1,s.kind===3?4*z:2*z);g.beginPath();g.moveTo(a.x,a.y-23*z);g.lineTo(b.x,b.y-10*z);g.stroke();
   if(s.kind===3){g.strokeStyle='#ffd9b2';g.beginPath();g.ellipse(b.x,b.y-10*z,9*z,5*z,0,0,Math.PI*2);g.stroke();}
   const x=a.x+(b.x-a.x)*f,y=a.y-23*z+(b.y-a.y+13*z)*f;rect(x-2*z,y-2*z,4*z,4*z,'#f9ffff');
 }
 for(const s of game.sparks){
   const p=project(s.p);
   if(s.income){g.save();g.fillStyle='#ffe2a2';g.font=Math.max(10,Math.round(12*z))+'px Arial';g.textAlign='center';g.fillText('+'+s.income,p.x,p.y-30*z-(.8-s.life)*25*z);g.restore();}
   else{const r=(1-s.life/.35)*16*z;for(let i=0;i<6;i++)rect(p.x+Math.cos(i*Math.PI/3)*r,p.y-13*z+Math.sin(i*Math.PI/3)*r,3*z,3*z,colors[s.color][2]);}
 }
 maskOwn(v,z);if(net){const peer=findPeerAvatar(net.peerName||net.expected);if(peer)maskOwn(v,z,peer.p);}
 for(let side=0;side<2;side++){
   const p=project(MAP[side].base),label=side===mySide?'SINÄ':net?'1V1':'CPU';
   rect(p.x-24*z,p.y+4*z,48*z,6*z,'#19313b');rect(p.x-23*z,p.y+5*z,46*z*game.sides[side].hp/100,4*z,TEAM_COLORS[side]);
   drawLabel(p,z,label,TEAM_COLORS[side]);
 }
}
function frame(t){
 if(!live)return;const dt=prev?Math.min(.10,(t-prev)/1000):0;prev=t;
 if(!fpsFrom)fpsFrom=t;frames++;
 if(t-fpsFrom>=1500){let f=Math.round(frames*1000/(t-fpsFrom));fpsText='Piirto '+f+' FPS';frames=0;fpsFrom=t;}
 if(t-lastPerf>=4000){
   lastPerf=t;try{const snap=window.NitroDevTools?.diagnostics?.snapshot?.(),n=snap?.renderer?.ticker?.fps??snap?.ticker?.fps;if(Number.isFinite(n))fpsText+=' · Nitro '+Math.round(n);}catch(e){}
 }
 const dpr=Math.min(2,window.devicePixelRatio||1),width=Math.round(innerWidth*dpr),height=Math.round(innerHeight*dpr);
 if(overlay.width!==width||overlay.height!==height){overlay.width=width;overlay.height=height;}
 g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=false;g.clearRect(0,0,innerWidth,innerHeight);
 const v=roomView(),base=atBase(v);slotLayer.style.display=v?'block':'none';
 if(v){
   if(net?.role==='guest'){guestAnimate(dt,t);acc=0;}
   else if(game.phase==='running'&&!game.paused&&base&&!document.hidden&&(!net||net.connected&&!net.hold)){acc+=dt;while(acc>=.03&&game.phase==='running'){step(game,.03);acc-=.03;}}
   else acc=0;
   drawBoard(v);
 }else acc=0;
 uiTime+=dt;if(uiTime>.25||!v){refresh(v);uiTime=0;}
 raf=requestAnimationFrame(frame);
}
const __ffStop=()=>{live=false;cancelAnimationFrame(raf);endNetwork();};
window.__frostfront={stop:__ffStop};
dj.palauta(()=>{__ffStop();if(window.__frostfront&&window.__frostfront.stop===__ffStop)delete window.__frostfront;});
for(const c of panel.querySelectorAll('[data-preview]')){
 const idx=Number(c.getAttribute('data-preview')),ctx=c.getContext('2d');if(!ctx||!Number.isInteger(idx)||!MACHINES[idx])continue;
 const old=g;try{g=ctx;g.imageSmoothingEnabled=false;drawMachine({x:28,y:43},1,{kind:idx,level:1,dir:1});}finally{g=old;}
}
refresh();raf=requestAnimationFrame(frame);
console.log('Frostfront Alpha 0.3.1 valmis: CPU tai 1v1. Verkko avautuu vain Luo 1v1 / Liity -napista.');
