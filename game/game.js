(()=>{'use strict';
const C=document.getElementById('game'),x=C.getContext('2d');
let W=1280,H=720,DPR=1,scale=1,ox=0,oy=0;
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;C.width=W*DPR;C.height=H*DPR;C.style.width=W+'px';C.style.height=H+'px';x.setTransform(DPR,0,0,DPR,0,0);scale=Math.min(W/1280,H/720);ox=(W-1280*scale)/2;oy=(H-720*scale)/2}addEventListener('resize',resize);resize();
const path=[[-90,430],[150,430],[150,260],[420,260],[420,520],[690,520],[690,300],[930,300],[930,480],[1370,480]];
const sites=[[265,350],[330,190],[520,360],[575,590],[780,430],[790,220],[1015,220],[1080,400],[850,610],[105,520]];
let gold=260,lives=20,wave=0,started=false,paused=false,speed=1,selected=null,buildMode=null,heroMode=false,toast='',toastT=0,time=0,spawnLeft=[],spawnTimer=0,gameOver=false,victory=false;
const towers=[],enemies=[],effects=[],stats={kills:0};
const T={archer:{name:'Rangers',cost:100,color:'#58d66b',range:155,damage:13,rate:.55,desc:'Swift precision'},artillery:{name:'Mortar',cost:140,color:'#ffad42',range:145,damage:31,rate:1.25,splash:52,desc:'Area damage'},arcane:{name:'Runes',cost:130,color:'#9b71ff',range:165,damage:20,rate:.95,slow:.55,desc:'Magic & slow'},barracks:{name:'Guardians',cost:120,color:'#55a9ff',range:85,damage:9,rate:.75,desc:'Hold the line'}};
const enemyDefs={basic:{hp:70,speed:48,r:16,color:'#8ed6a7',gold:12,damage:1},fast:{hp:42,speed:78,r:13,color:'#55cfee',gold:10,damage:1},armored:{hp:130,speed:35,r:19,color:'#9ea8ba',gold:18,damage:2,armor:.25},flying:{hp:58,speed:65,r:15,color:'#d69cff',gold:14,damage:1,fly:true},magical:{hp:82,speed:45,r:17,color:'#ff79b7',gold:16,damage:1,resist:.35},elite:{hp:220,speed:38,r:22,color:'#ffb34d',gold:28,damage:3,armor:.15},boss:{hp:1350,speed:28,r:34,color:'#9d334e',gold:200,damage:5,armor:.2}};
const hero={x:500,y:350,r:18,hp:220,max:220,level:1,xp:0,target:null,cool:0,skill:0,shield:0};
function sx(p){return ox+p*scale}function sy(p){return oy+p*scale}
function hit(px,py,r=28){let d=(px-sx(0))/scale;let e=(py-sy(0))/scale;return d<1280&&d>=0&&e<720&&e>=0?{x:d,y:e}:null}
function dist(a,b,c,d){return Math.hypot(a-c,b-d)}
function pointOnPath(i){let seg=0,rem=i;while(seg<path.length-1){let d=dist(path[seg][0],path[seg][1],path[seg+1][0],path[seg+1][1]);if(rem<=d){let t=rem/d;return{x:path[seg][0]+(path[seg+1][0]-path[seg][0])*t,y:path[seg][1]+(path[seg+1][1]-path[seg][1])*t}}rem-=d;seg++}return{x:path[path.length-1][0],y:path[path.length-1][1]}}
function makeWave(n){let a=[];if(n===1)a=['basic','basic','basic','fast','basic','fast','basic'];if(n===2)a=['basic','fast','armored','basic','fast','armored','magical'];if(n===3)a=['flying','flying','magical','fast','armored','magical','elite'];if(n===4)a=['armored','elite','flying','magical','armored','elite','fast','elite'];if(n===5)a=['basic','fast','flying','magical','armored','elite','elite','boss'];return a}
function spawn(type){let d=enemyDefs[type],p=pointOnPath(0);enemies.push({type,x:p.x,y:p.y,prog:0,hp:d.hp,max:d.hp,...d,slow:1,slowT:0,hitFlash:0})}
function startWave(){if(started&&!spawnLeft.length)return; if(wave>=5)return; wave++;spawnLeft=makeWave(wave);spawnTimer=.4;started=true}
function rect(a,b,c,d){x.fillRect(a,b,c,d)}function roundRect(a,b,c,d,r){x.beginPath();x.roundRect(a,b,c,d,r)}
function text(t,a,b,c='#fff',size=18,align='left'){x.fillStyle=c;x.font=`700 ${size}px Georgia,serif`;x.textAlign=align;x.fillText(t,a,b)}
function button(a,b,c,d,label,cb,color='#20395a'){x.fillStyle=paused&&label==='PAUSE'?'#6e4b33':color;roundRect(a,b,c,d,8);x.fill();x.strokeStyle='#b8c9de';x.lineWidth=2;x.stroke();text(label,a+c/2,b+d/2+6,'#fff',16,'center')}
function topHUD(){x.fillStyle='#10243f';x.fillRect(0,0,1280,72);x.fillStyle='#ffc857';text('◆ '+gold,25,46,'#ffd166',26);text('♥ '+lives,150,46,'#ff7e8a',24);text(`WAVE ${wave}/5`,310,46,'#fff',22);text('EMBERWATCH',640,43,'#ffe08a',24,'center');button(1130,14,55,44,speed===1?'1×':'2×',()=>speed=speed===1?2:1,'#304963');button(1195,14,55,44,paused?'▶':'Ⅱ',()=>paused=!paused,'#304963')}
function drawMap(){let g=x.createLinearGradient(0,0,1280,720);g.addColorStop(0,'#244d50');g.addColorStop(.5,'#416a56');g.addColorStop(1,'#263f58');x.fillStyle=g;rect(0,72,1280,648);
// stylized terrain
for(let i=0;i<80;i++){let px=(i*137)%1280,py=78+(i*83)%640;x.fillStyle=i%3?'#58785a':'#6e8662';x.beginPath();x.arc(px,py,18+(i%4)*8,0,7);x.fill()}
// road
x.lineCap='round';x.lineJoin='round';x.strokeStyle='#b69a69';x.lineWidth=62;x.beginPath();x.moveTo(path[0][0],path[0][1]);path.slice(1).forEach(p=>x.lineTo(p[0],p[1]));x.stroke();x.strokeStyle='#d1bd83';x.lineWidth=46;x.stroke();x.strokeStyle='rgba(99,72,45,.35)';x.lineWidth=3;for(let i=0;i<9;i++){let p=pointOnPath(i*170);x.beginPath();x.arc(p.x,p.y,16,0,7);x.stroke()}
// castle/base
x.fillStyle='#2f4d66';roundRect(1190,420,75,125,12);x.fill();x.fillStyle='#d7d1a5';x.beginPath();x.moveTo(1190,420);x.lineTo(1227,380);x.lineTo(1265,420);x.fill();x.fillStyle='#e9c76e';rect(1220,470,28,75);text('GATE',1227,650,'#f1e2a0',14,'center');
// tower sites
sites.forEach((p,i)=>{let occ=towers.find(t=>t.site===i);x.fillStyle=occ?'rgba(15,38,54,.45)':'rgba(242,229,169,.25)';x.beginPath();x.arc(p[0],p[1],34,0,7);x.fill();x.strokeStyle=occ?'#91c2bd':'#f5e7a1';x.lineWidth=3;x.stroke();});}
function towerShape(t){let d=T[t.type];x.save();x.translate(t.x,t.y);x.fillStyle='#26364a';x.beginPath();x.arc(0,0,29,0,7);x.fill();x.fillStyle=d.color;x.beginPath();x.arc(0,-4,20,0,7);x.fill();x.fillStyle='#f4e4ad';x.fillRect(-5,-25,10,18);if(t.type==='archer'){x.strokeStyle='#d7e6ae';x.lineWidth=4;x.beginPath();x.moveTo(-10,-8);x.lineTo(12,-20);x.stroke()}if(t.type==='artillery'){x.fillStyle='#3b3048';x.fillRect(-12,-15,24,18)}if(t.type==='arcane'){x.fillStyle='#e4c0ff';x.beginPath();x.moveTo(0,-34);x.lineTo(10,-10);x.lineTo(-10,-10);x.fill()}if(t.type==='barracks'){x.fillStyle='#bde4ff';x.fillRect(-12,-9,24,18)}if(t.level>1){x.fillStyle='#ffe16b';x.beginPath();x.arc(18,-19,6,0,7);x.fill()}x.restore()}
function enemyShape(e){x.save();x.translate(e.x,e.y);if(e.slow<1){x.fillStyle='rgba(112,173,255,.35);'.replace(';','');x.beginPath();x.arc(0,0,e.r+5,0,7);x.fill()}x.fillStyle=e.color;x.beginPath();e.fly?x.ellipse(0,0,e.r*1.3,e.r*.75,0,0,7):x.arc(0,0,e.r,0,7);x.fill();x.strokeStyle='#3a2638';x.lineWidth=2;x.stroke();x.fillStyle='#f8f0cd';x.beginPath();x.arc(-e.r*.35,-e.r*.15,3,0,7);x.arc(e.r*.35,-e.r*.15,3,0,7);x.fill();if(e.type==='boss'){x.fillStyle='#5d2038';x.beginPath();x.moveTo(-28,-15);x.lineTo(-18,-38);x.lineTo(-6,-20);x.lineTo(8,-42);x.lineTo(20,-17);x.fill()}x.restore();x.fillStyle='#2b1b2a';rect(e.x-e.r,e.y-e.r-12,e.r*2,5);x.fillStyle='#ef5b68';rect(e.x-e.r,e.y-e.r-12,e.r*2*(e.hp/e.max),5)}
function heroShape(){x.save();x.translate(hero.x,hero.y);if(hero.shield>0){x.strokeStyle='#72d9ff';x.lineWidth=5;x.beginPath();x.arc(0,0,30,0,7);x.stroke()}x.fillStyle='#f1c4a1';x.beginPath();x.arc(0,-8,10,0,7);x.fill();x.fillStyle='#e3a33f';x.beginPath();x.moveTo(-13,-25);x.lineTo(0,-43);x.lineTo(15,-25);x.fill();x.fillStyle='#fff6df';x.fillRect(-16,-5,32,28);x.fillStyle='#4e72bd';x.fillRect(-8,20,16,22);x.strokeStyle='#e8d58a';x.lineWidth=4;x.beginPath();x.moveTo(13,-2);x.lineTo(25,12);x.stroke();x.restore()}
function sidePanel(){x.fillStyle='rgba(10,27,48,.94)';roundRect(12,86,174,430,12);x.fill();text('TOWER FORGE',28,112,'#ffe5a1',17);['archer','artillery','arcane','barracks'].forEach((k,i)=>{let d=T[k],y=132+i*78;x.fillStyle=buildMode===k?'#536d78':'#203a54';roundRect(22,y,154,66,9);x.fill();x.fillStyle=d.color;x.beginPath();x.arc(48,y+33,18,0,7);x.fill();text(d.name,74,y+28,'#fff',14);text('◆ '+d.cost,74,y+51,gold>=d.cost?'#ffd166':'#b77b7b',13)});}
function towerPanel(){if(!selected)return;x.fillStyle='rgba(10,27,48,.96)';roundRect(930,84,338,166,12);x.fill();let d=T[selected.type];text(d.name,950,112,'#ffe5a1',20);text(`Lv ${selected.level}  DMG ${Math.round(d.damage*(1+(selected.level-1)*.35))}`,950,139,'#fff',14);let upCost=70+selected.level*55;button(950,150,145,38,selected.level>=3?'ULTIMATE':'UPGRADE ◆'+upCost,()=>upgradeTower(upCost),'#3b6a66');button(1105,150,145,38,'SELL +'+(selected.cost*.6|0),()=>sellTower(),'#70464e')}
function upgradeTower(cost){if(!selected||selected.level>=3||gold<cost)return;gold-=cost;selected.level++;selected.range+=(selected.level===3?25:10);toast=selected.level===3?'ULTIMATE AWAKENED!':'Tower upgraded';toastT=2}
function sellTower(){gold+=(selected.cost*.6|0);towers.splice(towers.indexOf(selected),1);selected=null}
function bottomBar(){x.fillStyle='rgba(10,27,48,.94)';roundRect(1040,660,224,48,10);x.fill();text('HERO',1060,690,'#ffe5a1',14);button(1120,666,55,36,'MOVE',()=>heroMode=!heroMode,'#4c6680');button(1180,666,74,36,`SKILL ${hero.skill<=0?'●':'·'}`,castSkill,'#7b4f77')}
function castSkill(){if(hero.skill>0)return;hero.skill=8;hero.shield=6;effects.push({type:'wave',x:hero.x,y:hero.y,r:20,t:1});enemies.forEach(e=>{if(dist(hero.x,hero.y,e.x,e.y)<190){e.hp-=45;e.slow=.45;e.slowT=3}});toast='Crescent Guard!';toastT=2}
function preview(){if(!started||spawnLeft.length===0||gameOver)return;x.fillStyle='rgba(8,23,42,.92)';roundRect(198,88,180,54,8);x.fill();text('NEXT',214,109,'#ffd166',12);spawnLeft.slice(0,5).forEach((k,i)=>{x.fillStyle=enemyDefs[k].color;x.beginPath();x.arc(220+i*27,126,9,0,7);x.fill()})}
function spawnNext(dt){if(!spawnLeft.length)return;spawnTimer-=dt;if(spawnTimer<=0){spawn(spawnLeft.shift());spawnTimer=.75}}
function update(dt){time+=dt;if(toastT>0)toastT-=dt;if(hero.skill>0)hero.skill-=dt;if(hero.shield>0)hero.shield-=dt;if(gameOver||victory||paused)return;hero.cool-=dt;spawnNext(dt);
for(let i=enemies.length-1;i>=0;i--){let e=enemies[i];if(e.slowT>0)e.slowT-=dt;else e.slow=1;e.hitFlash-=dt;e.prog+=e.speed*e.slow*dt;let p=pointOnPath(e.prog);e.x=p.x;e.y=p.y;if(e.prog>=1290){enemies.splice(i,1);lives-=e.damage;if(lives<=0){lives=0;gameOver=true}continue}
}
// hero nearest attack
let target=enemies.reduce((a,e)=>!a&&dist(hero.x,hero.y,e.x,e.y)<220?e:a,null);if(hero.cool<=0&&target){hero.cool=.65;let dam=hero.level*12;target.hp-=dam;effects.push({type:'shot',x1:hero.x,y1:hero.y,x2:target.x,y2:target.y,t:.15});}
// tower logic
for(let t of towers){t.cool-=dt;if(t.cool>0)continue;let d=T[t.type];let targets=enemies.filter(e=>dist(t.x,t.y,e.x,e.y)<=d.range*(1+(t.level-1)*.12));if(!targets.length)continue;targets.sort((a,b)=>b.prog-a.prog);let e=targets[0];let mul=1+(t.level-1)*.35;t.cool=d.rate/(t.level===3?1.25:1);let dam=d.damage*mul;if(t.type==='arcane'){e.slow=.55;e.slowT=2.5}if(t.type==='barracks'){}if(d.splash){enemies.forEach(z=>{if(dist(e.x,e.y,z.x,z.y)<=d.splash*1.1){let arm=z.armor||0;z.hp-=dam*(1-arm)}})}else{let arm=e.armor||0,res=e.resist||0;e.hp-=dam*(1-arm)*(1-res)}effects.push({type:'shot',x1:t.x,y1:t.y,x2:e.x,y2:e.y,t:.18,color:d.color,splash:d.splash,e:e});}
for(let i=enemies.length-1;i>=0;i--){let e=enemies[i];if(e.hp<=0){gold+=e.gold;stats.kills++;enemies.splice(i,1);effects.push({type:'pop',x:e.x,y:e.y,t:.5})}}
for(let i=effects.length-1;i>=0;i--){effects[i].t-=dt;if(effects[i].t<=0)effects.splice(i,1)}hero.xp+=0;if(started&&spawnLeft.length===0&&enemies.length===0){if(wave>=5&&started)victory=true;else{} }
}
function render(){drawMap();sites.forEach(()=>{});towers.forEach(towerShape);enemies.forEach(enemyShape);effects.forEach(e=>{if(e.type==='shot'){x.strokeStyle=e.color||'#ffe58a';x.lineWidth=4;x.beginPath();x.moveTo(sx(e.x1),sy(e.y1));x.lineTo(sx(e.x2),sy(e.y2));x.stroke();if(e.splash){x.strokeStyle='rgba(255,190,88,.5)';x.beginPath();x.arc(sx(e.x2),sy(e.y2),scale*e.splash,0,7);x.stroke()}}else if(e.type==='pop'){x.fillStyle='#ffd66b';x.globalAlpha=Math.max(e.t*2,0);x.beginPath();x.arc(sx(e.x),sy(e.y),scale*(30-e.t*30),0,7);x.fill();x.globalAlpha=1}else if(e.type==='wave'){x.strokeStyle='#80ddff';x.lineWidth=5;x.globalAlpha=Math.max(0,e.t);x.beginPath();x.arc(sx(e.x),sy(e.y),scale*(190*(1-e.t)+20),0,7);x.stroke();x.globalAlpha=1}});heroShape();topHUD();sidePanel();towerPanel();bottomBar();preview();if(selected)x.strokeStyle='rgba(255,233,155,.45)',x.beginPath(),x.arc(sx(selected.x),sy(selected.y),scale*(T[selected.type].range*(1+(selected.level-1)*.12)),0,7),x.stroke();if(toastT>0){x.fillStyle='rgba(10,27,48,.9)';roundRect(480,660,320,46,10);x.fill();text(toast,640,690,'#ffe38b',18,'center')}
if(!started&&!gameOver&&!victory){x.fillStyle='rgba(8,20,36,.78)';rect(0,72,1280,648);x.fillStyle='#18334f';roundRect(420,205,440,300,18);x.fill();text('EMBERWATCH',640,260,'#ffe299',42,'center');text('A Fantasy Tower Defense',640,300,'#dbe8e7',18,'center');button(505,390,270,62,'BEGIN WAVE 1',startWave,'#5a7c66')}
if(paused){x.fillStyle='rgba(7,18,33,.72)';rect(0,72,1280,648);text('PAUSED',640,360,'#ffe299',54,'center');button(545,400,190,55,'RESUME',()=>paused=false,'#4d6d78')}
if(victory||gameOver){x.fillStyle='rgba(7,18,33,.88)';rect(0,72,1280,648);text(victory?'VICTORY':'THE GATE HAS FALLEN',640,300,victory?'#ffe299':'#ff8d91',42,'center');text(victory?'The realm is safe—for now.':`Enemies defeated: ${stats.kills}`,640,350,'#dbe8e7',20,'center');button(545,400,190,55,'PLAY AGAIN',reset,'#4d6d78')}
}
function reset(){gold=260;lives=20;wave=0,started=false,paused=false,speed=1,selected=null,buildMode=null,heroMode=false,gameOver=false,victory=false;towers.length=0;enemies.length=0;effects.length=0;spawnLeft=[];hero.x=500;hero.y=350;hero.skill=0}
function pointer(e){e.prevent.preventDefault?.();let pe=e.touches?e.touches[0]:e;if(!pe)return;let p=hit(pe.clientX,pe.clientY);if(!p)return; // hit already transforms
let gx=p.x,gy=p.y;
// HUD buttons approximate
if(gx>1130&&gx<1185&&gy<72)return speed=speed===1?2:1;if(gx>1195&&gx<1250&&gy<72)return paused=!paused;
if(paused||gameOver||victory)return;
if(!started&&gx>505&&gx<775&&gy>390&&gy<452)return startWave();
// bottom hero controls
if(gx>1120&&gx<1175&&gy>666&&gy<702)return heroMode=!heroMode;if(gx>1180&&gx<1254&&gy>666&&gy<702)return castSkill();
if(heroMode){hero.x=Math.max(100,Math.min(1180,gx));hero.y=Math.max(100,Math.min(650,gy));heroMode=false;return}
// tower panel
if(selected&&gx>950&&gx<1095&&gy>150&&gy<188)return upgradeTower(70+selected.level*55);if(selected&&gx>1105&&gx<1250&&gy>150&&gy<188)return sellTower();
// forge panel
for(let i=0;i<4;i++){let k=['archer','artillery','arcane','barracks'][i],y=132+i*78;if(gx>22&&gx<176&&gy>y&&gy<y+66){buildMode=buildMode===k?null:k;selected=null;return}}
// selected site/tower
let si=sites.findIndex(s=>dist(gx,gy,s[0],s[1])<38);if(si>=0){let t=towers.find(a=>a.site===si);if(t){selected=t;buildMode=null}else if(buildMode&&gold>=T[buildMode].cost){let s=sites[si];gold-=T[buildMode].cost;towers.push({site:si,type:buildMode,x:s[0],y:s[1],level:1,cost:T[buildMode].cost,cool:.2,range:T[buildMode].range});selected=towers[towers.length-1];buildMode=null}else{toast='Need gold or select a tower';toastT=1.5}}
}
C.addEventListener('pointerdown',pointer,{passive:false});
let last=performance.now();function loop(now){let dt=Math.min((now-last)/1000,.033)*speed;last=now;update(dt);x.setTransform(DPR,0,0,DPR,0,0);render();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
