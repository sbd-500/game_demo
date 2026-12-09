// === [1. 상수 및 스테이지 데이터] ===
const cv=document.getElementById('cv'),c=cv.getContext('2d');
const o2=document.getElementById('o2'),oEnd=document.getElementById('oEnd'),oHelp=document.getElementById('oHelp'),oCtrl=document.getElementById('oCtrl'),oVault=document.getElementById('oVault');
const btnCont=document.getElementById('btnCont'),btnRushRetry=document.getElementById('btnRushRetry'),fl=document.getElementById('fl'),devJump=document.getElementById('devJump');
const dfHud=document.getElementById('dfHud'),cnEl=document.getElementById('cn');
const ultBtns=document.querySelectorAll('.ult-btn');
const muteBtns=document.querySelectorAll('.mute-btn');
const dashBtns=document.querySelectorAll('.dash-btn');
const T=(key,vars)=>(window.SbdLang?window.SbdLang.t(key,vars):key);
const DASH_DUR=11,DASH_SPD=11,DASH_CD=38;
const ENEMY_PARRY_CFG={
  bossChance:[0.06,0.12,0.20],
  eliteChance:[0.00,0.07,0.12],
  bossCd:150,
  eliteCd:210,
  slowTm:16
};

const MINION_TYPES={
  standard:{w:36,h:75,bSc:1.00,hSc:1.00,shW:10.4,waistW:6.6,lw:8.0,armW:6.2,hpMul:1.00,spdMul:1.00,dmg:10,cdOff:0,windOff:0,rng:44,atkW:42,atkY:15,atkH:30,score:100,ki:8},
  speed:{w:32,h:70,bSc:0.90,hSc:0.94,shW:9.2,waistW:5.8,lw:7.0,armW:5.4,hpMul:0.88,spdMul:1.34,dmg:8,cdOff:-5,windOff:-4,rng:42,atkW:40,atkY:14,atkH:28,score:140,ki:12},
  heavy:{w:46,h:86,bSc:1.24,hSc:1.14,shW:13.6,waistW:9.2,lw:9.4,armW:7.4,hpMul:1.95,spdMul:0.68,dmg:16,cdOff:0,windOff:13,rng:54,atkW:58,atkY:16,atkH:42,score:140,ki:12},
  weapon:{w:36,h:75,bSc:1.00,hSc:1.00,shW:10.6,waistW:6.6,lw:8.0,armW:6.2,hpMul:1.15,spdMul:0.95,dmg:12,cdOff:2,windOff:3,rng:72,atkW:72,atkY:18,atkH:30,score:140,ki:12}
};
function isStrongMinion(u){return Boolean(u&&(u.isElite||u.mType==='heavy'||u.mType==='weapon'||u.mType==='speed'));}
function getSpeedStepCd(isElite){
  if(diffIdx===0)return isElite?110:170;
  if(diffIdx===1)return isElite?85:125;
  return isElite?68:100;
}
function isWeaponGuardActive(e){return Boolean(e&&e.mType==='weapon'&&e.at<=0&&e.stun<=0&&!e.kdState&&(e.dying||0)<=0);}
function pickStageWeapon(stageIdx,idx=0){
  if(stageIdx===0)return 'plank';
  if(stageIdx===1)return idx%2===0?'plank':'pipe';
  if(stageIdx===2||stageIdx===6||stageIdx===8)return 'club';
  if(stageIdx>=3&&stageIdx<=5)return 'bokken';
  if(stageIdx===7)return 'pipe';
  if(stageIdx===9)return 'staff';
  if(stageIdx===10)return idx%2===0?'club':'staff';
  if(stageIdx===11)return 'baton';
  return 'club';
}
function buildStageWaveQueue(stageIdx,diff,isDevJump=false){
  const act=fls[stageIdx]?fls[stageIdx].act:1;
  if(act>=5)return [];
  if(isDevJump){
    return [
      {mType:stageIdx===11?'speed':(stageIdx%2===0?'heavy':'weapon'),isElite:false,side:'R',weaponKind:pickStageWeapon(stageIdx,0),waveBreak:0},
      {mType:(stageIdx===5||stageIdx===11)?'weapon':'standard',isElite:act>=2,side:'L',weaponKind:pickStageWeapon(stageIdx,1),waveBreak:0}
    ];
  }
  const ch=stageIdx%3,isSpecialCh3=(stageIdx===8||stageIdx===11);
  const total=diff===0?(ch===0?6:ch===1?7:(isSpecialCh3?3:4)):diff===1?(ch===0?11:ch===1?13:(isSpecialCh3?6:7)):(ch===0?14:ch===1?16:(isSpecialCh3?8:9));
  const strongRatio=diff===0?0.35:(diff===1?0.58:0.72);
  const strongTarget=Math.min(total,Math.max(ch===2?Math.ceil(total*strongRatio):Math.round(total*strongRatio),1));
  let eliteCnt=diff===0?(act===1?0:1):diff===1?(ch===0?2:(ch===1?(act>=3?3:2):2)):(ch===0?3:(ch===1?4:(isSpecialCh3?3:4)));
  eliteCnt=Math.min(eliteCnt,total);
  const eliteStrongProb=diff===0?0.25:(diff===1?0.65:0.90);

  let eliteStrong=0;
  const units=[];
  for(let i=0;i<eliteCnt;i++){
    const makeStrong=(Math.random()<eliteStrongProb);
    if(makeStrong)eliteStrong++;
    units.push({isElite:true,_strong:makeStrong});
  }
  const remStrong=Math.max(0,strongTarget-eliteStrong);
  const nonEliteCnt=total-eliteCnt;
  for(let i=0;i<nonEliteCnt;i++){
    units.push({isElite:false,_strong:i<remStrong});
  }

  let strongSeq=0;
  const specialOrder=(stageIdx===1)?['weapon','heavy','speed']:((stageIdx===5||stageIdx===7)?['weapon','speed','heavy']:(stageIdx===11?['speed','weapon','heavy']:['heavy','weapon','speed']));
  units.forEach(u=>{
    if(u._strong){
      u.mType=specialOrder[(strongSeq++)%3];
    }else{
      u.mType='standard';
    }
    delete u._strong;
  });

  const lightPool=units.filter(u=>!isStrongMinion(u));
  const strongPool=units.filter(u=>isStrongMinion(u)).sort((a,b)=>(a.isElite?1:0)-(b.isElite?1:0));
  const ordered=[];

  if(ch===0){
    const first=lightPool.shift()||strongPool.shift();
    if(first)ordered.push(Object.assign({},first,{side:'R'}));
    const second=(diff===2&&strongPool.length&&lightPool.length>1)?strongPool.shift():(lightPool.shift()||strongPool.shift());
    if(second)ordered.push(Object.assign({},second,{side:diff>=1?'L':'R'}));
    let step=0;
    while(lightPool.length||strongPool.length){
      const wantStrong=(step%2===0&&strongPool.length)||!lightPool.length;
      const pick=wantStrong?strongPool.shift():lightPool.shift();
      const side=(step%2===0)?'L':'R';
      ordered.push(Object.assign({},pick,{side}));
      step++;
    }
    const wb0=diff===0?38:(diff===1?26:18);
    for(let i=2;i<ordered.length-1;i+=3)ordered[i].waveBreak=wb0;
  }else if(ch===1){
    let waveIdx=0;
    while(lightPool.length||strongPool.length){
      const chunk=[];
      for(let j=0;j<2&&lightPool.length;j++){
        chunk.push(Object.assign({},lightPool.shift(),{side:(waveIdx+j)%2===0?'R':'L'}));
      }
      if(strongPool.length){
        chunk.push(Object.assign({},strongPool.shift(),{side:waveIdx%2===0?'R':'L'}));
      }else if(lightPool.length){
        chunk.push(Object.assign({},lightPool.shift(),{side:waveIdx%2===0?'L':'R'}));
      }
      if((lightPool.length||strongPool.length)&&chunk.length)chunk[chunk.length-1].waveBreak=diff===0?42:(diff===1?30:22);
      ordered.push(...chunk);
      waveIdx++;
    }
  }else{
    if(lightPool.length)ordered.push(Object.assign({},lightPool.shift(),{side:'R'}));
    if(strongPool.length)ordered.push(Object.assign({},strongPool.shift(),{side:'L'}));
    let step=0;
    while(lightPool.length||strongPool.length){
      const pick=(step%2===0&&lightPool.length)?lightPool.shift():(strongPool.shift()||lightPool.shift());
      ordered.push(Object.assign({},pick,{side:step%2===0?'R':'L'}));
      step++;
    }
    if(ordered.length>=4)ordered[Math.floor(ordered.length/2)-1].waveBreak=diff===0?36:(diff===1?24:16);
  }

  let wIdx=0;
  ordered.forEach(u=>{
    u.weaponKind=(u.mType==='weapon')?pickStageWeapon(stageIdx,wIdx++):null;
    u.waveBreak=u.waveBreak||0;
  });
  return ordered;
}
function spawnMinionFromSpec(unit,stageIdx,effFi,df){
  const spec=MINION_TYPES[unit.mType]||MINION_TYPES.standard;
  const eliteSc=unit.isElite?1.07:1.0;
  const mw=Math.round(spec.w*eliteSc),mh=Math.round(spec.h*eliteSc);
  const baseHp=36+effFi*5;
  const mHp=Math.max(1,Math.round(baseHp*spec.hpMul*(unit.isElite?1.38:1.0)*df.hpMul));
  let side=unit.side||'R';
  if(side==='L'&&p.x<95)side='R';
  else if(side==='R'&&p.x>665)side='L';
  const sx=side==='L'?-40:810,sf=side==='L'?1:-1;
  ens.push({
    x:sx,y:380-mh,w:mw,h:mh,hp:mHp,m:mHp,f:sf,
    at:0,atMax:20,cd:0,vx:0,vy:0,stun:0,hitCd:0,gd:0,comboCnt:0,
    mType:unit.mType||'standard',isElite:!!unit.isElite,stageIdx,weaponKind:unit.weaponKind||null,
    atkStyle:'punch',armorBroken:0,armorFlash:0,armorTxtCd:0,retreatTm:0,warned:false,
    guardHits:0,guardDecayTm:0,turnDelay:0,chargeCd:0,chargeActive:false,comboLeft:0,crossupComboPending:false,stepTm:0,stepDir:1,stepCd:0,stepKind:null,
    parryCd:0,hurtTm:0,hurtZone:'mid',
    kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,
    dying:0,scored:false
  });
}

const DIFFS=[
  {name:'입문',nameKey:'diff.0.name',hanja:'入門',coin:10,heal:60,cdAdd:5,gdMul:0.72,hpMul:0.80,dmgMul:0.65,spdMul:0.85,spdCap:4.2,bossWindup:29,parryWin:25,col:'#4ade80',doorName:'소박한 나무 도장 문',desc:'코인 10개 · 회복 +60 · 스토리를 즐기는 입문 코스',descKey:'diff.0.desc'},
  {name:'숙련',nameKey:'diff.1.name',hanja:'熟練',coin:8,heal:45,cdAdd:-2,gdMul:1.00,hpMul:1.25,dmgMul:1.00,spdMul:0.95,spdCap:4.5,bossWindup:29,parryWin:25,col:'#fbbf24',doorName:'붉은 무관 대문',desc:'코인 8개 · 회복 +45 · 공방을 익히는 정통 아케이드',descKey:'diff.1.desc'},
  {name:'고수',nameKey:'diff.2.name',hanja:'高手',coin:5,heal:30,cdAdd:-5,gdMul:1.25,hpMul:1.50,dmgMul:1.20,spdMul:1.00,spdCap:4.8,bossWindup:29,parryWin:25,col:'#ef4444',doorName:'흑철 용문 (黑鐵 龍門)',desc:'코인 5개 · 회복 +30 · 도전 모드 전 최종 리허설',descKey:'diff.2.desc'}
];
function getEffFi(){return fi>=15?fi-3:fi;}

const fls=[
  {act:1,n:"1막 1장 · 십장 (Foreman)",loc:"1막 1장 · 제빙 공장",c:"#38bdf8",type:"foreman",intro:"작업 방해하면 뼈도 못 추린다!",death:"사, 사장님…!",gate:"다음 방",gateType:"door"},
  {act:1,n:"1막 2장 · 샤오 미 (Shao Mi)",loc:"1막 2장 · 홍등가 골목",c:"#60a5fa",type:"shaomi",intro:"내 구역을 망쳐놔?!",death:"아, 아버지이이!!",gate:"다음 방",gateType:"door"},
  {act:1,n:"1막 3장 · 미사키 (Misaki)",loc:"1막 3장 · 대저택 정원",c:"#ef4444",type:"misaki",intro:"비밀을 본 이상 살려둘 수 없다!",death:"말도 안 돼…!",gate:"정무문",gateType:"ship"},
  {act:2,n:"2막 1장 · 홍구도장 사범 (Dojo Master)",loc:"2막 1장 · 홍구도장",c:"#38bdf8",type:"sensei",intro:"하하하하!!!",death:"흐어억…",gate:"다음 방",gateType:"door"},
  {act:2,n:"2막 2장 · 베이커 (Baker)",loc:"2막 2장 · 수련장",c:"#eab308",type:"western",intro:"Let me take care of him.",death:"No…",gate:"다음 방",gateType:"door"},
  {act:2,n:"2막 3장 · 스즈키 관장 (Suzuki)",loc:"2막 3장 · 동아병부 대강당",c:"#dc2626",type:"suzuki",intro:"동아병부 주제에! 덤벼라!",death:"젠장… 이럴 리가…",gate:"로마식당",gateType:"plane"},
  {act:3,n:"3막 1장 · 안토니오 (Antonio)",loc:"3막 1장 · 로마 식당",c:"#f59e0b",type:"antonio",intro:"Chinese boxing? Ha ha ha ha!",death:"Mamma mia!",gate:"다음 방",gateType:"door"},
  {act:3,n:"3막 2장 · 미스터 가라테 (Mr. Karate)",loc:"3막 2장 · 로마 뒷골목",c:"#fb923c",type:"mrkarate",intro:"네놈이 당룡이냐!",death:"졌다…!",gate:"다음 방",gateType:"door"},
  {act:3,n:"3막 3장 · 마스터 가라테 (Master Karate)",loc:"3막 3장 · 콜로세움",c:"#f97316",type:"masterkarate",intro:"Osu!",death:"Good fight…",gate:"비밀의섬",gateType:"junk"},
  {act:4,n:"4막 1장 · 오하라 (O'Hara)",loc:"4막 1장 · 비밀의 섬 무술대회장",c:"#a855f7",type:"ohara",intro:"Sensei…",death:"GYAAAH!!",gate:"다음 방",gateType:"door"},
  {act:4,n:"4막 2장 · 보로 (Bolo)",loc:"4막 2장 · 지하 감옥",c:"#ec4899",type:"bolo",intro:"근육으로 뭉개주마!",death:"내, 내 근육이…!",gate:"거울의방",gateType:"door"},
  {act:4,n:"4막 3장 · 미스터 한 (Mr. Han)",loc:"4막 3장 · 거울의 방",c:"#e11d48",type:"mrhan",intro:"내 거울의 방에서 살아나간 자는 없다!",death:"크아악! 내 손이…!",gate:"BRANCH",gateType:"branch"},
  {act:5,n:"[꿈의 길] 사망탑 1층 · 칼리 수호자",c:"#ef4444",type:"inosanto",intro:"쌍절곤과 칼리, 어느 쪽이 빠를까?",death:"훌륭한 솜씨다…",gate:"사망탑2층",gateType:"door"},
  {act:5,n:"[꿈의 길] 사망탑 2층 · 합기도 고수",c:"#a855f7",type:"jihanjai",intro:"힘으로 누르려 하면 꺾일 뿐이다.",death:"허허… 내가 졌구나.",gate:"최상층",gateType:"door"},
  {act:5,n:"[꿈의 길] 사망탑 최상층 · 거인 수호자",c:"#f97316",type:"kareem",intro:"내 발끝조차 닿지 못할 것이다.",death:"으아아악!! 빛이…!",gate:"꿈의 길",gateType:"dream_end"},
  {act:6,n:"[전설의 길] 1관문 · 성룡 (Jackie Chan)",c:"#22d3ee",type:"jackie",intro:"오랜만이에요, 대형!",death:"소룡은… 이제 성룡이 되었습니다.",gate:"2관문",gateType:"door"},
  {act:6,n:"[전설의 길] 2관문 · 이연걸 (Jet Li)",c:"#38bdf8",type:"jetli",intro:"속도로는 저도 뒤처지지 않습니다.",death:"역시… 대단하십니다.",gate:"3관문",gateType:"door"},
  {act:6,n:"[전설의 길] 3관문 · 견자단 (Donnie Yen)",c:"#818cf8",type:"donnie",intro:"제자가 스승을 뵙습니다.",death:"계보는… 계속 이어집니다.",gate:"전설의 길",gateType:"legend_end"}
];

function getStageName(i){return fls[i]?T('stg.'+i+'.n'):'';}
function getStageLoc(i){return (fls[i]&&fls[i].loc)?T('stg.'+i+'.loc'):getStageName(i);}
function getStageGate(i){return fls[i]?T('stg.'+i+'.gate'):'';}
function getBossTitle(type){return (type&&BOSS_PORTRAITS[type])?T('boss.'+type+'.title'):'';}
function getBossLine(stageIdx,kind){return fls[stageIdx]?T('stg.'+stageIdx+'.'+kind):'';}
function getBossP2Key(type){return (type&&BOSS_PORTRAITS[type])?('boss.'+type+'.p2'):'boss.default.p2';}
function getBossP2Line(type){return T(getBossP2Key(type));}
const DEV_JUMP_LABEL_KEYS={
  BRANCH:'devJump.branch',
  EP_DREAM:'devJump.epDream',
  EP_LEGEND:'devJump.epLegend',
  CS_ACT1_INTRO:'devJump.cs.act1',
  CS_ACT2_VOYAGE:'devJump.cs.act2',
  CS_ACT3_FLIGHT:'devJump.cs.act3',
  CS_ACT4_ISLAND:'devJump.cs.act4',
  CS_ACT4_BRANCH:'devJump.cs.branch',
  CS_ACT4_KIDNAP:'devJump.cs.kidnap',
  ESC_1:'devJump.esc.1',
  ESC_2:'devJump.esc.2',
  ESC_3:'devJump.esc.3',
  EP_NOVICE:'devJump.epNovice'
};
function syncDevJumpLabels(){
  if(!devJump)return;
  Array.from(devJump.querySelectorAll('optgroup')).forEach(og=>{
    if(og.dataset.grpKey)og.label=T(og.dataset.grpKey);
  });
  Array.from(devJump.options).forEach(op=>{
    if(DEV_JUMP_LABEL_KEYS[op.value])op.textContent=T(DEV_JUMP_LABEL_KEYS[op.value]);
    else{
      const idx=parseInt(op.value,10);
      if(!Number.isNaN(idx)&&fls[idx])op.textContent=`${idx+1}. ${getStageName(idx)}`;
    }
  });
}

(function buildDevJumpSelect(){
  if(!devJump)return;
  devJump.innerHTML='';
  const addGroup=(grpKey,items)=>{
    const og=document.createElement('optgroup');
    og.dataset.grpKey=grpKey;
    og.label=T(grpKey);
    items.forEach(([v,t])=>{
      const op=document.createElement('option');
      op.value=v;op.textContent=t;
      og.appendChild(op);
    });
    devJump.appendChild(og);
  };
  addGroup('devJump.grp.stages',fls.map((f,i)=>[String(i),`${i+1}. ${f.n}`]));
  addGroup('devJump.grp.cutscenes',[
    ['CS_ACT1_INTRO','🎬 [컷씬 1] 1막 제빙 공장 입구 (당산대형)'],
    ['CS_ACT2_VOYAGE','🎬 [컷씬 2] 1→2막 홍콩행 연락선'],
    ['CS_ACT3_FLIGHT','🎬 [컷씬 3] 2→3막 로마행 여객기'],
    ['CS_ACT4_ISLAND','🎬 [컷씬 4] 3→4막 비밀의 섬 정크선'],
    ['CS_ACT4_BRANCH','🎬 [컷씬 5] 4막 거울의 방 대분기점'],
    ['CS_ACT4_KIDNAP','🎬 [컷씬 6] 4막 입문 · 린다 납치 추격']
  ]);
  addGroup('devJump.grp.noviceEsc',[
    ['ESC_1','🚨 [입문 탈출] 비상 터미널 1구역'],
    ['ESC_2','🚨 [입문 탈출] 비상 터미널 2구역'],
    ['ESC_3','🚨 [입문 탈출] 비상 터미널 3구역 (문지기)'],
    ['EP_NOVICE','🚁 [입문 에필로그] 옥상 헬기장 (린다 구출)']
  ]);
  addGroup('devJump.grp.epilogues',[
    ['BRANCH','★ [대분기점] 거울의 방 (꿈 vs 전설)'],
    ['EP_DREAM','★ [에필로그 A] 꿈의 길 (린다 & 어린 브랜든)'],
    ['EP_LEGEND','★ [에필로그 B] 전설의 길 (성인 브랜든 & 무덤)']
  ]);
  syncDevJumpLabels();
})();

let st='TITLE',sc=0,hi=+localStorage.getItem('sh')||0,fi=0,spawnLeft=0,spawnQueue=[],wavePause=0,ens=[],bs=null,tm=0,frm=0,paused=0,isFs=0;
let diffIdx=1,coins=3,door=0,branchMode=0,noviceEscStage=0,heliTakeoffTm=0,runContinuesUsed=0,cutscene=null,shk=0,bgX=0,actBanner=0,introDoorTm=0,flashTm=0;
const SAVE_KEY='sbd_dragon_save_v1';
const ACHIEVEMENTS=[
  {id:'novice',hanja:'入門',tag:'[入門]',hidden:false,mark:null},
  {id:'veteran',hanja:'武人',tag:'[武人]',hidden:false,mark:null},
  {id:'master',hanja:'達人',tag:'[達人]',hidden:false,mark:'goldStar'},
  {id:'legend',hanja:'傳說',tag:'[傳說]',hidden:true,mark:null},
  {id:'undefeated',hanja:'不敗',tag:'[不敗]',hidden:true,mark:'flameStar'},
  {id:'bossrush',hanja:'連勝',tag:'[連勝]',hidden:false,mark:'doubleStar'}
];
const OVERHEAD_MARKS=[
  {id:'goldStar',achId:'master',sym:'★'},
  {id:'flameStar',achId:'undefeated',sym:'★'},
  {id:'doubleStar',achId:'bossrush',sym:'★★'}
];
function makeDefaultSave(){
  return {
    vaultOpen:false,
    bossRushUnlocked:false,
    clears:{novice:false,veteran:false,master:false,dream:false,legend:false,noContinue:false,bossRush:false},
    bossRushTrophies:{r1:false,r2:false,r3:false,r4:false,d1:false,d2:false,d3:false,l1:false,l2:false,l3:false},
    achievements:[],
    equippedTitle:null,
    equippedMark:null
  };
}
function loadSave(){
  const base=makeDefaultSave();
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(!raw)return base;
    const parsed=JSON.parse(raw);
    if(!parsed||typeof parsed!=='object')return base;
    base.vaultOpen=!!parsed.vaultOpen;
    base.bossRushUnlocked=!!parsed.bossRushUnlocked;
    if(parsed.clears&&typeof parsed.clears==='object')Object.assign(base.clears,parsed.clears);
    if(parsed.bossRushTrophies&&typeof parsed.bossRushTrophies==='object'){
      Object.keys(base.bossRushTrophies).forEach(k0=>{
        base.bossRushTrophies[k0]=!!parsed.bossRushTrophies[k0];
      });
    }
    if(Array.isArray(parsed.achievements)){
      const validIds=new Set(ACHIEVEMENTS.map(a=>a.id));
      base.achievements=parsed.achievements.filter((id,i,arr)=>validIds.has(id)&&arr.indexOf(id)===i);
    }
    if(parsed.equippedTitle&&base.achievements.includes(parsed.equippedTitle))base.equippedTitle=parsed.equippedTitle;
    const mk=OVERHEAD_MARKS.find(m=>m.id===parsed.equippedMark);
    if(mk&&base.achievements.includes(mk.achId))base.equippedMark=mk.id;
    return base;
  }catch(e){return base;}
}
let save=loadSave();
function persistSave(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){}
}
function getBossRushTrophyCount(){
  const tr=save.bossRushTrophies||{};
  return Object.keys(makeDefaultSave().bossRushTrophies).filter(k0=>!!tr[k0]).length;
}
function recordBossRushTrophy(round,route){
  if(!save.bossRushTrophies)save.bossRushTrophies=makeDefaultSave().bossRushTrophies;
  let key=null;
  if(round>=1&&round<=4)key='r'+round;
  else if(round>=5&&round<=7){
    if(route==='dream')key='d'+(round-4);
    else if(route==='legend')key='l'+(round-4);
  }
  if(key&&Object.prototype.hasOwnProperty.call(save.bossRushTrophies,key)){
    save.bossRushTrophies[key]=true;
    persistSave();
  }
}
const bossRush={active:false,round:0,queue:[],route:null,coins:1,usedCoin:false};
function resetBossRushState(){
  bossRush.active=false;bossRush.round=0;bossRush.queue=[];bossRush.route=null;bossRush.coins=1;bossRush.usedCoin=false;
}
const achToastQueue=[];
let achToastActive=null,achToastTimer=null;
function renderActiveToast(){
  const el=document.getElementById('achToast');
  const hd=document.getElementById('achToastHead');
  const bd=document.getElementById('achToastBody');
  if(!el||!hd||!bd)return;
  if(!achToastActive){el.classList.remove('show','info');el.classList.add('hide');return;}
  el.classList.remove('hide');
  if(achToastActive.kind==='ach'){
    el.classList.remove('info');
    hd.textContent=T('toast.achUnlocked');
    bd.textContent=T('ach.'+achToastActive.id+'.name');
  }else{
    el.classList.add('info');
    hd.textContent=T('toast.notice');
    bd.textContent=T(achToastActive.msgKey);
  }
  el.classList.add('show');
}
function pumpAchToast(){
  if(achToastActive||!achToastQueue.length)return;
  achToastActive=achToastQueue.shift();
  if(achToastActive.kind==='ach')Sound.sfxHeal();
  renderActiveToast();
  clearTimeout(achToastTimer);
  const dur=achToastActive.kind==='ach'?3000:2400;
  achToastTimer=setTimeout(()=>{
    const el=document.getElementById('achToast');
    if(el)el.classList.remove('show');
    achToastTimer=setTimeout(()=>{
      achToastActive=null;
      renderActiveToast();
      pumpAchToast();
    },220);
  },dur);
}
function enqueueAchToast(item){
  achToastQueue.push(item);
  pumpAchToast();
}
function showNoticeToast(msgKey){
  if(achToastActive&&achToastActive.kind==='info'){
    achToastActive={kind:'info',msgKey};
    renderActiveToast();
    clearTimeout(achToastTimer);
    achToastTimer=setTimeout(()=>{
      const el=document.getElementById('achToast');
      if(el)el.classList.remove('show');
      achToastTimer=setTimeout(()=>{achToastActive=null;renderActiveToast();pumpAchToast();},220);
    },2400);
    return;
  }
  enqueueAchToast({kind:'info',msgKey});
}
function grantAchievement(achId){
  if(!ACHIEVEMENTS.some(a=>a.id===achId))return false;
  if(save.achievements.includes(achId))return false;
  save.achievements.push(achId);
  enqueueAchToast({kind:'ach',id:achId});
  return true;
}
function onEndingReached(endState,diff){
  save.vaultOpen=true;
  if(endState==='END_NOVICE'||diff===0){save.clears.novice=true;grantAchievement('novice');}
  if(endState==='END_DREAM')save.clears.dream=true;
  if(endState==='END_LEGEND')save.clears.legend=true;
  if(diff===1){save.clears.veteran=true;grantAchievement('veteran');}
  if(diff===2){save.clears.master=true;save.bossRushUnlocked=true;grantAchievement('master');}
  if(save.clears.dream&&save.clears.legend)grantAchievement('legend');
  if(runContinuesUsed===0){save.clears.noContinue=true;grantAchievement('undefeated');}
  persistSave();
  syncVaultUI();
}
function unlockBossRushClear(){
  save.vaultOpen=true;
  save.bossRushUnlocked=true;
  save.clears.bossRush=true;
  grantAchievement('bossrush');
  persistSave();
  syncVaultUI();
}
let epTimer=0,epFade=0,epEndingNext=null,healItem=null,fxList=[],dashGhosts=[],ultGhosts=[],enemyStepGhosts=[],sparkList=[],dustList=[],hitStop=0,parrySlowTm=0,parrySlowTick=0,deflectSlowTm=0,deflectSlowTick=0,bossKoSlowTm=0,bossKoSlowTick=0,slowTm=0,slowRate=1,slowAcc=0,camZoom=1,camZoomTarget=1,camFocusX=400,camFocusY=260,camZoomStep=0.005,ultFlashTm=0,ultFlashX=400,ultFlashY=300,ultSpeedTm=0,parryRing=null,eliteLeft=0,warnSfxCd=0;
let bossBanner=null,epIntro=null,branchBannerAlpha=0,branchBannerFade=0,epCutin=null,transFade=null;
let pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0},bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
const k={};
const p={x:80,y:305,w:36,h:75,vy:0,vx:0,hp:100,maxHp:100,ki:0,g:1,at:null,tm:0,f:1,iv:0,mv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,ultTm:0,ultImpactDone:false,flyDir:0,flyCd:0,flyLandLag:0,flyUsed:false,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0};
document.getElementById('hi').innerText=hi;

// === [2. 전체화면 및 모바일 게임패드] ===
const CTRL_KEY='sbd_dragon_ctrl_cfg';
const DEFAULT_CTRL={moveMode:'dpad',btnScale:'md',stickSens:'normal',padOpacity:'normal',leftHand:false,vibrate:false};
const STICK_SENS={low:{dead:0.24,vCot:1.88,vMin:0.48},normal:{dead:0.18,vCot:1.43,vMin:0.34},high:{dead:0.12,vCot:1.07,vMin:0.20}};
const loadCtrlCfg=()=>{try{return Object.assign({},DEFAULT_CTRL,JSON.parse(localStorage.getItem(CTRL_KEY)||'{}'));}catch(e){return Object.assign({},DEFAULT_CTRL);}};
let ctrlCfg=loadCtrlCfg();
function saveCtrlCfg(){try{localStorage.setItem(CTRL_KEY,JSON.stringify(ctrlCfg));}catch(e){}}
function vibrateMs(ms){if(!ctrlCfg.vibrate)return;try{navigator.vibrate?.(ms);}catch(e){}}
function setGameDir(prev,next){
  if(prev===next)return next;
  if(prev==='L')k.ArrowLeft=0;
  if(prev==='R')k.ArrowRight=0;
  if(prev==='D')handleDown(0);
  if(epCutin&&next){closeEpCutin();return null;}
  if(!next||paused)return next;
  if(next==='L'){if(st==='TITLE')changeDiff(-1);else k.ArrowLeft=1;}
  if(next==='R'){if(st==='TITLE')changeDiff(1);else k.ArrowRight=1;}
  if(next==='U')handleUp();
  if(next==='D')handleDown(1);
  return next;
}
function resetStickVisuals(){
  document.querySelectorAll('[data-stick]').forEach(s=>{
    s.classList.remove('dragging');
    const kn=s.querySelector('.st-knob');if(kn)kn.style.transform='';
    s.querySelectorAll('.st-glow').forEach(g=>g.classList.remove('on'));
  });
}
function applyCtrlCfg(){
  document.body.classList.toggle('ctrl-stick',ctrlCfg.moveMode==='stick');
  document.body.classList.toggle('ctrl-left',!!ctrlCfg.leftHand);
  const scMap={sm:0.85,md:1,lg:1.15},opMap={high:1,normal:0.75,low:0.45};
  document.documentElement.style.setProperty('--ab-scale',String(scMap[ctrlCfg.btnScale]||1));
  document.documentElement.style.setProperty('--pad-op',String(opMap[ctrlCfg.padOpacity]??0.75));
  oCtrl?.querySelectorAll('[data-cfg-key]').forEach(btn=>{
    btn.classList.toggle('on',String(ctrlCfg[btn.dataset.cfgKey])===btn.dataset.cfgVal);
  });
}
function setCtrlOpt(key,rawVal){
  const val=(rawVal==='true')?true:(rawVal==='false'?false:rawVal);
  if(key==='moveMode'&&ctrlCfg.moveMode!==val){k.ArrowLeft=0;k.ArrowRight=0;handleDown(0);resetStickVisuals();}
  ctrlCfg[key]=val;saveCtrlCfg();applyCtrlCfg();
  if(key==='vibrate'&&val)vibrateMs(12);
}
function resetCtrlCfg(){
  ctrlCfg=Object.assign({},DEFAULT_CTRL);
  k.ArrowLeft=0;k.ArrowRight=0;handleDown(0);resetStickVisuals();
  saveCtrlCfg();applyCtrlCfg();
}
oCtrl?.querySelectorAll('[data-cfg-key]').forEach(btn=>{
  btn.addEventListener('click',()=>setCtrlOpt(btn.dataset.cfgKey,btn.dataset.cfgVal));
});
// 전체화면 토글 (정식 Fullscreen API + 아이폰용 CSS 폴백 이중 지원!)
function toggleFullscreen(){
  isFs=!isFs;
  document.body.classList.toggle('fs-mode',isFs);
  if(isFs){
    const el=document.documentElement;
    const req=el.requestFullscreen||el.webkitRequestFullscreen;
    if(req){Promise.resolve(req.call(el)).then(()=>{screen.orientation?.lock?.('landscape').catch(()=>{})}).catch(()=>{})}
  }else{
    const ex=document.exitFullscreen||document.webkitExitFullscreen;
    if(ex&&(document.fullscreenElement||document.webkitFullscreenElement))ex.call(document).catch?.(()=>{});
    screen.orientation?.unlock?.();
  }
}
document.addEventListener('fullscreenchange',()=>{
  if(!document.fullscreenElement&&isFs){isFs=0;document.body.classList.remove('fs-mode');}
});

// 멀티터치 십자키(D-Pad) 슬라이드 입력 엔진 (엄지 떼지 않고 좌우 전환 가능!)
document.querySelectorAll('[data-dpad]').forEach(pad=>{
  let pid=null,curDir=null;
  const setVis=d=>pad.querySelectorAll('.dp').forEach(el=>el.classList.toggle('on',el.dataset.dir===d));
  const applyDir=d=>{
    if(d===curDir)return;
    curDir=setGameDir(curDir,d);setVis(curDir);
  };
  const pickDir=(cx,cy)=>{
    const r=pad.getBoundingClientRect();
    const dx=cx-(r.left+r.width/2),dy=cy-(r.top+r.height/2);
    if(Math.hypot(dx,dy)<12)return null;
    if(Math.abs(dx)>Math.abs(dy))return dx<0?'L':'R';
    return dy<0?'U':'D';
  };
  pad.addEventListener('pointerdown',e=>{
    e.preventDefault();pid=e.pointerId;pad.setPointerCapture(pid);
    applyDir(pickDir(e.clientX,e.clientY));
  });
  pad.addEventListener('pointermove',e=>{
    if(e.pointerId!==pid)return;e.preventDefault();
    applyDir(pickDir(e.clientX,e.clientY));
  });
  const end=e=>{if(e.pointerId!==pid)return;pid=null;applyDir(null);};
  pad.addEventListener('pointerup',end);
  pad.addEventListener('pointercancel',end);
});

// 멀티터치 원형 스틱(가상 조이스틱) 엔진 (touchId 추적 + 민감도별 비대칭 각도)
document.querySelectorAll('[data-stick]').forEach(stick=>{
  const knob=stick.querySelector('.st-knob');
  let touchId=null,ptrId=null,curDir=null;
  const setVis=d=>stick.querySelectorAll('.st-glow').forEach(el=>el.classList.toggle('on',el.dataset.sdir===d));
  const pickStickDir=(dx,dy,R)=>{
    const s=STICK_SENS[ctrlCfg.stickSens]||STICK_SENS.normal,ratio=Math.hypot(dx,dy)/R;
    if(ratio<s.dead)return null;
    if(ratio>=s.vMin&&Math.abs(dy)>Math.abs(dx)*s.vCot)return dy<0?'U':'D';
    if(Math.abs(dx)<2&&ratio<s.vMin)return null;
    return dx<0?'L':'R';
  };
  const updateStick=(cx,cy)=>{
    const r=stick.getBoundingClientRect(),R=r.width/2,maxR=R*0.52;
    const dx=cx-(r.left+R),dy=cy-(r.top+R),dist=Math.hypot(dx,dy),cl=dist>maxR?maxR/dist:1;
    if(knob)knob.style.transform=`translate3d(${(dx*cl).toFixed(1)}px,${(dy*cl).toFixed(1)}px,0)`;
    const d=pickStickDir(dx,dy,R);
    if(d!==curDir){curDir=setGameDir(curDir,d);setVis(curDir);}
  };
  const endStick=()=>{
    touchId=null;ptrId=null;stick.classList.remove('dragging');
    if(knob)knob.style.transform='';
    curDir=setGameDir(curDir,null);setVis(null);
  };
  stick.addEventListener('touchstart',e=>{
    if(touchId!==null)return;
    const t=e.changedTouches[0];if(!t)return;
    e.preventDefault();touchId=t.identifier;Sound.unlock();
    stick.classList.add('dragging');updateStick(t.clientX,t.clientY);
  },{passive:false});
  stick.addEventListener('touchmove',e=>{
    if(touchId===null)return;
    for(const t of e.changedTouches){if(t.identifier===touchId){e.preventDefault();updateStick(t.clientX,t.clientY);break;}}
  },{passive:false});
  const onTouchEnd=e=>{
    if(touchId===null)return;
    for(const t of e.changedTouches){if(t.identifier===touchId){e.preventDefault();endStick();break;}}
  };
  stick.addEventListener('touchend',onTouchEnd,{passive:false});
  stick.addEventListener('touchcancel',onTouchEnd,{passive:false});
  stick.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch'||ptrId!==null)return;
    e.preventDefault();ptrId=e.pointerId;stick.setPointerCapture(ptrId);
    stick.classList.add('dragging');updateStick(e.clientX,e.clientY);
  });
  stick.addEventListener('pointermove',e=>{if(e.pointerId===ptrId){e.preventDefault();updateStick(e.clientX,e.clientY);}});
  const onPtrEnd=e=>{if(e.pointerId===ptrId)endStick();};
  stick.addEventListener('pointerup',onPtrEnd);
  stick.addEventListener('pointercancel',onPtrEnd);
});

// 멀티터치 원형 아케이드 버튼 (Z/X/C/Q) 바인딩
document.querySelectorAll('[data-act]').forEach(btn=>{
  const act=btn.dataset.act;
  btn.addEventListener('pointerdown',e=>{
    e.preventDefault();btn.classList.add('on');vibrateMs(12);
    if(act==='punch')handleAtk('p');
    else if(act==='kick')handleAtk('k');
    else if(act==='ult')ult();
    else if(act==='guard')tryParry();
    else if(act==='dash')tryDash();
  });
  const off=()=>{btn.classList.remove('on');};
  btn.addEventListener('pointerup',off);
  btn.addEventListener('pointercancel',off);
  btn.addEventListener('pointerleave',off);
});

(function initMobileTouchShield(){
  const isUi=el=>!!(el?.closest?.('button:not([data-act]),select,.help-box,.ctrl-box,.vault-box'));
  const getCtrl=el=>el?.closest?.('[data-dpad],[data-stick],[data-act]')||null;
  const isControlCombo=ts=>{
    if(ts.length!==2)return false;
    const a=getCtrl(ts[0].target),b=getCtrl(ts[1].target);
    return !!(a&&b&&a!==b);
  };
  ['gesturestart','gesturechange','gestureend'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
  const guardMulti=e=>{if(e.touches.length>1&&!isControlCombo(e.touches)&&!isUi(e.target))e.preventDefault();};
  document.addEventListener('touchstart',guardMulti,{passive:false});
  document.addEventListener('touchmove',guardMulti,{passive:false});
  let lastTap=0;
  document.addEventListener('touchend',e=>{
    const now=Date.now();
    if(!isUi(e.target)&&now-lastTap<=300&&e.target?.closest?.('#gc,.pad-row,.fs-pad,[data-dpad],[data-stick],[data-act]'))e.preventDefault();
    lastTap=now;
  },{passive:false});
  document.addEventListener('dblclick',e=>{if(!isUi(e.target))e.preventDefault();},{passive:false});
  document.addEventListener('contextmenu',e=>e.preventDefault());
})();

// === [3. 스테이지 진행 · 컨티뉴 · HUD 관리] ===
function syncMuteUI(){
  const m=Sound.isMuted();
  muteBtns.forEach(b=>{b.textContent=m?T('game.btn.muted'):T('game.btn.sfx');b.classList.toggle('muted',m);});
}
function toggleMute(){Sound.unlock();Sound.toggleMute();syncMuteUI();document.activeElement?.blur?.();}
function toggleHelp(show){
  if(show){oCtrl?.classList.add('hide');oVault?.classList.add('hide');resetCamSlow();}
  paused=show?1:0;oHelp.classList.toggle('hide',!show);
  if(show){for(let w in k)k[w]=0;Sound.pauseBgm();}
  else if(!document.hidden)Sound.resumeBgm();
}
function toggleCtrl(show){
  if(show){oHelp.classList.add('hide');oVault?.classList.add('hide');applyCtrlCfg();resetCamSlow();}
  paused=show?1:0;oCtrl?.classList.toggle('hide',!show);
  if(show){for(let w in k)k[w]=0;Sound.pauseBgm();}
  else if(!document.hidden)Sound.resumeBgm();
}
function toggleVault(show){
  if(show&&!save.vaultOpen){showNoticeToast('vault.lockedNotice');return;}
  if(show){oHelp.classList.add('hide');oCtrl?.classList.add('hide');renderVaultModal();resetCamSlow();}
  paused=show?1:0;
  if(oVault)oVault.classList.toggle('hide',!show);
  if(show){for(let w in k)k[w]=0;Sound.pauseBgm();}
  else if(!document.hidden)Sound.resumeBgm();
}
function onTitleVaultClick(){
  if(!save.vaultOpen){showNoticeToast('vault.lockedNotice');return;}
  toggleVault(true);
}
function toggleEquipTitle(achId){
  if(!save.achievements.includes(achId))return;
  save.equippedTitle=(save.equippedTitle===achId)?null:achId;
  persistSave();
  renderVaultModal();
}
function toggleEquipMark(markId){
  const mk=OVERHEAD_MARKS.find(m=>m.id===markId);
  if(!mk||!save.achievements.includes(mk.achId))return;
  save.equippedMark=(save.equippedMark===markId)?null:markId;
  persistSave();
  renderVaultModal();
}
function onBossRushCardClick(){
  if(!save.bossRushUnlocked){showNoticeToast('vault.bossRush.lockedMsg');return;}
  toggleVault(false);
  startBossRush();
}
let vaultFrm=0;
const VAULT_TROPHY_NODES=[
  {key:'r1',x:230,y:186,tier:'bronze'},
  {key:'r2',x:230,y:158,tier:'bronze'},
  {key:'r3',x:230,y:130,tier:'silver'},
  {key:'r4',x:230,y:102,tier:'silver'},
  {key:'d1',x:176,y:82,tier:'gold'},
  {key:'d2',x:124,y:61,tier:'gold'},
  {key:'d3',x:70,y:40,tier:'dragonGold'},
  {key:'l1',x:284,y:82,tier:'gold'},
  {key:'l2',x:336,y:61,tier:'gold'},
  {key:'l3',x:390,y:40,tier:'dragonGold'}
];
const VAULT_TROPHY_EDGES=[
  ['r1','r2'],['r2','r3'],['r3','r4'],
  ['r4','d1'],['d1','d2'],['d2','d3'],
  ['r4','l1'],['l1','l2'],['l2','l3']
];
function isAllVaultTrophiesComplete(){
  const tr=save.bossRushTrophies||{};
  return VAULT_TROPHY_NODES.every(n=>!!tr[n.key]);
}
function onVaultProjectorClick(){
  showNoticeToast(isAllVaultTrophiesComplete()?'vault.projector.readyMsg':'vault.projector.lockedMsg');
}
function drawVaultDragon(vc,cx,cy,awake,f){
  vc.save();
  if(!awake){
    // 미완성 상태: 어두운 석상 용 문양 실루엣
    vc.fillStyle='#141c2f';vc.strokeStyle='#334155';vc.lineWidth=1.4;
    vc.beginPath();
    vc.moveTo(cx-12,cy-18);vc.lineTo(cx-24,cy-31);vc.lineTo(cx-7,cy-13);
    vc.lineTo(cx,cy-20);
    vc.lineTo(cx+7,cy-13);vc.lineTo(cx+24,cy-31);vc.lineTo(cx+12,cy-18);
    vc.quadraticCurveTo(cx+26,cy-8,cx+22,cy+6);
    vc.lineTo(cx+10,cy+15);vc.lineTo(cx,cy+11);vc.lineTo(cx-10,cy+15);
    vc.lineTo(cx-22,cy+6);vc.quadraticCurveTo(cx-26,cy-8,cx-12,cy-18);
    vc.closePath();vc.fill();vc.stroke();
    vc.fillStyle='#1e293b';
    vc.beginPath();vc.arc(cx-7,cy-2,2.2,0,Math.PI*2);vc.arc(cx+7,cy-2,2.2,0,Math.PI*2);vc.fill();
    vc.restore();
    return;
  }
  const pulse=0.85+0.15*Math.sin(f*0.14);
  // 황금빛 오라 링
  vc.strokeStyle=`rgba(251,191,36,${(0.28*pulse).toFixed(2)})`;
  vc.lineWidth=2;
  vc.beginPath();vc.arc(cx,cy-2,32+Math.sin(f*0.1)*2,0,Math.PI*2);vc.stroke();
  // 입에서 앞쪽·좌우로 뿜어지는 다층 화염 스트림 및 불꽃 입자
  [-1,0,1].forEach(dir=>{
    for(let step=0;step<9;step++){
      const t=(step+((f*0.16+step*0.19)%1))/9;
      const spread=(dir===0?Math.sin(f*0.24+step)*4:dir*(10+t*44+Math.sin(f*0.2+step)*3));
      const fy=cy+9+t*(dir===0?25:19)+Math.cos(f*0.22+step)*2;
      const fx=cx+spread;
      const r=(1-t*0.58)*(dir===0?7.2:5.8)+1.5;
      vc.fillStyle=t<0.32?'rgba(254,240,138,0.92)':(t<0.68?'rgba(249,115,22,0.82)':'rgba(220,38,38,0.68)');
      vc.beginPath();vc.arc(fx,fy,r,0,Math.PI*2);vc.fill();
    }
  });
  for(let i=0;i<10;i++){
    const ph=((f*0.045+i*0.37)%1);
    const side=(i%2===0?-1:1)*(8+ph*48)+Math.sin(f*0.18+i)*3;
    const py=cy+10+ph*22-Math.sin(ph*Math.PI)*5;
    vc.fillStyle=i%3===0?'#fef08a':(i%3===1?'#fb923c':'#ef4444');
    vc.beginPath();vc.arc(cx+side,py,1.8*(1-ph*0.65),0,Math.PI*2);vc.fill();
  }
  // 붉은 갈기 플레어
  vc.fillStyle='#dc2626';vc.strokeStyle='#fbbf24';vc.lineWidth=1;
  vc.beginPath();
  vc.moveTo(cx-16,cy-12);vc.lineTo(cx-31,cy-15);vc.lineTo(cx-24,cy-4);vc.lineTo(cx-34,cy+2);vc.lineTo(cx-20,cy+9);
  vc.lineTo(cx+20,cy+9);vc.lineTo(cx+34,cy+2);vc.lineTo(cx+24,cy-4);vc.lineTo(cx+31,cy-15);vc.lineTo(cx+16,cy-12);
  vc.closePath();vc.fill();vc.stroke();
  // 황금 뿔 & 용의 두상
  const hg=vc.createLinearGradient(cx-18,cy-28,cx+18,cy+14);
  hg.addColorStop(0,'#fef08a');hg.addColorStop(0.55,'#f59e0b');hg.addColorStop(1,'#b45309');
  vc.fillStyle=hg;vc.strokeStyle='#fef08a';vc.lineWidth=1.3;
  vc.beginPath();
  vc.moveTo(cx-11,cy-16);vc.lineTo(cx-22,cy-31);vc.lineTo(cx-6,cy-13);
  vc.lineTo(cx,cy-21);
  vc.lineTo(cx+6,cy-13);vc.lineTo(cx+22,cy-31);vc.lineTo(cx+11,cy-16);
  vc.quadraticCurveTo(cx+21,cy-6,cx+16,cy+8);
  vc.lineTo(cx+7,cy+13);vc.lineTo(cx,cy+9);vc.lineTo(cx-7,cy+13);vc.lineTo(cx-16,cy+8);
  vc.quadraticCurveTo(cx-21,cy-6,cx-11,cy-16);
  vc.closePath();vc.fill();vc.stroke();
  // 이글거리는 용안(눈) 및 입 코어
  vc.fillStyle='#fef08a';
  vc.beginPath();vc.ellipse(cx-6.5,cy-3,3,1.7,-0.25,0,Math.PI*2);vc.fill();
  vc.beginPath();vc.ellipse(cx+6.5,cy-3,3,1.7,0.25,0,Math.PI*2);vc.fill();
  vc.fillStyle='#ef4444';
  vc.beginPath();vc.arc(cx-6.5,cy-3,1.1,0,Math.PI*2);vc.arc(cx+6.5,cy-3,1.1,0,Math.PI*2);vc.fill();
  vc.fillStyle='#fef08a';
  vc.beginPath();vc.arc(cx,cy+7,3.4,0,Math.PI*2);vc.fill();
  vc.restore();
}
function drawVaultTrophySlot(vc,node,unlocked,f){
  const {x,y,tier}=node;
  const isDragon=(tier==='dragonGold');
  const rad=isDragon?16:12;
  vc.save();
  if(!unlocked){
    // 미획득: 어두운 실루엣 홈 + 점선 테두리
    vc.fillStyle='#1e293b';
    vc.beginPath();vc.arc(x,y,rad,0,Math.PI*2);vc.fill();
    vc.setLineDash([3,3]);
    vc.strokeStyle=isDragon?'rgba(251,191,36,0.45)':'#475569';
    vc.lineWidth=1.3;
    vc.beginPath();vc.arc(x,y,rad,0,Math.PI*2);vc.stroke();
    vc.setLineDash([]);
    vc.fillStyle='#0f172a';
    vc.beginPath();
    vc.moveTo(x-5,y-5);vc.lineTo(x+5,y-5);vc.lineTo(x+3,y+2);vc.lineTo(x-3,y+2);vc.closePath();vc.fill();
    vc.fillRect(x-3.5,y+3.5,7,2.5);
    vc.restore();
    return;
  }
  const pal={
    bronze:{top:'#fdba74',mid:'#c26d2d',bot:'#7c2d12',rim:'#fed7aa',bg:'rgba(194,109,45,0.2)'},
    silver:{top:'#f8fafc',mid:'#cbd5e1',bot:'#64748b',rim:'#ffffff',bg:'rgba(203,213,225,0.22)'},
    gold:{top:'#fef08a',mid:'#f59e0b',bot:'#b45309',rim:'#fef9c3',bg:'rgba(245,158,11,0.24)'},
    dragonGold:{top:'#fef08a',mid:'#f59e0b',bot:'#92400e',rim:'#fde047',bg:'rgba(245,158,11,0.34)'}
  }[tier];
  // 용 문양 황금 트로피 은은한 황금 펄스 테두리
  if(isDragon){
    const pAlpha=(0.45+0.35*Math.sin(f*0.12)).toFixed(2);
    vc.strokeStyle=`rgba(253,224,71,${pAlpha})`;
    vc.lineWidth=2;
    vc.beginPath();vc.arc(x,y,rad+3+Math.sin(f*0.12)*1.1,0,Math.PI*2);vc.stroke();
  }
  vc.fillStyle=pal.bg;vc.strokeStyle=pal.rim;vc.lineWidth=1.4;
  vc.beginPath();vc.arc(x,y,rad,0,Math.PI*2);vc.fill();vc.stroke();
  // 받침대
  vc.fillStyle=pal.bot;
  vc.fillRect(x-5.5,y+5.5,11,3.2);
  vc.fillStyle=pal.mid;
  vc.fillRect(x-2,y+2.5,4,3.5);
  // 트로피 컵
  const cg=vc.createLinearGradient(x-7,y-7,x+7,y+4);
  cg.addColorStop(0,pal.top);cg.addColorStop(0.55,pal.mid);cg.addColorStop(1,pal.bot);
  vc.fillStyle=cg;vc.strokeStyle=pal.rim;vc.lineWidth=1;
  vc.beginPath();
  vc.moveTo(x-(isDragon?7.5:6),y-(isDragon?6:5));
  vc.lineTo(x+(isDragon?7.5:6),y-(isDragon?6:5));
  vc.quadraticCurveTo(x+(isDragon?6:5),y+3,x,y+4);
  vc.quadraticCurveTo(x-(isDragon?6:5),y+3,x-(isDragon?7.5:6),y-(isDragon?6:5));
  vc.closePath();vc.fill();vc.stroke();
  // 손잡이
  vc.strokeStyle=pal.rim;vc.lineWidth=1.1;
  vc.beginPath();vc.arc(x-(isDragon?7.5:6),y-2,2.5,Math.PI*0.5,Math.PI*1.5);vc.stroke();
  vc.beginPath();vc.arc(x+(isDragon?7.5:6),y-2,2.5,-Math.PI*0.5,Math.PI*0.5);vc.stroke();
  // 금속 대각선 광택
  vc.strokeStyle='rgba(255,255,255,0.65)';vc.lineWidth=1.2;
  vc.beginPath();vc.moveTo(x-3,y-4);vc.lineTo(x-1.5,y+1);vc.stroke();
  // 용 문양 황금 트로피: 왕관 뿔 장식 + 붉은/금빛 용 문양 인장
  if(isDragon){
    vc.fillStyle='#fde047';vc.strokeStyle='#b45309';vc.lineWidth=0.8;
    vc.beginPath();
    vc.moveTo(x-6,y-6);vc.lineTo(x-9,y-12);vc.lineTo(x-3,y-8);
    vc.lineTo(x,y-13);vc.lineTo(x+3,y-8);vc.lineTo(x+9,y-12);vc.lineTo(x+6,y-6);
    vc.closePath();vc.fill();vc.stroke();
    vc.fillStyle='#dc2626';
    vc.beginPath();vc.arc(x,y-1.5,3.2,0,Math.PI*2);vc.fill();
    vc.fillStyle='#fef08a';
    vc.beginPath();vc.arc(x,y-1.5,1.4,0,Math.PI*2);vc.fill();
  }
  vc.restore();
}
function drawVaultTrophyTree(){
  const cvEl=document.getElementById('vaultTreeCv');
  if(!cvEl)return;
  const vc=cvEl.getContext('2d');
  if(!vc)return;
  const W=cvEl.width,H=cvEl.height;
  const tr=save.bossRushTrophies||{};
  const allDone=isAllVaultTrophiesComplete();
  const nodeMap={};
  VAULT_TROPHY_NODES.forEach(n=>{nodeMap[n.key]=n;});

  vc.clearRect(0,0,W,H);
  const bg=vc.createLinearGradient(0,0,0,H);
  bg.addColorStop(0,allDone?'#16100a':'#09101f');
  bg.addColorStop(1,'#050811');
  vc.fillStyle=bg;vc.fillRect(0,0,W,H);

  // 제단 은은한 격자/원형 문양
  vc.strokeStyle=allDone?'rgba(251,191,36,0.12)':'rgba(71,85,105,0.16)';
  vc.lineWidth=1;
  vc.beginPath();vc.arc(230,96,76,0,Math.PI*2);vc.stroke();

  // Y자 에너지 연결선
  VAULT_TROPHY_EDGES.forEach(([aKey,bKey],idx)=>{
    const a=nodeMap[aKey],b=nodeMap[bKey];
    const lit=allDone||(!!tr[aKey]&&!!tr[bKey]);
    vc.save();
    if(allDone){
      vc.strokeStyle='rgba(245,158,11,0.55)';vc.lineWidth=5;
      vc.beginPath();vc.moveTo(a.x,a.y);vc.lineTo(b.x,b.y);vc.stroke();
      vc.strokeStyle='#fef08a';vc.lineWidth=2;
      vc.beginPath();vc.moveTo(a.x,a.y);vc.lineTo(b.x,b.y);vc.stroke();
      const prog=((vaultFrm*0.03+idx*0.23)%1);
      vc.fillStyle='#fef08a';
      vc.beginPath();vc.arc(a.x+(b.x-a.x)*prog,a.y+(b.y-a.y)*prog,2.2,0,Math.PI*2);vc.fill();
    }else if(lit){
      vc.strokeStyle=b.tier==='silver'?'#cbd5e1':(b.tier==='bronze'?'#d97706':'#fbbf24');
      vc.lineWidth=2.6;
      vc.beginPath();vc.moveTo(a.x,a.y);vc.lineTo(b.x,b.y);vc.stroke();
    }else{
      vc.strokeStyle='#1e293b';vc.lineWidth=2.2;
      vc.beginPath();vc.moveTo(a.x,a.y);vc.lineTo(b.x,b.y);vc.stroke();
    }
    vc.restore();
  });

  // 중앙 상단 용 형상 (미완성: 석상 실루엣 / 10개 완성: 불 뿜는 황금 용)
  drawVaultDragon(vc,230,44,allDone,vaultFrm);

  // 10개 트로피 슬롯
  VAULT_TROPHY_NODES.forEach(n=>drawVaultTrophySlot(vc,n,!!tr[n.key],vaultFrm));

  // 좌/우 루트 라벨
  vc.save();
  vc.font='bold 10px sans-serif';vc.textAlign='center';
  vc.fillStyle=allDone?'#fde047':'#94a3b8';
  vc.fillText(T('vault.trophy.dreamBranch'),96,108);
  vc.fillText(T('vault.trophy.legendBranch'),364,108);

  // 하단 등급 범례 & 수집 카운트
  const cnt=getBossRushTrophyCount();
  const cntTxt=T('vault.trophy.count',{n:cnt});
  vc.font='bold 11px sans-serif';
  const pw=Math.max(92,vc.measureText(cntTxt).width+18);
  vc.fillStyle=allDone?'rgba(245,158,11,0.22)':'rgba(15,23,42,0.9)';
  vc.strokeStyle=allDone?'#fde047':'#475569';
  vc.lineWidth=1.2;
  vc.beginPath();vc.roundRect(230-pw/2,208,pw,20,6);vc.fill();vc.stroke();
  vc.fillStyle=allDone?'#fef08a':'#e2e8f0';
  vc.fillText(cntTxt,230,222);

  vc.font='9.5px sans-serif';
  vc.textAlign='left';
  vc.fillStyle='#d97706';vc.beginPath();vc.arc(16,218,3,0,Math.PI*2);vc.fill();
  vc.fillStyle='#94a3b8';vc.fillText(T('vault.trophy.bronze'),23,221);
  const bw=vc.measureText(T('vault.trophy.bronze')).width;
  vc.fillStyle='#cbd5e1';vc.beginPath();vc.arc(34+bw,218,3,0,Math.PI*2);vc.fill();
  vc.fillStyle='#94a3b8';vc.fillText(T('vault.trophy.silver'),41+bw,221);

  vc.textAlign='right';
  const dgTxt=T('vault.trophy.dragonGold');
  const gTxt=T('vault.trophy.gold');
  vc.fillStyle='#94a3b8';vc.fillText(dgTxt,446,221);
  const dgw=vc.measureText(dgTxt).width;
  vc.fillStyle='#dc2626';vc.beginPath();vc.arc(439-dgw,218,3.2,0,Math.PI*2);vc.fill();
  vc.strokeStyle='#fde047';vc.lineWidth=1;vc.stroke();
  vc.fillStyle='#94a3b8';vc.fillText(gTxt,426-dgw,221);
  const gw=vc.measureText(gTxt).width;
  vc.fillStyle='#fbbf24';vc.beginPath();vc.arc(419-dgw-gw,218,3,0,Math.PI*2);vc.fill();
  vc.restore();
}
function renderVaultModal(){
  const medalsEl=document.getElementById('vaultMedalsGrid');
  const marksEl=document.getElementById('vaultMarksGrid');
  const modesEl=document.getElementById('vaultModesGrid');
  if(!medalsEl||!marksEl||!modesEl)return;
  medalsEl.innerHTML='';
  ACHIEVEMENTS.forEach(a=>{
    const unlocked=save.achievements.includes(a.id);
    const equipped=(save.equippedTitle===a.id);
    const card=document.createElement('div');
    card.className='vault-card '+(unlocked?(equipped?'equipped':'unlocked'):'locked');
    const titleTxt=unlocked?T('ach.'+a.id+'.name'):(a.hidden?T('vault.hiddenTitle'):('🔒 '+T('ach.'+a.id+'.name')));
    const descTxt=(unlocked||!a.hidden)?T('ach.'+a.id+'.desc'):T('vault.hiddenHint');
    card.innerHTML='<div class="v-top"><div class="v-title"></div></div><div class="v-desc"></div><div class="v-foot"><span class="v-tag"></span></div>';
    card.querySelector('.v-title').textContent=titleTxt;
    card.querySelector('.v-desc').textContent=descTxt;
    card.querySelector('.v-tag').textContent=a.tag;
    if(unlocked){
      const btn=document.createElement('button');
      btn.className='v-eq-btn'+(equipped?' on':'');
      btn.textContent=T(equipped?'vault.btn.equipped':'vault.btn.equip');
      btn.onclick=()=>toggleEquipTitle(a.id);
      card.querySelector('.v-foot').appendChild(btn);
    }
    medalsEl.appendChild(card);
  });
  const soonAch=document.createElement('div');
  soonAch.className='vault-card soon';
  soonAch.innerHTML='<div class="v-top"><div class="v-title"></div></div><div class="v-desc"></div>';
  soonAch.querySelector('.v-title').textContent=T('vault.comingSoonSlot');
  soonAch.querySelector('.v-desc').textContent=T('vault.comingSoonDesc');
  medalsEl.appendChild(soonAch);

  marksEl.innerHTML='';
  OVERHEAD_MARKS.forEach(m=>{
    const unlocked=save.achievements.includes(m.achId);
    const equipped=(save.equippedMark===m.id);
    const card=document.createElement('div');
    card.className='vault-card '+(unlocked?(equipped?'equipped':'unlocked'):'locked');
    card.innerHTML='<div class="v-top"><div class="v-title"></div></div><div class="v-desc"></div><div class="v-foot"><span class="v-tag"></span></div>';
    card.querySelector('.v-title').textContent=(unlocked?'':'🔒 ')+T('mark.'+m.id+'.name');
    card.querySelector('.v-desc').textContent=T('mark.'+m.id+'.req');
    card.querySelector('.v-tag').textContent=m.sym;
    if(unlocked){
      const btn=document.createElement('button');
      btn.className='v-eq-btn'+(equipped?' on':'');
      btn.textContent=T(equipped?'vault.btn.equipped':'vault.btn.equip');
      btn.onclick=()=>toggleEquipMark(m.id);
      card.querySelector('.v-foot').appendChild(btn);
    }
    marksEl.appendChild(card);
  });

  modesEl.innerHTML='';
  const brCard=document.createElement('div');
  const brUnsealed=!!save.bossRushUnlocked;
  brCard.className='mode-card '+(brUnsealed?'unsealed':'sealed');
  brCard.onclick=onBossRushCardClick;
  const brInner=document.createElement('div');
  if(!brUnsealed)brInner.className='mode-blur';
  brInner.innerHTML='<div class="v-title"></div><div class="v-desc" style="margin:4px 0"></div><div class="v-foot"><span class="v-tag"></span></div>';
  brInner.querySelector('.v-title').textContent=T('vault.bossRush.title');
  brInner.querySelector('.v-desc').textContent=T('vault.bossRush.desc');
  brInner.querySelector('.v-tag').textContent=T(brUnsealed?'vault.bossRush.unsealedTag':'vault.bossRush.sealedTag');
  brCard.appendChild(brInner);
  if(!brUnsealed){
    const ov=document.createElement('div');
    ov.className='mode-lock-ov';
    ov.innerHTML='<div class="mode-lock-ico">🔒</div><div class="mode-lock-txt"></div>';
    ov.querySelector('.mode-lock-txt').textContent=T('vault.bossRush.sealedTag');
    brCard.appendChild(ov);
  }
  modesEl.appendChild(brCard);

  const soonMode=document.createElement('div');
  soonMode.className='mode-card soon';
  soonMode.innerHTML='<div class="v-title"></div><div class="v-desc"></div><div class="v-foot"><span class="v-tag">🔒 COMING SOON</span></div>';
  soonMode.querySelector('.v-title').textContent=T('vault.mode.challengeFuture');
  soonMode.querySelector('.v-desc').textContent=T('vault.mode.challengeDesc');
  modesEl.appendChild(soonMode);

  const projBtn=document.getElementById('vaultProjectorBtn');
  const projTitle=document.getElementById('vaultProjTitle');
  const projSub=document.getElementById('vaultProjSub');
  if(projTitle)projTitle.textContent=T('vault.projector.title');
  if(projSub)projSub.textContent=T('vault.projector.sub');
  if(projBtn)projBtn.classList.toggle('ready',isAllVaultTrophiesComplete());
  drawVaultTrophyTree();
}
function syncVaultUI(){
  const btn=document.getElementById('titleVaultBtn');
  if(btn){
    btn.classList.toggle('locked',!save.vaultOpen);
    btn.textContent=T(save.vaultOpen?'vault.btn.open':'vault.btn.locked');
  }
  if(oVault&&!oVault.classList.contains('hide'))renderVaultModal();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){for(let w in k)k[w]=0;Sound.pauseBgm();}
  else if(!paused)Sound.resumeBgm();
});
function addFx(x,y,txt,col,spark=0){fxList.push({x,y,txt,col,spark,tm:spark?24:36});}
function spawnDust(x,y,dir,cnt=3){for(let i=0;i<cnt;i++)dustList.push({x:x+(Math.random()-0.5)*14,y:y-2-Math.random()*8,vx:dir*(1.2+Math.random()*2.2),vy:-0.4-Math.random()*1.2,r:3+Math.random()*4,tm:16});}
function playWarnSignal(){if(warnSfxCd<=0){Sound.sfxWarn();warnSfxCd=5;}}
function resetCamSlow(){
  slowTm=0;slowRate=1;slowAcc=0;
  camZoom=1;camZoomTarget=1;camFocusX=400;camFocusY=260;camZoomStep=0.005;
  ultFlashTm=0;ultSpeedTm=0;
}
function triggerSlow(frames,rate){
  if(slowTm<=0){slowTm=frames;slowRate=rate;slowAcc=0;}
  else{slowTm=Math.max(slowTm,frames);slowRate=Math.min(slowRate,rate);}
}
function triggerCamZoom(zoom,fx=400,fy=260,retFrames=14){
  const z=Math.max(1,Math.min(1.08,zoom));
  if(z>=camZoom){
    camZoom=z;camZoomTarget=1;
    camFocusX=Math.max(0,Math.min(800,fx));
    camFocusY=Math.max(0,Math.min(450,fy));
    camZoomStep=(z-1)/Math.max(1,retFrames);
  }
}
function getClampedCamOffset(z,fx,fy){
  const minTx=800*(1-z),minTy=450*(1-z);
  return {tx:Math.max(minTx,Math.min(0,fx*(1-z))),ty:Math.max(minTy,Math.min(0,fy*(1-z)))};
}
function spawnHitSpark(x,y,size='small',col='#fde047'){
  const c0=size==='parry'?'#38bdf8':(size==='counter'?'#fbbf24':col);
  const tm=(size==='ult'||size==='counter')?16:(size==='parry'?15:(size==='heavy'?14:10));
  sparkList.push({x,y,size,col:c0,tm,maxTm:tm,seed:Math.random()*6.28});
}
function triggerKnockdown(ent,dir,kind,isPlayer=false){
  ent.kdState='air';ent.kdKind=kind;ent.kdBounced=0;ent.kdTm=0;
  ent.at=isPlayer?null:0;ent.tm=0;ent.hurtTm=0;
  if(!isPlayer){ent.gd=0;ent.stun=0;ent.guardHits=0;ent.guardDecayTm=0;ent.turnDelay=0;ent.comboLeft=0;ent.crossupComboPending=false;ent.chargeActive=false;clearBossSignature(ent);}
  const d=dir||1;
  ent.kdRot=-0.55;ent.kdVrot=0;
  if(kind==='somersault'){ent.vy=-10.8;ent.vx=d*5.8;}
  else if(kind==='dragon'){ent.vy=-4.2;ent.vx=d*15.5;}
  else if(kind==='heavy'){ent.vy=-7.8;ent.vx=d*9.5;}
  else{ent.vy=-9.2;ent.vx=d*9.0;}
  if(isPlayer){p.g=0;p.parryTm=0;p.dashTm=0;p.ultTm=0;p.flyLandLag=0;p.flyUsed=false;p.isCounterAnim=false;}
}
function updateKnockdown(ent,isPlayer=false){
  const floorY=380-ent.h,maxX=isPlayer?754:760;
  if(ent.kdState==='air'){
    ent.y+=ent.vy;ent.vy+=0.68;ent.x=Math.max(10,Math.min(maxX,ent.x+ent.vx));ent.vx*=0.96;
    ent.kdRot+=(-Math.PI*0.48-ent.kdRot)*0.32;
    if(ent.y>=floorY){
      ent.y=floorY;ent.vy=0;ent.vx*=0.62;ent.kdRot=-Math.PI*0.48;ent.kdState='ground';ent.kdTm=20;
      spawnDust(ent.x+ent.w/2,380,-Math.sign(ent.vx||1),5);
      shk=Math.max(shk,ent.kdKind==='dragon'?6:4);
    }
  }else if(ent.kdState==='ground'){
    if(Math.abs(ent.vx)>0.1){ent.x=Math.max(10,Math.min(maxX,ent.x+ent.vx));ent.vx*=0.78;}else ent.vx=0;
    if(ent.dying>0)return;
    if(--ent.kdTm<=0){
      ent.kdState='rise';ent.kdTm=12;
      if(isPlayer){p.g=1;p.iv=Math.max(p.iv,24);}else ent.hitCd=16;
    }
  }else if(ent.kdState==='rise'){
    if(--ent.kdTm<=0){ent.kdState=null;ent.kdRot=0;if(isPlayer)p.g=1;}
  }
}
function startStageTransition(onMid){
  if(transFade)return;
  resetCamSlow();
  transFade={phase:'out',alpha:0,onMid};
}
function changeDiff(dir){if(st!=='TITLE')return;diffIdx=(diffIdx+dir+3)%3;coins=DIFFS[diffIdx].coin;shk=7;Sound.sfxDoorSwitch();hud();}

const tut={
  active:false,mode:'story',practiceType:'rhythm',step:0,enterLock:0,doorBreakTm:0,doorBroken:false,
  skipDashTm:0,skipStartX:0,
  hitP:false,hitK:false,hitLow:false,
  parryCnt:0,counterDone:false,backHitCnt:0,flyDone:false,ultDone:false,
  stepClearTm:0,stepAtkTm:0,hurtCnt:0,guardHitCnt:0,
  masterHint:'',masterHintTm:0,callout:null,shards:[]
};
function isIosSafariNonStandalone(){
  return /iPhone|iPad|iPod/i.test(navigator.userAgent||'')&&!window.navigator.standalone;
}
function syncDojoOverlays(){
  const skipBtn=document.getElementById('tutSkipBtn');
  const pracBar=document.getElementById('pracBar');
  const titlePracBtn=document.getElementById('titlePracBtn');
  const titleLangBtn=document.getElementById('titleLangBtn');
  const titleVaultBtn=document.getElementById('titleVaultBtn');
  const showSkip=(st==='P'&&tut.active&&tut.mode==='story'&&!tut.doorBroken&&tut.skipDashTm<=0);
  const showPrac=(st==='P'&&tut.active&&tut.mode==='practice');
  if(skipBtn)skipBtn.classList.toggle('hide',!showSkip);
  if(pracBar){
    pracBar.classList.toggle('hide',!showPrac);
    if(showPrac){
      pracBar.querySelectorAll('[data-ptype]').forEach(b=>b.classList.toggle('on',b.dataset.ptype===tut.practiceType));
    }
  }
  if(titlePracBtn)titlePracBtn.classList.toggle('hide',st!=='TITLE');
  if(titleLangBtn)titleLangBtn.classList.toggle('hide',st!=='TITLE');
  if(titleVaultBtn)titleVaultBtn.classList.toggle('hide',st!=='TITLE');
  syncVaultUI();
}
function resetTutState(){
  tut.active=false;tut.mode='story';tut.step=0;tut.enterLock=0;tut.doorBreakTm=0;tut.doorBroken=false;
  tut.skipDashTm=0;tut.skipStartX=0;
  tut.hitP=false;tut.hitK=false;tut.hitLow=false;
  tut.parryCnt=0;tut.counterDone=false;tut.backHitCnt=0;tut.flyDone=false;tut.ultDone=false;
  tut.stepClearTm=0;tut.stepAtkTm=0;tut.hurtCnt=0;tut.guardHitCnt=0;
  tut.masterHint='';tut.masterHintTm=0;tut.callout=null;tut.shards=[];
}
function setTutCallout(target,txt,col='#fde047',tm=44){
  if(!tut.active||tut.mode!=='story')return;
  tut.callout={target,txt,col,tm,maxTm:tm};
}
function setTutMasterHint(txt,tone='warn'){
  if(!tut.active||tut.mode!=='story')return;
  tut.masterHint=txt;tut.masterHintTm=90;tut.masterHintTone=tone;
}
function makeTutDummy(mType,x,opts={}){
  const ms=MINION_TYPES[mType]||MINION_TYPES.standard;
  const isElite=!!opts.elite,scE=isElite?1.07:1.0;
  const mw=Math.round(ms.w*scE),mh=Math.round(ms.h*scE);
  const hp=opts.hp||180;
  return {
    x:Math.max(24,Math.min(610,x)),y:380-mh,w:mw,h:mh,hp,m:hp,f:opts.f||-1,
    at:0,atMax:26,cd:0,vx:0,vy:0,mv:0,stun:0,hitCd:0,gd:opts.guardOnly?30:0,
    comboCnt:0,parryCd:0,mType,isElite,
    weaponKind:mType==='weapon'?'bokken':null,
    guardHits:0,guardDecayTm:0,turnDelay:0,
    armorBroken:0,armorFlash:0,armorTxtCd:0,
    stepTm:0,stepDir:1,stepCd:0,stepKind:null,retreatTm:0,
    comboLeft:0,crossupComboPending:false,chargeActive:false,chargeCd:0,
    atkStyle:mType==='weapon'?'weapon':(mType==='heavy'?'heavy':'punch'),warned:false,
    hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,
    dying:0,scored:false,
    tutDummy:true,tutPassive:!!opts.passive,tutRhythm:!!opts.rhythm,
    tutPress:!!opts.press,tutGuardOnly:!!opts.guardOnly,
    tutWaitTm:opts.waitTm||0
  };
}
function spawnPracticeDummy(type){
  const t=type||'rhythm';
  tut.practiceType=t;
  ens=[];
  if(t==='passive'){
    ens.push(makeTutDummy('standard',470,{passive:true,hp:200}));
  }else if(t==='rhythm'){
    ens.push(makeTutDummy('standard',470,{rhythm:true,hp:200,waitTm:45}));
  }else if(t==='weapon'){
    ens.push(makeTutDummy('weapon',460,{hp:200}));
  }else if(t==='heavy'){
    ens.push(makeTutDummy('heavy',480,{elite:true,hp:260}));
  }else if(t==='speed'){
    ens.push(makeTutDummy('speed',470,{hp:180}));
  }else{
    ens.push(makeTutDummy('standard',470,{rhythm:true,hp:200,waitTm:45}));
  }
  syncDojoOverlays();
}
function setPracticeDummy(type){
  if(!tut.active||tut.mode!=='practice')return;
  spawnPracticeDummy(type);
  hud();
}
function fillPracticeKi(){
  if(!tut.active||tut.mode!=='practice')return;
  p.ki=100;
  Sound.sfxHeal();
  addFx(p.x+p.w/2,p.y-14,'KI 100%!','#fbbf24',0);
  hud();
}
function startPracticeDojo(){
  toggleCtrl(false);toggleHelp(false);
  cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;
  tut.active=true;tut.mode='practice';tut.step=0;tut.enterLock=0;
  spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;warnSfxCd=0;
  ens=[];bs=null;door=0;branchMode=0;bgX=0;actBanner=0;bossBanner=null;epIntro=null;epCutin=null;
  branchBannerAlpha=0;branchBannerFade=0;healItem=null;fxList=[];
  dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];tm=0;
  hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;
  resetCamSlow();parryRing=null;transFade=null;
  Object.assign(p,{x:160,y:305,vy:0,vx:0,f:1,mv:0,hp:100,ki:100,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyDir:0,flyCd:0,flyLandLag:0,flyUsed:false,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  o2.classList.add('hide');oEnd.classList.add('hide');
  st='P';
  fl.innerText=T('dojo.title.practice');
  spawnPracticeDummy(tut.practiceType||'rhythm');
  Sound.playBgm('stage1');
  hud();
}
function spawnTutStepDummies(step){
  ens=[];tut.stepAtkTm=0;tut.hurtCnt=0;tut.guardHitCnt=0;tut.masterHint='';tut.masterHintTm=0;tut.callout=null;
  if(step===1){
    ens.push(makeTutDummy('standard',470,{passive:true,hp:180}));
  }else if(step===2){
    ens.push(makeTutDummy('standard',470,{rhythm:true,hp:180,waitTm:45}));
  }else if(step===3){
    ens.push(makeTutDummy('weapon',460,{hp:180}));
  }else if(step===4){
    p.x=Math.max(220,Math.min(480,p.x));
    ens.push(makeTutDummy('standard',Math.max(80,p.x-150),{press:true,hp:160,f:1,waitTm:30}));
    ens.push(makeTutDummy('standard',Math.min(590,p.x+150),{press:true,hp:160,f:-1,waitTm:48}));
  }else if(step===5){
    p.ki=100;
    ens.push(makeTutDummy('weapon',420,{hp:180}));
    ens.push(makeTutDummy('heavy',525,{passive:true,hp:220}));
  }
}
function startTutorialDojo(){
  cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;runContinuesUsed=0;
  tut.active=true;tut.step=1;tut.enterLock=20;
  sc=0;fi=0;spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;warnSfxCd=0;
  ens=[];bs=null;door=0;branchMode=0;bgX=0;actBanner=0;bossBanner=null;epIntro=null;epCutin=null;
  branchBannerAlpha=0;branchBannerFade=0;healItem=null;fxList=[];
  dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];tm=0;
  hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;
  resetCamSlow();parryRing=null;transFade=null;
  Object.assign(p,{x:130,y:305,vy:0,vx:0,f:1,mv:0,hp:100,ki:0,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyDir:0,flyCd:0,flyLandLag:0,flyUsed:false,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  coins=DIFFS[diffIdx].coin;
  pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  o2.classList.add('hide');oEnd.classList.add('hide');
  st='P';
  fl.innerText=T('dojo.title.tutorial');
  spawnTutStepDummies(1);
  Sound.playBgm('stage1');
  hud();
}
function completeDoorBreakImpact(){
  tut.doorBroken=true;tut.doorBreakTm=30;tut.skipDashTm=0;
  hitStop=Math.max(hitStop,6);shk=Math.max(shk,16);flashTm=12;
  const cols=['#5c2d16','#78350f','#92400e','#b45309','#451a03'];
  for(let i=0;i<14;i++){
    tut.shards.push({
      x:722+Math.random()*30,y:236+Math.random()*132,
      vx:6.0+Math.random()*9.5,vy:-8.0+Math.random()*9.0,
      w:12+Math.random()*14,h:5+Math.random()*4,
      rot:Math.random()*6.28,vrot:(Math.random()-0.5)*0.48,
      col:cols[i%cols.length],tm:34
    });
  }
  spawnHitSpark(732,305,'ult','#fde047');
  Sound.sfxBreak();Sound.sfxKick();
  hud();
}
function triggerDoorBreak(isEnterSkip){
  if(!tut.active||tut.mode!=='story'||tut.doorBroken||tut.skipDashTm>0)return;
  if(isEnterSkip){
    tut.skipDashTm=11;tut.skipStartX=p.x;
    p.f=1;p.y=294;p.g=0;p.vy=0;p.vx=0;p.mv=0;
    p.kdState=null;p.hurtTm=0;p.parryTm=0;p.slipMode=false;p.dashTm=0;p.ultTm=0;
    p.at='ult';p.tm=24;p.isCounterAnim=false;
    ultSpeedTm=14;ultFlashTm=8;ultFlashX=p.x+p.w/2;ultFlashY=p.y+p.h/2;
    p.speech='HWAAAA!';p.speechTm=28;
    Sound.sfxDragonKick();
    hud();
    return;
  }
  completeDoorBreakImpact();
}
function onTutHitLanded(atkType,isCounter,wasBack){
  if(!tut.active||tut.mode!=='story'||tut.doorBroken||tut.skipDashTm>0||tut.stepClearTm>0)return;
  if(tut.step===1){
    if(atkType==='p')tut.hitP=true;
    else if(atkType==='k')tut.hitK=true;
    else if(atkType==='low')tut.hitLow=true;
  }else if(tut.step===2){
    if(isCounter)tut.counterDone=true;
  }else if(tut.step===3){
    if(wasBack)tut.backHitCnt++;
  }else if(tut.step===4){
    if(atkType==='fly')tut.flyDone=true;
  }else if(tut.step===5){
    if(atkType==='ult')tut.ultDone=true;
  }
}
function updateTutorialDojo(enemyStep){
  for(let i=tut.shards.length-1;i>=0;i--){
    const s=tut.shards[i];
    s.x+=s.vx;s.y+=s.vy;s.vy+=0.45;s.rot+=s.vrot;
    if(--s.tm<=0)tut.shards.splice(i,1);
  }
  if(tut.enterLock>0)tut.enterLock--;
  if(tut.masterHintTm>0)tut.masterHintTm--;
  if(tut.callout&&--tut.callout.tm<=0)tut.callout=null;
  if(tut.mode==='practice')return;
  if(tut.skipDashTm>0){
    const prog=1-(tut.skipDashTm-1)/11;
    p.x=tut.skipStartX+(656-tut.skipStartX)*Math.min(1,prog);
    p.y=294+Math.sin(prog*Math.PI)*(-10);
    p.f=1;p.at='ult';p.tm=Math.max(p.tm,12);
    if(tut.skipDashTm%2===1){
      ultGhosts.push({x:p.x,y:p.y,f:1,tm:14,maxTm:14});
      if(ultGhosts.length>5)ultGhosts.shift();
    }
    if(--tut.skipDashTm<=0){
      p.x=656;p.y=305;p.g=1;
      completeDoorBreakImpact();
    }
    return;
  }
  if(tut.doorBroken){
    if(--tut.doorBreakTm<=0){playCutscene('act1_intro',()=>reset());}
    return;
  }
  if(tut.step===5&&p.ki<100&&p.ultTm<=0){p.ki=100;hud();}
  if(tut.stepClearTm>0){
    if(--tut.stepClearTm<=0){
      tut.step++;
      spawnTutStepDummies(tut.step);
      hud();
    }
    return;
  }
  let cleared=false;
  if(tut.step===1&&tut.hitP&&tut.hitK&&tut.hitLow)cleared=true;
  else if(tut.step===2&&tut.parryCnt>=2&&tut.counterDone)cleared=true;
  else if(tut.step===3&&tut.backHitCnt>=2)cleared=true;
  else if(tut.step===4&&tut.flyDone)cleared=true;
  else if(tut.step===5&&tut.ultDone)cleared=true;
  if(cleared){
    tut.stepClearTm=28;
    Sound.sfxHeal();
    addFx(400,175,'CLEAR!','#4ade80',1);
    hud();
  }
}

function goTitle(){
  cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;runContinuesUsed=0;
  st='TITLE';spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;warnSfxCd=0;ens=[];bs=null;introDoorTm=0;flashTm=0;hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];
  bossBanner=null;epIntro=null;branchBannerAlpha=0;branchBannerFade=0;epCutin=null;transFade=null;
  Object.assign(p,{y:305,vy:0,vx:0,g:1,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,ultImpactDone:false,flyCd:0,flyLandLag:0,flyUsed:false,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  coins=DIFFS[diffIdx].coin;
  pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  Sound.stopBgm();
  o2.classList.add('hide');oEnd.classList.add('hide');
  fl.innerText='THE WAY OF THE FIST';
  document.getElementById('dt').innerText=T('hud.dt.title');
  hud();
}
function reset(){cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;runContinuesUsed=0;sc=0;fi=0;p.ki=0;spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;warnSfxCd=0;hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];bossBanner=null;epIntro=null;branchBannerAlpha=0;branchBannerFade=0;epCutin=null;transFade=null;Object.assign(p,{parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,ultImpactDone:false,flyCd:0,flyLandLag:0,flyUsed:false,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});coins=DIFFS[diffIdx].coin;pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};o2.classList.add('hide');oEnd.classList.add('hide');setF(false);st='P';}

function useContinue(){
  if(bossRush.active){
    if(bossRush.coins<=0||st!=='O')return;
    resetTutState();
    bossRush.coins=0;coins=0;bossRush.usedCoin=true;
    runContinuesUsed++;
    sc=0;warnSfxCd=0;Object.assign(p,{y:305,vy:0,vx:0,g:1,hp:100,iv:75,at:null,tm:0,ultTm:0,ultImpactDone:false,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,flyCd:0,flyLandLag:0,flyUsed:false,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
    hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];
    pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};
    if(bs&&!bs.dying){bs.x=Math.max(40,Math.min(720,bs.x+(bs.x>p.x?110:-110)));bs.at=0;bs.comboLeft=0;bs.atkKind='normal';bs.backstepPending=false;bs.counterPending=false;bs.stepTm=0;bs.guardHits=0;bs.hitStreak=0;bs.phase2Tm=0;clearBossSignature(bs);}
    o2.classList.add('hide');st='P';flashTm=14;shk=8;
    Sound.sfxContinue();Sound.playBgm(getBossBgm(fls[fi].act));
    addFx(p.x+18,p.y-15,'CONTINUE!','#38bdf8',1);hud();
    return;
  }
  if(coins<=0||st!=='O')return;
  resetTutState();
  runContinuesUsed++;
  coins--;sc=0;warnSfxCd=0;Object.assign(p,{y:305,vy:0,vx:0,g:1,hp:100,iv:75,at:null,tm:0,ultTm:0,ultImpactDone:false,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,flyCd:0,flyLandLag:0,flyUsed:false,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];
  pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};
  ens.forEach(e=>{e.x=Math.max(20,Math.min(750,e.x+(e.x>p.x?95:-95)));e.at=0;e.stepTm=0;e.guardHits=0;e.guardDecayTm=0;e.turnDelay=0;e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;});
  if(bs&&!bs.dying){bs.x=Math.max(40,Math.min(720,bs.x+(bs.x>p.x?110:-110)));bs.at=0;bs.comboLeft=0;bs.atkKind='normal';bs.backstepPending=false;bs.counterPending=false;bs.stepTm=0;bs.guardHits=0;bs.hitStreak=0;bs.phase2Tm=0;clearBossSignature(bs);}
  o2.classList.add('hide');st='P';flashTm=14;shk=8;
  Sound.sfxContinue();Sound.playBgm((bs&&!bs.dying)?getBossBgm(fls[fi].act):getStageBgm(fls[fi].act));
  addFx(p.x+18,p.y-15,'CONTINUE!','#38bdf8',1);hud();
}

function getStageBgm(act){
  if(act===5)return 'epilogue_dream';
  if(act===6)return 'epilogue_legend';
  return 'stage'+Math.max(1,Math.min(4,act));
}
function getBossBgm(act){
  if(act===5)return 'epilogue_dream';
  if(act===6)return 'epilogue_legend';
  return 'boss';
}

function setF(keepHp=false){
  const act=fls[fi].act;
  spawnQueue=buildStageWaveQueue(fi,diffIdx,false);
  spawnLeft=spawnQueue.length;
  eliteLeft=spawnQueue.filter(u=>u.isElite).length;
  wavePause=0;
  ens=[];bs=null;door=0;branchMode=0;bgX=0;actBanner=105;bossBanner=null;epIntro=null;epCutin=null;branchBannerAlpha=0;healItem=null;fxList=[];dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];tm=24;warnSfxCd=0;hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;
  const nextHp=keepHp?Math.max(10,Math.min(100,p.hp)):100;
  Object.assign(p,{x:80,y:305,vy:0,vx:0,hp:nextHp,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyDir:0,flyCd:0,flyLandLag:0,flyUsed:false,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  pHud={hpTrail:nextHp,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  fl.innerText=getStageName(fi);devJump.value=String(fi);
  if(act>=5)Sound.playBgm(getBossBgm(act));
  else if(spawnLeft>0)Sound.playBgm(getStageBgm(act));
  else Sound.stopBgm();
  hud();
}

function getCurrentGateLabel(){
  if(bossRush.active)return T('rush.gate.next');
  if(noviceEscStage===1)return T('esc.gate.room1');
  if(noviceEscStage===2)return T('esc.gate.room2');
  if(noviceEscStage===3)return T('esc.gate.room3');
  if(fls[fi]&&fls[fi].gateType==='branch'&&diffIdx===0)return T('esc.gate.entry');
  return getStageGate(fi);
}
function getBossRushFlText(){
  return T('rush.fl',{r:bossRush.round,name:getStageName(fi)});
}
function spawnStageBoss(){
  const curAct=fls[fi].act,df=DIFFS[diffIdx],effFi=getEffFi();
  const stg=fls[fi],bw=stg.type==='kareem'?52:(stg.type==='bolo'||stg.type==='antonio'?48:44),bh=stg.type==='kareem'?108:92;
  const prof=getBossProfile(fi,stg.type),tier=BOSS_TIER_STATS[prof.tier]||BOSS_TIER_STATS.normal;
  const bHp=Math.round((135+effFi*16)*df.hpMul*tier.hpMul);
  const spec=BOSS_PORTRAITS[stg.type]||BOSS_PORTRAITS.foreman;
  const bTitle=getBossTitle(stg.type)||spec.title;
  const tagKey=curAct>=5?(curAct===5?'boss.banner.dream':'boss.banner.legend'):null;
  bs={x:670,y:380-bh,w:bw,h:bh,hp:bHp,m:bHp,f:-1,at:0,atMax:df.bossWindup+6,cd:0,vx:0,vy:0,stun:0,hitCd:0,gd:0,comboCnt:0,parryCd:0,sigCd:0,sigRecoverTm:0,sigRecoverBoost:false,counterStanceTm:0,phantomTm:0,phantomDir:1,unblockWarned:false,type:stg.type,speechKey:'stg.'+fi+'.intro',speech:getBossLine(fi,'intro'),speechTm:150,dying:0,atkKind:'normal',comboLeft:0,backstepPending:false,counterPending:false,profile:prof,tier,phase2:false,phase2Tm:0,hitStreak:0,streakDecayTm:0,guardHits:0,armorBroken:0,armorFlash:0,armorTxtCd:0,stepTm:0,stepDir:1,stepCd:0,stepKind:null,warned:false,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0};
  bossBanner={tagKey,tag:tagKey?T(tagKey):'BOSS APPEARS',type:stg.type,name:spec.name,sub:bTitle,col:stg.c,tm:90,maxTm:90};
  Sound.playBgm(getBossBgm(curAct));
}
function enterBossRushRound(roundNo,keepHpKi=true){
  bossRush.round=roundNo;
  fi=bossRush.queue[roundNo-1];
  st='P';
  spawnQueue=[];spawnLeft=0;eliteLeft=0;wavePause=0;
  ens=[];bs=null;door=0;branchMode=0;bgX=0;actBanner=95;bossBanner=null;epIntro=null;epCutin=null;
  branchBannerAlpha=0;branchBannerFade=0;healItem=null;fxList=[];
  dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];tm=24;warnSfxCd=0;
  hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;
  resetCamSlow();parryRing=null;
  const keepHp=keepHpKi?Math.max(10,Math.min(100,p.hp)):100;
  Object.assign(p,{x:80,y:305,vy:0,vx:0,hp:keepHp,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyDir:0,flyCd:0,flyLandLag:0,flyUsed:false,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  pHud={hpTrail:keepHp,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  devJump.value=String(fi);
  fl.innerText=getBossRushFlText();
  spawnStageBoss();
  hud();
}
function startBossRush(){
  cutscene=null;resetTutState();noviceEscStage=0;heliTakeoffTm=0;
  oHelp?.classList.add('hide');oCtrl?.classList.add('hide');oVault?.classList.add('hide');paused=0;
  o2.classList.add('hide');oEnd.classList.add('hide');
  transFade=null;resetCamSlow();
  diffIdx=2;runContinuesUsed=0;sc=0;p.ki=0;p.hp=100;
  const r1=[0,1,2][Math.floor(Math.random()*3)];
  const r2=[3,4,5][Math.floor(Math.random()*3)];
  const r3=[6,7,8][Math.floor(Math.random()*3)];
  bossRush.active=true;bossRush.round=1;bossRush.queue=[r1,r2,r3,11];bossRush.route=null;bossRush.coins=1;bossRush.usedCoin=false;
  coins=1;
  enterBossRushRound(1,false);
}
function getCurrentGateType(){
  if(noviceEscStage>0||(fls[fi]&&fls[fi].gateType==='branch'&&diffIdx===0))return 'escape';
  return fls[fi]?fls[fi].gateType:'door';
}
function startNoviceEscapeRoom(roomNo){
  resetTutState();
  noviceEscStage=roomNo;heliTakeoffTm=0;fi=11;st='P';
  ens=[];bs=null;door=0;branchMode=0;bgX=0;actBanner=105;bossBanner=null;epIntro=null;epCutin=null;
  branchBannerAlpha=0;branchBannerFade=0;healItem=null;fxList=[];
  dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];tm=24;wavePause=0;warnSfxCd=0;
  hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;
  resetCamSlow();parryRing=null;
  const keepHp=Math.max(10,Math.min(100,p.hp));
  Object.assign(p,{x:80,y:305,vy:0,vx:0,hp:keepHp,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyDir:0,flyCd:0,flyLandLag:0,flyUsed:false,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  pHud={hpTrail:keepHp,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  fl.innerText=T('esc.fl.'+roomNo);
  if(roomNo===1){
    spawnQueue=[
      {mType:'standard',isElite:true,side:'R',weaponKind:null,waveBreak:0},
      {mType:'weapon',isElite:true,side:'L',weaponKind:pickStageWeapon(11,0),waveBreak:0},
      {mType:'speed',isElite:true,side:'R',weaponKind:null,waveBreak:0}
    ];
    spawnLeft=spawnQueue.length;eliteLeft=spawnQueue.length;
    Sound.playBgm('stage4');
  }else if(roomNo===2){
    spawnQueue=[
      {mType:'heavy',isElite:true,side:'R',weaponKind:null,waveBreak:0},
      {mType:'weapon',isElite:true,side:'L',weaponKind:pickStageWeapon(11,1),waveBreak:0},
      {mType:'speed',isElite:true,side:'R',weaponKind:null,waveBreak:0}
    ];
    spawnLeft=spawnQueue.length;eliteLeft=spawnQueue.length;
    Sound.playBgm('stage4');
  }else{
    spawnQueue=[];spawnLeft=0;eliteLeft=0;
    const df=DIFFS[diffIdx];
    const bHp=Math.max(1,Math.round((135+11*16)*df.hpMul*0.55));
    const prof={tier:'normal',archetype:'power',hasPower:false,hasSpeed:false,hasCounter:false,dashChance:0.22,delayChance:0.30,p2Key:'boss.default.p2',p2Line:T('boss.default.p2')};
    bs={x:670,y:380-92,w:48,h:92,hp:bHp,m:bHp,f:-1,at:0,atMax:df.bossWindup+6,cd:0,vx:0,vy:0,stun:0,hitCd:0,gd:0,comboCnt:0,parryCd:0,sigCd:0,sigRecoverTm:0,sigRecoverBoost:false,counterStanceTm:0,phantomTm:0,phantomDir:1,unblockWarned:false,type:'bolo',isMiniBoss:true,titleKey:'esc.miniboss.title',speechKey:'esc.miniboss.intro',speech:T('esc.miniboss.intro'),deathKey:'esc.miniboss.death',speechTm:150,dying:0,atkKind:'normal',comboLeft:0,backstepPending:false,counterPending:false,profile:prof,tier:BOSS_TIER_STATS.normal,phase2:false,phase2Tm:0,hitStreak:0,streakDecayTm:0,guardHits:0,armorBroken:0,armorFlash:0,armorTxtCd:0,stepTm:0,stepDir:1,stepCd:0,stepKind:null,warned:false,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0};
    bossBanner={tagKey:'esc.miniboss.bannerTag',tag:T('esc.miniboss.bannerTag'),type:'bolo',titleKey:'esc.miniboss.title',name:'GATEKEEPER',sub:T('esc.miniboss.title'),col:'#f59e0b',tm:90,maxTm:90};
    Sound.playBgm('boss');
  }
  hud();
}
function enterNoviceHelipad(keepFade=false){
  cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;
  st='EP_NOVICE';spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;warnSfxCd=0;ens=[];bs=null;door=0;branchMode=0;branchBannerAlpha=0;branchBannerFade=0;bossBanner=null;epCutin=null;actBanner=0;flashTm=0;shk=0;if(!keepFade)transFade=null;epTimer=0;epFade=0;epEndingNext=null;healItem=null;fxList=[];dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;
  k.ArrowLeft=0;k.ArrowRight=0;k.ArrowUp=0;k.ArrowDown=0;
  Sound.playBgm('ending_dream');
  o2.classList.add('hide');oEnd.classList.add('hide');
  Object.assign(p,{x:140,y:305,vy:0,vx:0,hp:100,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyCd:0,flyLandLag:0,flyUsed:false,f:1,mv:0,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  epIntro={titleKey:'ep.novice.introTitle',subKey:'ep.novice.introSub',title:T('ep.novice.introTitle'),sub:T('ep.novice.introSub'),col:'#fde68a',tm:130,maxTm:130};
  fl.innerText=T('ep.novice.fl');
  document.getElementById('dt').innerText=T('ep.novice.dt');
  syncDojoOverlays();
}

function enterEpilogue(type,keepFade=false){
  cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;
  st=type;spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;warnSfxCd=0;ens=[];bs=null;door=0;branchMode=0;branchBannerAlpha=0;branchBannerFade=0;bossBanner=null;epCutin=null;actBanner=0;flashTm=0;shk=0;if(!keepFade)transFade=null;epTimer=0;epFade=0;epEndingNext=null;healItem=null;fxList=[];dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];sparkList=[];dustList=[];hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;resetCamSlow();parryRing=null;
  k.ArrowLeft=0;k.ArrowRight=0;k.ArrowUp=0;k.ArrowDown=0;
  Sound.playBgm(type==='EP_DREAM'?'ending_dream':'ending_legend');
  o2.classList.add('hide');oEnd.classList.add('hide');
  Object.assign(p,{x:140,y:305,vy:0,vx:0,hp:100,iv:0,parryTm:0,parryCd:0,counterTm:0,parryHealReady:false,isCounterAnim:false,slipMode:false,dashTm:0,dashCd:0,dashDir:1,at:null,tm:0,ultTm:0,ultImpactDone:false,g:1,flyCd:0,flyLandLag:0,flyUsed:false,f:1,mv:0,speech:'',speechTm:0,hurtTm:0,hurtZone:'mid',kdState:null,kdTm:0,kdKind:null,kdRot:0,kdVrot:0,kdBounced:0,dying:0});
  pHud={hpTrail:100,trailHold:0,shakeTm:0,healFlashTm:0};bsHud={hpTrail:0,trailHold:0,shakeTm:0,ref:null};
  if(type==='EP_DREAM'){
    epIntro={titleKey:'ep.dream.introTitle',subKey:'ep.dream.introSub',title:T('ep.dream.introTitle'),sub:T('ep.dream.introSub'),col:'#fde68a',tm:130,maxTm:130};
    fl.innerText=T('ep.dream.fl');
    document.getElementById('dt').innerText=T('ep.dream.dt');
    devJump.value='EP_DREAM';
  }else{
    epIntro={titleKey:'ep.legend.introTitle',subKey:'ep.legend.introSub',title:T('ep.legend.introTitle'),sub:T('ep.legend.introSub'),col:'#93c5fd',tm:130,maxTm:130};
    fl.innerText=T('ep.legend.fl');
    document.getElementById('dt').innerText=T('ep.legend.dt');
    devJump.value='EP_LEGEND';
  }
  syncDojoOverlays();
}

function jumpStage(val){
  cutscene=null;resetTutState();resetBossRushState();noviceEscStage=0;heliTakeoffTm=0;
  o2.classList.add('hide');oEnd.classList.add('hide');oVault?.classList.add('hide');toggleCtrl(false);toggleHelp(false);transFade=null;resetCamSlow();
  const clearStageEntities=()=>{ens=[];bs=null;door=0;branchMode=0;spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;healItem=null;};
  if(val==='BRANCH'){
    fi=11;setF(false);actBanner=0;bossBanner=null;st='P';spawnLeft=0;spawnQueue=[];wavePause=0;eliteLeft=0;branchMode=1;p.x=382;p.f=1;Sound.stopBgm();
    healItem={x:445,y:344,w:32,h:32,act:4};
    devJump.value='BRANCH';
    fl.innerText=T('branch.fl');
    document.getElementById('dt').innerText=T('branch.dt.jump');
  }else if(val==='EP_DREAM'||val==='EP_LEGEND'){enterEpilogue(val);}
  else if(val==='CS_ACT1_INTRO'){
    clearStageEntities();fi=0;Sound.stopBgm();
    playCutscene('act1_intro',()=>reset());
    devJump.value=val;
  }else if(val==='CS_ACT2_VOYAGE'){
    clearStageEntities();fi=2;Sound.stopBgm();
    playCutscene('act2_voyage',()=>{fi=3;st='P';setF(false);});
    devJump.value=val;
  }else if(val==='CS_ACT3_FLIGHT'){
    clearStageEntities();fi=5;Sound.stopBgm();
    playCutscene('act3_flight',()=>{fi=6;st='P';setF(false);});
    devJump.value=val;
  }else if(val==='CS_ACT4_ISLAND'){
    clearStageEntities();fi=8;Sound.stopBgm();
    playCutscene('act4_island',()=>{fi=9;st='P';setF(false);});
    devJump.value=val;
  }else if(val==='CS_ACT4_BRANCH'){
    clearStageEntities();fi=11;Sound.stopBgm();
    playCutscene('act4_branch',()=>{
      st='P';branchMode=1;p.x=382;p.f=1;
      Object.assign(p,{y:305,vy:0,vx:0,g:1,mv:0,at:null,tm:0,ultTm:0,dashTm:0,parryTm:0});
      healItem={x:445,y:344,w:32,h:32,act:4};
      fl.innerText=T('branch.fl');
      hud();
    });
    devJump.value=val;
  }else if(val==='CS_ACT4_KIDNAP'){
    clearStageEntities();fi=11;diffIdx=0;Sound.stopBgm();
    playCutscene('act4_novice_kidnap',()=>{startNoviceEscapeRoom(1);});
    devJump.value=val;
  }else if(val==='ESC_1'||val==='ESC_2'||val==='ESC_3'){
    diffIdx=0;
    startNoviceEscapeRoom(parseInt(val.slice(4),10));
    devJump.value=val;
  }else if(val==='EP_NOVICE'){
    diffIdx=0;
    enterNoviceHelipad(false);
    devJump.value=val;
  }else{
    const idx=parseInt(val,10);
    if(Number.isNaN(idx)||!fls[idx])return;
    fi=idx;setF(false);st='P';
    if(fls[fi].act<5){spawnQueue=buildStageWaveQueue(fi,diffIdx,true);spawnLeft=spawnQueue.length;eliteLeft=spawnQueue.filter(u=>u.isElite).length;wavePause=0;tm=24;}
    hud();
  }
  devJump.blur();
}

function hud(){
  const df=DIFFS[diffIdx];
  document.getElementById('sc').innerText=sc;
  if(sc>hi){hi=sc;localStorage.setItem('sh',hi);document.getElementById('hi').innerText=hi}
  dfHud.innerText=T(df.nameKey);dfHud.style.color=df.col;cnEl.innerText=bossRush.active?bossRush.coins:coins;
  ultBtns.forEach(b=>b.classList.toggle('rdy',p.ki>=100));
  syncDojoOverlays();
  if(st==='TITLE'){
    document.getElementById('dt').innerText=T('hud.dt.title');
    return;
  }
  if(st==='CUTSCENE'){
    document.getElementById('dt').innerText=T('cs.dt');
    return;
  }
  if(st==='O'){
    if(bossRush.active){
      if(bossRush.coins>0)btnCont.innerText=T('rush.btn.continue');
    }else if(coins>0)btnCont.innerText=T('game.btn.continue',{n:coins});
    return;
  }
  if(st!=='P')return;
  if(tut.active){
    if(tut.mode==='practice'){
      fl.innerText=T('dojo.title.practice');
      document.getElementById('dt').innerText=T('hud.dt.practice');
      return;
    }
    fl.innerText=T('dojo.title.tutorial');
    const stepKey='hud.dt.tut.'+Math.min(6,Math.max(1,tut.step));
    document.getElementById('dt').innerText=(tut.doorBroken||tut.skipDashTm>0)?'ENTER THE DRAGON!':T(stepKey);
    return;
  }
  if(bossRush.active){
    fl.innerText=branchMode?T('branch.fl'):getBossRushFlText();
    let rt=T('rush.dt',{c:bossRush.coins});
    if(branchMode)rt=T('hud.dt.branch');
    else if(door)rt+=`  |  ${T('hud.dt.door',{gate:getCurrentGateLabel()})}`;
    document.getElementById('dt').innerText=rt;
    return;
  }
  let t=T('hud.dt.enemies',{n:spawnLeft+ens.length});
  if(bs)t=bs.dying>0?"BOSS DEFEATED!":"BOSS BATTLE!";
  if(branchMode)t=T('hud.dt.branch');
  else if(door)t=T('hud.dt.door',{gate:getCurrentGateLabel()});
  document.getElementById('dt').innerText=t;
}

function isNearEpNpc(){
  const px=p.x+p.w/2;
  if(st==='EP_DREAM')return px>=355&&px<=515;
  if(st==='EP_LEGEND')return Math.abs(px-515)<=68;
  if(st==='EP_NOVICE')return heliTakeoffTm===0&&Math.abs(px-470)<=65;
  return false;
}
function closeEpCutin(){
  if(epCutin&&!epCutin.closing&&epCutin.alpha>=0.16)epCutin.closing=true;
}
document.addEventListener('pointerdown',e=>{
  if(st==='CUTSCENE'&&!paused&&!e.target?.closest?.('button:not([data-act]),select,.help-box,.ctrl-box,.vault-box')){
    e.preventDefault();skipCutscene();return;
  }
  if(epCutin&&!e.target?.closest?.('button:not([data-act]),select,.help-box,.ctrl-box,[data-act]')){
    e.preventDefault();closeEpCutin();return;
  }
});

// === [4. 입력 및 캐릭터 조작 액션] ===
onkeydown=e=>{
  if(e.code==='Escape'&&paused){if(oVault&&!oVault.classList.contains('hide'))toggleVault(false);else if(!oCtrl.classList.contains('hide'))toggleCtrl(false);else toggleHelp(false);return;}
  if(paused)return;
  if(st==='CUTSCENE'){
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Enter'].includes(e.code))e.preventDefault();
    if(!e.repeat&&(e.code==='Enter'||e.code==='KeyZ'||e.key==='ㅋ'||e.code==='Space'))skipCutscene();
    return;
  }
  if(e.code==='Escape'&&st==='P'&&tut.active&&tut.mode==='practice'){e.preventDefault();goTitle();return;}
  if(epCutin){e.preventDefault();closeEpCutin();return;}
  if(e.code==='Enter'){
    if(st==='TITLE'&&!e.repeat){e.preventDefault();handleAtk('p');return;}
    if(st==='P'&&tut.active&&tut.mode==='story'&&!tut.doorBroken&&tut.skipDashTm<=0&&tut.enterLock<=0&&!e.repeat){e.preventDefault();triggerDoorBreak(true);return;}
  }
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(!k[e.code]&&st==='TITLE'){if(e.code==='ArrowLeft')changeDiff(-1);if(e.code==='ArrowRight')changeDiff(1);}
  const isParry=(e.code==='KeyC'||e.key==='c'||e.key==='C'||e.key==='ㅊ');
  if(isParry&&!k.KeyC&&!e.repeat)tryParry();
  if((e.code==='ShiftLeft'||e.code==='ShiftRight')&&!k[e.code]&&!e.repeat)tryDash();
  k[e.code]=1;if(isParry)k.KeyC=1;
  if(e.code==='KeyZ'||e.key==='ㅋ')handleAtk('p');
  if(e.code==='KeyX'||e.key==='ㅌ')handleAtk('k');
  if(e.code==='KeyQ'||e.key==='q'||e.key==='Q'||e.key==='ㅂ'||e.key==='ㅃ')ult();
  if(e.code==='ArrowUp')handleUp();
  if(e.code==='ArrowDown')handleDown(1);
};
onkeyup=e=>{k[e.code]=0;if(e.key==='c'||e.key==='C'||e.key==='ㅊ')k.KeyC=0;if(e.code==='ArrowDown')handleDown(0);};
onblur=()=>{for(let w in k)k[w]=0};

function handleAtk(t){
  if(paused)return;
  if(st==='CUTSCENE'){if(t==='p')skipCutscene();return;}
  if(epCutin){closeEpCutin();return;}
  if(st==='TITLE'){st='INTRO_DOOR';introDoorTm=65;flashTm=12;shk=12;Sound.stopBgm();Sound.sfxDoorOpen();syncDojoOverlays();return;}
  if((st==='EP_DREAM'||st==='EP_LEGEND'||st==='EP_NOVICE')&&!epEndingNext&&heliTakeoffTm===0){
    if(t==='p'&&isNearEpNpc()){
      if(st==='EP_NOVICE'){
        epCutin={who:'linda',lineKey:'ep.novice.lindaLine',alpha:0,closing:false};
      }else{
        const who=st==='EP_DREAM'?((p.x+p.w/2<440)?'linda':'young_brandon'):'brandon';
        epCutin={who,alpha:0,closing:false};
      }
      k.ArrowLeft=0;k.ArrowRight=0;p.mv=0;
    }
    return;
  }
  if(st==='P')atk(t);
}
function handleUp(){
  if(paused||transFade)return;
  if(epCutin){closeEpCutin();return;}
  if(st==='P'){
    if(branchMode){
      if(bossRush.active){
        if(p.x<120){const prevA=Math.max(branchBannerAlpha,0.85);branchMode=0;bossRush.route='dream';bossRush.queue=bossRush.queue.slice(0,4).concat([12,13,14]);startStageTransition(()=>{enterBossRushRound(5,true);branchBannerFade=prevA;});return;}
        if(p.x>640){const prevA=Math.max(branchBannerAlpha,0.85);branchMode=0;bossRush.route='legend';bossRush.queue=bossRush.queue.slice(0,4).concat([15,16,17]);startStageTransition(()=>{enterBossRushRound(5,true);branchBannerFade=prevA;});return;}
      }else{
        if(p.x<120){const prevA=Math.max(branchBannerAlpha,0.85);branchMode=0;startStageTransition(()=>{fi=12;setF(true);branchBannerFade=prevA;});return;}
        if(p.x>640){const prevA=Math.max(branchBannerAlpha,0.85);branchMode=0;startStageTransition(()=>{fi=15;setF(true);branchBannerFade=prevA;});return;}
      }
    }
    if(door&&p.x>640){
      const gt=fls[fi].gateType;door=0;
      if(bossRush.active){startStageTransition(()=>enterBossRushRound(bossRush.round+1,true));return;}
      if(noviceEscStage===1){startStageTransition(()=>startNoviceEscapeRoom(2));return;}
      if(noviceEscStage===2){startStageTransition(()=>startNoviceEscapeRoom(3));return;}
      if(noviceEscStage===3){startStageTransition(()=>enterNoviceHelipad(true));return;}
      if(gt==='branch'&&diffIdx===0){startStageTransition(()=>startNoviceEscapeRoom(1));return;}
      if(gt==='dream_end'){startStageTransition(()=>enterEpilogue('EP_DREAM',true));return;}
      if(gt==='legend_end'){startStageTransition(()=>enterEpilogue('EP_LEGEND',true));return;}
      if(fi===2){startStageTransition(()=>{playCutscene('act2_voyage',()=>{fi=3;st='P';setF(true);});});return;}
      if(fi===5){startStageTransition(()=>{playCutscene('act3_flight',()=>{fi=6;st='P';setF(true);});});return;}
      if(fi===8){startStageTransition(()=>{playCutscene('act4_island',()=>{fi=9;st='P';setF(true);});});return;}
      startStageTransition(()=>{fi++;setF(true);});return;
    }
    jmp();
  }else if(st==='EP_DREAM'&&!epEndingNext&&p.x>510&&p.x<680){epEndingNext='END_DREAM';epFade=0;}
  else if(st==='EP_NOVICE'&&!epEndingNext&&heliTakeoffTm===0&&p.x>520){heliTakeoffTm=1;epEndingNext='END_NOVICE';epFade=0;k.ArrowLeft=0;k.ArrowRight=0;p.mv=0;}
}
function handleDown(isDown){
  if(paused)return;
  if(isDown&&epCutin){closeEpCutin();return;}
  k.ArrowDown=isDown?1:0;
  if(isDown&&st==='EP_LEGEND'&&!epEndingNext&&p.x>530&&p.x<710){epEndingNext='END_LEGEND';epFade=0;}
}
function tryParry(){
  if(epCutin){closeEpCutin();return;}
  if(paused||st!=='P'||p.dying>0||p.kdState||p.hurtTm>4||!p.g||p.ultTm>0||p.dashTm>0||p.parryTm>0||p.parryCd>0)return;
  const wasAtk=(p.tm>0||!!p.at);
  if(wasAtk){p.at=null;p.tm=0;p.slipMode=true;}else p.slipMode=false;
  p.isCounterAnim=false;
  const w=DIFFS[diffIdx].parryWin;
  p.parryTm=w;p.parryCd=w+30;
  if(parrySlowTm>0){parrySlowTm=0;parrySlowTick=0;}
}
function tryDash(){
  if(epCutin){closeEpCutin();return;}
  if(paused||st!=='P'||p.dying>0||p.kdState||p.hurtTm>4||p.ultTm>0||p.dashTm>0||p.dashCd>0)return;
  const dir=k.ArrowRight?1:(k.ArrowLeft?-1:p.f);
  if(p.flyUsed){p.flyCd=Math.max(p.flyCd,28);p.flyUsed=false;}
  p.flyLandLag=0;p.isCounterAnim=false;p.at=null;p.tm=0;p.parryTm=0;p.slipMode=false;
  p.f=dir;p.dashDir=dir;p.dashTm=DASH_DUR;p.iv=Math.max(p.iv,DASH_DUR+2);p.vx=0;
  if(parrySlowTm>0){parrySlowTm=0;parrySlowTick=0;}
  spawnDust(p.x+p.w/2,p.y+p.h,-dir,5);
  Sound.sfxDash();
}
function jmp(){if(p.g&&st==='P'&&!p.dying&&!p.kdState&&p.hurtTm<=4&&!p.parryTm&&!p.dashTm&&p.ultTm<=0){p.vy=-10.2;p.g=0}}
function atk(t){
  if(p.tm<=0&&p.flyLandLag<=0&&st==='P'&&!p.dying&&!p.kdState&&p.hurtTm<=4&&!p.parryTm&&!p.dashTm&&p.ultTm<=0){
    if(!p.g){
      if(p.flyCd>0||p.flyUsed)return;
      p.at='fly';p.tm=20;p.iv=Math.max(p.iv,10);p.flyUsed=true;p.isCounterAnim=false;
      p.flyDir=k.ArrowRight?(p.f=1,1):k.ArrowLeft?(p.f=-1,-1):0;
    }
    else if(k.ArrowDown){p.at='low';p.tm=16;p.isCounterAnim=(p.counterTm>0);}else{p.at=t;p.tm=14;p.isCounterAnim=(p.counterTm>0);}
    if(tut.active&&tut.step>=6&&!tut.doorBroken&&!tut.skipDashTm&&p.x>=630&&p.f===1)triggerDoorBreak(false);
  }
}
function ult(){
  if(epCutin){closeEpCutin();return;}
  if(!paused&&st==='P'&&!p.dying&&!p.kdState&&p.hurtTm<=4&&p.ki>=100&&p.ultTm<=0){
    if(p.flyUsed){p.flyCd=Math.max(p.flyCd,28);p.flyUsed=false;}
    p.flyLandLag=0;p.isCounterAnim=false;p.ki=0;p.ultTm=34;p.ultImpactDone=false;p.at='ult';p.tm=34;p.iv=40;p.vy=0;p.parryTm=0;p.slipMode=false;p.dashTm=0;parrySlowTm=0;parrySlowTick=0;shk=Math.max(shk,10);
    hitStop=Math.max(hitStop,4);
    triggerCamZoom(1.05,p.x+p.w/2,p.y+p.h/2,12);
    ultFlashTm=8;ultFlashX=p.x+p.w/2;ultFlashY=p.y+p.h/2;
    p.speech='HWAAAA!';p.speechTm=42;Sound.sfxDragonKick();hud();
    if(k.ArrowLeft)p.f=-1;if(k.ArrowRight)p.f=1;
    if(tut.active&&tut.step>=6&&!tut.doorBroken&&!tut.skipDashTm&&p.x>=630&&p.f===1)triggerDoorBreak(false);
  }
}

// === [5. 전투 판정 (PARRY/CLASH/BREAK)] ===
function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}

function getEliteFollowupWindup(mType){
  return mType==='weapon'?20:19;
}
function triggerUltImpact(ix,iy){
  if(p.ultImpactDone)return;
  p.ultImpactDone=true;
  hitStop=Math.max(hitStop,6);
  triggerSlow(12,0.28);
  triggerCamZoom(1.08,ix,iy,18);
  shk=Math.max(shk,16);
  ultSpeedTm=14;
}
function onParrySuccess(attacker,isBoss){
  deflectSlowTm=0;deflectSlowTick=0;p.dashCd=0;
  if(p.f===attacker.f)p.f=-attacker.f;
  const isSlip=!!p.slipMode,parryLbl=isSlip?'SLIP!':'PARRY!',parryCol=isSlip?'#38bdf8':'#e0f2fe';
  const isBossMid=(isBoss&&(attacker.atkKind==='combo'||attacker.atkKind==='phantomCross')&&attacker.comboLeft>0);
  const isEliteMid=(!isBoss&&attacker.isElite&&(attacker.comboLeft||0)>0);
  if(isBossMid||isEliteMid){
    p.parryTm=0;p.parryCd=0;p.slipMode=false;p.flyLandLag=0;p.flyUsed=false;p.isCounterAnim=false;p.at=null;p.tm=0;p.iv=12;p.ki=Math.min(100,p.ki+12);
    attacker.comboLeft--;
    if(isBossMid){
      const nextW=attacker.atkKind==='phantomCross'?19:Math.max(18,Math.round(DIFFS[diffIdx].bossWindup*0.72));
      attacker.atMax=nextW+6;attacker.at=attacker.atMax;
    }else{
      const nextW=getEliteFollowupWindup(attacker.mType);
      attacker.atMax=nextW+5;attacker.at=attacker.atMax;
      attacker.atkStyle=attacker.mType==='weapon'?'weapon':'kick';
    }
    attacker.cd=0;attacker.hitCd=0;attacker.warned=false;
    hitStop=Math.max(hitStop,4);shk=Math.max(shk,5);
    const hx=p.f>0?p.x+p.w+8:p.x-8,hy=p.y+26;
    parryRing={x:hx,y:hy,tm:14,maxTm:14,target:attacker,col:'#38bdf8'};
    spawnHitSpark(hx,hy,'parry','#38bdf8');
    addFx(hx,p.y-6,parryLbl,parryCol,0);
    Sound.sfxParry();vibrateMs(28);hud();return;
  }
  p.parryTm=0;p.parryCd=0;p.slipMode=false;p.flyLandLag=0;p.flyUsed=false;p.isCounterAnim=false;p.at=null;p.tm=0;p.iv=18;p.ki=Math.min(100,p.ki+18);p.counterTm=60;p.parryHealReady=true;
  if(tut.active&&tut.step===2&&!tut.doorBroken&&tut.stepClearTm<=0)tut.parryCnt++;
  ens.forEach(m=>{if(m!==attacker&&Math.abs((m.x+m.w/2)-(p.x+p.w/2))<130)m.vx=(m.x>=p.x?1:-1)*6.5;});
  attacker.at=0;attacker.cd=0;attacker.hitCd=0;attacker.gd=0;attacker.guardHits=0;attacker.guardDecayTm=0;
  if(!isBoss){attacker.comboLeft=0;attacker.crossupComboPending=false;attacker.chargeActive=false;}
  const wasBossArmor=(isBoss&&attacker.profile?.hasPower&&(attacker.atkKind==='delay'||attacker.atkKind==='dashAtk'||(attacker.phase2&&attacker.atkKind==='long')));
  if(!isBoss&&attacker.mType==='heavy'){
    attacker.armorBroken=105;attacker.stun=68;attacker.vx=p.f*5.5;
  }else if(isBoss){
    attacker.stun=wasBossArmor?64:56;attacker.vx=p.f*4.5;
    if(wasBossArmor)attacker.armorBroken=90;
  }else{
    attacker.stun=38;attacker.vx=p.f*4;
  }
  if(isBoss){attacker.comboLeft=0;attacker.atkKind='normal';attacker.backstepPending=false;attacker.counterPending=false;attacker.hitStreak=0;attacker.guardHits=0;clearBossSignature(attacker);}
  const hx=p.f>0?p.x+p.w+8:p.x-8,hy=p.y+26;
  hitStop=Math.max(hitStop,5);parrySlowTm=22;parrySlowTick=0;shk=Math.max(shk,9);
  triggerSlow(10,0.30);triggerCamZoom(1.04,hx,hy,10);
  parryRing={x:hx,y:hy,tm:22,maxTm:22,target:attacker,col:'#38bdf8'};
  spawnHitSpark(hx,hy,'parry','#38bdf8');
  addFx(hx,p.y-6,parryLbl,parryCol,0);
  if((!isBoss&&attacker.mType==='heavy')||wasBossArmor){
    spawnHitSpark(hx,hy,'heavy','#fbbf24');
    addFx(attacker.x+attacker.w/2,attacker.y-24,'ARMOR BREAK!','#fbbf24',1);
  }
  Sound.sfxParry();Sound.duckBgm(0.35);vibrateMs(28);hud();
}

function onEnemyDeflect(e,isBoss){
  e.parryCd=isBoss?(e.profile?.parryCd||ENEMY_PARRY_CFG.bossCd):ENEMY_PARRY_CFG.eliteCd;
  e.f=e.x>p.x?-1:1;e.gd=0;e.cd=0;e.hitCd=10;e.guardHits=0;e.guardDecayTm=0;e.turnDelay=0;e.warned=false;
  if(!isBoss){e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;}
  if(isBoss){
    const cw=Math.max(20,DIFFS[diffIdx].bossWindup-(e.phase2?2:0));
    e.atkKind='normal';e.comboLeft=0;e.backstepPending=false;e.counterPending=false;clearBossSignature(e);
    e.atMax=cw+6;e.at=e.atMax;
  }else{
    const cw=e.mType==='heavy'?34:(e.mType==='speed'?22:26);
    e.atMax=cw+5;e.at=e.atMax;
    e.atkStyle=e.mType==='weapon'?'weapon':(e.mType==='heavy'?'heavy':'punch');
  }
  p.tm=0;p.at=null;p.parryCd=0;p.slipMode=false;p.isCounterAnim=false;p.vx=-p.f*4.5;
  hitStop=Math.max(hitStop,4);deflectSlowTm=ENEMY_PARRY_CFG.slowTm;deflectSlowTick=0;shk=Math.max(shk,6);
  const dx=(p.x+p.w/2+e.x+e.w/2)/2;
  parryRing={x:dx,y:p.y+24,tm:16,maxTm:16,target:e,col:'#38bdf8'};
  addFx(dx,p.y-8,'DEFLECT!','#e0f2fe',1);
  Sound.sfxDeflect();hud();
}

const BOSS_TIER_STATS={
  normal:{hpMul:1.95,dmgMul:1.20,cdMul:0.80},
  epilogue:{hpMul:2.25,dmgMul:1.35,cdMul:0.70},
  final:{hpMul:2.55,dmgMul:1.50,cdMul:0.62}
};
function getBossTier(stageIdx){
  if(stageIdx===14||stageIdx===17)return 'final';
  if(stageIdx>=12)return 'epilogue';
  return 'normal';
}
function getBossProfile(stageIdx,type){
  const tier=getBossTier(stageIdx);
  const tbl={
    foreman:{archetype:'power',hasPower:true,dashChance:0.30,delayChance:0.35},
    shaomi:{archetype:'speed',hasSpeed:true,dashChance:0.42,comboHits:2,comboChance:0.30,stepCd:170},
    misaki:{archetype:'power',hasPower:true,dashChance:0.32,delayChance:0.40,comboHits:2,comboChance:0.25},
    sensei:{archetype:'power',hasPower:true,iron:true,delayChance:0.42,dashChance:0.22},
    western:{archetype:'speed',hasSpeed:true,dashChance:0.40,delayChance:0.25,comboHits:2,comboChance:0.32,stepCd:165},
    suzuki:{archetype:'counter',hasCounter:true,iron:true,deflectMul:1.65,parryCd:115,gdBonus:0.18,comboHits:2,comboChance:0.38},
    antonio:{archetype:'power',hasPower:true,delayChance:0.45,longRange:14,longChance:0.30},
    mrkarate:{archetype:'counter',hasCounter:true,deflectMul:1.55,parryCd:120,gdBonus:0.16,comboHits:2,comboChance:0.52,longRange:16,longChance:0.30},
    masterkarate:{archetype:'counter',hasCounter:true,deflectMul:1.75,parryCd:110,gdBonus:0.20,comboHits:2,comboChance:0.55,longRange:18,longChance:0.35},
    ohara:{archetype:'power',hasPower:true,delayChance:0.45,comboHits:2,comboChance:0.35,dashChance:0.25},
    bolo:{archetype:'power',hasPower:true,delayChance:0.55,dashChance:0.28},
    mrhan:{archetype:'speed',hasSpeed:true,dashChance:0.42,delayChance:0.36,comboHits:3,comboChance:0.35,stepCd:155},
    inosanto:{archetype:'speed_ex',hasSpeed:true,dashChance:0.52,comboHits:2,comboChance:0.42,backstep:true,stepCd:125},
    jihanjai:{archetype:'counter_ex',hasCounter:true,iron:true,deflectMul:2.15,parryCd:90,gdBonus:0.24,comboHits:diffIdx===0?2:3,comboChance:0.65},
    kareem:{archetype:'power_counter',hasPower:true,hasCounter:true,iron:true,deflectMul:2.25,parryCd:88,gdBonus:0.22,longRange:22,longChance:0.48,delayChance:0.52,comboHits:2,comboChance:0.28},
    jackie:{archetype:'counter_ex',hasCounter:true,deflectMul:2.10,parryCd:95,gdBonus:0.22,delayChance:0.58,comboHits:2,comboChance:0.34,backstep:true},
    jetli:{archetype:'speed_ex',hasSpeed:true,dashChance:0.62,backstep:true,comboHits:3,comboChance:0.45,stepCd:115},
    donnie:{archetype:'speed_counter',hasSpeed:true,hasCounter:true,deflectMul:2.35,parryCd:82,gdBonus:0.24,comboHits:3,comboChance:0.72,dashChance:0.35,stepCd:110}
  };
  const p2Key=getBossP2Key(type);
  return Object.assign({tier,p2Key,p2Line:T(p2Key)},tbl[type]||{archetype:'power',hasPower:true,dashChance:0.35});
}

const BOSS_SIG_LINES={
  unblockable:['boss.sig.unblockable.0','boss.sig.unblockable.1','boss.sig.unblockable.2'],
  phantomCross:['boss.sig.phantomCross.0','boss.sig.phantomCross.1','boss.sig.phantomCross.2'],
  counterStance:['boss.sig.counterStance.0','boss.sig.counterStance.1','boss.sig.counterStance.2']
};
function pickSigLineKey(key){
  const arr=BOSS_SIG_LINES[key]||BOSS_SIG_LINES.unblockable;
  return arr[Math.floor(Math.random()*arr.length)];
}
function pickSigLine(key){
  return T(pickSigLineKey(key));
}
function clearBossSignature(b){
  if(!b)return;
  if(b.atkKind==='unblockable'||b.atkKind==='phantomCross'){b.at=0;b.atkKind='normal';}
  b.counterStanceTm=0;b.sigRecoverTm=0;b.sigRecoverBoost=false;b.phantomTm=0;b.unblockWarned=false;
}
function startBossSignature(b,kind,df){
  const p2=!!b.phase2,sigCdMul=diffIdx===0?1.0:(diffIdx===1?0.75:0.58);
  b.cd=0;b.comboLeft=0;b.backstepPending=false;b.counterPending=false;b.mv=0;
  if(kind==='power'){
    const w=50;
    b.f=b.x>p.x?-1:1;b.atkKind='unblockable';b.atMax=w+6;b.at=b.atMax;
    b.warned=true;b.unblockWarned=false;b.sigCd=Math.round((p2?160:200)*sigCdMul);
    b.speechKey=pickSigLineKey('unblockable');b.speech=T(b.speechKey);b.speechTm=45;
  }else if(kind==='speed'){
    b.phantomTm=11;b.phantomDir=b.x>p.x?-1:1;b.f=b.phantomDir;
    b.hitCd=12;b.mv=1;b.sigCd=Math.round((p2?130:160)*sigCdMul);
    b.speechKey=pickSigLineKey('phantomCross');b.speech=T(b.speechKey);b.speechTm=45;
    spawnDust(b.x+b.w/2,b.y+b.h,-b.phantomDir,4);
  }else if(kind==='counter'){
    b.f=b.x>p.x?-1:1;b.gd=0;b.at=0;b.counterStanceTm=45;b.sigCd=Math.round((p2?160:200)*sigCdMul);
    b.speechKey=pickSigLineKey('counterStance');b.speech=T(b.speechKey);b.speechTm=45;
  }
  return kind;
}
function tryStartBossSignature(b,df,dist,allowSpeedOnly=false){
  if(b&&b.isMiniBoss)return null;
  const prof=b.profile||{},p2=!!b.phase2;
  if((b.sigCd||0)>0||b.at>0||b.stun>0||b.gd>0||b.kdState||b.dying>0||b.phase2Tm>0||b.counterStanceTm>0||b.sigRecoverTm>0||b.phantomTm>0)return null;
  const probBonus=diffIdx===0?0:(diffIdx===1?0.14:0.24);
  const cands=[];
  if(!allowSpeedOnly&&prof.hasPower&&b.hp<=b.m*0.75&&dist<=135)cands.push({k:'power',prob:Math.min(0.75,(p2?0.35:0.25)+probBonus)});
  if(prof.hasSpeed&&dist>=95&&dist<=220)cands.push({k:'speed',prob:Math.min(0.80,(p2?0.42:0.30)+probBonus)});
  if(!allowSpeedOnly&&prof.hasCounter&&dist<=115)cands.push({k:'counter',prob:Math.min(0.75,(p2?0.35:0.25)+probBonus)});
  if(!cands.length)return null;
  const pick=cands[Math.floor(Math.random()*cands.length)];
  if(Math.random()>=pick.prob)return null;
  return startBossSignature(b,pick.k,df);
}
function getBossMeleeWeights(prof,p2){
  const pr=prof||{};
  let dly=(pr.delayChance>0)?pr.delayChance+(p2?0.12:0):0;
  let cmb=(pr.comboChance>0)?pr.comboChance+(p2?0.14:0):0;
  let dsh=(pr.dashChance>0)?pr.dashChance+(p2?0.08:0):0;
  let lng=(pr.longChance>0)?pr.longChance+(p2?0.08:0):0;
  const sum=dly+cmb+dsh+lng;
  if(sum>0.85){
    const sc0=0.85/sum;
    dly*=sc0;cmb*=sc0;dsh*=sc0;lng*=sc0;
  }
  return {dly,cmb,dsh,lng,normal:Math.max(0.15,1-(dly+cmb+dsh+lng))};
}
function startBossAttack(b,df,dist,baseRng){
  const prof=b.profile||{},p2=!!b.phase2;
  let kind='normal';
  if(b.counterPending){b.counterPending=false;kind='normal';}
  else if(dist>baseRng&&dist<=185&&prof.dashChance&&Math.random()<(prof.dashChance+(p2?0.12:0)))kind='dashAtk';
  else if(dist>baseRng)kind='long';
  else{
    const r=Math.random(),w=getBossMeleeWeights(prof,p2);
    if(r<w.dly)kind='delay';
    else if(r<w.dly+w.cmb)kind='combo';
    else if(r<w.dly+w.cmb+w.dsh)kind='dashAtk';
    else if(r<w.dly+w.cmb+w.dsh+w.lng)kind='long';
  }
  b.atkKind=kind;b.comboLeft=0;b.backstepPending=false;b.cd=0;b.warned=false;
  const p2ComboAdd=(p2&&diffIdx>0)?1:0;
  if(kind==='combo'){b.comboLeft=Math.min(3,Math.max(1,(prof.comboHits||2)+p2ComboAdd-1));b.atMax=Math.max(20,df.bossWindup-2)+6;}
  else if(kind==='dashAtk'){b.atMax=df.bossWindup+8;b.backstepPending=!!prof.backstep;}
  else if(kind==='delay'){b.atMax=df.bossWindup+14+6;}
  else{b.atMax=df.bossWindup+6;}
  b.at=b.atMax;
}

function applyParryCounterHeal(){
  if(!p.parryHealReady||p.hp<=0||p.dying>0)return 0;
  p.parryHealReady=false;
  const maxHp=p.maxHp||100,amt=Math.round(maxHp*0.05),prev=p.hp;
  p.hp=Math.min(maxHp,p.hp+amt);
  const gained=p.hp-prev;
  if(gained>0){
    pHud.hpTrail=Math.max(pHud.hpTrail,p.hp);
    pHud.healFlashTm=18;
    addFx(p.x+p.w/2,p.y-18,`+${gained} HP`,'#4ade80',0);
  }
  return gained;
}
function resolvePlayerHit(e,dmg,kb,stn,isBoss){
  if(e.hitCd>0||e.dying>0||e.kdState||(isBoss&&(e.phantomTm||0)>0))return;
  const atkType=p.at,isBasic=(atkType==='p'||atkType==='k'),wasBack=(!isBoss&&e.f===p.f);
  const flyCanBreakLaunch=(atkType==='fly'&&!isBoss&&!e.isElite&&(e.mType==='standard'||e.mType==='speed'));
  const isBreaker=(atkType==='low'||flyCanBreakLaunch||atkType==='ult');
  const isHeavyLauncher=(flyCanBreakLaunch||atkType==='ult'),isBasicOrLow=(atkType==='p'||atkType==='k'||atkType==='low');
  const isCounterStanceUltBreak=(isBoss&&(e.counterStanceTm||0)>0&&atkType==='ult');
  const hasBossPowerArmor=(isBoss&&e.profile?.hasPower&&e.at>6&&(e.atkKind==='delay'||e.atkKind==='dashAtk'||e.atkKind==='unblockable'||(e.phase2&&e.atkKind==='long'))&&(e.armorBroken||0)<=0);
  const hasSuperArmor=(!isBoss&&e.mType==='heavy'&&(e.armorBroken||0)<=0)||hasBossPowerArmor;
  const ix=(p.x+p.w/2+e.x+e.w/2)*0.5,iy=e.y+(atkType==='p'?20:atkType==='low'?54:34);
  if(isBoss&&(e.counterStanceTm||0)>0){
    if(atkType==='ult'){e.counterStanceTm=0;}
    else if(e.f!==p.f){e.counterStanceTm=0;onEnemyDeflect(e,true);return;}
    else{e.counterStanceTm=0;}
  }
  if(isBasic&&e.at>0&&!hasSuperArmor){
    e.at=0;e.cd=0;e.stun=14;e.hitCd=6;e.vx=p.f*7;p.vx=-p.f*5;p.iv=14;
    if(isBoss){e.comboLeft=0;e.atkKind='normal';e.backstepPending=false;e.counterPending=false;clearBossSignature(e);}
    else{e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;}
    p.ki=Math.min(100,p.ki+6);shk=Math.max(shk,7);
    Sound.sfxClash();hitStop=Math.max(hitStop,5);
    spawnHitSpark(ix,iy,'heavy','#fde047');
    addFx((p.x+e.x)/2+20,p.y+22,'CLASH!','#fde047',1);hud();return;
  }
  const isWepFrontGuard=(!isBoss&&isWeaponGuardActive(e)&&e.f!==p.f);
  if(isWepFrontGuard||e.gd>0||isCounterStanceUltBreak){
    const canBreakGuard=isCounterStanceUltBreak?true:(isWepFrontGuard?(atkType==='ult'):isBreaker);
    if(canBreakGuard){
      if(parrySlowTm>0){parrySlowTm=0;parrySlowTick=0;}
      let isCounter=false;
      if(p.counterTm>0){isCounter=true;p.counterTm=0;dmg=Math.round(dmg*1.5);p.ki=Math.min(100,p.ki+(isBoss?14:10));applyParryCounterHeal();}
      const counterMid=(isCounter&&isBasicOrLow);
      const effKb=counterMid?kb*2:kb,ironBonus=(isBoss&&e.profile?.iron)?6:0;
      const effStn=counterMid?(isBoss?15:19):(stn+8+ironBonus);
      e.gd=0;e.guardHits=0;e.guardDecayTm=0;e.turnDelay=0;e.comboCnt=0;e.hp-=dmg;e.vx=p.f*(effKb+4);e.stun=effStn;e.hitCd=12;
      e.hurtTm=counterMid?effStn:12;e.hurtZone=(atkType==='low'||atkType==='k')?'mid':'high';
      if(isBoss){e.comboLeft=0;e.counterPending=false;e.backstepPending=false;e.hitStreak=0;bsHud.trailHold=10;if(isCounter||atkType==='ult')bsHud.shakeTm=12;}
      else{e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;}
      p.ki=Math.min(100,p.ki+5);shk=Math.max(shk,counterMid?11:8);
      Sound.sfxBreak();hitStop=Math.max(hitStop,5);
      if(atkType==='ult')triggerUltImpact(ix,iy);
      spawnHitSpark(ix,iy,atkType==='ult'?'ult':(counterMid?'counter':'heavy'),counterMid?'#fbbf24':'#fde047');
      if(e.hp>0){
        if(atkType==='fly'&&flyCanBreakLaunch)triggerKnockdown(e,p.f,'somersault',false);
        else if(atkType==='ult')triggerKnockdown(e,p.f,'dragon',false);
      }
      addFx(e.x+e.w/2,e.y-6,'BREAK!','#f97316',1);
      if(isCounter){addFx(e.x+e.w/2,e.y-24,'COUNTER!',counterMid?'#fef08a':'#fbbf24',1);shk=Math.max(shk,counterMid?11:9);}
      onTutHitLanded(atkType,isCounter,wasBack);
      hud();return;
    }else if(isWepFrontGuard){
      const chip=Math.max(1,Math.round(dmg*0.33));
      e.hp-=chip;e.vx=p.f*1.8;e.hitCd=11;e.cd+=6;p.ki=Math.min(100,p.ki+1);shk=Math.max(shk,3);
      if(tut.active&&tut.step===3){
        setTutCallout('enemy','tut.call.guardFront','#38bdf8',52);
        if(++tut.guardHitCnt>=2)setTutMasterHint('tut.hint.step','warn');
      }
      e.guardHits=(e.guardHits||0)+1;e.guardDecayTm=120;
      if(e.guardHits>=3){e.guardHits=0;e.guardDecayTm=0;e.gd=0;onEnemyDeflect(e,false);if(e.isElite)e.comboLeft=1;return;}
      if(e.guardHits===2){
        spawnHitSpark(ix,iy,'heavy','#facc15');Sound.sfxGuard();hitStop=Math.max(hitStop,2);
        addFx(e.x+e.w/2,e.y-10,'! GUARD 2/3','#facc15',1);hud();return;
      }
      spawnHitSpark(ix,iy,'small','#cbd5e1');Sound.sfxGuard();hitStop=Math.max(hitStop,1);
      addFx(e.x+e.w/2,e.y-6,'WEAPON GUARD','#cbd5e1');hud();return;
    }else if(!isBoss&&e.isElite&&e.mType==='standard'&&isBasic&&(e.parryCd||0)<=0){
      const chip=Math.max(2,Math.round(dmg*0.22));
      e.hp-=chip;e.vx=p.f*2;e.hitCd=12;e.cd+=8;p.ki=Math.min(100,p.ki+1);shk=Math.max(shk,3);
      e.gd=0;e.guardHits=0;onEnemyDeflect(e,false);e.parryCd=180;return;
    }else{
      const chip=Math.max(2,Math.round(dmg*0.22));
      e.hp-=chip;e.vx=p.f*2;e.hitCd=12;e.cd+=8;p.ki=Math.min(100,p.ki+1);shk=Math.max(shk,3);
      if(isBoss){
        e.guardHits=(e.guardHits||0)+1;
        const bGuardThr=e.profile?.hasCounter?(diffIdx===0?3:2):(e.phase2?2:3);
        if(e.guardHits>=bGuardThr&&(e.parryCd||0)<=0){e.guardHits=0;e.gd=0;onEnemyDeflect(e,true);return;}
        if(e.profile?.iron){e.gd=Math.min(e.gd,6);e.counterPending=true;e.cd=99;}
      }
      Sound.sfxGuard();hitStop=Math.max(hitStop,1);
      addFx(e.x+e.w/2,e.y-6,'GUARD','#60a5fa');hud();return;
    }
  }
  if(isBasic&&p.counterTm<=0&&isBoss&&e.stun<=0&&e.gd<=0&&e.at<=0&&(e.parryCd||0)<=0&&(e.sigRecoverTm||0)<=0&&e.f!==p.f){
    const bChance=ENEMY_PARRY_CFG.bossChance[diffIdx]*(e.profile?.deflectMul||1)*(e.phase2?1.25:1);
    const chance=e.profile?.hasCounter?(e.phase2?Math.min(0.15,bChance/3):0):Math.min(0.60,bChance);
    if(chance>0&&Math.random()<chance){onEnemyDeflect(e,true);return;}
  }
  if(parrySlowTm>0){parrySlowTm=0;parrySlowTick=0;}
  let isCounter=false;
  if(p.counterTm>0){isCounter=true;p.counterTm=0;dmg=Math.round(dmg*1.5);p.ki=Math.min(100,p.ki+(isBoss?14:10));applyParryCounterHeal();}
  const inSigRec=(isBoss&&(e.sigRecoverTm||0)>0);
  if(inSigRec&&e.sigRecoverBoost)dmg=Math.round(dmg*1.25);
  const counterMid=(isCounter&&isBasicOrLow);
  if(!isBoss&&e.mType==='heavy'&&(e.armorBroken||0)>0)dmg=Math.round(dmg*1.28);
  if(hasSuperArmor&&!isHeavyLauncher){
    const armDmg=Math.max(1,Math.round(dmg*(isBoss?0.55:0.50)));
    e.hp-=armDmg;e.vx=p.f*(counterMid?2.8:1.4);e.hitCd=11;e.armorFlash=7;
    if(isBoss){bsHud.trailHold=10;if(isCounter)bsHud.shakeTm=12;}
    p.ki=Math.min(100,p.ki+2);shk=Math.max(shk,counterMid?11:4);
    if(counterMid){hitStop=Math.max(hitStop,4);spawnHitSpark(ix,iy,'counter','#fbbf24');}
    else if(atkType==='p'){Sound.sfxPunch();hitStop=Math.max(hitStop,1);spawnHitSpark(ix,iy,'small','#fde047');}
    else{Sound.sfxKick();hitStop=Math.max(hitStop,2);spawnHitSpark(ix,iy,atkType==='low'?'heavy':'small','#fde047');}
    if(counterMid){if(atkType==='p')Sound.sfxPunch();else Sound.sfxKick();}
    if((e.armorTxtCd||0)<=0){addFx(e.x+e.w/2,e.y-10,'SUPER ARMOR','#fbbf24',0);e.armorTxtCd=28;}
    if(isCounter){addFx(e.x+e.w/2,e.y-24,'COUNTER!',counterMid?'#fef08a':'#fbbf24',1);}
    hud();return;
  }
  const windupCut=isBoss?6:5,effKb=counterMid?kb*2:kb,effStn=counterMid?(isBoss?15:19):stn;
  if((isBreaker&&e.at>windupCut)||(isHeavyLauncher&&!isBoss&&e.mType==='heavy')){e.at=0;if(isBoss){e.comboLeft=0;e.atkKind='normal';e.backstepPending=false;}else{e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;}}
  e.hp-=dmg;e.vx=p.f*effKb;e.hitCd=11;
  if(!isBoss&&e.mType==='weapon'){e.guardHits=0;e.guardDecayTm=0;}
  e.hurtTm=counterMid?effStn:12;e.hurtZone=(atkType==='p')?'high':'mid';
  if(e.at<=0||isBreaker){e.stun=effStn;if(isBoss){e.comboLeft=0;e.backstepPending=false;}else{e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;}}
  if(!isBoss&&e.hp<=0){e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;}
  if(isBoss){bsHud.trailHold=10;if(isCounter||atkType==='ult')bsHud.shakeTm=12;}
  p.ki=Math.min(100,p.ki+2);shk=Math.max(shk,counterMid?11:4);
  if(atkType==='p'){Sound.sfxPunch();hitStop=Math.max(hitStop,counterMid?4:1);spawnHitSpark(ix,iy,counterMid?'counter':'small',counterMid?'#fbbf24':'#fde047');}
  else if(atkType==='ult'){Sound.sfxKick();triggerUltImpact(ix,iy);spawnHitSpark(ix,iy,'ult','#fde047');triggerKnockdown(e,p.f,'dragon',false);}
  else if(atkType==='fly'){Sound.sfxKick();hitStop=Math.max(hitStop,3);spawnHitSpark(ix,iy,'heavy','#fde047');if(flyCanBreakLaunch)triggerKnockdown(e,p.f,'somersault',false);}
  else{Sound.sfxKick();hitStop=Math.max(hitStop,counterMid?4:2);spawnHitSpark(ix,iy,counterMid?'counter':(atkType==='low'?'heavy':'small'),counterMid?'#fbbf24':'#fde047');}
  if(isCounter){addFx(e.x+e.w/2,e.y-20,'COUNTER!',counterMid?'#fef08a':'#fbbf24',1);hitStop=Math.max(hitStop,isBoss&&!counterMid?5:4);shk=Math.max(shk,counterMid?11:7);if(!counterMid)spawnHitSpark(ix,iy,'heavy','#fde047');}
  onTutHitLanded(atkType,isCounter,wasBack);
  if(!isBoss&&e.mType==='speed'&&isBasic&&e.hp>0&&!e.kdState&&(e.stepCd||0)<=0&&Math.random()<(e.isElite?0.65:0.45)){
    e.stepTm=9;e.stepDir=-e.f;e.stepKind='back';e.stepCd=getSpeedStepCd(e.isElite);e.stun=0;e.hitCd=10;
    spawnDust(e.x+e.w/2,e.y+e.h,e.f,3);hud();return;
  }
  if(isBoss&&e.hp>0&&!e.kdState&&!inSigRec){
    e.hitStreak=(e.hitStreak||0)+1;e.streakDecayTm=48;
    const antiThr=diffIdx===0?4:3;
    if(e.hitStreak>=antiThr){
      e.hitStreak=0;
      if(e.profile?.hasSpeed&&(e.stepCd||0)<=0){
        e.stepTm=9;e.stepDir=-e.f;e.stepKind='back';e.stepCd=Math.round((e.profile.stepCd||150)*(e.phase2?0.75:1));
        e.stun=0;e.hitCd=12;spawnDust(e.x+e.w/2,e.y+e.h,e.f,4);addFx(e.x+e.w/2,e.y-12,'STEP!','#38bdf8');
        hud();return;
      }else{
        e.gd=e.phase2?44:36;e.guardHits=0;e.stun=0;e.comboCnt=0;hud();return;
      }
    }
  }
  if(isBasic&&!hasSuperArmor&&!inSigRec&&!(tut.active&&tut.step===1)&&(isBoss||(e.mType!=='heavy'&&e.mType!=='weapon'))){
    e.comboCnt=(e.comboCnt||0)+1;
    const isIron=isBoss&&e.profile?.iron;
    const gdTriggerCnt=isIron?1:2;
    const baseProb=isBoss?Math.min(0.88,0.62+getEffFi()*0.015+(isIron?0.18:0)+(e.profile?.gdBonus||0)):0.45;
    if(e.comboCnt>=gdTriggerCnt&&e.at<=0&&Math.random()<Math.min(0.92,baseProb*DIFFS[diffIdx].gdMul)){
      e.gd=isBoss?(isIron?44:38):32;
      e.guardHits=0;e.comboCnt=0;
    }
  }else e.comboCnt=0;
  hud();
}

// === [6. 렌더링 함수] ===
const HERO_PORTRAIT={name:'DRAGON',bg:'#1e293b',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'hero',sideburns:1,top:'#eab308',trim:'#0f172a'};
const BOSS_PORTRAITS={
  foreman:{name:'FOREMAN',title:'1막 1장 · 십장',bg:'#0c4a6e',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'flat',towel:'#e2e8f0',top:'#475569',trim:'#0f172a'},
  shaomi:{name:'SHAO MI',title:'1막 2장 · 샤오 미',bg:'#7f1d1d',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'slick',towel:'#fde68a',top:'#991b1b',trim:'#fbbf24'},
  misaki:{name:'MISAKI',title:'1막 3장 · 미사키',bg:'#7f1d1d',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'slick',mustache:1,top:'#f5f5f4',trim:'#334155'},
  sensei:{name:'DOJO MASTER',title:'2막 1장 · 홍구도장 사범',bg:'#1e293b',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'shortNeat',jaw:'square',sideburns:1,mustache:1,top:'#f8fafc',trim:'#0f172a'},
  western:{name:'BAKER',title:'2막 2장 · 베이커',bg:'#713f12',skin:'#fed7aa',shade:'#f1b17e',hair:'#92400e',hairStyle:'curly',sideburns:1,mustache:1,top:'#f8fafc',trim:'#e2e8f0',bowtie:'#0f172a',suspenders:'#0f172a'},
  suzuki:{name:'SUZUKI',title:'2막 3장 · 스즈키 관장',bg:'#7f1d1d',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'slick',jaw:'square',mustache:1,top:'#111827',trim:'#f8fafc'},
  antonio:{name:'ANTONIO',title:'3막 1장 · 안토니오',bg:'#78350f',skin:'#fed7aa',shade:'#f1b17e',hair:'#1c1917',hairStyle:'curly',fullBeard:1,top:'#e2e8f0',trim:'#0f172a',vneck:1},
  mrkarate:{name:'MR. KARATE',title:'3막 2장 · 미스터 가라테',bg:'#7c2d12',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'bob70',top:'#f8fafc',trim:'#fed7aa'},
  masterkarate:{name:'MASTER KARATE',title:'3막 3장 · 마스터 가라테',bg:'#9a3412',skin:'#fed7aa',shade:'#f1b17e',hair:'#92400e',hairStyle:'wavy',mustache:1,beard:1,top:'#fed7aa',trim:'#92400e'},
  ohara:{name:"O'HARA",title:'4막 1장 · 오하라',bg:'#581c87',skin:'#fed7aa',shade:'#f1b17e',hair:'#78350f',hairStyle:'part',jaw:'square',scar:1,top:'#f8fafc',trim:'#0f172a'},
  bolo:{name:'BOLO',title:'4막 2장 · 보로',bg:'#831843',skin:'#e0ac69',shade:'#c68b49',hair:'#0f172a',hairStyle:'bob70',jaw:'square',top:'#e0ac69',trim:'#ef4444'},
  mrhan:{name:'MR. HAN',title:'4막 3장 · 미스터 한',bg:'#881337',skin:'#fed7aa',shade:'#f1b17e',hair:'#cbd5e1',hairStyle:'slick',top:'#312e81',trim:'#fbbf24'},
  inosanto:{name:'INNOSANTO',title:'사망탑 1층 · 칼리 수호자',bg:'#7f1d1d',skin:'#e0ac69',shade:'#c68b49',hair:'#0f172a',hairStyle:'curly',mustache:1,top:'#111827',trim:'#ef4444'},
  jihanjai:{name:'JI HAN JAI',title:'사망탑 2층 · 합기도 고수',bg:'#312e81',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'slick',top:'#f8fafc',trim:'#eab308'},
  kareem:{name:'MANTIS GIANT',title:'사망탑 최상층 · 거인 수호자',bg:'#7c2d12',skin:'#8d5524',shade:'#6b3e18',hair:'#111827',hairStyle:'afro',goggles:'#090d16',chinBeard:1,top:'#8d5524',trim:'#78350f'},
  jackie:{name:'JACKIE CHAN',title:'전설 1관문 · 성룡',bg:'#164e63',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'jackie80',top:'#111827',trim:'#dc2626'},
  jetli:{name:'JET LI',title:'전설 2관문 · 이연걸',bg:'#0c4a6e',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'jetli',top:'#f8fafc',trim:'#1e293b'},
  donnie:{name:'DONNIE YEN',title:'전설 3관문 · 견자단',bg:'#312e81',skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:'donnie',jaw:'square',top:'#111827',trim:'#f8fafc'}
};
const PORTRAIT_IMAGES={};
const _portraitImgCache={};
function getPortraitImage(key){
  if(!key)return null;
  const src=PORTRAIT_IMAGES[key];
  if(!src||typeof src!=='string')return null;
  let ent=_portraitImgCache[key];
  if(!ent||ent.src!==src){
    const img=new Image();
    ent={src,img,ok:false,err:false};
    img.onload=()=>{ent.ok=(img.naturalWidth>0&&img.naturalHeight>0);};
    img.onerror=()=>{ent.err=true;ent.ok=false;};
    img.src=src;
    _portraitImgCache[key]=ent;
  }
  return (!ent.err&&ent.img.complete&&ent.img.naturalWidth>0)?ent.img:null;
}

function drawHeroOverheadMark(cx,cy,alpha=1){
  const mk=save.equippedMark;
  if(!mk)return;
  const bob=Math.sin(frm*0.1)*1.5;
  c.save();
  c.globalAlpha=alpha;
  c.textAlign='center';
  if(mk==='goldStar'){
    drawArcadeText('★',cx,cy+bob,'#fbbf24',14,'center',3.2);
  }else if(mk==='flameStar'){
    const pulse=1+0.12*Math.sin(frm*0.28);
    const jx=Math.sin(frm*0.42)*0.9;
    c.translate(cx+jx,cy+bob-4);
    c.scale(pulse,pulse);
    drawArcadeText('★',0,5,'#ef4444',16,'center',4.2);
    drawArcadeText('★',0,5,'#f97316',14,'center',2.2);
    drawArcadeText('★',0,5,'#fef08a',11,'center',0);
  }else if(mk==='doubleStar'){
    drawArcadeText('★★',cx,cy+bob,'#fbbf24',13,'center',3.2);
  }
  c.restore();
}
function drawArcadeText(txt,x,y,fill,size=15,align='center',strokeW=4){
  c.save();c.font=`900 ${size}px sans-serif`;c.textAlign=align;c.lineJoin='round';
  c.fillStyle='rgba(2,6,23,0.85)';c.fillText(txt,x+2,y+2);
  c.strokeStyle='#020617';c.lineWidth=strokeW;c.strokeText(txt,x,y);
  c.fillStyle=fill;c.fillText(txt,x,y);c.restore();
}

function drawNpcTag(x,y,label,alpha=1,showTalk=false){
  c.save();c.globalAlpha=alpha;c.font='bold 11px sans-serif';c.textAlign='center';
  const w=c.measureText(label).width+16,bx=x-w/2;
  c.fillStyle='rgba(15,23,42,0.74)';c.strokeStyle='rgba(253,230,138,0.38)';c.lineWidth=1;
  c.beginPath();c.roundRect(bx,y-14,w,18,9);c.fill();c.stroke();
  c.fillStyle='#fef3c7';c.fillText(label,x,y-1);
  if(showTalk){
    const bob=Math.sin(frm*0.14)*2;
    c.font='12px sans-serif';c.fillText('💬',bx+w+10,y+bob);
  }
  c.restore();
}

function getHairHi(col){
  if(!col)return '#3f3028';
  const s=col.toLowerCase();
  if(s==='#cbd5e1'||s==='#e2e8f0')return '#f8fafc';
  if(s==='#eab308'||s==='#facc15')return '#fef08a';
  if(s==='#78350f'||s==='#92400e'||s==='#b45309')return '#d97706';
  return '#473629';
}

function drawPortrait(x,y,size,spec,state,shakeTm,facing,imgKey=null){
  const jx=shakeTm>0?Math.sin(frm*2.7)*3.5:0,jy=shakeTm>0?Math.cos(frm*3.1)*2:0;
  const px=x+jx,py=y+jy,cx=px+size/2,cy=py+size/2;
  const pImg=getPortraitImage(imgKey);
  c.save();
  c.beginPath();c.roundRect(px,py,size,size,8);c.clip();
  if(pImg){
    c.save();
    c.filter=state==='ko'?'grayscale(100%) brightness(0.68) contrast(1.22)':(state==='injured'?'saturate(0.75) contrast(1.12)':(state==='ult'?'contrast(1.15) saturate(1.15)':'none'));
    c.translate(cx,cy);if(facing<0)c.scale(-1,1);
    const sc=Math.max(size/pImg.naturalWidth,size/pImg.naturalHeight),dw=pImg.naturalWidth*sc,dh=pImg.naturalHeight*sc;
    c.drawImage(pImg,-dw/2,-dh/2,dw,dh);
    c.restore();
    c.filter='none';
    if(state==='ult'){
      const ug=c.createRadialGradient(cx,cy,size*0.18,cx,cy,size*0.75);
      ug.addColorStop(0,'rgba(254,240,138,0)');ug.addColorStop(0.7,'rgba(250,204,21,0.18)');ug.addColorStop(1,'rgba(245,158,11,0.52)');
      c.fillStyle=ug;c.fillRect(px,py,size,size);
      c.strokeStyle='rgba(254,240,138,0.45)';c.lineWidth=1.8;
      for(let i=0;i<6;i++){const a=i*Math.PI/3+frm*0.18;c.beginPath();c.moveTo(cx+Math.cos(a)*size*0.32,cy+Math.sin(a)*size*0.32);c.lineTo(cx+Math.cos(a)*size,cy+Math.sin(a)*size);c.stroke();}
    }else if(state==='injured'){
      const tg=c.createLinearGradient(px,py,px,py+size*0.62);
      tg.addColorStop(0,'rgba(2,6,23,0.52)');tg.addColorStop(1,'rgba(2,6,23,0)');
      c.fillStyle=tg;c.fillRect(px,py,size,size);
      const vg=c.createRadialGradient(cx,cy,size*0.24,cx,cy,size*0.72);
      vg.addColorStop(0,'rgba(153,27,27,0)');vg.addColorStop(1,'rgba(153,27,27,0.56)');
      c.fillStyle=vg;c.fillRect(px,py,size,size);
      c.save();c.translate(cx,cy+3);c.scale(facing,1);
      c.strokeStyle='rgba(153,27,27,0.78)';c.lineWidth=1.05;c.lineCap='round';
      c.beginPath();c.moveTo(-4,0);c.lineTo(1.5,2.5);c.moveTo(-3.2,2.2);c.lineTo(1.8,4.4);c.stroke();
      c.restore();
    }else if(state==='ko'){
      const kg=c.createLinearGradient(px,py,px,py+size*0.72);
      kg.addColorStop(0,'rgba(2,6,23,0.92)');kg.addColorStop(0.62,'rgba(2,6,23,0.82)');kg.addColorStop(1,'rgba(2,6,23,0)');
      c.fillStyle=kg;c.fillRect(px,py,size,size);
    }
  }else{
    c.save();
    if(state==='ko')c.filter='grayscale(100%) brightness(0.76) contrast(1.18)';
    if(state==='ult'){
      const g=c.createRadialGradient(cx,cy,4,cx,cy,size*0.75);
      g.addColorStop(0,'#fef08a');g.addColorStop(0.55,'#f59e0b');g.addColorStop(1,'#78350f');
      c.fillStyle=g;c.fillRect(px,py,size,size);
      c.strokeStyle='rgba(255,255,255,0.42)';c.lineWidth=2;
      for(let i=0;i<6;i++){const a=i*Math.PI/3+frm*0.18;c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*size,cy+Math.sin(a)*size);c.stroke();}
    }else{
      c.fillStyle=spec.bg;c.fillRect(px,py,size,size);
      c.fillStyle='rgba(255,255,255,0.08)';c.beginPath();c.moveTo(px,py);c.lineTo(px+size*0.7,py);c.lineTo(px+size*0.24,py+size);c.lineTo(px,py+size);c.closePath();c.fill();
      c.fillStyle='rgba(2,6,23,0.34)';c.beginPath();c.moveTo(px+size*0.66,py);c.lineTo(px+size,py);c.lineTo(px+size,py+size);c.lineTo(px+size*0.36,py+size);c.closePath();c.fill();
    }
    c.save();c.translate(cx,cy+3);c.scale(facing,1);
    c.fillStyle=spec.top;
    c.beginPath();c.moveTo(-24,25);c.quadraticCurveTo(-20,11,-6,10);c.lineTo(7,10);c.quadraticCurveTo(20,12,24,25);c.closePath();c.fill();
    c.fillStyle='rgba(2,6,23,0.28)';c.beginPath();c.moveTo(-24,25);c.quadraticCurveTo(-20,11,-6,10);c.lineTo(-2,25);c.closePath();c.fill();
    c.fillStyle='rgba(255,255,255,0.12)';c.beginPath();c.moveTo(4,10);c.quadraticCurveTo(18,12,24,25);c.lineTo(12,25);c.closePath();c.fill();
    if(spec.top==='#eab308'){c.fillStyle='#0f172a';c.fillRect(-16,12,3.6,13);c.fillRect(10,12,3.6,13);}
    c.fillStyle=spec.trim;c.beginPath();c.moveTo(-6,10);c.lineTo(6,10);c.lineTo(1,23);c.closePath();c.fill();
    if(spec.towel){c.fillStyle=spec.towel;c.beginPath();c.roundRect(-9,9,18,6,3);c.fill();c.fillStyle='rgba(2,6,23,0.14)';c.fillRect(-8,12.5,16,2.2);}
    if(spec.tie){c.fillStyle=spec.tie;c.fillRect(-0.5,14,3.5,10);}
    if(spec.suspenders){c.fillStyle=spec.suspenders;c.fillRect(-13,11,3.2,14);c.fillRect(9.5,11,3.2,14);}
    if(spec.bowtie){
      c.fillStyle=spec.bowtie;
      c.beginPath();c.moveTo(0,13.5);c.lineTo(-5.5,11);c.lineTo(-5.5,16);c.closePath();c.fill();
      c.beginPath();c.moveTo(0,13.5);c.lineTo(5.5,11);c.lineTo(5.5,16);c.closePath();c.fill();
      c.beginPath();c.arc(0,13.5,1.8,0,7);c.fill();
    }

    c.fillStyle=spec.skin;
    c.beginPath();c.moveTo(-7,13);c.lineTo(-6,3);c.lineTo(5,4);c.lineTo(5,13);c.closePath();c.fill();
    c.fillStyle=spec.shade;c.beginPath();c.moveTo(-6,3);c.lineTo(5,4);c.lineTo(5,8.5);c.lineTo(-6,11);c.closePath();c.fill();
    c.fillStyle='rgba(15,23,42,0.22)';c.beginPath();c.moveTo(-7,13);c.lineTo(-6,3);c.lineTo(-1,3);c.lineTo(-2,13);c.closePath();c.fill();

    const hc=spec.hair||'#0f172a',hHi=getHairHi(hc),hs=spec.hairStyle||'flat';
    const hGrad=c.createLinearGradient(0,-22,0,12);
    hGrad.addColorStop(0,hHi);hGrad.addColorStop(0.32,hc);hGrad.addColorStop(1,hc);
    c.fillStyle=hGrad;
    if(hs==='hero'||hs==='bob70'){
      c.beginPath();
      c.moveTo(-10,-12);c.quadraticCurveTo(-15.5,-6,-15,1.5);c.quadraticCurveTo(-12.5,5,-8,4.5);
      c.lineTo(-6,3);c.closePath();c.fill();
    }else if(hs==='jackie80'){
      c.beginPath();
      c.moveTo(-11,-13);c.quadraticCurveTo(-20,-7,-19,4.5);c.quadraticCurveTo(-14,8.5,-7,6);
      c.closePath();c.fill();
    }else if(hs==='wavy'){
      c.beginPath();
      c.moveTo(-10,-12);c.quadraticCurveTo(-17,-6,-15,4);c.lineTo(-7,5);c.closePath();c.fill();
    }else if(hs==='afro'){
      c.beginPath();c.arc(-3,-10,16.5,Math.PI*0.68,Math.PI*2.15);c.closePath();c.fill();
    }

    const traceFace=()=>{
      c.beginPath();
      c.moveTo(-10,-14);c.quadraticCurveTo(-1,-20,9,-14);
      c.lineTo(10.5,-9);c.lineTo(13.5,-3);c.lineTo(10.5,-1);
      c.lineTo(11.5,2);c.lineTo(9.5,6.8);
      if(spec.jaw==='square'){c.lineTo(1,8.5);c.lineTo(-8.5,5.5);}
      else{c.lineTo(2,8.2);c.lineTo(-8,3.8);}
      c.lineTo(-11,-3);c.closePath();
    };
    c.save();traceFace();c.clip();
    c.fillStyle=spec.skin;c.fillRect(-16,-22,34,34);
    const skG=c.createLinearGradient(12,-18,-12,10);
    skG.addColorStop(0,'rgba(255,255,255,0.16)');skG.addColorStop(0.42,'rgba(255,255,255,0)');skG.addColorStop(1,'rgba(15,23,42,0.22)');
    c.fillStyle=skG;c.fillRect(-16,-22,34,34);
    c.fillStyle=spec.shade;
    c.beginPath();c.moveTo(-14,-22);c.lineTo(-1,-22);c.lineTo(0.5,-1);c.lineTo(7,8.8);c.lineTo(-14,9);c.closePath();c.fill();
    c.fillStyle='rgba(15,23,42,0.22)';
    c.beginPath();c.moveTo(-14,-22);c.lineTo(-3,-22);c.lineTo(-1.5,1);c.lineTo(3,9);c.lineTo(-14,9);c.closePath();c.fill();
    c.fillStyle=(state==='injured'||state==='ko')?'rgba(2,6,23,0.52)':'rgba(15,23,42,0.34)';
    c.beginPath();c.moveTo(-2,-11.5);c.lineTo(12,-10);c.lineTo(11.5,-5.8);c.lineTo(-1.5,-6.5);c.closePath();c.fill();
    c.fillStyle='rgba(255,255,255,0.15)';c.beginPath();c.ellipse(5.0,-1.0,3.6,2.3,0,0,7);c.fill();
    c.restore();

    if(state==='ult'){
      c.save();
      c.strokeStyle='rgba(253,224,71,0.88)';c.lineWidth=1.5;c.lineCap='round';
      c.beginPath();c.moveTo(9,-14);c.lineTo(10.5,-9);c.lineTo(13.5,-3);c.lineTo(10.5,-1);c.lineTo(11.5,2);c.lineTo(9.5,6.8);c.stroke();
      c.restore();
    }

    c.fillStyle=spec.shade;
    c.beginPath();c.ellipse(-9.5,-2,2.5,4.0,-0.15,0,7);c.fill();
    c.strokeStyle='rgba(120,53,15,0.38)';c.lineWidth=1.2;c.beginPath();c.arc(-9.4,-2,1.2,0.4,4);c.stroke();

    c.fillStyle=hGrad;
    if(hs==='hero'){
      c.beginPath();
      c.moveTo(-11.5,-7);c.quadraticCurveTo(-10.5,-21.5,0,-20.5);c.quadraticCurveTo(9.5,-21,11.5,-12.5);
      c.quadraticCurveTo(7.5,-11.5,3.5,-13);c.quadraticCurveTo(-1,-10,-6,-10);
      c.quadraticCurveTo(-8.5,-7,-9,-2);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=2.0;c.beginPath();c.moveTo(-6.5,-17);c.quadraticCurveTo(0,-19.5,7.5,-15.5);c.stroke();
    }else if(hs==='afro'){
      c.beginPath();c.arc(-2,-11,15.5,Math.PI*0.75,Math.PI*2.12);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=2;c.beginPath();c.arc(-2,-12,11.5,Math.PI*1.08,Math.PI*1.82);c.stroke();
    }else if(hs==='curly'){
      c.beginPath();c.arc(-6,-15,7.2,0,7);c.arc(2,-16,6.8,0,7);c.arc(8,-13,4.8,0,7);c.arc(-10,-10,5.5,0,7);c.fill();
      c.strokeStyle=hHi;c.lineWidth=1.8;c.beginPath();c.arc(1,-17,4,3.4,5.8);c.stroke();
    }else if(hs==='jackie80'){
      c.beginPath();
      c.moveTo(-13,-5);c.quadraticCurveTo(-13.5,-23.5,0,-22.5);c.quadraticCurveTo(11.5,-22.5,13,-10);
      c.quadraticCurveTo(6.5,-9.5,-2.5,-9.5);c.quadraticCurveTo(-7,-5.5,-9.5,-2.5);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=2.1;c.beginPath();c.moveTo(-7,-18.5);c.quadraticCurveTo(1,-21.5,9,-14.5);c.stroke();
    }else if(hs==='bob70'){
      c.beginPath();c.moveTo(-12,-7);c.quadraticCurveTo(-11,-22,0,-21);c.quadraticCurveTo(10,-21,12,-11);
      c.lineTo(5,-11);c.lineTo(2,-13);c.lineTo(-4,-11);c.lineTo(-9,-7);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=2;c.beginPath();c.moveTo(-6,-17);c.quadraticCurveTo(1,-20,8,-14);c.stroke();
    }else if(hs==='wavy'){
      c.beginPath();c.moveTo(-12,-8);c.quadraticCurveTo(-7,-22,2,-19);c.quadraticCurveTo(10,-21,12,-12);c.quadraticCurveTo(5,-11,-6,-10);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=2;c.beginPath();c.moveTo(-5,-16);c.quadraticCurveTo(2,-19,8,-15);c.stroke();
    }else if(hs==='slick'){
      c.beginPath();c.moveTo(-12,-8);c.quadraticCurveTo(-7,-21,9,-15);c.quadraticCurveTo(10,-12,4,-12);c.lineTo(-8,-9);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=1.8;c.beginPath();c.moveTo(-6,-15);c.quadraticCurveTo(1,-18,7,-14);c.stroke();
    }else if(hs==='jetli'){
      c.beginPath();c.moveTo(-10.5,-9);c.quadraticCurveTo(-2,-21,9.5,-13.5);c.quadraticCurveTo(4,-12.5,-8,-10);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=1.5;c.beginPath();c.moveTo(-5,-16);c.quadraticCurveTo(1,-18,6,-15);c.stroke();
    }else if(hs==='donnie'){
      c.beginPath();c.moveTo(-10,-9.5);c.quadraticCurveTo(-2,-20,7.5,-15);c.lineTo(3,-13.5);c.lineTo(-8,-10.5);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=1.4;c.beginPath();c.moveTo(-5,-16);c.lineTo(4,-15.5);c.stroke();
    }else if(hs==='shortNeat'){
      c.beginPath();c.moveTo(-11,-9);c.quadraticCurveTo(-4,-21,9,-14);c.quadraticCurveTo(4,-12,-8,-10);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=1.6;c.beginPath();c.moveTo(-5,-16);c.quadraticCurveTo(1,-18,6,-15);c.stroke();
    }else{
      c.beginPath();c.moveTo(-11,-10);c.quadraticCurveTo(-4,-20,9,-15);c.lineTo(8,-12);c.lineTo(-9,-10);c.closePath();c.fill();
      c.strokeStyle=hHi;c.lineWidth=1.6;c.beginPath();c.moveTo(-5,-16);c.lineTo(5,-15);c.stroke();
    }
    if(spec.sideburns){
      c.fillStyle=hc;
      c.beginPath();c.moveTo(-8,-10);c.lineTo(-5.2,-10);c.quadraticCurveTo(-4.8,-2.5,-6.5,2.2);c.lineTo(-8,-1);c.closePath();c.fill();
    }
    if(spec.headband){c.fillStyle=spec.headband;c.fillRect(-12,-14,23,3.8);c.fillStyle='rgba(2,6,23,0.16)';c.fillRect(-12,-11.2,23,1);}

    if(spec.goggles){
      c.fillStyle=spec.goggles;
      c.beginPath();c.roundRect(0,-10.5,11.5,5.5,2);c.fill();
      c.strokeStyle='rgba(248,250,252,0.58)';c.lineWidth=1.3;c.beginPath();c.moveTo(2,-9.5);c.lineTo(5,-6);c.stroke();
    }else if(spec.glasses){
      c.fillStyle='#e0f2fe';c.fillRect(0.5,-10,10.5,4.6);
      c.strokeStyle='rgba(15,23,42,0.45)';c.lineWidth=1.1;c.strokeRect(0.5,-10,10.5,4.6);
    }else if(state==='ult'){
      c.fillStyle='#fef08a';c.beginPath();c.moveTo(1.5,-7.6);c.lineTo(9.8,-8.8);c.lineTo(8.8,-5.8);c.lineTo(2.0,-5.8);c.closePath();c.fill();
      c.fillStyle='#f59e0b';c.beginPath();c.arc(6.8,-7.0,1.4,0,7);c.fill();
    }else{
      const eh=state==='injured'?1.9:2.3;
      c.fillStyle='#ffffff';c.beginPath();c.moveTo(1.6,-7.7);c.lineTo(9.6,-8.6);c.lineTo(9.0,-7.7+eh);c.lineTo(2.2,-7.7+eh);c.closePath();c.fill();
      c.fillStyle='#0f172a';c.fillRect(5.2,-8.2,2.7,eh);
      c.strokeStyle='#0f172a';c.lineWidth=1.5;c.beginPath();c.moveTo(1.2,-7.9);c.lineTo(9.8,-8.8);c.stroke();
    }
    c.strokeStyle='#0f172a';c.lineWidth=2.2;c.lineCap='round';
    c.beginPath();
    if(state==='injured'){c.moveTo(0.8,-10.4);c.lineTo(9.8,-8.8);}
    else{c.moveTo(0.8,-11.0);c.lineTo(10.4,-9.2);}
    c.stroke();

    if(state==='ult'){
      c.fillStyle='#7f1d1d';c.beginPath();c.roundRect(2.5,1.5,7.2,4.4,1.5);c.fill();
      c.fillStyle='#ffffff';c.fillRect(3,1.8,6,1.6);
    }else if(state==='injured'){
      c.strokeStyle='#450a0a';c.lineWidth=1.7;c.lineCap='round';
      c.beginPath();c.moveTo(2.4,3.1);c.lineTo(6.0,2.5);c.lineTo(9.2,3.2);c.stroke();
    }else{
      c.strokeStyle='rgba(15,23,42,0.72)';c.lineWidth=1.6;c.lineCap='round';
      c.beginPath();c.moveTo(2.8,3.0);c.lineTo(9.0,2.5);c.stroke();
    }

    if(spec.scar){c.strokeStyle='#991b1b';c.lineWidth=1.6;c.beginPath();c.moveTo(3,-10.5);c.lineTo(7,-1.5);c.stroke();}
    if(spec.mustache){c.fillStyle=hc;c.fillRect(3.5,-0.5,7,2.4);}
    if(spec.chinBeard){c.fillStyle=hc;c.beginPath();c.roundRect(3,4.2,6.5,4,1.5);c.fill();}
    if(spec.beard){c.fillStyle=hc;c.fillRect(0,0.5,10,7);}
    if(spec.fullBeard){c.fillStyle=hc;c.beginPath();c.moveTo(-5,0);c.quadraticCurveTo(2,10,9.5,4);c.lineTo(9,0);c.closePath();c.fill();}
    if(state==='injured'){
      c.strokeStyle='rgba(153,27,27,0.78)';c.lineWidth=1.0;c.lineCap='round';
      c.beginPath();c.moveTo(-3.8,-0.5);c.lineTo(1.5,2.0);c.moveTo(-3.0,1.7);c.lineTo(1.8,3.9);c.stroke();
    }
    c.restore();
    c.restore();
    c.filter='none';

    if(state==='injured'){
      const tg=c.createLinearGradient(px,py,px,py+size*0.56);
      tg.addColorStop(0,'rgba(2,6,23,0.46)');tg.addColorStop(1,'rgba(2,6,23,0)');
      c.fillStyle=tg;c.fillRect(px,py,size,size);
      const vg=c.createRadialGradient(cx,cy,size*0.24,cx,cy,size*0.72);
      vg.addColorStop(0,'rgba(153,27,27,0)');vg.addColorStop(1,'rgba(153,27,27,0.52)');
      c.fillStyle=vg;c.fillRect(px,py,size,size);
    }else if(state==='ko'){
      const kg=c.createLinearGradient(px,py,px,py+size*0.66);
      kg.addColorStop(0,'rgba(2,6,23,0.92)');kg.addColorStop(0.62,'rgba(2,6,23,0.86)');kg.addColorStop(1,'rgba(2,6,23,0)');
      c.fillStyle=kg;c.fillRect(px,py,size,size);
    }
  }
  if(shakeTm>0){c.fillStyle=`rgba(239,68,68,${0.32+0.18*(shakeTm%2)})`;c.fillRect(px,py,size,size);}
  c.restore();
  c.filter='none';
  c.save();
  c.strokeStyle='#020617';c.lineWidth=4;c.beginPath();c.roundRect(px,py,size,size,8);c.stroke();
  c.strokeStyle=state==='ult'?'#fde047':(state==='injured'?'#dc2626':(state==='ko'?'#475569':'#94a3b8'));
  c.lineWidth=1.6;c.beginPath();c.roundRect(px+1.5,py+1.5,size-3,size-3,7);c.stroke();
  c.restore();
}

function drawArcadeBar(x,y,w,h,val,trail,max,fillCol,rightAlign){
  const rVal=Math.max(0,Math.min(1,val/max)),rTr=Math.max(rVal,Math.min(1,trail/max));
  const fw=w*rVal,tw=w*rTr;
  c.save();
  c.fillStyle='#0f172a';c.fillRect(x,y,w,h);
  if(tw>fw){
    c.fillStyle='#fef08a';
    c.fillRect(rightAlign?x+w-tw:x,y,tw,h);
  }
  if(fw>0){
    const fx=rightAlign?x+w-fw:x;
    c.fillStyle=fillCol;c.fillRect(fx,y,fw,h);
    c.fillStyle='rgba(255,255,255,0.28)';c.fillRect(fx,y+1,fw,Math.max(2,h*0.32));
  }
  c.strokeStyle='#020617';c.lineWidth=3;c.strokeRect(x,y,w,h);
  c.strokeStyle='rgba(248,250,252,0.45)';c.lineWidth=1;c.strokeRect(x+1,y+1,w-2,h-2);
  c.restore();
}

function drawCombatHud(){
  const pState=p.hp<=0?'ko':(p.ultTm>0?'ult':(p.hp<=50?'injured':'normal'));
  drawPortrait(12,10,52,HERO_PORTRAIT,pState,pHud.shakeTm,1,'hero');
  drawArcadeText('DRAGON',70,22,'#fde047',13,'left',3.5);
  if(save.equippedTitle){
    const ach=ACHIEVEMENTS.find(a=>a.id===save.equippedTitle);
    if(ach){
      c.save();
      c.font='900 10.5px sans-serif';
      const tw=c.measureText(ach.tag).width+10;
      c.fillStyle='#991b1b';c.strokeStyle='#fbbf24';c.lineWidth=1.4;
      c.beginPath();c.roundRect(132,10,tw,15,4);c.fill();c.stroke();
      c.fillStyle='#fef08a';c.textAlign='center';c.fillText(ach.tag,132+tw/2,21);
      c.restore();
    }
  }
  const pHpCol=p.hp<=25?'#ef4444':(p.hp<=50?'#f59e0b':'#22c55e');
  drawArcadeBar(70,26,204,15,p.hp,pHud.hpTrail,p.maxHp||100,pHpCol,false);
  if(pHud.healFlashTm>0){
    const hf=pHud.healFlashTm/18;
    c.save();
    c.fillStyle=`rgba(74,222,128,${(hf*0.48).toFixed(2)})`;
    c.fillRect(70,26,204*(Math.max(0,p.hp)/(p.maxHp||100)),15);
    c.strokeStyle=`rgba(187,247,208,${(hf*0.95).toFixed(2)})`;
    c.lineWidth=2.4;c.strokeRect(69,25,206,17);
    c.restore();
  }

  const kx=70,ky=45,kw=174,kh=11,kiRdy=p.ki>=100;
  if(kiRdy){
    const gp=0.4+0.45*Math.sin(frm*0.26);
    c.save();c.strokeStyle=`rgba(253,224,71,${gp})`;c.lineWidth=4;c.strokeRect(kx-2,ky-2,kw+4,kh+4);c.restore();
  }
  drawArcadeBar(kx,ky,kw,kh,p.ki,p.ki,100,kiRdy?'#fbbf24':'#38bdf8',false);
  drawArcadeText(kiRdy?T('hud.dragonKickMax'):'KI '+Math.floor(p.ki)+'%',70,67,kiRdy?'#fde047':'#bae6fd',10,'left',3);

  if(bs){
    const spec=BOSS_PORTRAITS[bs.type]||BOSS_PORTRAITS.foreman;
    const bState=bs.hp<=0?'ko':(bs.hp<=bs.m*0.5?'injured':'normal');
    drawPortrait(736,10,52,spec,bState,bsHud.shakeTm,-1,bs.type);
    drawArcadeText(spec.name,730,22,fls[fi].c,12,'right',3.5);
    drawArcadeBar(526,26,204,15,bs.hp,bsHud.hpTrail,bs.m,fls[fi].c,true);
    const bTitle=bs.titleKey?T(bs.titleKey):(getBossTitle(bs.type)||spec.title);
    drawArcadeText(bs.phase2?`${bTitle} · 🔥 P2`:bTitle,730,54,bs.phase2?'#fbbf24':'#e2e8f0',10,'right',3);
  }
}

function drawBubble(x,y,txt,bg='#f8fafc',fg='#0f172a'){
  if(!txt)return;
  c.save();c.font='bold 12px sans-serif';
  const w=Math.max(54,c.measureText(txt).width+20),bx=Math.max(12,Math.min(788-w,x-w/2)),by=Math.max(14,y-36);
  c.fillStyle=bg;c.strokeStyle='#0f172a';c.lineWidth=2;
  c.beginPath();c.roundRect(bx,by,w,26,7);c.fill();c.stroke();
  c.beginPath();c.moveTo(x-5,by+26);c.lineTo(x+5,by+26);c.lineTo(x,by+33);c.closePath();c.fill();
  c.fillStyle=fg;c.textAlign='center';c.fillText(txt,bx+w/2,by+17);c.restore();
}
function drawPrompt(x,y,txt,col='#fbbf24'){
  c.save();const bob=Math.sin(frm*0.14)*4;c.font='bold 13px sans-serif';
  const w=c.measureText(txt).width+22,bx=Math.max(10,Math.min(790-w,x-w/2));
  c.fillStyle='rgba(15,23,42,0.88)';c.strokeStyle=col;c.lineWidth=2;
  c.beginPath();c.roundRect(bx,y-28+bob,w,26,6);c.fill();c.stroke();
  c.fillStyle=col;c.textAlign='center';c.fillText(txt,bx+w/2,y-11+bob);c.restore();
}

function drawHealItem(it){
  const bob=Math.sin(frm*0.12)*4,cx=it.x+it.w/2,cy=it.y+it.h/2+bob;
  c.save();c.translate(cx,cy);
  c.fillStyle='rgba(74,222,128,0.22)';c.beginPath();c.arc(0,0,22+Math.sin(frm*0.15)*3,0,7);c.fill();
  if(it.act===1){
    c.fillStyle='#ef4444';c.fillRect(-10,-13,20,26);c.fillStyle='#fbbf24';c.fillRect(-11,-14,22,4);c.fillRect(-11,10,22,4);
    c.fillStyle='#fef08a';c.beginPath();c.arc(0,0,6,0,7);c.fill();c.fillStyle='#b91c1c';c.fillRect(-4,-1,8,2);
  }else if(it.act===2){
    c.fillStyle='#f8fafc';c.beginPath();c.roundRect(-12,-2,24,11,4);c.fill();
    c.fillStyle='#f97316';c.beginPath();c.roundRect(-13,-8,26,9,5);c.fill();c.fillStyle='#0f172a';c.fillRect(-3,-8,6,17);
  }else if(it.act===3){
    c.fillStyle='#f8fafc';c.beginPath();c.arc(0,3,12,Math.PI,0);c.lineTo(12,10);c.lineTo(-12,10);c.closePath();c.fill();
    c.strokeStyle='#cbd5e1';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-9);c.lineTo(-5,0);c.moveTo(0,-9);c.lineTo(0,1);c.moveTo(0,-9);c.lineTo(5,0);c.stroke();
  }else if(it.act===4){
    c.fillStyle='#f8fafc';c.beginPath();c.arc(0,0,13,0,7);c.fill();c.fillStyle='#0f172a';c.beginPath();c.arc(0,0,13,-Math.PI/2,Math.PI/2);c.fill();
    c.fillStyle='#f8fafc';c.beginPath();c.arc(0,-6.5,6.5,0,7);c.fill();c.fillStyle='#0f172a';c.beginPath();c.arc(0,6.5,6.5,0,7);c.fill();
    c.fillStyle='#0f172a';c.beginPath();c.arc(0,-6.5,2.2,0,7);c.fill();c.fillStyle='#f8fafc';c.beginPath();c.arc(0,6.5,2.2,0,7);c.fill();
    c.strokeStyle='#fbbf24';c.lineWidth=1.5;c.beginPath();c.arc(0,0,13,0,7);c.stroke();
  }else if(it.act===5){
    c.strokeStyle='#cbd5e1';c.lineWidth=2;c.beginPath();c.moveTo(-6,-9);c.quadraticCurveTo(0,-15,6,-9);c.stroke();
    c.strokeStyle='#f59e0b';c.lineWidth=4.5;c.lineCap='round';c.beginPath();c.moveTo(-6,-8);c.lineTo(-12,11);c.moveTo(6,-8);c.lineTo(12,11);c.stroke();
  }else{
    const g=c.createRadialGradient(-3,-3,2,0,0,14);g.addColorStop(0,'#fef08a');g.addColorStop(0.6,'#f59e0b');g.addColorStop(1,'#b91c1c');
    c.fillStyle=g;c.beginPath();c.arc(0,0,13.5,0,7);c.fill();c.strokeStyle='#fef08a';c.lineWidth=2;c.beginPath();c.arc(0,0,13.5,0,7);c.stroke();
    c.strokeStyle='#7f1d1d';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.arc(0,0,7,0.4,Math.PI*1.65);c.stroke();
    c.fillStyle='#fef08a';c.beginPath();c.arc(5,-4,2.5,0,7);c.fill();
  }
  c.fillStyle='#4ade80';c.font='bold 10px sans-serif';c.textAlign='center';c.fillText(`+${DIFFS[diffIdx].heal}`,0,-19);c.restore();
}

function drawTelegraph(x,y,prog,kind='normal',warnMode=0){
  const pClamped=Math.max(0,Math.min(1,prog)),hot=pClamped>0.65;
  c.save();c.translate(x,y);
  if(warnMode===1){
    const len=6+pClamped*3;
    c.globalAlpha=0.78;
    c.strokeStyle='#fef08a';c.lineWidth=1.8;
    c.beginPath();c.arc(0,0,4.5,0,7);c.stroke();
    c.strokeStyle='#ffffff';c.lineWidth=1.5;
    c.beginPath();c.moveTo(-len,0);c.lineTo(len,0);c.moveTo(0,-len);c.lineTo(0,len);c.stroke();
    c.restore();return;
  }
  const isDelay=kind==='delay',isDash=(kind==='dashAtk'||kind==='long'),isHeavy=(kind==='heavy');
  const col=warnMode===2?(frm%2===0?'#ffffff':'#ef4444'):(isDelay?(hot?'#e0f2fe':'#a855f7'):(isHeavy?(hot?'#fef08a':'#ef4444'):(isDash?(hot?'#fde047':'#f97316'):(hot?'#fef08a':'#ef4444'))));
  c.strokeStyle=col;c.lineWidth=warnMode===2?3.2:(isHeavy?(hot?3.4:2.4):(hot?3:2));
  c.globalAlpha=warnMode===2?0.95:(0.58+0.42*pClamped);
  const r=(isHeavy?18:15)-pClamped*(isHeavy?8:7);
  c.beginPath();c.arc(0,0,r,0,7);c.stroke();
  if(isHeavy){
    c.strokeStyle='#fbbf24';c.lineWidth=1.8;
    c.beginPath();c.arc(0,0,r+4.5+Math.sin(frm*0.55)*2,0,7);c.stroke();
    c.strokeStyle=col;
    const d=8+pClamped*6;
    c.beginPath();c.moveTo(-d,-d);c.lineTo(-d*0.45,-d*0.45);c.moveTo(d,-d);c.lineTo(d*0.45,-d*0.45);
    c.moveTo(-d,d);c.lineTo(-d*0.45,d*0.45);c.moveTo(d,d);c.lineTo(d*0.45,d*0.45);c.stroke();
  }else if(isDelay){
    c.strokeStyle='#a855f7';c.lineWidth=1.8;
    c.beginPath();c.arc(0,0,r+5+Math.sin(frm*0.6)*2,0,7);c.stroke();
    c.strokeStyle=col;
  }else if(isDash){
    c.beginPath();c.moveTo(-14,0);c.lineTo(14,0);c.moveTo(-10,-5);c.lineTo(6,-5);c.moveTo(-10,5);c.lineTo(6,5);c.stroke();
  }
  const len=(isHeavy?11:9)+pClamped*(isHeavy?9:7);
  c.beginPath();c.moveTo(-len,0);c.lineTo(len,0);c.moveTo(0,-len);c.lineTo(0,len);c.stroke();
  if(warnMode===2){
    c.fillStyle=frm%2===0?'rgba(239,68,68,0.55)':'rgba(255,255,255,0.68)';
    c.beginPath();c.arc(0,0,7.2,0,7);c.fill();
    c.strokeStyle='#ffffff';c.lineWidth=1.8;
    c.beginPath();
    for(let s=0;s<6;s++){const a=s*1.047+0.2;c.moveTo(Math.cos(a)*6,Math.sin(a)*6);c.lineTo(Math.cos(a)*15,Math.sin(a)*15);}
    c.stroke();
    c.fillStyle='#020617';c.fillRect(-2.4,-r-18,4.8,9.5);c.fillRect(-2.4,-r-7,4.8,3.8);
    c.fillStyle='#ef4444';c.fillRect(-1.8,-r-17.2,3.6,8.0);c.fillRect(-1.8,-r-6.4,3.6,2.8);
    c.fillStyle='#ffffff';c.fillRect(-0.8,-r-16.5,1.6,4.0);
  }else{
    if(isHeavy&&pClamped>0.38){
      c.fillStyle='#fef08a';
      c.fillRect(-1.5,-r-13,3,6.5);
      c.fillRect(-1.5,-r-5,3,2.6);
    }
    if(hot){
      c.fillStyle=isDelay?'rgba(224,242,254,0.5)':(isHeavy?'rgba(254,240,138,0.62)':(isDash?'rgba(253,224,71,0.5)':'rgba(254,240,138,0.45)'));
      c.beginPath();c.arc(0,0,isHeavy?6.5:5.5,0,7);c.fill();
    }
  }
  c.restore();
}

function drawGroundShadow(cx,groundY,rx,lift=0,alpha=1){
  const l=Math.max(0,lift),s=Math.max(0.38,1-l/175),a=Math.max(0.10,(0.45-l/260))*alpha;
  c.save();
  c.fillStyle=`rgba(2,6,23,${(a*0.48).toFixed(3)})`;
  c.beginPath();c.ellipse(cx,groundY+1,rx*1.22*s,Math.max(2.2,rx*0.30*s),0,0,7);c.fill();
  c.fillStyle=`rgba(2,6,23,${a.toFixed(3)})`;
  c.beginPath();c.ellipse(cx,groundY+1,rx*0.86*s,Math.max(1.6,rx*0.21*s),0,0,7);c.fill();
  c.restore();
}
function drawOutLimb(x1,y1,x2,y2,w,col,out=null){
  c.lineCap='round';
  if(out){c.strokeStyle=out;c.lineWidth=w+2.4;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();
  c.strokeStyle='rgba(255,255,255,0.26)';c.lineWidth=Math.max(1,w*0.32);c.beginPath();c.moveTo(x1,y1-w*0.18);c.lineTo(x2,y2-w*0.18);c.stroke();
}
function drawTaperLimb(x1,y1,x2,y2,w1,w2,col,out=null,fold=0){
  const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy);
  if(!Number.isFinite(len)||len<1)return;
  const nx=-dy/len,ny=dx/len,r1=w1*1.10*0.5,r2=w2*0.5;
  const mx=x1+dx*0.36,my=y1+dy*0.36,rm=Math.max(r1,r2)*1.06;
  const trace=()=>{
    c.beginPath();
    c.moveTo(x1+nx*r1,y1+ny*r1);
    c.quadraticCurveTo(mx+nx*rm,my+ny*rm,x2+nx*r2,y2+ny*r2);
    c.arc(x2,y2,r2,Math.atan2(ny,nx),Math.atan2(-ny,-nx));
    c.quadraticCurveTo(mx-nx*rm,my-ny*rm,x1-nx*r1,y1-ny*r1);
    c.arc(x1,y1,r1,Math.atan2(-ny,-nx),Math.atan2(ny,nx));
    c.closePath();
  };
  c.save();trace();c.clip();
  c.fillStyle=col;trace();c.fill();
  const span=Math.max(1.5,rm*1.12),gcx=(x1+x2)*0.5,gcy=(y1+y2)*0.5;
  if(Number.isFinite(gcx+nx*span)&&Math.hypot(nx*span*2,ny*span*2)>0.5){
    const lg=c.createLinearGradient(gcx+nx*span,gcy+ny*span,gcx-nx*span,gcy-ny*span);
    lg.addColorStop(0,'rgba(255,255,255,0.22)');
    lg.addColorStop(0.45,'rgba(255,255,255,0)');
    lg.addColorStop(1,'rgba(2,6,23,0.32)');
    c.fillStyle=lg;trace();c.fill();
  }
  if(fold){
    c.strokeStyle='rgba(2,6,23,0.22)';c.lineWidth=1.1;
    const fx=x1+dx*0.52,fy=y1+dy*0.52;
    c.beginPath();c.moveTo(fx-nx*rm*0.45,fy-ny*rm*0.45);c.quadraticCurveTo(fx+dx*0.07,fy+dy*0.07,fx+nx*rm*0.55,fy+ny*rm*0.55);c.stroke();
  }
  c.restore();
  if(out){c.strokeStyle=out;c.lineWidth=1.5;c.lineJoin='round';trace();c.stroke();}
}
function drawJointedLimb(x1,y1,xm,ym,x2,y2,w1,wm,w2,col,fold=1,cuffCol=null,shortSleeveCol=null){
  const dx1=xm-x1,dy1=ym-y1,l1=Math.hypot(dx1,dy1);
  const dx2=x2-xm,dy2=y2-ym,l2=Math.hypot(dx2,dy2);
  if(!Number.isFinite(l1)||l1<0.6){drawTaperLimb(xm,ym,x2,y2,wm,w2,col,null,fold);return;}
  if(!Number.isFinite(l2)||l2<0.6){drawTaperLimb(x1,y1,xm,ym,w1,wm,shortSleeveCol||col,null,fold);return;}
  const n1x=-dy1/l1,n1y=dx1/l1,n2x=-dy2/l2,n2y=dx2/l2;
  let nmx=n1x+n2x,nmy=n1y+n2y,nmL=Math.hypot(nmx,nmy);
  if(nmL<0.2){nmx=n1x;nmy=n1y;}else{nmx/=nmL;nmy/=nmL;}
  const r1=w1*1.10*0.5,rm=wm*1.05*0.5,r2=w2*0.5;
  const m1x=x1+dx1*0.42,m1y=y1+dy1*0.42,m2x=xm+dx2*0.38,m2y=ym+dy2*0.38;
  const trace=()=>{
    c.beginPath();
    c.moveTo(x1+n1x*r1,y1+n1y*r1);
    c.quadraticCurveTo(m1x+n1x*(r1+rm)*0.57,m1y+n1y*(r1+rm)*0.57,xm+nmx*rm,ym+nmy*rm);
    c.quadraticCurveTo(m2x+n2x*(rm+r2)*0.55,m2y+n2y*(rm+r2)*0.55,x2+n2x*r2,y2+n2y*r2);
    c.arc(x2,y2,r2,Math.atan2(n2y,n2x),Math.atan2(-n2y,-n2x));
    c.quadraticCurveTo(m2x-n2x*(rm+r2)*0.55,m2y-n2y*(rm+r2)*0.55,xm-nmx*rm,ym-nmy*rm);
    c.quadraticCurveTo(m1x-n1x*(r1+rm)*0.57,m1y-n1y*(r1+rm)*0.57,x1-n1x*r1,y1-n1y*r1);
    c.arc(x1,y1,r1,Math.atan2(-n1y,-n1x),Math.atan2(n1y,n1x));
    c.closePath();
  };
  c.save();trace();c.clip();
  c.fillStyle=col;trace();c.fill();
  if(shortSleeveCol){
    const sx=x1+dx1*0.85,sy=y1+dy1*0.85;
    c.fillStyle=shortSleeveCol;
    c.beginPath();
    c.moveTo(x1+n1x*(r1+4),y1+n1y*(r1+4));c.lineTo(sx+n1x*(rm+4),sy+n1y*(rm+4));
    c.lineTo(sx-n1x*(rm+4),sy-n1y*(rm+4));c.lineTo(x1-n1x*(r1+4),y1-n1y*(r1+4));
    c.closePath();c.fill();
    c.strokeStyle='rgba(2,6,23,0.25)';c.lineWidth=1.2;c.beginPath();c.moveTo(sx+n1x*(rm+3),sy+n1y*(rm+3));c.lineTo(sx-n1x*(rm+3),sy-n1y*(rm+3));c.stroke();
  }
  const ox=x2-x1,oy=y2-y1,olen=Math.hypot(ox,oy);
  const gnx=olen>=0.5?-oy/olen:n1x,gny=olen>=0.5?ox/olen:n1y;
  const gcx=(x1+xm+x2)/3,gcy=(y1+ym+y2)/3,span=Math.max(2.0,Math.max(r1,rm)*1.15);
  if(Number.isFinite(gcx+gnx*span)&&Number.isFinite(gcy+gny*span)&&Math.hypot(gnx*span*2,gny*span*2)>0.5){
    const lg=c.createLinearGradient(gcx+gnx*span,gcy+gny*span,gcx-gnx*span,gcy-gny*span);
    lg.addColorStop(0,'rgba(255,255,255,0.22)');
    lg.addColorStop(0.45,'rgba(255,255,255,0)');
    lg.addColorStop(1,'rgba(2,6,23,0.32)');
    c.fillStyle=lg;trace();c.fill();
  }
  if(cuffCol){
    const cx0=x2-dx2*0.28,cy0=y2-dy2*0.28;
    c.fillStyle=cuffCol;
    c.beginPath();c.moveTo(cx0+n2x*5,cy0+n2y*5);c.lineTo(x2+n2x*5,y2+n2y*5);
    c.lineTo(x2-n2x*5,y2-n2y*5);c.lineTo(cx0-n2x*5,cy0-n2y*5);c.closePath();c.fill();
    c.strokeStyle='rgba(2,6,23,0.25)';c.lineWidth=1.1;c.beginPath();c.moveTo(cx0+n2x*5,cy0+n2y*5);c.lineTo(cx0-n2x*5,cy0-n2y*5);c.stroke();
  }
  if(fold){
    c.strokeStyle='rgba(2,6,23,0.24)';c.lineWidth=1.15;
    c.beginPath();c.moveTo(xm-nmx*rm*0.22,ym-nmy*rm*0.22);c.quadraticCurveTo(xm+dx1*0.04,ym+dy1*0.04,xm+nmx*rm*0.58,ym+nmy*rm*0.58);c.stroke();
    c.fillStyle='rgba(255,255,255,0.16)';c.beginPath();c.arc(xm+nmx*rm*0.28,ym+nmy*rm*0.28,Math.max(1.0,rm*0.28),0,7);c.fill();
  }
  c.restore();
}
function drawFlowRibbon(x,y,len,w,col,phase=0,dir=-1){
  const wv=Math.sin(frm*0.24+phase)*2.2;
  c.save();c.fillStyle=col;
  c.beginPath();c.moveTo(x,y-w*0.36);
  c.quadraticCurveTo(x+dir*len*0.55,y+wv-w*0.44,x+dir*len,y+wv*1.2+2);
  c.quadraticCurveTo(x+dir*len*0.55,y+wv+w*0.44,x,y+w*0.36);
  c.closePath();c.fill();
  c.fillStyle='rgba(2,6,23,0.18)';c.fillRect(Math.min(x,x+dir*len),y+w*0.1,Math.abs(dir*len)*0.6,w*0.25);
  c.restore();
}
function drawKungFuShoe(x,y,w=12,h=5.0,col='#f8fafc',sole='#0f172a',stripeCol=null){
  const trace=()=>{
    c.beginPath();
    c.moveTo(x,y+h);c.lineTo(x,y+1.1);c.quadraticCurveTo(x+w*0.5,y-0.5,x+w,y+h*0.46);
    c.quadraticCurveTo(x+w+1.2,y+h,x+w-1,y+h);c.closePath();
  };
  c.save();trace();c.clip();
  c.fillStyle=col;trace();c.fill();
  const sg=c.createLinearGradient(x,y,x,y+h);
  sg.addColorStop(0,'rgba(255,255,255,0.22)');sg.addColorStop(0.55,'rgba(255,255,255,0)');sg.addColorStop(1,'rgba(2,6,23,0.22)');
  c.fillStyle=sg;c.fillRect(x-1,y-1,w+3,h+2);
  c.fillStyle='rgba(255,255,255,0.22)';c.beginPath();c.moveTo(x+1.2,y+1.4);c.lineTo(x+w*0.72,y+1.6);c.lineTo(x+w*0.38,y+h*0.48);c.lineTo(x+1,y+h*0.48);c.closePath();c.fill();
  c.fillStyle=sole;c.fillRect(x,y+h-1.6,w+1,1.8);
  c.fillStyle='rgba(2,6,23,0.22)';c.fillRect(x+w*0.32,y+h-2.1,w*0.28,0.8);
  if(stripeCol){c.fillStyle=stripeCol;c.fillRect(x+w*0.28,y+1.0,2.1,h-2.2);c.fillRect(x+w*0.52,y+1.4,1.9,h-2.6);}
  c.restore();
}
function drawBareFoot(x,y,skin='#8d5524',shade='#6b3e18'){
  c.save();c.fillStyle=skin;
  c.beginPath();c.moveTo(x,y+5);c.lineTo(x+1,y+0.9);c.quadraticCurveTo(x+7,y-0.2,x+12.5,y+3.2);
  c.lineTo(x+12.5,y+5);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,0.18)';c.beginPath();c.moveTo(x+2,y+1.5);c.quadraticCurveTo(x+6.8,y+0.8,x+10.5,y+3.0);c.lineTo(x+6,y+3.2);c.closePath();c.fill();
  c.fillStyle=shade;c.beginPath();c.moveTo(x+0.4,y+3.2);c.quadraticCurveTo(x+5.5,y+2.6,x+12.0,y+3.5);c.lineTo(x+12.0,y+5);c.lineTo(x+0.4,y+5);c.closePath();c.fill();
  c.restore();
}
function drawFrontBelt(cx,y,waistW,col,knot=true){
  const kx=cx+2.0;
  c.save();c.fillStyle=col;
  c.fillRect(cx-waistW-1,y,waistW*2+2,3.6);
  c.fillStyle='rgba(2,6,23,0.24)';c.fillRect(cx-waistW-1,y+2.4,waistW*2+2,1.2);
  if(knot){
    c.fillStyle=col;
    c.beginPath();c.moveTo(kx-1,y+3.4);c.lineTo(kx-5,y+11);c.lineTo(kx-1.5,y+11);c.lineTo(kx+1,y+4);c.closePath();c.fill();
    c.beginPath();c.moveTo(kx+1,y+3.4);c.lineTo(kx+5.5,y+10.5);c.lineTo(kx+2,y+10.5);c.lineTo(kx-0.5,y+4);c.closePath();c.fill();
    c.fillStyle='rgba(2,6,23,0.22)';c.fillRect(kx-2.2,y+2.6,4.4,1.6);
    c.fillStyle=col;c.beginPath();c.roundRect(kx-2.2,y-0.5,4.4,4.5,1.2);c.fill();
  }
  c.restore();
}
function drawFist(cx,cy,r=3.6,skin='#fed7aa'){
  c.save();c.fillStyle=skin;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
  const fg=c.createLinearGradient(cx+r,cy-r,cx-r,cy+r);
  fg.addColorStop(0,'rgba(255,255,255,0.22)');fg.addColorStop(0.45,'rgba(255,255,255,0)');fg.addColorStop(1,'rgba(2,6,23,0.30)');
  c.fillStyle=fg;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
  c.fillStyle='rgba(255,255,255,0.30)';
  c.beginPath();c.arc(cx+r*0.24,cy-r*0.32,r*0.24,0,7);c.arc(cx+r*0.46,cy-r*0.04,r*0.18,0,7);c.fill();
  c.restore();
}
function drawHand(cx,cy,kind='fist',skin='#fed7aa',r=3.6,ang=0){
  if(kind==='fist'){drawFist(cx,cy,r,skin);return;}
  c.save();c.translate(cx,cy);c.rotate(ang);
  c.fillStyle=skin;
  if(kind==='palmUp'){
    c.beginPath();c.moveTo(-2.5,3);c.lineTo(-2.8,-5.5);c.quadraticCurveTo(0,-7.5,2.5,-5);
    c.lineTo(2.8,2.5);c.closePath();c.fill();
    c.beginPath();c.arc(-3.2,0.5,1.5,0,7);c.fill();
    c.fillStyle='rgba(255,255,255,0.22)';c.beginPath();c.ellipse(0.6,-3.2,1.1,2.2,0,0,7);c.fill();
  }else if(kind==='open'){
    c.beginPath();c.moveTo(-3.2,2.2);c.quadraticCurveTo(0,-2.6,5.8,-1.2);
    c.quadraticCurveTo(6.2,1.6,1.2,2.8);c.closePath();c.fill();
    c.fillStyle='rgba(255,255,255,0.22)';c.beginPath();c.ellipse(2.0,-0.8,2.2,0.75,-0.1,0,7);c.fill();
  }else{
    c.beginPath();c.ellipse(0,1.2,2.3,3.2,0,0,7);c.fill();
    c.fillStyle='rgba(255,255,255,0.20)';c.beginPath();c.arc(0.7,0.2,1.0,0,7);c.fill();
  }
  c.fillStyle='rgba(2,6,23,0.22)';c.beginPath();c.arc(-0.5,1.0,r*0.55,0,Math.PI);c.fill();
  c.restore();
}
const STANCE_PRESETS={
  jkd:{bfx:-15,ffx:15,bkx:-9.5,fkx:11.5,drop:7,lean:0.11,bFreq:0.22,bY:2.2,bX:1.6,fa:[12,2,26,-7,'open',-0.18],ba:[-6,8,15,-4,'fist',0]},
  karate:{bfx:-10,ffx:10,bkx:-5.5,fkx:7.5,drop:3.5,lean:0.02,bFreq:0.08,bY:0.8,bX:0,fa:[10,3,19,-10,'fist',0],ba:[-2,11,7,9,'fist',0]},
  wingchun:{bfx:-6.5,ffx:7.5,bkx:-3,fkx:5,drop:1,lean:0,bFreq:0.09,bY:0.7,bX:0,fa:[11,1,24,-5,'palmUp',0],ba:[4,7,14,0,'palmUp',0]},
  wushu_jetli:{bfx:-8.5,ffx:9.5,bkx:-4.5,fkx:6.5,drop:1.5,lean:-0.02,bFreq:0.11,bY:1.0,bX:0.4,fa:[10,-6,21,-16,'open',-0.45],ba:[-8,10,-16,18,'open',0.6]},
  wushu_flow:{bfx:-10.5,ffx:10.5,bkx:-6.5,fkx:8,drop:4.5,lean:0.04,bFreq:0.16,bY:2.0,bX:1.5,fa:[10,4,20,-5,'open',-0.25],ba:[-6,6,3,-7,'open',0.25]},
  power:{bfx:-9.5,ffx:9.5,bkx:-5.5,fkx:6.5,drop:2.5,lean:0.04,bFreq:0.08,bY:1.0,bX:0,fa:[10,2,19,-7,'fist',0],ba:[6,5,19,-5,'fist',0]},
  power_han:{bfx:-8,ffx:9,bkx:-4.5,fkx:6,drop:1,lean:-0.03,bFreq:0.08,bY:0.8,bX:0,fa:[11,4,23,1,'fist',0],ba:[-8,10,-15,14,'open',0.5]},
  reach_kareem:{bfx:-10,ffx:11,bkx:-5.5,fkx:7.5,drop:0,lean:-0.03,bFreq:0.10,bY:1.1,bX:0.6,fa:[12,3,27,-3,'open',-0.1],ba:[-8,6,-17,12,'open',0.5]},
  reach_guard:{bfx:-9,ffx:9.5,bkx:-5,fkx:7,drop:3.5,lean:0.05,bFreq:0.12,bY:1.2,bX:0.3,fa:[9,3,17,-10,'fist',0],ba:[3,6,9,-7,'fist',0]},
  civilian:{bfx:-4.5,ffx:4.5,bkx:-4.5,fkx:4.5,drop:0,lean:0,bFreq:0.05,bY:0.6,bX:0,fa:[4,12,3,24,'relaxed',0],ba:[-4,12,-3,24,'relaxed',0]}
};
function getStanceMotion(sp,mv,active){
  if(active)return {bx:0,byOff:0,lean:0};
  const damp=mv?0.35:1,s=Math.sin(frm*sp.bFreq),c0=Math.cos(frm*sp.bFreq*0.5);
  return {bx:c0*sp.bX*damp,byOff:sp.drop+s*sp.bY*damp,lean:sp.lean};
}
function getWalkLegPose(phase,baseHipY,stride=12){
  const walkBounce=-Math.abs(Math.sin(phase))*2.6,hipY=baseHipY+walkBounce;
  const calcLeg=a=>{
    const fx=-Math.cos(a)*stride,sw=Math.max(0,Math.sin(a)),lift=sw*7.2;
    const fy=-3.2-lift,kx=fx*0.55+3.5+sw*4.5,ky=hipY+21.5-sw*6.0;
    const pitch=sw>0?Math.max(-0.22,Math.min(0.20,Math.cos(a)*0.24*Math.sqrt(sw))):0;
    return {fx,fy,kx,ky,lift,pitch};
  };
  return {hipY,walkBounce,back:calcLeg(phase+Math.PI),front:calcLeg(phase)};
}
function drawWalkShoe(fx,fy,pitch,w0=12,h0=4.8,col='#0f172a',sole='#0f172a',stripeCol=null){
  if(!pitch){drawKungFuShoe(fx-4,fy-1.8,w0,h0,col,sole,stripeCol);return;}
  c.save();c.translate(fx,fy);c.rotate(pitch);drawKungFuShoe(-4,-1.8,w0,h0,col,sole,stripeCol);c.restore();
}
function drawWalkBareFoot(fx,fy,pitch,skin='#8d5524',shade='#6b3e18'){
  if(!pitch){drawBareFoot(fx-1,fy,skin,shade);return;}
  c.save();c.translate(fx,fy+1.5);c.rotate(pitch);drawBareFoot(-1,-1.5,skin,shade);c.restore();
}
function drawNeck(cx,topY,h=5.5,w=5.2,skin='#fed7aa',shade='#f1b17e'){
  const hw=w*0.88*0.5,ty=topY-0.9,nh=h+0.9;
  c.fillStyle=skin;
  c.beginPath();c.moveTo(cx-hw,ty+nh);c.lineTo(cx-hw+0.4,ty);c.lineTo(cx+hw-0.2,ty);c.lineTo(cx+hw+0.4,ty+nh);c.closePath();c.fill();
  c.fillStyle=shade;c.beginPath();c.moveTo(cx-hw+0.4,ty);c.lineTo(cx+hw-0.2,ty);c.lineTo(cx+hw,ty+nh*0.58);c.lineTo(cx-hw+0.2,ty+nh*0.78);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,0.16)';c.fillRect(cx+hw*0.2,ty+nh*0.25,hw*0.55,nh*0.58);
}
function drawMartialTorso(cx,topY,shW,waistW,h,col,opts={}){
  const vShW=(opts.kid||opts.slimFemale)?shW:shW*1.07;
  const botY=topY+h,midY=topY+h*0.46,midX=cx+2.0,bellyW=opts.belly?Math.max(vShW,waistW)+2.2:waistW+(vShW-waistW)*0.40;
  const trace=()=>{
    c.beginPath();
    c.moveTo(cx-vShW,topY+2.4);
    c.quadraticCurveTo(cx-vShW*0.45,topY-1.6,cx,topY-0.5);
    c.quadraticCurveTo(cx+vShW*0.45,topY-1.6,cx+vShW,topY+2.4);
    c.quadraticCurveTo(cx+bellyW,midY,cx+waistW,botY);
    c.lineTo(cx-waistW,botY);
    c.quadraticCurveTo(cx-bellyW,midY,cx-vShW,topY+2.4);
    c.closePath();
  };
  c.save();trace();c.clip();
  c.fillStyle=col;c.fillRect(cx-vShW-6,topY-4,vShW*2+12,h+8);
  const g=c.createLinearGradient(cx+vShW,topY,cx-vShW,botY);
  g.addColorStop(0,'rgba(255,255,255,0.22)');g.addColorStop(0.42,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(2,6,23,0.34)');
  c.fillStyle=g;c.fillRect(cx-vShW-6,topY-4,vShW*2+12,h+8);
  c.fillStyle='rgba(255,255,255,0.14)';
  c.beginPath();c.moveTo(cx+vShW*0.14,topY);c.lineTo(cx+vShW,topY+2);c.lineTo(cx+vShW*0.72,topY+h*0.30);c.lineTo(cx+vShW*0.08,topY+h*0.22);c.closePath();c.fill();
  c.fillStyle='rgba(2,6,23,0.15)';
  c.beginPath();c.moveTo(cx-vShW,topY+4);c.lineTo(cx-vShW*0.42,topY+h*0.42);c.lineTo(cx-waistW,botY);c.lineTo(cx-vShW-4,botY);c.closePath();c.fill();
  c.strokeStyle='rgba(2,6,23,0.15)';c.lineWidth=1.3;
  c.beginPath();c.moveTo(cx-vShW*0.45,topY+h*0.38);c.quadraticCurveTo(midX,topY+h*0.44,cx+vShW*0.65,topY+h*0.37);c.stroke();
  if(opts.pattern){
    c.fillStyle='#94a3b8';
    for(let py=topY+4;py<botY-2;py+=5)for(let px=cx-vShW+3;px<cx+vShW-2;px+=5)c.fillRect(px,py,2,2);
  }
  if(opts.jumpsuit){
    c.fillStyle='#0f172a';
    c.fillRect(cx-vShW*0.80,topY,2.6,h);c.fillRect(cx+vShW*0.56,topY,2.6,h);
    c.strokeStyle='rgba(15,23,42,0.55)';c.lineWidth=1.1;c.beginPath();c.moveTo(midX,topY+2);c.lineTo(midX,botY);c.stroke();
    c.fillStyle='#0f172a';c.beginPath();c.moveTo(midX-3.2,topY);c.lineTo(midX+3.2,topY);c.lineTo(midX,topY+5);c.closePath();c.fill();
  }
  if(opts.stripe){c.fillStyle=opts.stripe;c.fillRect(cx-vShW*0.72,topY,2.8,h);}
  if(opts.vest){
    c.fillStyle=opts.vest;c.fillRect(cx-vShW-2,topY,vShW*0.85,h);c.fillRect(midX+2,topY,vShW*0.85,h);
    c.fillStyle='rgba(2,6,23,0.18)';c.fillRect(cx-vShW-2,topY,2.5,h);
    if(opts.tie){c.fillStyle=opts.tie;c.fillRect(midX-1.5,topY+4,3,15);}
  }
  if(opts.suspenders){
    c.fillStyle=opts.suspenders;
    c.fillRect(cx-vShW*0.52,topY,2.4,h);c.fillRect(cx+vShW*0.36,topY,2.4,h);
    c.fillStyle='#cbd5e1';c.fillRect(cx-vShW*0.52,botY-4,2.4,2);c.fillRect(cx+vShW*0.36,botY-4,2.4,2);
  }
  if(opts.bowtie){
    c.strokeStyle='rgba(15,23,42,0.30)';c.lineWidth=1.1;c.beginPath();c.moveTo(midX-4,topY);c.lineTo(midX,topY+5);c.lineTo(midX+4,topY);c.stroke();
    c.fillStyle=opts.bowtie;
    c.beginPath();c.moveTo(midX,topY+4.5);c.lineTo(midX-4.2,topY+2.4);c.lineTo(midX-4.2,topY+6.6);c.closePath();c.fill();
    c.beginPath();c.moveTo(midX,topY+4.5);c.lineTo(midX+4.2,topY+2.4);c.lineTo(midX+4.2,topY+6.6);c.closePath();c.fill();
    c.beginPath();c.arc(midX,topY+4.5,1.4,0,7);c.fill();
  }
  if(opts.suit){
    c.fillStyle='#f8fafc';c.beginPath();c.moveTo(midX-4,topY);c.lineTo(midX+4,topY);c.lineTo(midX,topY+11);c.closePath();c.fill();
    c.fillStyle='#1e293b';c.fillRect(midX-1,topY+3,2.2,9);
  }
  if(opts.kimonoWhiteV){
    c.fillStyle='#f8fafc';c.beginPath();c.moveTo(midX-5.5,topY);c.lineTo(midX+5.5,topY);c.lineTo(midX,topY+13);c.closePath();c.fill();
    c.strokeStyle='rgba(248,250,252,0.35)';c.lineWidth=1.3;c.beginPath();c.moveTo(midX-6,topY);c.lineTo(midX+2,topY+14);c.moveTo(midX+6,topY);c.lineTo(midX-2,topY+14);c.stroke();
  }else if(opts.giCollar){
    if(opts.openGi){
      c.fillStyle=opts.skin||'#fed7aa';
      c.beginPath();c.moveTo(midX-4.5,topY);c.lineTo(midX+5.5,topY);c.lineTo(midX+2,botY);c.lineTo(midX-2,botY);c.closePath();c.fill();
      c.strokeStyle='rgba(120,53,15,0.40)';c.lineWidth=1.2;
      c.beginPath();c.moveTo(midX-1,topY+9);c.lineTo(midX+3,topY+9);c.moveTo(midX-1,topY+14);c.lineTo(midX+3,topY+14);c.stroke();
    }
    c.strokeStyle='rgba(15,23,42,0.48)';c.lineWidth=1.5;
    c.beginPath();c.moveTo(midX-5.5,topY);c.lineTo(midX+1.5,topY+13);c.moveTo(midX+5.5,topY);c.lineTo(midX-2,topY+14);c.stroke();
  }else if(opts.vneck){
    c.fillStyle=opts.skin||'#fed7aa';
    c.beginPath();c.moveTo(midX-3.5,topY);c.lineTo(midX+4.5,topY);c.lineTo(midX+0.5,topY+12);c.closePath();c.fill();
  }
  if(opts.mandarin){
    c.fillStyle=col;c.fillRect(midX-5,topY,10,4);
    c.strokeStyle='rgba(2,6,23,0.32)';c.lineWidth=1.1;c.beginPath();c.moveTo(midX-5,topY+4);c.lineTo(midX+5,topY+4);c.moveTo(midX,topY+4);c.lineTo(midX,botY);c.stroke();
    c.fillStyle=opts.btnCol||'#f8fafc';
    for(let i=0;i<4;i++)c.fillRect(midX-2.2,topY+6+i*5,4.4,1.8);
  }
  if(opts.bareChest){
    c.strokeStyle='rgba(92,40,12,0.44)';c.lineWidth=1.3;
    c.beginPath();c.moveTo(cx-vShW*0.48,topY+10);c.quadraticCurveTo(cx-1,topY+12,midX,topY+9);
    c.moveTo(midX+1,topY+9);c.quadraticCurveTo(cx+vShW*0.52,topY+12,cx+vShW*0.75,topY+9);
    c.moveTo(midX,topY+10);c.lineTo(midX,botY-3);c.stroke();
    if(!opts.slim){c.beginPath();c.moveTo(midX-3,topY+16);c.lineTo(midX+3,topY+16);c.moveTo(midX-2.5,topY+20);c.lineTo(midX+2.5,topY+20);c.stroke();}
    if(opts.chestHair){c.fillStyle='#78350f';c.fillRect(midX-4,topY+5,8,5);c.fillRect(midX-2,topY+10,4,5);}
  }else if(!opts.slimFemale&&!opts.kid){
    c.strokeStyle='rgba(2,6,23,0.22)';c.lineWidth=1.1;
    c.beginPath();c.moveTo(cx-waistW*0.65,botY-5);c.quadraticCurveTo(cx,botY-7,cx+waistW*0.7,botY-3);c.stroke();
  }
  if(opts.chineseButtons&&!opts.mandarin){c.fillStyle='#fbbf24';for(let i=0;i<3;i++)c.fillRect(midX-2,topY+4+i*6,5.5,2);}
  if(opts.towel){
    c.fillStyle=opts.towel;c.beginPath();c.roundRect(cx-7,topY-1,15,4.5,2);c.fill();
    c.fillRect(midX-1,topY+3,3.8,10);
    c.fillStyle='rgba(2,6,23,0.16)';c.fillRect(midX-1,topY+3,3.8,2);
  }
  c.restore();
}
function drawCelHead(cx,cy,r,skin='#fed7aa',shade='#f1b17e'){
  c.fillStyle=skin;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
  c.fillStyle=shade;c.beginPath();c.arc(cx-r*0.14,cy+r*0.04,r-0.4,Math.PI*0.55,Math.PI*1.55);c.fill();
}
function drawSideHead(cx,cy,rx,ry,skin='#fed7aa',shade='#f1b17e',jaw='sharp',nose='normal'){
  const srx=rx*0.88,sry=ry*0.88,nr=nose==='round'?srx+1.3:srx+0.95;
  const trace=()=>{
    c.beginPath();
    c.moveTo(cx-srx*0.92,cy-sry*0.35);
    c.quadraticCurveTo(cx-srx*0.1,cy-sry*1.08,cx+srx*0.84,cy-sry*0.54);
    c.lineTo(cx+srx*0.92,cy-sry*0.2);
    if(nose==='round')c.quadraticCurveTo(cx+nr,cy+sry*0.05,cx+srx*0.88,cy+sry*0.22);
    else{c.lineTo(cx+nr,cy+sry*0.04);c.lineTo(cx+srx*0.84,cy+sry*0.2);}
    c.lineTo(cx+srx*0.88,cy+sry*0.44);
    if(jaw==='square'){c.lineTo(cx+srx*0.72,cy+sry*0.92);c.lineTo(cx-srx*0.28,cy+sry*0.88);}
    else if(jaw==='round'){c.quadraticCurveTo(cx+srx*0.6,cy+sry*0.96,cx-srx*0.28,cy+sry*0.84);}
    else{c.lineTo(cx+srx*0.5,cy+sry*0.94);c.lineTo(cx-srx*0.26,cy+sry*0.76);}
    c.lineTo(cx-srx*0.88,cy+sry*0.24);
    c.closePath();
  };
  c.save();trace();c.clip();
  c.fillStyle=skin;c.fillRect(cx-srx-4,cy-sry-4,srx*2+10,sry*2+8);
  const hg=c.createLinearGradient(cx+srx,cy-sry,cx-srx,cy+sry);
  hg.addColorStop(0,'rgba(255,255,255,0.18)');hg.addColorStop(0.45,'rgba(255,255,255,0)');hg.addColorStop(1,'rgba(15,23,42,0.22)');
  c.fillStyle=hg;c.fillRect(cx-srx-4,cy-sry-4,srx*2+10,sry*2+8);
  c.fillStyle=shade;
  c.beginPath();c.moveTo(cx-srx-2,cy-sry-2);c.lineTo(cx-srx*0.14,cy-sry-2);c.lineTo(cx-srx*0.04,cy+sry*0.32);c.lineTo(cx+srx*0.48,cy+sry*0.78);c.lineTo(cx+srx*0.35,cy+sry);c.lineTo(cx-srx-2,cy+sry);c.closePath();c.fill();
  c.fillStyle='rgba(92,40,12,0.34)';
  c.beginPath();c.moveTo(cx-srx*0.12,cy-sry*0.36);c.lineTo(cx+srx*0.96,cy-sry*0.30);c.lineTo(cx+srx*0.92,cy-sry*0.05);c.lineTo(cx-srx*0.08,cy-sry*0.08);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,0.18)';c.beginPath();c.ellipse(cx+srx*0.34,cy+sry*0.08,srx*0.28,sry*0.20,0,0,7);c.fill();
  c.restore();
  c.strokeStyle='rgba(120,53,15,0.46)';c.lineWidth=1.0;c.beginPath();c.moveTo(cx+0.4,cy+sry*0.44);c.lineTo(cx+2.8,cy+sry*0.42);c.stroke();
  c.fillStyle=shade;c.beginPath();c.ellipse(cx-srx*0.66,cy+sry*0.08,1.3,2.1,-0.15,0,7);c.fill();
}
function drawCartoonEye(cx,cy,female=false){
  const lx=cx-2.15,rx=cx+0.20;
  if(female){
    c.fillStyle='#ffffff';
    c.beginPath();c.moveTo(lx-0.6,cy-0.1);c.quadraticCurveTo(lx+0.4,cy-1.15,lx+1.4,cy-0.2);c.quadraticCurveTo(lx+0.4,cy+0.55,lx-0.6,cy-0.1);c.closePath();c.fill();
    c.beginPath();c.moveTo(rx-0.35,cy-0.1);c.quadraticCurveTo(rx+0.4,cy-1.1,rx+1.15,cy-0.2);c.quadraticCurveTo(rx+0.4,cy+0.5,rx-0.35,cy-0.1);c.closePath();c.fill();
    c.fillStyle='#0f172a';c.beginPath();c.arc(lx+0.4,cy-0.15,0.68,0,7);c.arc(rx+0.42,cy-0.15,0.60,0,7);c.fill();
    c.fillStyle='#ffffff';c.fillRect(lx+0.15,cy-0.45,0.42,0.42);c.fillRect(rx+0.25,cy-0.45,0.36,0.42);
    c.strokeStyle='#1e293b';c.lineWidth=1.1;c.lineCap='round';
    c.beginPath();c.moveTo(lx-0.7,cy-0.25);c.quadraticCurveTo(lx+0.4,cy-1.3,lx+1.45,cy-0.25);
    c.moveTo(rx-0.45,cy-0.25);c.quadraticCurveTo(rx+0.4,cy-1.2,rx+1.25,cy-0.25);c.stroke();
    c.lineWidth=0.95;c.beginPath();c.moveTo(lx-0.8,cy-1.55);c.quadraticCurveTo(lx+0.4,cy-2.15,lx+1.45,cy-1.45);c.stroke();
    return;
  }
  c.fillStyle='#ffffff';
  c.beginPath();c.moveTo(lx-0.25,cy-0.8);c.lineTo(lx+1.55,cy-0.42);c.lineTo(lx+1.25,cy+0.48);c.lineTo(lx-0.18,cy+0.32);c.closePath();c.fill();
  c.beginPath();c.moveTo(rx,cy-0.42);c.lineTo(rx+1.30,cy-0.8);c.lineTo(rx+1.18,cy+0.32);c.lineTo(rx+0.08,cy+0.48);c.closePath();c.fill();
  c.fillStyle='#0f172a';c.fillRect(lx+0.5,cy-0.62,0.92,1.05);c.fillRect(rx+0.38,cy-0.62,0.86,1.05);
  c.strokeStyle='#0f172a';c.lineWidth=1.15;c.lineCap='round';
  c.beginPath();c.moveTo(lx-0.4,cy-0.85);c.lineTo(lx+1.65,cy-0.48);c.moveTo(rx-0.08,cy-0.48);c.lineTo(rx+1.4,cy-0.85);c.stroke();
  c.lineWidth=1.40;
  c.beginPath();c.moveTo(lx-0.8,cy-1.95);c.lineTo(lx+1.70,cy-1.2);c.moveTo(rx-0.12,cy-1.2);c.lineTo(rx+1.65,cy-1.95);c.stroke();
}
function drawHairProfile(cx,cy,rx,ry,style,col,opts={}){
  rx*=0.88;ry*=0.88;
  const fl=opts.flutter||0,hHi=getHairHi(col);
  c.save();
  const g=c.createLinearGradient(cx,cy-ry*1.25,cx,cy+ry*0.9);
  g.addColorStop(0,hHi);g.addColorStop(0.28,col);g.addColorStop(1,col);
  c.fillStyle=g;
  if(style==='hero'){
    c.beginPath();
    c.moveTo(cx-rx*1.02,cy-ry*0.18);
    c.quadraticCurveTo(cx-rx*0.95,cy-ry*1.18,cx,cy-ry*1.14);
    c.quadraticCurveTo(cx+rx*0.92,cy-ry*1.16,cx+rx*0.96,cy-ry*0.42);
    c.quadraticCurveTo(cx+rx*0.45,cy-ry*0.38,cx+rx*0.12,cy-ry*0.50);
    c.quadraticCurveTo(cx-rx*0.24,cy-ry*0.34,cx-rx*0.56,cy-ry*0.28);
    c.lineTo(cx-rx*0.58,cy+ry*0.32);
    c.quadraticCurveTo(cx-rx*0.86,cy+ry*0.44,cx-rx*1.04,cy+ry*0.26);
    c.closePath();c.fill();
    c.fillStyle=col;c.beginPath();c.moveTo(cx-rx*0.48,cy-ry*0.30);c.lineTo(cx-rx*0.24,cy-ry*0.30);c.quadraticCurveTo(cx-rx*0.22,cy+ry*0.14,cx-rx*0.38,cy+ry*0.36);c.lineTo(cx-rx*0.48,cy+ry*0.16);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.4;c.beginPath();c.moveTo(cx-rx*0.55,cy-ry*0.90);c.quadraticCurveTo(cx+0.5,cy-ry*1.04,cx+rx*0.62,cy-ry*0.76);c.stroke();
  }else if(style==='jackie80'){
    c.beginPath();
    c.moveTo(cx-rx*1.16,cy+ry*0.56);
    c.quadraticCurveTo(cx-rx*1.26,cy-ry*0.45,cx-rx*0.92,cy-ry*1.12);
    c.quadraticCurveTo(cx+rx*0.05,cy-ry*1.28,cx+rx*0.92,cy-ry*1.12);
    c.quadraticCurveTo(cx+rx*1.18,cy-ry*0.72,cx+rx*1.04,cy-ry*0.26);
    c.quadraticCurveTo(cx+rx*0.45,cy-ry*0.24,cx-rx*0.22,cy-ry*0.22);
    c.quadraticCurveTo(cx-rx*0.58,cy+ry*0.18,cx-rx*0.68,cy+ry*0.54);
    c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.6;c.beginPath();c.moveTo(cx-rx*0.62,cy-ry*0.94);c.quadraticCurveTo(cx+1,cy-ry*1.12,cx+rx*0.68,cy-ry*0.72);c.stroke();
  }else if(style==='jetli'){
    c.beginPath();
    c.moveTo(cx-rx*0.96,cy-ry*0.24);
    c.quadraticCurveTo(cx-rx*0.48,cy-ry*1.16,cx+rx*0.86,cy-ry*0.62);
    c.quadraticCurveTo(cx+rx*0.34,cy-ry*0.50,cx-rx*0.70,cy-ry*0.36);
    c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.3;c.beginPath();c.moveTo(cx-rx*0.45,cy-ry*0.90);c.quadraticCurveTo(cx+0.8,cy-ry*1.00,cx+rx*0.52,cy-ry*0.76);c.stroke();
  }else if(style==='donnie'){
    c.beginPath();
    c.moveTo(cx-rx*0.92,cy-ry*0.28);
    c.quadraticCurveTo(cx-rx*0.42,cy-ry*1.12,cx+rx*0.68,cy-ry*0.76);
    c.lineTo(cx+rx*0.26,cy-ry*0.62);
    c.lineTo(cx-rx*0.74,cy-ry*0.40);
    c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.2;c.beginPath();c.moveTo(cx-rx*0.42,cy-ry*0.90);c.lineTo(cx+rx*0.34,cy-ry*0.82);c.stroke();
  }else if(style==='bob70'){
    c.beginPath();
    c.moveTo(cx-rx*0.95,cy-ry*0.22);c.quadraticCurveTo(cx-rx*1.12,cy+ry*0.24,cx-rx*0.92,cy+ry*0.58);
    c.lineTo(cx-rx*0.54,cy+ry*0.42);c.closePath();c.fill();
    c.beginPath();
    c.moveTo(cx-rx*1.04,cy-ry*0.14);c.quadraticCurveTo(cx-rx*0.92,cy-ry*1.20,cx,cy-ry*1.14);
    c.quadraticCurveTo(cx+rx*0.88,cy-ry*1.16,cx+rx*1.00,cy-ry*0.34);
    c.lineTo(cx+rx*0.30,cy-ry*0.34);c.lineTo(cx-rx*0.42,cy-ry*0.18);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.5;c.beginPath();c.moveTo(cx-rx*0.55,cy-ry*0.88);c.quadraticCurveTo(cx+1,cy-ry*1.02,cx+rx*0.62,cy-ry*0.72);c.stroke();
  }else if(style==='curly'){
    c.beginPath();
    c.arc(cx-rx*0.45,cy-ry*0.72,rx*0.58,0,7);c.arc(cx+rx*0.25,cy-ry*0.82,rx*0.54,0,7);
    c.arc(cx+rx*0.72,cy-ry*0.52,rx*0.4,0,7);c.arc(cx-rx*0.88,cy-ry*0.25,rx*0.48,0,7);c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.4;c.beginPath();c.arc(cx+1,cy-ry*0.88,rx*0.32,3.4,5.8);c.stroke();
  }else if(style==='wavy'){
    c.beginPath();
    c.moveTo(cx-rx*1.05,cy+ry*0.32);c.quadraticCurveTo(cx-rx*0.95,cy-ry*1.25,cx+rx*0.15,cy-ry*1.1);
    c.quadraticCurveTo(cx+rx*0.95,cy-ry*1.1,cx+rx*0.96,cy-ry*0.42);
    c.quadraticCurveTo(cx+rx*0.25,cy-ry*0.36,cx-rx*0.55,cy-ry*0.2);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.4;c.beginPath();c.moveTo(cx-rx*0.5,cy-ry*0.88);c.quadraticCurveTo(cx+1,cy-ry*1.04,cx+rx*0.6,cy-ry*0.74);c.stroke();
  }else if(style==='afro'){
    c.beginPath();c.arc(cx-1.0,cy-ry*0.46,rx*1.52,Math.PI*0.7,Math.PI*2.18);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.5;c.beginPath();c.arc(cx-1.0,cy-ry*0.52,rx*1.12,Math.PI*1.08,Math.PI*1.82);c.stroke();
  }else if(style==='shortNeat'){
    c.beginPath();c.moveTo(cx-rx*0.95,cy-ry*0.24);c.quadraticCurveTo(cx-rx*0.45,cy-ry*1.2,cx+rx*0.86,cy-ry*0.62);
    c.quadraticCurveTo(cx+rx*0.35,cy-ry*0.48,cx-rx*0.7,cy-ry*0.34);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.3;c.beginPath();c.moveTo(cx-rx*0.45,cy-ry*0.9);c.quadraticCurveTo(cx+1,cy-ry*1.02,cx+rx*0.55,cy-ry*0.76);c.stroke();
  }else if(style==='slick'){
    c.beginPath();c.moveTo(cx-rx*0.98,cy-ry*0.18);c.quadraticCurveTo(cx-rx*0.45,cy-ry*1.25,cx+rx*0.86,cy-ry*0.68);
    c.lineTo(cx+rx*0.46,cy-ry*0.44);c.lineTo(cx-rx*0.68,cy-ry*0.3);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.4;c.beginPath();c.moveTo(cx-rx*0.5,cy-ry*0.88);c.quadraticCurveTo(cx+1,cy-ry*1.02,cx+rx*0.58,cy-ry*0.74);c.stroke();
  }else if(style==='lindaBob'){
    c.beginPath();
    c.moveTo(cx-rx*1.12-fl*0.5,cy+ry*1.05);c.quadraticCurveTo(cx-rx*1.3,cy-ry*0.4,cx-rx*0.2,cy-ry*1.18);
    c.quadraticCurveTo(cx+rx*0.92,cy-ry*1.18,cx+rx*0.96,cy-ry*0.34);
    c.lineTo(cx+rx*0.25,cy-ry*0.36);c.lineTo(cx-rx*0.38,cy+ry*1.02);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.5;c.beginPath();c.moveTo(cx-rx*0.6,cy-ry*0.88);c.quadraticCurveTo(cx+1,cy-ry*1.04,cx+rx*0.6,cy-ry*0.72);c.stroke();
  }else if(style==='childBob'){
    c.beginPath();
    c.moveTo(cx-rx*1.06,cy+ry*0.22);c.quadraticCurveTo(cx-rx*1.02,cy-ry*1.18,cx,cy-ry*1.15);
    c.quadraticCurveTo(cx+rx*0.92,cy-ry*1.15,cx+rx*0.96,cy-ry*0.28);
    c.lineTo(cx+rx*0.2,cy-ry*0.34);c.lineTo(cx-rx*0.52,cy+ry*0.25);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.4;c.beginPath();c.moveTo(cx-rx*0.5,cy-ry*0.88);c.quadraticCurveTo(cx+1,cy-ry*1.02,cx+rx*0.6,cy-ry*0.74);c.stroke();
  }else if(style==='brandonLong'){
    c.beginPath();
    c.moveTo(cx-rx*0.96,cy-ry*0.2);c.quadraticCurveTo(cx-rx*0.95,cy-ry*1.2,cx+0.5,cy-ry*1.16);
    c.quadraticCurveTo(cx+rx*0.95,cy-ry*1.12,cx+rx*0.92,cy-ry*0.36);
    c.lineTo(cx+rx*0.18,cy-ry*0.42);c.lineTo(cx-rx*0.45,cy+ry*1.58);
    c.lineTo(cx-rx*1.45-fl,cy+ry*1.68);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.5;c.beginPath();c.moveTo(cx-rx*0.55,cy-ry*0.9);c.quadraticCurveTo(cx+1,cy-ry*1.04,cx+rx*0.58,cy-ry*0.74);c.stroke();
  }else{
    c.beginPath();c.moveTo(cx-rx*0.95,cy-ry*0.3);c.quadraticCurveTo(cx-rx*0.45,cy-ry*1.18,cx+rx*0.85,cy-ry*0.7);
    c.lineTo(cx+rx*0.72,cy-ry*0.48);c.lineTo(cx-rx*0.72,cy-ry*0.38);c.closePath();c.fill();
    c.strokeStyle=hHi;c.lineWidth=1.3;c.beginPath();c.moveTo(cx-rx*0.45,cy-ry*0.9);c.lineTo(cx+rx*0.45,cy-ry*0.78);c.stroke();
  }
  c.restore();
}

function applyBodyPoseTransform(obj){
  if(!obj||!obj.kdState)return 1;
  if(obj.kdState==='air'){
    c.translate(0,-34);c.rotate(obj.kdRot||-Math.PI*0.48);c.translate(0,40);
    return 1;
  }
  if(obj.kdState==='ground'){
    c.translate(0,-9);c.rotate(-Math.PI*0.48);c.translate(0,42);
    return obj.dying>0?Math.max(0,Math.min(1,obj.dying/34)):1;
  }
  if(obj.kdState==='rise'){
    return 1;
  }
  return 1;
}

function getRisePose(obj,standHipY,uBy){
  const riseProg=Math.max(0,Math.min(1,1-((obj&&obj.kdTm)||0)/12));
  const stage2=riseProg>=0.5,s1=Math.min(1,riseProg*2),u=stage2?(riseProg-0.5)*2:0;
  const lp=(a,b,t)=>a+(b-a)*t;
  const hipY=stage2?lp(-15,standHipY,u):lp(-13,-15,s1);
  const bodyX=stage2?lp(-1,0,u):-1;
  const bodyLean=stage2?lp(0.46,0.10,u):lp(0.50,0.46,s1);
  return {
    riseProg,u,hipY,bodyX,bodyLean,
    bkX:lp(-12,-8,u),bkY:lp(-3.5,hipY+21,u),bfX:lp(-24,-12,u),bfY:-3.2,
    fkX:lp(13,9,u),fkY:lp(-18,hipY+21,u),ffX:lp(12,11,u),ffY:-3.2,
    feX:lp(16.5,16,u),feY:stage2?lp(uBy+15.0,uBy+8,u):lp(uBy+16.0,uBy+15.0,s1),
    fhX:lp(24,21,u),fhY:stage2?lp(uBy+26.5,uBy-1,u):lp(uBy+27.5,uBy+26.5,s1),
    fhType:u<0.5?'open':'fist',fhAng:lp(0.45,-0.35,u),
    beX:lp(-13,-12,u),beY:lp(uBy+13,uBy+11,u),
    bhX:lp(-4,5,u),bhY:lp(uBy+16,uBy+1,u),
    bhType:'fist',bhAng:lp(0.3,-0.25,u)
  };
}

function drawHero(x,y,w,h,f,at,cr,mv,parryTm,ultTm,alpha=1,counterTm=0,dashTm=0,atTm=0,stateObj=null){
  c.save();
  let curA=alpha;
  if(stateObj&&stateObj.dying>0&&stateObj.kdState==='ground')curA*=Math.max(0,Math.min(1,stateObj.dying/34));
  c.globalAlpha=curA;c.translate(x+w/2,y+h);c.scale(f,1);
  if(stateObj&&stateObj.kdState)applyBodyPoseTransform(stateObj);
  const fl=(mv||dashTm>0||at)?2.4+Math.sin(frm*0.3)*1.1:0.5;
  if(counterTm>0&&!(stateObj&&stateObj.kdState)){
    const pulse=0.42+0.32*Math.sin(frm*0.45);
    c.strokeStyle=`rgba(253,224,71,${pulse*0.48})`;c.lineWidth=4.5;
    c.beginPath();c.roundRect(-18,-86,36,88,12);c.stroke();
    c.strokeStyle=`rgba(254,240,138,${pulse+0.15})`;c.lineWidth=2.0;
    c.beginPath();c.roundRect(-16,-84,32,84,10);c.stroke();
  }
  if(stateObj&&stateObj.kdState==='rise'){
    const uBy=-27,rp=getRisePose(stateObj,-44,uBy);
    drawJointedLimb(rp.bodyX-3.5,rp.hipY,rp.bkX,rp.bkY,rp.bfX,rp.bfY,8.0,5.8,3.8,'#eab308');
    drawKungFuShoe(rp.bfX-4,-5.2,12,4.8,'#eab308','#0f172a','#0f172a');
    drawJointedLimb(rp.bodyX+3.5,rp.hipY,rp.fkX,rp.fkY,rp.ffX,rp.ffY,8.0,5.8,3.8,'#eab308');
    drawKungFuShoe(rp.ffX-4,-5.2,12,4.8,'#eab308','#0f172a','#0f172a');
    c.save();c.translate(rp.bodyX,rp.hipY);c.rotate(rp.bodyLean);
    drawJointedLimb(-7,uBy+4,rp.beX,rp.beY,rp.bhX,rp.bhY,5.8,4.4,3.4,'#eab308');
    drawFist(rp.bhX,rp.bhY,3.4,'#fed7aa');
    drawMartialTorso(0,uBy,11.8,6.2,28,'#eab308',{jumpsuit:1});
    drawNeck(0,uBy-5,5,4.8,'#fed7aa','#f1b17e');
    drawSideHead(0,uBy-9.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
    drawHairProfile(0,uBy-9.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
    drawCartoonEye(2.5,uBy-10.5);
    drawJointedLimb(7,uBy+4,rp.feX,rp.feY,rp.fhX,rp.fhY,6.0,4.5,3.4,'#eab308');
    if(rp.fhType==='open')drawHand(rp.fhX,rp.fhY,'open','#fed7aa',3.5,rp.fhAng);
    else drawFist(rp.fhX,rp.fhY,3.6,'#fed7aa');
    c.restore();c.restore();return;
  }
  if(stateObj&&stateObj.kdState){
    const by=-72,hipY=by+28,isAir=stateObj.kdState==='air',isDrag=isAir&&stateObj.kdKind==='dragon';
    drawJointedLimb(-3,hipY,isDrag?6:-8,hipY+18,isDrag?-3:-12,-3,8.0,5.8,3.8,'#eab308');
    drawKungFuShoe((isDrag?-7:-16),-5.2,12,4.8,'#eab308','#0f172a','#0f172a');
    drawJointedLimb(3,hipY,isDrag?15:8,hipY+16,isDrag?8:10,-3,8.0,5.8,3.8,'#eab308');
    drawKungFuShoe((isDrag?4:6),-5.2,12,4.8,'#eab308','#0f172a','#0f172a');
    c.save();c.translate(0,hipY);c.rotate(isDrag?-0.22:0.08);
    const uBy=-27;
    drawJointedLimb(-7,uBy+4,-14,uBy-4,-20,uBy-11,5.8,4.4,3.4,'#eab308');
    drawHand(-20,uBy-11,'open','#fed7aa',3.4,-2.2);
    drawMartialTorso(0,uBy,11.8,6.2,28,'#eab308',{jumpsuit:1});
    drawNeck(0,uBy-5,5,4.8,'#fed7aa','#f1b17e');
    drawSideHead(0,uBy-9.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
    drawHairProfile(0,uBy-9.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
    drawCartoonEye(2.5,uBy-10.5);
    drawJointedLimb(7,uBy+4,12,uBy+12,17,uBy+18,6.0,4.5,3.4,'#eab308');
    drawHand(17,uBy+18,'open','#fed7aa',3.4,0.8);
    c.restore();c.restore();return;
  }
  if(dashTm>0){
    c.translate(2,0);
    c.strokeStyle='rgba(94,234,212,0.78)';c.lineWidth=2.4;
    c.beginPath();c.moveTo(-40,-48);c.lineTo(-14,-48);c.moveTo(-36,-24);c.lineTo(-10,-24);c.stroke();
    drawJointedLimb(-5,-30,-17,-15,-25,-3,8.0,5.8,3.8,'#eab308');
    drawKungFuShoe(-29,-5.2,11,4.8,'#eab308','#0f172a','#0f172a');
    drawJointedLimb(5,-32,18,-15,11,-3,8.0,5.8,3.8,'#eab308');
    drawKungFuShoe(7,-5.2,12,4.8,'#eab308','#0f172a','#0f172a');
    c.save();c.translate(3,-38);c.rotate(0.28);
    drawJointedLimb(-7,-14,-15,-5,-21,3,5.8,4.4,3.4,'#eab308');
    drawMartialTorso(0,-20,11.4,6.2,26,'#eab308',{jumpsuit:1});
    drawNeck(1,-25,5,4.8,'#fed7aa','#f1b17e');
    drawSideHead(1,-29.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
    drawHairProfile(1,-29.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
    drawCartoonEye(3.4,-30.5);
    drawTaperLimb(7,-15,24,-15,6.4,3.8,'#eab308');
    drawFist(25,-15,3.6);
    c.restore();c.restore();return;
  }
  if(ultTm>0){
    const pulse=Math.sin(frm*0.8)*5,grad=c.createLinearGradient(-155,-46,80,-46);
    grad.addColorStop(0,'rgba(245,158,11,0)');grad.addColorStop(0.55,'rgba(251,191,36,0.52)');grad.addColorStop(1,'rgba(254,240,138,0.88)');
    c.fillStyle=grad;c.beginPath();c.moveTo(-160,-46+pulse);c.quadraticCurveTo(-40,-84-pulse,70,-54);c.lineTo(90,-46);c.lineTo(70,-38);c.quadraticCurveTo(-40,-8+pulse,-160,-46-pulse);c.fill();
  }
  if(at==='ult'||ultTm>0){
    c.translate(-4,-48);c.rotate(-0.10);
    drawJointedLimb(-2,4,-15,16,-2,21,8.2,6.0,4.0,'#eab308');
    drawKungFuShoe(-6,18.5,11,4.8,'#eab308','#0f172a','#0f172a');
    drawJointedLimb(3,1,27,-1,52,-2,8.4,6.2,4.2,'#eab308');
    drawKungFuShoe(49,-6.2,13,5.0,'#eab308','#0f172a','#0f172a');
    c.save();c.translate(-2,0);c.rotate(-1.05);
    const uBy=-27;
    drawJointedLimb(-7,uBy+5,-18,uBy-6,-28,uBy-15,6.0,4.5,3.4,'#eab308');
    drawHand(-28,uBy-15,'open','#fed7aa',3.6,-2.4);
    drawMartialTorso(0,uBy,11.6,6.2,28,'#eab308',{jumpsuit:1});
    c.save();c.translate(0,uBy-5);c.rotate(0.85);
    drawNeck(0,-4.5,5,4.8,'#fed7aa','#f1b17e');
    drawSideHead(0,-9,5.0,5.9,'#fed7aa','#f1b17e','sharp');
    drawHairProfile(0,-9,5.0,5.9,'hero','#0f172a',{flutter:fl});
    drawCartoonEye(2.5,-10);
    c.restore();
    drawJointedLimb(7,uBy+5,18,uBy+13,28,uBy+19,6.0,4.5,3.4,'#eab308');
    drawHand(28,uBy+19,'open','#fed7aa',3.6,0.6);
    c.restore();
    c.restore();return;
  }
  if(at==='fly'){
    const prog=Math.max(0,Math.min(1,(20-(atTm||10))/18));
    const aStart=0.72,aEnd=aStart-prog*Math.PI*1.38;
    const cx0=4,cy0=-48,rOut=58,rIn=43,steps=16;
    c.save();
    const cg=c.createLinearGradient(cx0,cy0+54,cx0-24,cy0-58);
    cg.addColorStop(0,'rgba(250,204,21,0)');cg.addColorStop(0.55,'rgba(253,224,71,0.68)');cg.addColorStop(1,'rgba(255,255,255,0.92)');
    c.fillStyle=cg;c.beginPath();
    for(let i=0;i<=steps;i++){const a=aStart+(aEnd-aStart)*(i/steps);const px0=cx0+Math.cos(a)*rOut,py0=cy0+Math.sin(a)*rOut;if(i===0)c.moveTo(px0,py0);else c.lineTo(px0,py0);}
    for(let i=steps;i>=0;i--){const t=i/steps,a=aStart+(aEnd-aStart)*t,rr=rIn+(rOut-rIn)*(1-t)*0.75;c.lineTo(cx0+Math.cos(a)*rr,cy0+Math.sin(a)*rr);}
    c.closePath();c.fill();
    c.strokeStyle='rgba(255,255,255,0.88)';c.lineWidth=2.5;c.beginPath();c.arc(cx0,cy0,rOut-2,aStart,aEnd,true);c.stroke();
    c.restore();

    c.translate(0,-48);c.rotate(0.58-prog*Math.PI*1.45);
    drawJointedLimb(-3,2,-13,15,-4,21,8.0,5.8,4.0,'#eab308');
    drawKungFuShoe(-8,18.5,11,4.8,'#eab308','#0f172a','#0f172a');
    drawJointedLimb(3,0,24,-10,46,-19,8.4,6.2,4.2,'#eab308');
    drawKungFuShoe(43,-24,13,5.2,'#eab308','#0f172a','#0f172a');
    const uBy=-26;
    drawJointedLimb(-7,uBy+4,-14,uBy-2,-19,uBy-8,6.0,4.5,3.4,'#eab308');
    drawMartialTorso(0,uBy,11.6,6.2,26,'#eab308',{jumpsuit:1});
    drawNeck(0,uBy-5,5,4.8,'#fed7aa','#f1b17e');
    drawSideHead(0,uBy-9.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
    drawHairProfile(0,uBy-9.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
    drawCartoonEye(2.5,uBy-10.5);
    drawJointedLimb(7,uBy+4,12,uBy+11,16,uBy+17,6.0,4.5,3.4,'#eab308');
    drawFist(16,uBy+17,3.5);
    c.restore();return;
  }
  if(at==='low'){
    const isCtrLow=!!(stateObj&&stateObj.isCounterAnim);
    if(isCtrLow){
      drawJointedLimb(-7,-22,-18,-10,-9,-3,8.2,6.0,4.0,'#ca8a04');
      drawKungFuShoe(-12,-5.2,11,4.8,'#eab308','#0f172a','#0f172a');
      drawJointedLimb(-11,-34,-19,-18,-22,-4,5.8,4.4,3.4,'#ca8a04');
      drawHand(-22,-4,'open','#fed7aa',3.5,-0.2);
      c.save();c.translate(-6,-38);c.rotate(-0.28);
      drawMartialTorso(0,-2,11.4,6.4,24,'#eab308',{jumpsuit:1});
      drawNeck(0,-7,5,4.8,'#fed7aa','#f1b17e');
      drawSideHead(0,-11.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
      drawHairProfile(0,-11.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
      drawCartoonEye(2.6,-12.5);
      c.restore();
      drawJointedLimb(1,-16,28,-10,56,-5,8.4,6.2,4.2,'#eab308');
      drawKungFuShoe(52,-9.5,13,5.2,'#eab308','#0f172a','#0f172a');
      drawJointedLimb(2,-34,13,-38,22,-32,6.2,4.8,3.6,'#eab308');
      drawFist(23,-32,3.6);
      c.save();
      c.strokeStyle='rgba(250,204,21,0.78)';c.lineWidth=3.6;c.lineCap='round';
      c.beginPath();c.arc(18,-8,40,-0.35,0.22);c.stroke();
      c.strokeStyle='rgba(255,255,255,0.92)';c.lineWidth=1.8;
      c.beginPath();c.arc(18,-8,38,-0.28,0.16);c.stroke();
      c.restore();
    }else{
      drawJointedLimb(-10,-40,-17,-26,-21,-11,6.0,4.5,3.4,'#ca8a04');
      drawFist(-21,-10,3.5);
      drawJointedLimb(-5,-22,-16,-10,-6,-3,8.2,6.0,4.0,'#eab308');
      drawKungFuShoe(-9,-5.2,11,4.8,'#eab308','#0f172a','#0f172a');
      drawMartialTorso(-4,-44,11.4,6.4,24,'#eab308',{jumpsuit:1});
      drawNeck(-4,-49,5,4.8,'#fed7aa','#f1b17e');
      drawSideHead(-4,-53.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
      drawHairProfile(-4,-53.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
      drawCartoonEye(-1.5,-54.5);
      drawTaperLimb(2,-18,48,-5,8.2,4.4,'#eab308');
      drawKungFuShoe(44,-9.5,12.5,5.2,'#eab308','#0f172a','#0f172a');
      drawJointedLimb(3,-40,12,-34,17,-42,6.2,4.8,3.6,'#eab308');
      drawFist(18,-42,3.6);
    }
    c.restore();return;
  }
  const isCalm=!!(stateObj&&stateObj.calm),sw=mv?Math.sin(frm*.35)*10:0,sp=isCalm?STANCE_PRESETS.civilian:STANCE_PRESETS.jkd,isP=at==='p',isK=at==='k',isHurt=!!(stateObj&&stateObj.hurtTm>0),isSlip=(parryTm>0&&!!(stateObj&&stateObj.slipMode));
  const isCtrAnim=!!(stateObj&&stateObj.isCounterAnim),isCtrP=isP&&isCtrAnim,isCtrK=isK&&isCtrAnim;
  const isFlyLand=!cr&&!at&&!parryTm&&!isHurt&&!!(stateObj&&stateObj.flyLandLag>0),wArm=mv?Math.sin(frm*0.35):0;
  const stIdle=!cr&&!at&&!parryTm&&!isHurt&&!isFlyLand,isWalk=!!(mv&&stIdle),mot=getStanceMotion(sp,mv,!stIdle);
  const hurtHigh=isHurt&&stateObj.hurtZone==='high',hurtMid=isHurt&&stateObj.hurtZone!=='high';
  const by=cr?-48:(isFlyLand?-52:(isSlip?-55:(parryTm>0?-61:(isCtrP?-63:(isCtrK?-68:-72)))));
  const wp=isWalk?getWalkLegPose(frm*0.35,by+28+mot.byOff,13):null,hipY=isWalk?wp.hipY:(by+28+mot.byOff);
  const bodyX=mot.bx+(isHurt?(hurtMid?-6:-3):(isFlyLand?2:(isSlip?-5:(parryTm>0?2:(isCtrP?14:(isP?8:(isCtrK?-12:(isK?-5:0))))))));
  const bodyLean=mot.lean+(isHurt?(hurtMid?0.36:-0.20):(isFlyLand?0.26:(isSlip?0.36:(parryTm>0?0.08:(isCtrP?0.28:(isP?0.18:(isCtrK?-0.56:(isK?-0.22:0))))))));
  const parryFrac=parryTm>0?Math.min(1,parryTm/Math.max(1,DIFFS[diffIdx].parryWin)):0;
  if(isSlip){
    [[-10,-5,0.20,'#38bdf8'],[-5,-2.5,0.34,'#facc15']].forEach(([gx,gy,ga,gc])=>{
      c.save();c.globalAlpha=curA*ga*(0.65+0.35*parryFrac);c.translate(gx,gy);
      c.fillStyle=gc;c.beginPath();c.roundRect(bodyX-9,hipY-26,18,28,6);c.fill();
      c.beginPath();c.arc(bodyX+3,hipY-33,6.5,0,7);c.fill();
      c.restore();
    });
  }
  if(isWalk){
    drawJointedLimb(bodyX-3.5,hipY,wp.back.kx,wp.back.ky,wp.back.fx,wp.back.fy,8.4,6.2,4.0,'#eab308');
    drawWalkShoe(wp.back.fx,wp.back.fy,wp.back.pitch,12,4.8,'#eab308','#0f172a','#0f172a');
    drawJointedLimb(bodyX+3.5,hipY,wp.front.kx,wp.front.ky,wp.front.fx,wp.front.fy,8.4,6.2,4.0,'#eab308');
    drawWalkShoe(wp.front.fx,wp.front.fy,wp.front.pitch,12,4.8,'#eab308','#0f172a','#0f172a');
  }else{
    const bfX=isFlyLand?-15:(parryTm>0?(isSlip?-15:-20):(isCtrP?-27:(isP?-20:(isCtrK?-11:(isK?-9:(stIdle?sp.bfx:-5)-sw)))));
    const bkX=isFlyLand?-12:(parryTm>0?(isSlip?-11:-15):(isCtrP?-15:(isP?-11:(isCtrK?-8:(isK?-6:(stIdle?sp.bkx:-3.5)-sw*0.45)))));
    drawJointedLimb(bodyX-3.5,hipY,bkX,(cr||isFlyLand)?by+36:hipY+22,bfX,(isP||isCtrP)?-4.5:-3.2,8.4,6.2,4.0,'#eab308');
    if(isP||isCtrP){c.save();c.translate(bfX+1,-3.6);c.rotate(0.38);drawKungFuShoe(-4,-3.2,12,4.6,'#eab308','#0f172a','#0f172a');c.restore();}
    else drawKungFuShoe(bfX-4,-5.0,12,4.8,'#eab308','#0f172a','#0f172a');
    if(isCtrK){
      drawJointedLimb(bodyX+3.5,hipY,29,hipY-10,57,hipY-14,8.6,6.4,4.2,'#eab308');
      c.save();c.translate(57,hipY-14);c.rotate(-0.08);drawKungFuShoe(-4,-3.5,13,5.2,'#eab308','#0f172a','#0f172a');c.restore();
      c.save();c.strokeStyle='rgba(255,255,255,0.88)';c.lineWidth=2.4;c.lineCap='round';
      c.beginPath();c.moveTo(30,hipY-18);c.lineTo(52,hipY-18);c.stroke();
      c.strokeStyle='rgba(250,204,21,0.75)';c.lineWidth=3.0;
      c.beginPath();c.moveTo(22,hipY-10);c.lineTo(48,hipY-11);c.stroke();
      c.restore();
    }else if(isK){
      drawJointedLimb(bodyX+3.5,hipY,22,hipY-7,42,hipY-15,8.4,6.4,4.2,'#eab308');
      c.save();c.translate(42,hipY-15);c.rotate(-0.25);drawKungFuShoe(-4,-3.5,13,5.2,'#eab308','#0f172a','#0f172a');c.restore();
    }else if(isCtrP){
      drawJointedLimb(bodyX+3.5,hipY,24,hipY+12,27,-3.2,8.4,6.2,4.0,'#eab308');
      drawKungFuShoe(23,-5.0,12,4.8,'#eab308','#0f172a','#0f172a');
    }else if(isP){
      drawJointedLimb(bodyX+3.5,hipY,19,hipY+11,22,-3.2,8.4,6.2,4.0,'#eab308');
      drawKungFuShoe(18,-5.0,12,4.8,'#eab308','#0f172a','#0f172a');
    }else{
      const ffX=isFlyLand?16:(parryTm>0?(isSlip?15:20):(stIdle?sp.ffx:5)+sw);
      const fkX=isFlyLand?13:(parryTm>0?(isSlip?11:15):(stIdle?sp.fkx:4)+sw*0.45);
      drawJointedLimb(bodyX+3.5,hipY,fkX,(cr||isFlyLand)?by+36:hipY+22,ffX,-3.2,8.4,6.2,4.0,'#eab308');
      drawKungFuShoe(ffX-4,-5.0,12,4.8,'#eab308','#0f172a','#0f172a');
    }
  }
  c.save();c.translate(bodyX,hipY);if(bodyLean)c.rotate(bodyLean);
  const uBy=-27,fa=sp.fa,ba=sp.ba;
  if(isHurt){
    if(hurtMid){
      drawJointedLimb(-7,uBy+4,-2,uBy+15,4,uBy+19,6.0,4.6,3.5,'#ca8a04');
      drawFist(4,uBy+19,3.4);
    }else{
      drawJointedLimb(-7,uBy+4,-14,uBy-2,-17,uBy-11,6.0,4.6,3.5,'#ca8a04');
      drawHand(-17,uBy-11,'open','#fed7aa',3.4,-1.8);
    }
  }else if(isFlyLand){
    drawJointedLimb(-8,uBy+4,-16,uBy+12,-20,uBy+20,6.0,4.6,3.5,'#ca8a04');
    drawHand(-20,uBy+20,'open','#fed7aa',3.5,0.6);
  }else if(parryTm>0&&!isSlip){
    drawJointedLimb(-8,uBy+4,-18,uBy+12,-10,uBy+20,6.0,4.6,3.5,'#ca8a04');
    drawFist(-10,uBy+20,3.9);
  }else if(isCtrP){
    drawJointedLimb(-8,uBy+4,-20,uBy+9,-28,uBy+15,6.0,4.6,3.5,'#ca8a04');
    drawFist(-28,uBy+15,3.8);
  }else if(isCtrK){
    drawJointedLimb(-7,uBy+4,-18,uBy+16,-22,uBy+31,6.0,4.6,3.5,'#ca8a04');
    drawHand(-22,uBy+31,'open','#fed7aa',3.6,1.2);
  }else if(isK){
    drawJointedLimb(-7,uBy+4,-16,uBy+11,-21,uBy+19,6.0,4.6,3.5,'#ca8a04');
    drawFist(-21,uBy+19,3.5);
  }else if(isCalm&&stIdle){
    drawJointedLimb(-7,uBy+4,-7+sp.ba[0],uBy+4+sp.ba[1],-7+sp.ba[2],uBy+4+sp.ba[3],6.0,4.6,3.5,'#ca8a04');
    drawHand(-7+sp.ba[2],uBy+4+sp.ba[3],sp.ba[4],'#fed7aa',3.4,sp.ba[5]);
  }else if(!isSlip&&!isP&&!stIdle){
    drawJointedLimb(-7,uBy+4,-13,uBy+14,-6,uBy+21,6.0,4.6,3.5,'#ca8a04');
    drawFist(-5,uBy+21,3.4);
  }
  drawMartialTorso(0,uBy,11.6,6.2,28,'#eab308',{jumpsuit:1});
  c.save();
  if(hurtHigh){c.translate(-2.5,0);c.rotate(-0.34);}
  else if(hurtMid){c.translate(1.5,2);c.rotate(0.18);}
  drawNeck(0,uBy-5,5,4.8,'#fed7aa','#f1b17e');
  drawSideHead(0,uBy-9.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
  drawHairProfile(0,uBy-9.5,5.0,5.9,'hero','#0f172a',{flutter:fl});
  drawCartoonEye(2.6,uBy-10.5);
  c.restore();
  if(!isHurt){
    if(isSlip){
      drawJointedLimb(-8,uBy+4,-15,uBy+12,1,uBy+7,5.8,4.4,3.4,'#ca8a04');
      drawFist(2,uBy+7,3.5);
    }else if(isP&&!isCtrP){
      drawJointedLimb(-7,uBy+4,-13,uBy+13,9,uBy-1,5.8,4.4,3.4,'#ca8a04');
      drawFist(10,uBy-1,3.6);
    }else if(stIdle&&!isCalm){
      drawJointedLimb(-8,uBy+4,-13-wArm*2.5,uBy+13+wArm*1.2,8-wArm*2.5,uBy-wArm*1.5,5.8,4.4,3.4,'#ca8a04');
      drawFist(9-wArm*2.5,uBy-wArm*1.5,3.5);
    }
  }
  if(isHurt){
    if(hurtMid){
      drawJointedLimb(7,uBy+4,4,uBy+16,0,uBy+20,6.2,4.8,3.6,'#eab308');
      drawFist(0,uBy+20,3.5);
    }else{
      drawJointedLimb(7,uBy+4,12,uBy-3,9,uBy-12,6.2,4.8,3.6,'#eab308');
      drawHand(9,uBy-12,'open','#fed7aa',3.5,-0.5);
    }
  }else if(isFlyLand){
    drawJointedLimb(7,uBy+4,16,uBy+11,21,uBy+19,6.2,4.8,3.6,'#eab308');
    drawHand(21,uBy+19,'open','#fed7aa',3.6,-0.4);
  }else if(isSlip){
    drawJointedLimb(7,uBy+4,16,uBy+2,22,uBy-9,6.4,5.0,3.8,'#eab308');
    drawHand(22,uBy-10,'palmUp','#fed7aa',3.8,0.28);
    c.strokeStyle=`rgba(56,189,248,${(0.42+0.42*parryFrac).toFixed(2)})`;c.lineWidth=4.2;c.lineCap='round';
    c.beginPath();c.arc(10,uBy-6,19,-1.35,0.25);c.stroke();
    c.strokeStyle=`rgba(224,242,254,${(0.55+0.42*parryFrac).toFixed(2)})`;c.lineWidth=2.0;c.stroke();
  }else if(parryTm>0){
    drawJointedLimb(7,uBy+4,22,uBy-4,36,uBy-18,6.6,5.2,4.0,'#eab308');
    drawHand(37,uBy-19,'palmUp','#fed7aa',4.2,-0.15);
    c.strokeStyle=`rgba(56,189,248,${(0.42+0.42*parryFrac).toFixed(2)})`;c.lineWidth=5.2;c.lineCap='round';
    c.beginPath();c.arc(22,uBy-10,23,-1.25,0.55);c.stroke();
    c.strokeStyle=`rgba(224,242,254,${(0.62+0.36*parryFrac).toFixed(2)})`;c.lineWidth=2.3;c.stroke();
  }else if(isCtrP){
    drawJointedLimb(7,uBy+4,29,uBy+2,51,uBy+2,7.0,5.4,4.2,'#eab308');
    drawFist(52,uBy+2,4.6);
    c.save();
    c.strokeStyle='rgba(226,232,240,0.90)';c.lineWidth=2.8;
    c.beginPath();c.ellipse(54,uBy+2,4.5,13,0,0,7);c.stroke();
    c.strokeStyle='#ffffff';c.lineWidth=1.6;
    c.beginPath();c.ellipse(53,uBy+2,2.6,8.5,0,0,7);c.stroke();
    c.strokeStyle='rgba(251,191,36,0.85)';c.lineWidth=1.8;
    c.beginPath();c.moveTo(46,uBy-11);c.lineTo(59,uBy-6);c.moveTo(46,uBy+15);c.lineTo(59,uBy+10);c.stroke();
    c.restore();
  }else if(isP){
    drawJointedLimb(7,uBy+4,25,uBy+3,43,uBy+3,6.8,5.2,4.0,'#eab308');
    drawFist(44,uBy+3,4.2);
  }else if(isCtrK){
    drawJointedLimb(7,uBy+4,14,uBy+8,10,uBy-2,6.4,4.8,3.6,'#eab308');
    drawFist(10,uBy-2,3.6);
  }else if(isK){
    drawJointedLimb(7,uBy+4,14,uBy+10,17,uBy-1,6.4,4.8,3.6,'#eab308');
    drawFist(17,uBy-2,3.6);
  }else if(stIdle){
    drawJointedLimb(7,uBy+4,7+fa[0]+wArm*3.0,uBy+4+fa[1]+Math.abs(wArm)*1.5,7+fa[2]+wArm*4.5,uBy+4+fa[3]-wArm*1.8,6.4,4.8,3.6,'#eab308');
    drawHand(7+fa[2]+wArm*4.5,uBy+4+fa[3]-wArm*1.8,fa[4],'#fed7aa',3.6,fa[5]);
  }else{
    drawJointedLimb(7,uBy+4,12,uBy+12,18,uBy+4,6.4,4.8,3.6,'#eab308');
    drawFist(19,uBy+3,3.6);
  }
  c.restore();
  c.restore();
}
function drawWeaponWarnMark(e){
  const cx=e.x+e.w/2,cy=e.y-26+Math.sin(frm*0.45)*2;
  const wx=cx+e.f*18,wy=e.y+18;
  c.save();
  c.fillStyle='#020617';c.fillRect(cx-3.2,cy-13,6.4,11);c.fillRect(cx-3.2,cy,6.4,4.6);
  c.fillStyle='#facc15';c.fillRect(cx-2.2,cy-12,4.4,9.2);c.fillRect(cx-2.2,cy+0.8,4.4,3.0);
  c.fillStyle='#fef9c3';c.fillRect(cx-1.0,cy-11.2,2.0,4.5);
  const pulse=0.82+Math.sin(frm*0.55)*0.18;
  c.strokeStyle='#facc15';c.lineWidth=2.0;c.beginPath();
  for(let s=0;s<6;s++){
    const a=s*(Math.PI/3)+frm*0.09,r1=4,r2=10*pulse;
    c.moveTo(wx+Math.cos(a)*r1,wy+Math.sin(a)*r1);
    c.lineTo(wx+Math.cos(a)*r2,wy+Math.sin(a)*r2);
  }
  c.stroke();
  c.fillStyle='#fef08a';c.beginPath();c.arc(wx,wy,3.2*pulse,0,7);c.fill();
  c.restore();
}
function drawUltCastFlash(){
  if(ultFlashTm<=0)return;
  const prog=1-ultFlashTm/8,al=Math.max(0,1-prog);
  c.save();c.translate(ultFlashX,ultFlashY);c.globalAlpha=al*0.92;
  c.fillStyle='rgba(254,240,138,0.55)';c.beginPath();c.arc(0,0,18+prog*42,0,7);c.fill();
  c.strokeStyle='#ffffff';c.lineWidth=3.0;c.beginPath();c.arc(0,0,12+prog*54,0,7);c.stroke();
  c.strokeStyle='#facc15';c.lineWidth=2.4;c.beginPath();
  for(let s=0;s<12;s++){
    const a=s*(Math.PI/6)+0.12,r1=10+prog*16,r2=34+prog*58;
    c.moveTo(Math.cos(a)*r1,Math.sin(a)*r1);c.lineTo(Math.cos(a)*r2,Math.sin(a)*r2);
  }
  c.stroke();
  c.restore();
}
function drawUltSpeedLines(){
  if(ultSpeedTm<=0)return;
  const al=Math.min(1,ultSpeedTm/14)*0.68;
  c.save();c.globalAlpha=al;c.lineCap='round';
  const cx=Math.max(120,Math.min(680,camFocusX)),cy=Math.max(80,Math.min(370,camFocusY));
  for(let i=0;i<28;i++){
    const ang=i*(Math.PI*2/28)+(frm%3)*0.025;
    const len=85+(i%3)*28+((frm*7+i*13)%24);
    const ox=cx+Math.cos(ang)*520,oy=cy+Math.sin(ang)*320;
    const ix=cx+Math.cos(ang)*(520-len),iy=cy+Math.sin(ang)*(320-len);
    c.strokeStyle=(i%3===0)?'#ffffff':((i%2===0)?'#fef08a':'#facc15');
    c.lineWidth=(i%3===0)?2.6:1.8;
    c.beginPath();c.moveTo(ox,oy);c.lineTo(ix,iy);c.stroke();
  }
  c.restore();
}

function getBossPoseState(b){
  const isRise=(b.kdState==='rise'),isKD=!!b.kdState&&!isRise;
  const isHurt=!b.kdState&&b.hurtTm>0&&!b.dying,hurtHigh=isHurt&&b.hurtZone==='high',hurtMid=isHurt&&b.hurtZone!=='high';
  const isStun=!isKD&&!isRise&&!isHurt&&b.stun>0&&!b.dying;
  const isWindup=!b.kdState&&b.at>6&&b.stun<=0&&!b.dying,isStrike=!b.kdState&&b.at>0&&b.at<=6&&!b.dying;
  const isUnblockWind=isWindup&&b.atkKind==='unblockable',isUnblockStrike=isStrike&&b.atkKind==='unblockable';
  const isDelayWind=isWindup&&b.atkKind==='delay',isDelayStrike=isStrike&&b.atkKind==='delay';
  const isLongStrike=isStrike&&b.atkKind==='long';
  const isComboAlt=isStrike&&b.atkKind==='combo'&&((b.comboLeft||0)%2===1);
  const isCounterStance=!b.kdState&&!isHurt&&!isStun&&!b.dying&&(b.counterStanceTm||0)>0;
  const isDashStep=!b.kdState&&!isHurt&&!isStun&&!b.dying&&!isWindup&&!isStrike&&((b.phantomTm||0)>0||(b.stepTm||0)>0);
  const isDashFwd=isDashStep&&((b.phantomTm||0)>0?true:(b.stepDir===b.f));
  const isSigRec=!b.kdState&&!isHurt&&!isStun&&!b.dying&&!isWindup&&!isStrike&&(b.sigRecoverTm||0)>0;
  const isGuard=!b.kdState&&!isHurt&&!isStun&&!b.dying&&b.at<=0&&b.gd>0&&!isCounterStance&&!isDashStep&&!isSigRec;
  const isAct=isWindup||isStrike||isHurt||isKD||isRise||isStun||b.dying>0||isCounterStance||isSigRec||isGuard||isDashStep;
  const isWalk=!!(b.mv&&!isAct),wSw=isWalk?Math.sin(frm*0.30):0;
  return {isRise,isKD,isHurt,hurtHigh,hurtMid,isStun,isWindup,isStrike,isUnblockWind,isUnblockStrike,isDelayWind,isDelayStrike,isLongStrike,isComboAlt,isCounterStance,isDashStep,isDashFwd,isSigRec,isGuard,isAct,isWalk,wSw};
}
function drawBossWeapon(hx,hy,weapon,isWindup,isStrike,isUnblockStrike=false){
  if(!weapon)return;
  if(weapon==='hook'){
    c.lineCap='round';c.strokeStyle='#cbd5e1';c.lineWidth=3.2;
    c.beginPath();c.arc(hx+(isWindup?-6:6),hy,7,-1.2,1.6);c.stroke();
  }else if(weapon==='knife'){
    const tx=hx+(isWindup?-12:(isUnblockStrike?16:14)),ty=hy+(isWindup?-6:(isUnblockStrike?5:-2));
    drawOutLimb(hx+2,hy,tx,ty,2.8,'#e2e8f0');
    if(isStrike){c.strokeStyle='rgba(255,255,255,0.75)';c.lineWidth=1.5;c.beginPath();c.arc(hx,hy,16,-0.7,0.4);c.stroke();}
  }else if(weapon==='bokken'){
    const tx=isUnblockStrike?hx+28:(isStrike?hx+28:(isWindup?hx-14:hx+10)),ty=isUnblockStrike?hy+12:(isStrike?hy+4:hy-20);
    drawOutLimb(hx,hy,tx,ty,3.2,'#b45309');
    if(isStrike){c.strokeStyle='rgba(250,204,21,0.65)';c.lineWidth=2.6;c.beginPath();c.arc(hx,hy-4,28,-1.1,0.35);c.stroke();}
  }else if(weapon==='katana'){
    const tx=isUnblockStrike?hx+32:(isStrike?hx+34:(isWindup?hx-16:hx+14)),ty=isUnblockStrike?hy+12:(isStrike?hy+4:hy-20);
    drawOutLimb(hx+2,hy,tx,ty,3.0,'#f8fafc');
    c.fillStyle='#fbbf24';c.fillRect(hx-1,hy-4,3.2,8);
    if(isStrike){
      c.strokeStyle='rgba(255,255,255,0.85)';c.lineWidth=2.4;c.beginPath();c.arc(hx+2,hy-4,33,-1.05,0.38);c.stroke();
    }
  }else if(weapon==='claw'){
    c.fillStyle='#94a3b8';c.fillRect(hx-2,hy-5,7,10);c.strokeStyle='#f8fafc';c.lineWidth=1.8;
    for(let i=-4;i<=4;i+=2.6){
      const yOff=isUnblockStrike?4:0;
      c.beginPath();c.moveTo(hx+(isWindup?0:5),hy+i);c.lineTo(hx+(isWindup?-12:19),hy+i+yOff);c.stroke();
    }
  }else if(weapon==='gourd'){
    c.fillStyle='#d97706';c.beginPath();c.arc(hx+5,hy+2,4.8,0,7);c.fill();c.beginPath();c.arc(hx+5,hy-4,3.0,0,7);c.fill();
  }
}
function drawInosantoNunchaku(ax,ay,mode='idle'){
  const ang=mode==='strike'?Math.sin(frm*0.9)*1.4:(mode==='windup'?-2.2:(mode==='guard'?-1.45:(mode==='relaxed'?-0.55:0.9)));
  const nx1=ax+Math.cos(ang)*14,ny1=ay+Math.sin(ang)*14;
  const nx2=ax+6+Math.cos(ang)*18,ny2=ay-4+Math.sin(ang)*18;
  const nx3=ax+6+Math.cos(ang+0.6)*32,ny3=ay-4+Math.sin(ang+0.6)*32;
  drawOutLimb(ax,ay,nx1,ny1,3.2,'#fbbf24');
  c.strokeStyle='#cbd5e1';c.lineWidth=1.8;c.beginPath();c.moveTo(nx1,ny1);c.lineTo(nx2,ny2);c.stroke();
  drawOutLimb(nx2,ny2,nx3,ny3,3.2,'#fbbf24');
}
function drawUnblockShockwave(x0,y0){
  c.save();c.lineCap='round';
  c.strokeStyle='rgba(147,51,234,0.85)';c.lineWidth=5.5;
  c.beginPath();c.arc(x0-8,y0,28,-1.05,0.85);c.stroke();
  c.strokeStyle='rgba(192,132,252,0.92)';c.lineWidth=3.2;
  c.beginPath();c.arc(x0-6,y0,23,-0.95,0.75);c.stroke();
  c.strokeStyle='#ffffff';c.lineWidth=2.0;
  c.beginPath();c.arc(x0-4,y0,18,-0.80,0.65);c.stroke();
  c.strokeStyle='rgba(255,255,255,0.88)';c.lineWidth=1.8;
  c.beginPath();
  c.moveTo(x0+8,y0-18);c.lineTo(x0+24,y0-24);
  c.moveTo(x0+14,y0);c.lineTo(x0+32,y0);
  c.moveTo(x0+8,y0+18);c.lineTo(x0+24,y0+24);
  c.stroke();
  c.restore();
}

function drawStyledBoss(b,cfg){
  const sw=b.mv?Math.sin(frm*.3)*9:0,by=-72,shW=cfg.shW||11.8,waistW=cfg.waistW||6.8;
  const spec=BOSS_PORTRAITS[b.type]||{};
  const skin=cfg.skin||spec.skin||'#fed7aa',shade=spec.shade||'#f1b17e',hairCol=cfg.hair||spec.hair||'#0f172a';
  const hairStyle=cfg.hairStyle||spec.hairStyle||'flat',jaw=cfg.jaw||spec.jaw||'sharp';
  const ps=getBossPoseState(b);
  const {isRise,isKD,isHurt,hurtHigh,hurtMid,isStun,isWindup,isStrike,isUnblockWind,isUnblockStrike,isDelayWind,isDelayStrike,isLongStrike,isComboAlt,isCounterStance,isDashStep,isDashFwd,isSigRec,isGuard,isAct,isWalk,wSw}=ps;
  const isKickStrike=cfg.kick&&isStrike&&!isUnblockStrike,isKickWind=cfg.kick&&isWindup&&!isUnblockWind,isPunchStrike=isStrike&&(!cfg.kick||isUnblockStrike);
  const sp=STANCE_PRESETS[cfg.stance||'power']||STANCE_PRESETS.power,mot=getStanceMotion(sp,b.mv,isAct),rp=isRise?getRisePose(b,by+28,-27):null;
  const wp=isWalk?getWalkLegPose(frm*0.30,by+28+mot.byOff,11.5):null;
  const stSway=isStun?Math.sin(frm*0.22):0,recBr=isSigRec?Math.sin(frm*0.45)*1.5:0;
  const lw=cfg.thick||8.4,fl=(b.mv||b.at>0)?2.4+Math.sin(frm*0.28)*1.1:0.6;
  const hipY=isRise?rp.hipY:(isWalk?wp.hipY:(isDashStep?(isDashFwd?by+35:by+32):(isSigRec?by+34+recBr*0.5:(isGuard?by+32:(isStun?by+33:(isUnblockStrike?by+32:(by+28+mot.byOff)))))));
  const bodyX=isRise?rp.bodyX:(isDashStep?(isDashFwd?5:-4):(isSigRec?2:(isGuard?-2:(isStun?stSway*2.5:(mot.bx+(isKD?0:(isHurt?(hurtMid?-6:-3):(isUnblockWind?-7:(isDelayWind?-7:(isUnblockStrike?14:(isWindup?-4:(isKickStrike?(isLongStrike?-4:(isComboAlt?-3:(isDelayStrike?-6:-8))):(isPunchStrike?(isLongStrike?12:(isDelayStrike?11:(isComboAlt?10:8))):0)))))))))))));
  const bodyLean=isRise?rp.bodyLean:(isDashStep?(isDashFwd?0.42:-0.22):(isSigRec?0.34+recBr*0.015:(isGuard?0.08:(isStun?0.26+stSway*0.08:(mot.lean+(isKD?(b.kdKind==='dragon'?-0.22:0.08):(isHurt?(hurtMid?0.36:-0.20):(isUnblockWind?-0.26:(isDelayWind?-0.28:(isUnblockStrike?0.44:(isWindup?-0.10:(isKickStrike?(isLongStrike?-0.44:(isComboAlt?-0.22:(isDelayStrike?-0.46:-0.38))):(isPunchStrike?(isLongStrike?0.26:(isDelayStrike?0.28:(isComboAlt?0.22:0.18))):0)))))))))))));
  const bfX=isRise?rp.bfX:(isKD?-11:(isUnblockStrike?-25:(isPunchStrike?(isLongStrike?-24:(isDelayStrike?-22:-20)):(isKickStrike?(isComboAlt?-6:-10):(isAct?-5:sp.bfx)-sw))));
  const bkX=isRise?rp.bkX:(isKD?-7:(isUnblockStrike?-14:(isPunchStrike?(isLongStrike?-13:-11):(isKickStrike?-8:(isAct?-3.5:sp.bkx)-sw*0.45))));
  const drawFoot=(fx,fy,w0=12,h0=4.8)=>{if(cfg.barefoot)drawBareFoot(fx+3,fy+1.8,skin,shade);else drawKungFuShoe(fx,fy,w0,h0,cfg.shoe||'#0f172a','#0f172a');};
  if(isRise){
    drawJointedLimb(bodyX-3.5,hipY,rp.bkX,rp.bkY,rp.bfX,rp.bfY,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(rp.bfX-4,-5.0,12,4.8);
    drawJointedLimb(bodyX+3.5,hipY,rp.fkX,rp.fkY,rp.ffX,rp.ffY,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(rp.ffX-4,-5.0,12,4.8);
  }else if(isWalk){
    drawJointedLimb(bodyX-3.5,hipY,wp.back.kx,wp.back.ky,wp.back.fx,wp.back.fy,lw,lw*0.74,4.2,cfg.pants);
    if(cfg.barefoot)drawWalkBareFoot(wp.back.fx,wp.back.fy,wp.back.pitch,skin,shade);
    else drawWalkShoe(wp.back.fx,wp.back.fy,wp.back.pitch,12,4.8,cfg.shoe||'#0f172a','#0f172a');
    drawJointedLimb(bodyX+3.5,hipY,wp.front.kx,wp.front.ky,wp.front.fx,wp.front.fy,lw,lw*0.74,4.2,cfg.pants);
    if(cfg.barefoot)drawWalkBareFoot(wp.front.fx,wp.front.fy,wp.front.pitch,skin,shade);
    else drawWalkShoe(wp.front.fx,wp.front.fy,wp.front.pitch,12,4.8,cfg.shoe||'#0f172a','#0f172a');
  }else if(isDashStep){
    if(isDashFwd){
      drawJointedLimb(bodyX-3.5,hipY,-17,hipY+12,-27,-5.5,lw,lw*0.74,4.2,cfg.pants);
      if(cfg.barefoot)drawWalkBareFoot(-27,-5.5,0.22,skin,shade);else drawWalkShoe(-27,-5.5,0.22,12,4.8,cfg.shoe||'#0f172a','#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,18,hipY+11,13,-3.2,lw,lw*0.74,4.2,cfg.pants);
      drawFoot(9,-5.0,12,4.8);
    }else{
      drawJointedLimb(bodyX-3.5,hipY,-16,hipY+14,-22,-5.0,lw,lw*0.74,4.2,cfg.pants);
      if(cfg.barefoot)drawWalkBareFoot(-22,-5.0,0.15,skin,shade);else drawWalkShoe(-22,-5.0,0.15,12,4.8,cfg.shoe||'#0f172a','#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,12,hipY+13,16,-3.2,lw,lw*0.74,4.2,cfg.pants);
      drawFoot(12,-5.0,12,4.8);
    }
  }else if(isSigRec){
    drawJointedLimb(bodyX-3.5,hipY,-11,hipY+17,-13,-3.2,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(-17,-5.0,12,4.8);
    drawJointedLimb(bodyX+3.5,hipY,14,hipY+16,13,-3.2,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(9,-5.0,12,4.8);
  }else if(isGuard){
    drawJointedLimb(bodyX-3.5,hipY,-9,hipY+20,-14,-3.2,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(-18,-5.0,12,4.8);
    drawJointedLimb(bodyX+3.5,hipY,10,hipY+20,14,-3.2,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(10,-5.0,12,4.8);
  }else if(isStun){
    drawJointedLimb(bodyX-3.5,hipY,-7,hipY+19,-10,-3.2,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(-14,-5.0,12,4.8);
    drawJointedLimb(bodyX+3.5,hipY,9,hipY+19,10,-3.2,lw,lw*0.74,4.2,cfg.pants);
    drawFoot(6,-5.0,12,4.8);
  }else{
    drawJointedLimb(bodyX-3.5,hipY,bkX,hipY+22,bfX,isPunchStrike?-4.5:-3.2,lw,lw*0.74,4.2,cfg.pants);
    if(isPunchStrike){c.save();c.translate(bfX+1,-3.6);c.rotate(0.38);drawFoot(-4,-3.2,12,4.6);c.restore();}
    else drawFoot(bfX-4,-5.0,12,4.8);
    if(isKD){
      drawJointedLimb(bodyX+3.5,hipY,8,hipY+18,10,-3.2,lw,lw*0.74,4.2,cfg.pants);
      drawFoot(6,-5.0,12,4.8);
    }else if(isKickStrike){
      const kx0=isLongStrike?28:(isComboAlt?26:(isDelayStrike?26:24));
      const ky0=isComboAlt?hipY-4:(isDelayStrike?hipY-10:hipY-12);
      const fx0=isLongStrike?58:(isComboAlt?48:(isDelayStrike?53:49));
      const fy0=isComboAlt?hipY-8:(isDelayStrike?hipY-22:hipY-26);
      drawJointedLimb(bodyX+3.5,hipY,kx0,ky0,fx0,fy0,lw,lw*0.74,4.4,cfg.pants);
      c.save();c.translate(fx0,fy0);c.rotate(isComboAlt?-0.18:-0.48);drawFoot(-4,-3.5,13,5.2);c.restore();
    }else if(isKickWind){
      const kwx=isDelayWind?-5:-3,kwy=isDelayWind?hipY+2:hipY+6,kfx=isDelayWind?-15:-11,kfy=isDelayWind?hipY-13:hipY-8;
      drawJointedLimb(bodyX+3.5,hipY,kwx,kwy,kfx,kfy,lw,lw*0.74,4.4,cfg.pants);
      drawFoot(kfx-4,kfy-5,11,5.0);
    }else if(isPunchStrike){
      const px0=isUnblockStrike?27:(isLongStrike?26:(isDelayStrike?24:21)),pkx=isUnblockStrike?23:(isLongStrike?22:18);
      drawJointedLimb(bodyX+3.5,hipY,pkx,hipY+11,px0,-3.2,lw,lw*0.74,4.2,cfg.pants);
      drawFoot(px0-4,-5.0,12,4.8);
    }else{
      drawJointedLimb(bodyX+3.5,hipY,(isAct?4:sp.fkx)+sw*0.45,hipY+22,(isAct?5:sp.ffx)+sw,-3.2,lw,lw*0.74,4.2,cfg.pants);
      drawFoot((isAct?1:sp.ffx-4)+sw,-5.0,12,4.8);
    }
  }
  if(cfg.hakama){
    const hBot=isWalk?by+56:(isRise?hipY+18:by+64),hSw=isWalk?wSw*3.0:0;
    c.fillStyle=cfg.hakama;
    c.beginPath();c.moveTo(bodyX-waistW-2,hipY-5);c.lineTo(bodyX+waistW+2,hipY-5);c.lineTo(bodyX+waistW+7+hSw,hBot);c.lineTo(bodyX-waistW-7-hSw,hBot);c.closePath();c.fill();
    c.strokeStyle='rgba(255,255,255,0.12)';c.lineWidth=1.3;c.beginPath();c.moveTo(bodyX-2,hipY-1);c.lineTo(bodyX-3-hSw*0.5,hBot-4);c.moveTo(bodyX+3,hipY-1);c.lineTo(bodyX+4+hSw*0.5,hBot-4);c.stroke();
  }
  c.save();c.translate(bodyX,hipY);if(bodyLean)c.rotate(bodyLean);
  const uBy=-27,armCol=cfg.arm||cfg.top,fa=sp.fa,ba=sp.ba;
  const cuff=cfg.whiteCuffs?'#f8fafc':null,sSlv=cfg.shortSleeve||null;
  const rearArmInFront=(isHurt&&hurtMid)||isGuard||isCounterStance||isSigRec||(!isAct&&ba[2]>=0)||(isPunchStrike&&isComboAlt&&!isUnblockStrike);
  if(!rearArmInFront){
    if(isKD){
      drawJointedLimb(-7,uBy+4,-14,uBy-4,-20,uBy-11,6.0,4.6,3.4,armCol,1,cuff,sSlv);
      drawHand(-20,uBy-11,'open',skin,3.4,-2.2);
    }else if(isRise){
      drawJointedLimb(-7,uBy+4,rp.beX,rp.beY,rp.bhX,rp.bhY,6.0,4.6,3.4,armCol,1,cuff,sSlv);
      drawFist(rp.bhX,rp.bhY,3.4,skin);
    }else if(isHurt){
      drawJointedLimb(-7,uBy+4,-14,uBy-2,-17,uBy-11,6.0,4.6,3.4,armCol,1,cuff,sSlv);
      drawHand(-17,uBy-11,'open',skin,3.4,-1.8);
    }else if(isStun){
      drawJointedLimb(-7,uBy+4,-15,uBy+15,-13,uBy+26,6.0,4.6,3.4,armCol,1,cuff,sSlv);
      drawHand(-13,uBy+26,'open',skin,3.4,1.2);
    }else if(isDashStep){
      if(isDashFwd){drawJointedLimb(-7,uBy+4,-19,uBy+10,-27,uBy+17,6.0,4.6,3.4,armCol,1,cuff,sSlv);drawHand(-27,uBy+17,'open',skin,3.4,2.1);}
      else{drawJointedLimb(-7,uBy+4,-18,uBy+9,-24,uBy+15,6.0,4.6,3.4,armCol,1,cuff,sSlv);drawHand(-24,uBy+15,'open',skin,3.4,-1.9);}
    }else if(isUnblockStrike){
      drawJointedLimb(-7,uBy+4,-18,uBy+2,-24,uBy-6,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawFist(-24,uBy-6,3.6,skin);
    }else if(isKickStrike){
      drawJointedLimb(-7,uBy+4,-16,uBy+11,-21,uBy+19,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawFist(-21,uBy+19,3.5,skin);
    }else if(isPunchStrike){
      drawJointedLimb(-6,uBy+5,-17,uBy+11,-22,uBy+17,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawFist(-22,uBy+17,3.6,skin);
    }else if(!isAct){
      drawJointedLimb(-7,uBy+4,-7+ba[0]-wSw*2.2,uBy+4+ba[1]+wSw*1.2,-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawHand(-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,ba[4],skin,3.4,ba[5]);
    }else{
      drawJointedLimb(-7,uBy+4,-15,uBy+13,-14,uBy+20,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawFist(-14,uBy+20,3.4,skin);
    }
  }
  drawMartialTorso(0,uBy,shW,waistW,28,cfg.top,{
    skin,belly:cfg.belly,pattern:cfg.pattern,vneck:cfg.vneck,openGi:cfg.openGi,giCollar:cfg.giCollar,
    kimonoWhiteV:cfg.kimonoWhiteV,mandarin:cfg.mandarin,btnCol:cfg.btnCol,suit:cfg.suit,
    bareChest:cfg.bareChest,slim:cfg.slim,chestHair:cfg.chestHair,vest:cfg.vest,tie:cfg.tie,
    bowtie:cfg.bowtie,suspenders:cfg.suspenders,chineseButtons:cfg.chineseButtons,towel:cfg.towel,whiteCuffs:cfg.whiteCuffs
  });
  if(cfg.belt)drawFrontBelt(0,uBy+21,waistW,cfg.belt,cfg.knot!==false);
  if(cfg.buckle){c.fillStyle='#fbbf24';c.fillRect(-1,uBy+20.5,5.5,4.0);}
  c.save();
  if(hurtHigh){c.translate(-2.5,0);c.rotate(-0.34);}
  else if(hurtMid){c.translate(1.5,2);c.rotate(0.18);}
  else if(isStun){c.translate(2.5,2.5);c.rotate(0.28+stSway*0.08);}
  else if(isSigRec){c.translate(2,2+recBr*0.3);c.rotate(0.22);}
  drawNeck(0,uBy-5,5,5.0,skin,shade);
  drawSideHead(0,uBy-9.5,5.2,6.0,skin,shade,jaw,cfg.nose||'normal');
  drawHairProfile(0,uBy-9.5,5.2,6.0,hairStyle,hairCol,{flutter:fl});
  if(cfg.sideburns){c.fillStyle=hairCol;c.beginPath();c.moveTo(-2.5,uBy-10.6);c.lineTo(-0.9,uBy-10.6);c.lineTo(-1.3,uBy-6.9);c.lineTo(-2.6,uBy-7.5);c.closePath();c.fill();}
  if(cfg.headband){
    drawFlowRibbon(-4.4,uBy-11.7,7.2+fl*1.2,2.5,cfg.headband,1,-1);
    c.fillStyle=cfg.headband;c.fillRect(-4.9,uBy-13.0,9.7,2.5);
  }
  if(cfg.glasses){c.fillStyle='#e0f2fe';c.fillRect(-0.7,uBy-11.7,2.6,2.4);c.fillRect(2.2,uBy-11.7,2.6,2.4);}
  else drawCartoonEye(2.3,uBy-10.1);
  if(cfg.scar){c.strokeStyle='#dc2626';c.lineWidth=1.3;c.beginPath();c.moveTo(1.0,uBy-12.1);c.lineTo(3.3,uBy-6.8);c.stroke();}
  if(cfg.mustache){c.fillStyle=hairCol;c.fillRect(1.0,uBy-7.3,4.2,1.5);}
  if(cfg.beard){c.fillStyle=hairCol;c.fillRect(-1.3,uBy-7.3,6.0,3.7);}
  if(cfg.fullBeard){c.fillStyle=hairCol;c.beginPath();c.moveTo(-2.8,uBy-7.3);c.quadraticCurveTo(1.1,uBy-2.2,4.9,uBy-4.8);c.lineTo(4.6,uBy-7.7);c.closePath();c.fill();}
  c.restore();
  if(rearArmInFront){
    if(isHurt&&hurtMid){
      drawJointedLimb(-7,uBy+4,-2,uBy+15,4,uBy+19,6.0,4.6,3.4,armCol,1,cuff,sSlv);
      drawFist(4,uBy+19,3.4,skin);
    }else if(isGuard){
      drawJointedLimb(-7,uBy+4,-2,uBy+9,8,uBy-3,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawFist(9,uBy-4,3.6,skin);
    }else if(isCounterStance){
      drawJointedLimb(-7,uBy+4,3,uBy+6,14,uBy+2,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawHand(14,uBy+2,'open',skin,3.5,0.2);
    }else if(isSigRec){
      drawJointedLimb(-7,uBy+4,-3,uBy+17,6,uBy+25+recBr,6.0,4.6,3.4,armCol,1,cuff,sSlv);
      drawHand(6,uBy+25+recBr,'open',skin,3.4,0.3);
    }else if(isPunchStrike&&isComboAlt){
      drawJointedLimb(-7,uBy+4,18,uBy-1,42,uBy-4,6.4,4.8,3.8,armCol,1,cuff,sSlv);
      drawFist(43,uBy-4,4.0,skin);
    }else{
      drawJointedLimb(-7,uBy+4,-7+ba[0]-wSw*2.2,uBy+4+ba[1]+wSw*1.2,-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,6.0,4.6,3.5,armCol,1,cuff,sSlv);
      drawHand(-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,ba[4],skin,3.4,ba[5]);
    }
  }
  const hx=isRise?rp.fhX:(isKickStrike?14:(isUnblockStrike?48:(isStrike?(isLongStrike?52:(isDelayStrike?46:42)):(isUnblockWind?-15:(isDelayWind?-14:(isWindup?-5:(isCounterStance?19:(isAct?17:7+fa[2]+wSw*3.0)))))))),hy=isRise?rp.fhY:(isKickStrike?uBy+9:(isUnblockStrike?uBy+20:(isStrike&&isDelayStrike?uBy+6:(isUnblockWind?uBy-8:(isDelayWind?uBy-3:(isWindup?uBy+1:(isCounterStance?uBy-7:(isAct?uBy+3:uBy+4+fa[3]-wSw*1.5))))))));
  let wHx=hx,wHy=hy;
  if(isKD){
    wHx=17;wHy=uBy+18;
    drawJointedLimb(7,uBy+4,12,uBy+12,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawHand(wHx,wHy,'open',skin,3.5,0.8);
  }else if(isRise){
    drawJointedLimb(7,uBy+4,rp.feX,rp.feY,hx,hy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    if(rp.fhType==='open')drawHand(hx,hy,'open',skin,3.6,rp.fhAng);
    else drawFist(hx,hy,3.8,skin);
  }else if(isHurt){
    if(hurtMid){
      wHx=0;wHy=uBy+20;
      drawJointedLimb(7,uBy+4,4,uBy+16,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
      drawFist(wHx,wHy,3.5,skin);
    }else{
      wHx=9;wHy=uBy-12;
      drawJointedLimb(7,uBy+4,12,uBy-3,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
      drawHand(wHx,wHy,'open',skin,3.5,-0.5);
    }
  }else if(isStun){
    wHx=10;wHy=uBy+26;
    drawJointedLimb(7,uBy+4,12,uBy+15,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawHand(wHx,wHy,'open',skin,3.5,1.2);
  }else if(isDashStep){
    if(isDashFwd){
      wHx=-12;wHy=uBy+20;
      drawJointedLimb(7,uBy+4,-3,uBy+14,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
      drawHand(wHx,wHy,'open',skin,3.5,2.1);
    }else{
      wHx=21;wHy=uBy-2;
      drawJointedLimb(7,uBy+4,15,uBy+6,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
      drawFist(wHx,wHy,3.6,skin);
    }
  }else if(isSigRec){
    wHx=15;wHy=uBy+25+recBr;
    drawJointedLimb(7,uBy+4,12,uBy+16,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawHand(wHx,wHy,'open',skin,3.6,0.35);
  }else if(isGuard){
    wHx=16;wHy=uBy-7;
    drawJointedLimb(7,uBy+4,12,uBy-2,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawFist(wHx,wHy,3.8,skin);
  }else if(isCounterStance){
    drawJointedLimb(7,uBy+4,14,uBy-1,19,uBy-7,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawHand(19,uBy-7,'open',skin,3.8,-0.3);
  }else if(isUnblockStrike){
    drawJointedLimb(7,uBy+4,26,uBy+10,hx,hy,cfg.armW||6.8,5.2,4.0,armCol,1,cuff,sSlv);
    drawFist(hx+1,hy,4.6,skin);
    drawUnblockShockwave(42,uBy+12);
  }else if(isKickStrike){
    wHx=14;wHy=uBy+2;
    drawJointedLimb(7,uBy+4,12,uBy+11,14,uBy+2,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawFist(14,uBy+1,3.6,skin);
  }else if(isPunchStrike&&isComboAlt){
    wHx=13;wHy=uBy+1;
    drawJointedLimb(7,uBy+4,10,uBy+11,wHx,wHy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawFist(wHx,wHy,3.7,skin);
  }else if(!isAct){
    drawJointedLimb(7,uBy+4,7+fa[0]+wSw*2.0,uBy+4+fa[1]+Math.abs(wSw)*1.0,hx,hy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawHand(hx,hy,fa[4],skin,3.8,fa[5]);
  }else{
    drawJointedLimb(7,uBy+4,(7+hx)*0.5,(uBy+4+hy)*0.5+(isStrike?0:4),hx,hy,cfg.armW||6.8,5.0,3.8,armCol,1,cuff,sSlv);
    drawFist(hx+(isWindup?-2:2),hy,4.0,skin);
    if(isPunchStrike&&isDelayStrike){
      c.strokeStyle='rgba(254,240,138,0.75)';c.lineWidth=2.2;c.beginPath();
      c.moveTo(hx-18,hy-7);c.lineTo(hx+4,hy-4);c.moveTo(hx-16,hy+8);c.lineTo(hx+2,hy+6);c.stroke();
    }
  }
  drawBossWeapon(wHx,wHy,cfg.weapon,isWindup,isStrike&&!(isPunchStrike&&isComboAlt),isUnblockStrike);
  c.restore();
  if(isWindup&&b.atkKind!=='unblockable'){
    const wMax=Math.max(1,(b.atMax||22)-6),prog=1-(b.at-6)/wMax;
    const wMode=(b.at<=16&&b.at>6)?2:0;
    drawTelegraph(cfg.kick?-10:hx-2,cfg.kick?hipY-8:hipY+hy,prog,b.atkKind,wMode);
  }
}

function drawAvoidFrontMark(ent,label=T('warn.dodge')){
  if(!ent||ent.dying>0||ent.kdState)return;
  const cx=Math.max(36,Math.min(764,ent.x+ent.w/2+ent.f*(ent.w*0.65+16)));
  const cy=ent.y+ent.h*0.34;
  const pulse=1+0.14*Math.sin(frm*0.55),sz1=16*pulse,sz2=10*pulse;
  c.save();
  c.translate(cx,cy);c.lineCap='round';
  // 보라 외곽 + 진홍/백색 점멸 대형 X 마크
  c.strokeStyle='#020617';c.lineWidth=8.4;
  c.beginPath();c.moveTo(-sz1,-sz1);c.lineTo(sz1,sz1);c.moveTo(sz1,-sz1);c.lineTo(-sz1,sz1);c.stroke();
  c.strokeStyle='#9333ea';c.lineWidth=5.2;
  c.beginPath();c.moveTo(-sz1,-sz1);c.lineTo(sz1,sz1);c.moveTo(sz1,-sz1);c.lineTo(-sz1,sz1);c.stroke();
  c.strokeStyle=(frm%2===0)?'#ef4444':'#ffffff';c.lineWidth=2.6;
  c.beginPath();c.moveTo(-sz2,-sz2);c.lineTo(sz2,sz2);c.moveTo(sz2,-sz2);c.lineTo(-sz2,sz2);c.stroke();
  c.restore();
  drawArcadeText(label,cx,cy-sz1-8,(frm%2===0)?'#f5d0fe':'#ffffff',15,'center',4.5);
}

function drawBossSignatureOverlays(b){
  if(!b||b.dying>0||b.kdState)return;
  const cx=b.x+b.w/2;
  if(b.atkKind==='unblockable'&&b.at<=34&&b.at>6){
    drawAvoidFrontMark(b,T('warn.dodge'));
  }else if((b.counterStanceTm||0)>0){
    const cy=b.y-22+Math.sin(frm*0.35)*1.5;
    c.save();
    c.strokeStyle='#e2e8f0';c.fillStyle='rgba(56,189,248,0.28)';c.lineWidth=1.8;
    c.beginPath();c.moveTo(cx,cy-12);c.lineTo(cx+9,cy-5);c.lineTo(cx,cy+2);c.lineTo(cx-9,cy-5);c.closePath();c.fill();c.stroke();
    drawArcadeText('COUNTER',cx,cy-14,'#e0f2fe',10,'center',3);
    c.restore();
  }else if((b.sigRecoverTm||0)>0){
    const cy=b.y-16+(frm%12)*0.4;
    c.save();
    c.fillStyle='#38bdf8';
    c.beginPath();c.ellipse(cx-8,cy,2.2,3.4,0.25,0,7);c.fill();
    c.beginPath();c.ellipse(cx+9,cy+2,2.0,3.0,-0.25,0,7);c.fill();
    if(b.sigRecoverBoost)drawArcadeText('CHANCE!',cx,b.y-24,'#fde047',10,'center',3);
    c.restore();
  }
}

function drawBoss(b){
  c.save();
  const sx=(b.stun>0&&!b.kdState)?Math.sin(frm*1.8)*3:0;
  c.translate(b.x+b.w/2+sx,b.y+b.h);
  let fadeA=1;
  if(b.dying>0&&b.kdState==='ground')fadeA=Math.max(0,Math.min(1,b.dying/42));
  else if(b.dying>0&&!b.kdState)fadeA=Math.max(0.2,b.dying/95);
  c.globalAlpha=fadeA;
  const bossScale={
    foreman:{hSc:1.00,bSc:1.04},shaomi:{hSc:1.00,bSc:0.98},misaki:{hSc:1.04,bSc:1.02},
    sensei:{hSc:1.04,bSc:1.18},western:{hSc:1.14,bSc:1.16},suzuki:{hSc:1.03,bSc:1.04},
    antonio:{hSc:1.04,bSc:1.16},mrkarate:{hSc:1.01,bSc:0.96},masterkarate:{hSc:1.08,bSc:1.12},
    ohara:{hSc:1.06,bSc:1.08},bolo:{hSc:1.12,bSc:1.24},mrhan:{hSc:1.00,bSc:0.98},
    inosanto:{hSc:1.02,bSc:1.05},jihanjai:{hSc:1.00,bSc:0.98},kareem:{hSc:1.28,bSc:0.86},
    jackie:{hSc:1.01,bSc:1.02},jetli:{hSc:0.97,bSc:0.95},donnie:{hSc:1.00,bSc:1.03}
  }[b.type]||{hSc:1.00,bSc:1.00};
  c.scale(b.f*1.04*bossScale.bSc,1.04*bossScale.hSc);
  if(b.phase2&&!b.dying&&!b.kdState){
    const pulse=0.88+0.12*Math.sin(frm*0.24);
    const ag=c.createRadialGradient(0,-38,6,0,-38,44*pulse);
    ag.addColorStop(0,'rgba(251,191,36,0.20)');ag.addColorStop(0.5,'rgba(239,68,68,0.18)');ag.addColorStop(1,'rgba(239,68,68,0)');
    c.fillStyle=ag;c.beginPath();c.arc(0,-38,44*pulse,0,7);c.fill();
    for(let k=0;k<4;k++){
      const phase=((frm*0.08+k*0.25)%1),my=-8-phase*64,mx=Math.sin(frm*0.14+k*1.7)*18;
      c.fillStyle=`rgba(253,224,71,${((1-phase)*0.55).toFixed(2)})`;
      c.beginPath();c.arc(mx,my,2.0,0,7);c.fill();
    }
  }
  if(b.phase2Tm>0){
    const rp=1-b.phase2Tm/26;
    c.strokeStyle=`rgba(251,191,36,${(1-rp).toFixed(2)})`;c.lineWidth=3.5;
    c.beginPath();c.arc(0,-38,14+rp*48,0,7);c.stroke();
  }
  if(b.kdState)applyBodyPoseTransform(b);
  else if(b.dying>0)c.rotate(-0.35*(1-b.dying/95));
  const sw=b.mv?Math.sin(frm*.3)*9:0,by=-72,fl=(b.mv||b.at>0)?2.4+Math.sin(frm*0.28)*1.1:0.6;
  const ps=getBossPoseState(b);
  const {isRise,isKD,isHurt,hurtHigh,hurtMid,isStun,isWindup,isStrike,isUnblockWind,isUnblockStrike,isDelayWind,isDelayStrike,isLongStrike,isComboAlt,isCounterStance,isDashStep,isDashFwd,isSigRec,isGuard,isAct,isWalk,wSw}=ps;
  const stSway=isStun?Math.sin(frm*0.22):0,recBr=isSigRec?Math.sin(frm*0.45)*1.5:0;
  if(b.atkKind==='dashAtk'&&isWindup){c.translate(-3,5);c.scale(1.06,0.88);}
  else if(isUnblockWind){
    const prog=Math.max(0,Math.min(1,1-(b.at-6)/Math.max(1,(b.atMax||44)-6))),rCrack=34-prog*16;
    c.strokeStyle='#9333ea';c.lineWidth=2.6;c.beginPath();c.ellipse(0,-2,rCrack,rCrack*0.32,0,0,7);c.stroke();
    c.strokeStyle='#ef4444';c.lineWidth=1.6;c.beginPath();c.ellipse(0,-2,Math.max(8,rCrack-6),Math.max(3,rCrack*0.20),0,0,7);c.stroke();
    for(let k0=0;k0<6;k0++){const a0=k0*1.047+frm*0.04;c.beginPath();c.moveTo(Math.cos(a0)*rCrack,Math.sin(a0)*rCrack*0.32-2);c.lineTo(Math.cos(a0)*(rCrack+8),Math.sin(a0)*(rCrack+8)*0.32-2);c.stroke();}
    c.translate(-4,2);c.rotate(-0.14);
  }else if((b.phantomTm||0)>0&&!b.kdState&&!b.dying){
    c.strokeStyle='rgba(56,189,248,0.72)';c.lineWidth=2.2;c.beginPath();
    c.moveTo(-42,-44);c.lineTo(-14,-44);c.moveTo(-48,-26);c.lineTo(-16,-26);c.stroke();
    c.strokeStyle='rgba(250,204,21,0.65)';c.beginPath();c.moveTo(-36,-35);c.lineTo(-12,-35);c.stroke();
  }
  if(isCounterStance){
    const rp=0.88+0.12*Math.sin(frm*0.3);
    c.strokeStyle='rgba(226,232,240,0.82)';c.lineWidth=2.4;c.beginPath();c.ellipse(0,-38,24*rp,36*rp,0,0,7);c.stroke();
    c.strokeStyle='rgba(56,189,248,0.72)';c.lineWidth=1.6;c.beginPath();c.ellipse(0,-38,28*rp,40*rp,0,0,7);c.stroke();
  }

  if(b.type==='kareem'){
    const sp=STANCE_PRESETS.reach_kareem,mot=getStanceMotion(sp,b.mv,isAct),rp=isRise?getRisePose(b,by+29,-28):null,wp=isWalk?getWalkLegPose(frm*0.30,by+29+mot.byOff,12):null;
    const hipY=isRise?rp.hipY:(isWalk?wp.hipY:(isDashStep?(isDashFwd?by+36:by+33):(isSigRec?by+35+recBr*0.5:(isGuard?by+33:(isStun?by+34:(isUnblockStrike?by+32:(by+29+mot.byOff)))))));
    const bodyX=isRise?rp.bodyX:(isDashStep?(isDashFwd?5:-4):(isSigRec?2:(isGuard?-2:(isStun?stSway*2.5:(mot.bx+(isKD?0:(isHurt?(hurtMid?-6:-3):(isUnblockWind?-7:(isDelayWind?-7:(isUnblockStrike?12:(isWindup?-4:(isStrike?(isLongStrike?-4:(isComboAlt?-3:(isDelayStrike?-6:-8))):0))))))))))));
    const bodyLean=isRise?rp.bodyLean:(isDashStep?(isDashFwd?0.42:-0.22):(isSigRec?0.34+recBr*0.015:(isGuard?0.08:(isStun?0.26+stSway*0.08:(mot.lean+(isKD?(b.kdKind==='dragon'?-0.22:0.08):(isHurt?(hurtMid?0.36:-0.20):(isUnblockWind?-0.26:(isDelayWind?-0.28:(isUnblockStrike?-0.34:(isWindup?-0.10:(isStrike?(isLongStrike?-0.44:(isComboAlt?-0.22:(isDelayStrike?-0.46:-0.38))):0))))))))))));
    const bfX=isRise?rp.bfX:(isKD?-11:(isUnblockStrike?-18:(isStrike?(isComboAlt?-6:-10):(isAct?-6:sp.bfx)-sw))),bkX=isRise?rp.bkX:(isKD?-7:(isStrike?-8:(isAct?-4.5:sp.bkx)-sw*0.45));
    if(isRise){
      drawJointedLimb(bodyX-3.5,hipY,rp.bkX,rp.bkY,rp.bfX,rp.bfY,6.6,4.8,3.4,'#78350f');
      drawBareFoot(rp.bfX-1,-3.2,'#8d5524','#6b3e18');
      drawJointedLimb(bodyX+3.5,hipY,rp.fkX,rp.fkY,rp.ffX,rp.ffY,6.6,4.8,3.4,'#78350f');
      drawBareFoot(rp.ffX-1,-3.2,'#8d5524','#6b3e18');
    }else if(isWalk){
      drawJointedLimb(bodyX-3.5,hipY,wp.back.kx,wp.back.ky,wp.back.fx,wp.back.fy,6.6,4.8,3.4,'#78350f');
      drawWalkBareFoot(wp.back.fx,wp.back.fy,wp.back.pitch,'#8d5524','#6b3e18');
      drawJointedLimb(bodyX+3.5,hipY,wp.front.kx,wp.front.ky,wp.front.fx,wp.front.fy,6.6,4.8,3.4,'#78350f');
      drawWalkBareFoot(wp.front.fx,wp.front.fy,wp.front.pitch,'#8d5524','#6b3e18');
    }else if(isDashStep){
      if(isDashFwd){
        drawJointedLimb(bodyX-3.5,hipY,-17,hipY+12,-27,-5.5,6.6,4.8,3.4,'#78350f');drawWalkBareFoot(-27,-5.5,0.22,'#8d5524','#6b3e18');
        drawJointedLimb(bodyX+3.5,hipY,18,hipY+11,13,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(12,-3.2,'#8d5524','#6b3e18');
      }else{
        drawJointedLimb(bodyX-3.5,hipY,-16,hipY+14,-22,-5.0,6.6,4.8,3.4,'#78350f');drawWalkBareFoot(-22,-5.0,0.15,'#8d5524','#6b3e18');
        drawJointedLimb(bodyX+3.5,hipY,12,hipY+13,16,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(15,-3.2,'#8d5524','#6b3e18');
      }
    }else if(isSigRec){
      drawJointedLimb(bodyX-3.5,hipY,-11,hipY+17,-13,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(-14,-3.2,'#8d5524','#6b3e18');
      drawJointedLimb(bodyX+3.5,hipY,14,hipY+16,13,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(12,-3.2,'#8d5524','#6b3e18');
    }else if(isGuard||isCounterStance){
      drawJointedLimb(bodyX-3.5,hipY,-9,hipY+20,-14,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(-15,-3.2,'#8d5524','#6b3e18');
      drawJointedLimb(bodyX+3.5,hipY,10,hipY+20,14,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(13,-3.2,'#8d5524','#6b3e18');
    }else if(isStun){
      drawJointedLimb(bodyX-3.5,hipY,-7,hipY+19,-10,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(-11,-3.2,'#8d5524','#6b3e18');
      drawJointedLimb(bodyX+3.5,hipY,9,hipY+19,10,-3.2,6.6,4.8,3.4,'#78350f');drawBareFoot(9,-3.2,'#8d5524','#6b3e18');
    }else{
      drawJointedLimb(bodyX-3.5,hipY,bkX,hipY+22,bfX,-3.2,6.6,4.8,3.4,'#78350f');
      drawBareFoot(bfX-1,-3.2,'#8d5524','#6b3e18');
      if(isKD){
        drawJointedLimb(bodyX+3.5,hipY,8,hipY+18,10,-3.2,6.6,4.8,3.4,'#78350f');
        drawBareFoot(9,-3.2,'#8d5524','#6b3e18');
      }else if(isUnblockStrike){
        drawJointedLimb(bodyX+3.5,hipY,28,hipY-6,58,hipY-4,6.8,5.0,3.6,'#78350f');
        c.save();c.translate(58,hipY-4);c.rotate(-0.18);drawBareFoot(-4,-3,'#8d5524','#6b3e18');c.restore();
        drawUnblockShockwave(58,hipY-4);
      }else if(isStrike){
        const kx0=isLongStrike?28:(isComboAlt?28:(isDelayStrike?26:24));
        const ky0=isComboAlt?hipY-4:(isDelayStrike?hipY-10:hipY-13);
        const fx0=isLongStrike?61:(isComboAlt?51:(isDelayStrike?56:52));
        const fy0=isComboAlt?hipY-8:(isDelayStrike?hipY-22:hipY-28);
        drawJointedLimb(bodyX+3.5,hipY,kx0,ky0,fx0,fy0,6.6,4.8,3.4,'#78350f');
        c.save();c.translate(fx0,fy0);c.rotate(isComboAlt?-0.18:-0.48);drawBareFoot(-4,-3,'#8d5524','#6b3e18');c.restore();
      }else if(isWindup){
        const kwx=(isUnblockWind||isDelayWind)?-4:-3,kwy=(isUnblockWind||isDelayWind)?hipY+2:hipY+6;
        const kfx=(isUnblockWind||isDelayWind)?-13:-10,kfy=(isUnblockWind||isDelayWind)?hipY-14:hipY-8;
        drawJointedLimb(bodyX+3.5,hipY,kwx,kwy,kfx,kfy,6.6,4.8,3.4,'#78350f');
        drawBareFoot(kfx-1,kfy,'#8d5524','#6b3e18');
      }else{
        drawJointedLimb(bodyX+3.5,hipY,(isAct?4.5:sp.fkx)+sw*0.45,hipY+22,(isAct?6:sp.ffx)+sw,-3.2,6.6,4.8,3.4,'#78350f');
        drawBareFoot((isAct?6:sp.ffx)+sw,-3.2,'#8d5524','#6b3e18');
      }
    }
    c.save();c.translate(bodyX,hipY);if(bodyLean)c.rotate(bodyLean);
    const uBy=-28,fa=sp.fa,ba=sp.ba;
    const karRearInFront=(isHurt&&hurtMid)||isGuard||isCounterStance||isSigRec;
    if(!karRearInFront){
      if(isKD){
        drawJointedLimb(-7,uBy+4,-14,uBy-4,-20,uBy-11,5.2,4.0,3.0,'#8d5524');
        drawHand(-20,uBy-11,'open','#8d5524',3.4,-2.2);
      }else if(isRise){
        drawJointedLimb(-7,uBy+4,rp.beX,rp.beY,rp.bhX,rp.bhY,5.2,4.0,3.0,'#8d5524');
        drawFist(rp.bhX,rp.bhY,3.2,'#8d5524');
      }else if(isHurt){
        drawJointedLimb(-7,uBy+4,-14,uBy-2,-17,uBy-11,5.2,4.0,3.0,'#8d5524');
        drawHand(-17,uBy-11,'open','#8d5524',3.4,-1.8);
      }else if(isStun){
        drawJointedLimb(-7,uBy+4,-15,uBy+15,-13,uBy+26,5.2,4.0,3.0,'#8d5524');
        drawHand(-13,uBy+26,'open','#8d5524',3.2,1.2);
      }else if(isDashStep){
        if(isDashFwd){drawJointedLimb(-7,uBy+4,-19,uBy+10,-27,uBy+17,5.2,4.0,3.0,'#8d5524');drawHand(-27,uBy+17,'open','#8d5524',3.2,2.1);}
        else{drawJointedLimb(-7,uBy+4,-18,uBy+9,-24,uBy+15,5.2,4.0,3.0,'#8d5524');drawHand(-24,uBy+15,'open','#8d5524',3.2,-1.9);}
      }else if(isUnblockWind){
        drawJointedLimb(-7,uBy+4,-18,uBy-2,-26,uBy-10,5.2,4.0,3.0,'#8d5524');
        drawFist(-26,uBy-10,3.4,'#8d5524');
      }else if(isStrike){
        drawJointedLimb(-7,uBy+4,-16,uBy+11,-21,uBy+19,5.2,4.0,3.0,'#8d5524');
        drawFist(-21,uBy+19,3.4,'#8d5524');
      }else if(!isAct){
        drawJointedLimb(-7,uBy+4,-7+ba[0]-wSw*2.2,uBy+4+ba[1]+wSw*1.2,-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,5.2,4.0,3.0,'#8d5524');
        drawHand(-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,ba[4],'#8d5524',3.4,ba[5]);
      }else{
        drawJointedLimb(-7,uBy+4,-15,uBy+13,-14,uBy+20,5.2,4.0,3.0,'#8d5524');
        drawFist(-14,uBy+20,3.2,'#8d5524');
      }
    }
    drawMartialTorso(0,uBy+19,8.2,6.8,10,'#78350f');
    drawMartialTorso(0,uBy-1,10.2,6.0,22,'#8d5524',{bareChest:1,slim:1});
    c.save();
    if(hurtHigh){c.translate(-2.5,0);c.rotate(-0.34);}else if(hurtMid){c.translate(1.5,2);c.rotate(0.18);}else if(isStun){c.translate(2.5,2.5);c.rotate(0.28+stSway*0.08);}else if(isSigRec){c.translate(2,2+recBr*0.3);c.rotate(0.22);}
    drawNeck(0,uBy-6,5,4.8,'#8d5524','#6b3e18');
    drawSideHead(0,uBy-10.5,5.0,5.9,'#8d5524','#6b3e18','sharp');
    drawHairProfile(0,uBy-10.5,5.0,5.9,'afro','#111827',{flutter:fl});
    c.fillStyle='#090d16';c.beginPath();c.roundRect(-0.4,uBy-12.7,6.3,3.2,1.1);c.fill();
    c.strokeStyle='rgba(255,255,255,0.65)';c.lineWidth=1.0;c.beginPath();c.moveTo(0.6,uBy-12.0);c.lineTo(2.3,uBy-10.4);c.moveTo(3.3,uBy-12.0);c.lineTo(4.9,uBy-10.4);c.stroke();
    c.fillStyle='#111827';c.beginPath();c.roundRect(0.7,uBy-7.0,3.7,1.9,0.9);c.fill();
    c.restore();
    if(karRearInFront){
      if(isHurt&&hurtMid){drawJointedLimb(-7,uBy+4,-2,uBy+15,4,uBy+19,5.2,4.0,3.0,'#8d5524');drawFist(4,uBy+19,3.2,'#8d5524');}
      else if(isGuard){drawJointedLimb(-7,uBy+4,-2,uBy+9,8,uBy-3,5.2,4.0,3.0,'#8d5524');drawFist(9,uBy-4,3.4,'#8d5524');}
      else if(isCounterStance){drawJointedLimb(-7,uBy+4,4,uBy+5,17,uBy-1,5.2,4.0,3.0,'#8d5524');drawHand(17,uBy-1,'open','#8d5524',3.5,0.2);}
      else{drawJointedLimb(-7,uBy+4,-3,uBy+17,6,uBy+25+recBr,5.2,4.0,3.0,'#8d5524');drawHand(6,uBy+25+recBr,'open','#8d5524',3.2,0.3);}
    }
    if(isKD){
      drawJointedLimb(7,uBy+4,12,uBy+12,17,uBy+18,5.8,4.2,3.2,'#8d5524');drawHand(17,uBy+18,'open','#8d5524',3.5,0.8);
    }else if(isRise){
      drawJointedLimb(7,uBy+4,rp.feX,rp.feY,rp.fhX,rp.fhY,5.8,4.2,3.2,'#8d5524');
      if(rp.fhType==='open')drawHand(rp.fhX,rp.fhY,'open','#8d5524',3.5,rp.fhAng);
      else drawFist(rp.fhX,rp.fhY,3.5,'#8d5524');
    }else if(isHurt){
      if(hurtMid){drawJointedLimb(7,uBy+4,4,uBy+16,0,uBy+20,5.8,4.2,3.2,'#8d5524');drawFist(0,uBy+20,3.4,'#8d5524');}
      else{drawJointedLimb(7,uBy+4,12,uBy-3,9,uBy-12,5.8,4.2,3.2,'#8d5524');drawHand(9,uBy-12,'open','#8d5524',3.4,-0.5);}
    }else if(isStun){
      drawJointedLimb(7,uBy+4,12,uBy+15,10,uBy+26,5.8,4.2,3.2,'#8d5524');drawHand(10,uBy+26,'open','#8d5524',3.4,1.2);
    }else if(isDashStep){
      if(isDashFwd){drawJointedLimb(7,uBy+4,-3,uBy+14,-12,uBy+20,5.8,4.2,3.2,'#8d5524');drawHand(-12,uBy+20,'open','#8d5524',3.4,2.1);}
      else{drawJointedLimb(7,uBy+4,15,uBy+6,21,uBy-2,5.8,4.2,3.2,'#8d5524');drawFist(21,uBy-2,3.5,'#8d5524');}
    }else if(isSigRec){
      drawJointedLimb(7,uBy+4,12,uBy+16,15,uBy+25+recBr,5.8,4.2,3.2,'#8d5524');drawHand(15,uBy+25+recBr,'open','#8d5524',3.4,0.35);
    }else if(isGuard){
      drawJointedLimb(7,uBy+4,12,uBy-2,16,uBy-7,5.8,4.2,3.2,'#8d5524');drawFist(16,uBy-7,3.5,'#8d5524');
    }else if(isCounterStance){
      drawJointedLimb(7,uBy+4,18,uBy-1,29,uBy-9,5.8,4.2,3.2,'#8d5524');drawHand(29,uBy-9,'open','#8d5524',3.6,-0.25);
    }else if(isUnblockWind){
      drawJointedLimb(7,uBy+4,12,uBy-4,18,uBy-14,5.8,4.2,3.2,'#8d5524');drawFist(18,uBy-14,3.6,'#8d5524');
    }else if(isStrike){
      drawJointedLimb(7,uBy+4,12,uBy+11,14,uBy+2,5.8,4.2,3.2,'#8d5524');
      drawFist(14,uBy+1,3.5,'#8d5524');
    }else if(!isAct){
      drawJointedLimb(7,uBy+4,7+fa[0]+wSw*2.0,uBy+4+fa[1]+Math.abs(wSw)*1.0,7+fa[2]+wSw*3.0,uBy+4+fa[3]-wSw*1.5,5.8,4.2,3.2,'#8d5524');
      drawHand(7+fa[2]+wSw*3.0,uBy+4+fa[3]-wSw*1.5,fa[4],'#8d5524',3.5,fa[5]);
    }else{
      drawJointedLimb(7,uBy+4,1,uBy+2,-4,uBy,5.8,4.2,3.2,'#8d5524');
      drawFist(-4,uBy,3.6,'#8d5524');
    }
    c.restore();
    if(isWindup&&b.atkKind!=='unblockable')drawTelegraph(-10,hipY-8,1-(b.at-6)/Math.max(1,(b.atMax||22)-6),b.atkKind,(b.at<=16&&b.at>6)?2:0);
  }else if(b.type==='inosanto'){
    const sp=STANCE_PRESETS.reach_guard,mot=getStanceMotion(sp,b.mv,isAct),rp=isRise?getRisePose(b,by+28,-27):null,wp=isWalk?getWalkLegPose(frm*0.30,by+28+mot.byOff,11.5):null;
    const hipY=isRise?rp.hipY:(isWalk?wp.hipY:(isDashStep?(isDashFwd?by+35:by+32):(isSigRec?by+34+recBr*0.5:(isGuard?by+32:(isStun?by+33:(by+28+mot.byOff))))));
    const bodyX=isRise?rp.bodyX:(isDashStep?(isDashFwd?5:-4):(isSigRec?2:(isGuard?-2:(isStun?stSway*2.5:(mot.bx+(isKD?0:(isHurt?(hurtMid?-6:-3):(isDelayWind?-7:(isWindup?-4:(isStrike?(isLongStrike?12:(isDelayStrike?11:(isComboAlt?10:8))):0))))))))));
    const bodyLean=isRise?rp.bodyLean:(isDashStep?(isDashFwd?0.42:-0.22):(isSigRec?0.34+recBr*0.015:(isGuard?0.08:(isStun?0.26+stSway*0.08:(mot.lean+(isKD?(b.kdKind==='dragon'?-0.22:0.08):(isHurt?(hurtMid?0.36:-0.20):(isDelayWind?-0.28:(isWindup?-0.10:(isStrike?(isLongStrike?0.26:(isDelayStrike?0.28:(isComboAlt?0.22:0.18))):0))))))))));
    const bfX=isRise?rp.bfX:(isKD?-11:(isStrike?(isLongStrike?-24:(isDelayStrike?-22:-20)):(isAct?-5:sp.bfx)-sw)),bkX=isRise?rp.bkX:(isKD?-7:(isStrike?(isLongStrike?-13:-11):(isAct?-3.5:sp.bkx)-sw*0.45));
    if(isRise){
      drawJointedLimb(bodyX-3.5,hipY,rp.bkX,rp.bkY,rp.bfX,rp.bfY,8.2,6.0,4.0,'#111827');
      drawJointedLimb(bodyX+3.5,hipY,rp.fkX,rp.fkY,rp.ffX,rp.ffY,8.2,6.0,4.0,'#111827');
      drawKungFuShoe(rp.bfX-4,-5.0,11,4.8,'#0f172a','#0f172a');drawKungFuShoe(rp.ffX-4,-5.0,11,4.8,'#0f172a','#0f172a');
    }else if(isWalk){
      drawJointedLimb(bodyX-3.5,hipY,wp.back.kx,wp.back.ky,wp.back.fx,wp.back.fy,8.2,6.0,4.0,'#111827');
      drawWalkShoe(wp.back.fx,wp.back.fy,wp.back.pitch,11,4.8,'#0f172a','#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,wp.front.kx,wp.front.ky,wp.front.fx,wp.front.fy,8.2,6.0,4.0,'#111827');
      drawWalkShoe(wp.front.fx,wp.front.fy,wp.front.pitch,11,4.8,'#0f172a','#0f172a');
    }else if(isDashStep){
      if(isDashFwd){
        drawJointedLimb(bodyX-3.5,hipY,-17,hipY+12,-27,-5.5,8.2,6.0,4.0,'#111827');drawWalkShoe(-27,-5.5,0.22,11,4.8,'#0f172a','#0f172a');
        drawJointedLimb(bodyX+3.5,hipY,18,hipY+11,13,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(9,-5.0,11,4.8,'#0f172a','#0f172a');
      }else{
        drawJointedLimb(bodyX-3.5,hipY,-16,hipY+14,-22,-5.0,8.2,6.0,4.0,'#111827');drawWalkShoe(-22,-5.0,0.15,11,4.8,'#0f172a','#0f172a');
        drawJointedLimb(bodyX+3.5,hipY,12,hipY+13,16,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(12,-5.0,11,4.8,'#0f172a','#0f172a');
      }
    }else if(isSigRec){
      drawJointedLimb(bodyX-3.5,hipY,-11,hipY+17,-13,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(-17,-5.0,11,4.8,'#0f172a','#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,14,hipY+16,13,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(9,-5.0,11,4.8,'#0f172a','#0f172a');
    }else if(isGuard){
      drawJointedLimb(bodyX-3.5,hipY,-9,hipY+20,-14,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(-18,-5.0,11,4.8,'#0f172a','#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,10,hipY+20,14,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(10,-5.0,11,4.8,'#0f172a','#0f172a');
    }else if(isStun){
      drawJointedLimb(bodyX-3.5,hipY,-7,hipY+19,-10,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(-14,-5.0,11,4.8,'#0f172a','#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,9,hipY+19,10,-3.2,8.2,6.0,4.0,'#111827');drawKungFuShoe(6,-5.0,11,4.8,'#0f172a','#0f172a');
    }else{
      drawJointedLimb(bodyX-3.5,hipY,bkX,hipY+22,bfX,isStrike?-4.5:-3.2,8.2,6.0,4.0,'#111827');
      if(isStrike){
        const px0=isLongStrike?26:(isDelayStrike?24:21),pkx=isLongStrike?22:18;
        drawJointedLimb(bodyX+3.5,hipY,pkx,hipY+11,px0,-3.2,8.2,6.0,4.0,'#111827');
        c.save();c.translate(bfX+1,-3.6);c.rotate(0.38);drawKungFuShoe(-4,-3.2,11,4.6,'#0f172a','#0f172a');c.restore();
        drawKungFuShoe(px0-4,-5.0,11,4.8,'#0f172a','#0f172a');
      }else{
        drawJointedLimb(bodyX+3.5,hipY,(isAct?4:sp.fkx)+sw*0.45,hipY+22,(isAct?5:sp.ffx)+sw,-3.2,8.2,6.0,4.0,'#111827');
        drawKungFuShoe(bfX-4,-5.0,11,4.8,'#0f172a','#0f172a');drawKungFuShoe((isAct?1:sp.ffx-4)+sw,-5.0,11,4.8,'#0f172a','#0f172a');
      }
    }
    c.save();c.translate(bodyX,hipY);if(bodyLean)c.rotate(bodyLean);
    const uBy=-27,fa=sp.fa,ba=sp.ba;
    const inoRearInFront=(isHurt&&hurtMid)||isGuard||isCounterStance||isSigRec||!isAct||(isStrike&&isComboAlt);
    if(!inoRearInFront){
      if(isKD){drawJointedLimb(-7,uBy+4,-14,uBy-4,-20,uBy-11,6.0,4.6,3.4,'#111827');drawHand(-20,uBy-11,'open','#e0ac69',3.4,-2.2);}
      else if(isRise){drawJointedLimb(-7,uBy+4,rp.beX,rp.beY,rp.bhX,rp.bhY,6.0,4.6,3.4,'#111827');drawFist(rp.bhX,rp.bhY,3.4,'#e0ac69');}
      else if(isHurt){drawJointedLimb(-7,uBy+4,-14,uBy-2,-17,uBy-11,6.0,4.6,3.4,'#111827');drawHand(-17,uBy-11,'open','#e0ac69',3.4,-1.8);}
      else if(isStun){drawJointedLimb(-7,uBy+4,-15,uBy+15,-13,uBy+26,6.0,4.6,3.4,'#111827');drawHand(-13,uBy+26,'open','#e0ac69',3.4,1.2);}
      else if(isDashStep){
        if(isDashFwd){drawJointedLimb(-7,uBy+4,-19,uBy+10,-27,uBy+17,6.0,4.6,3.4,'#111827');drawHand(-27,uBy+17,'open','#e0ac69',3.4,2.1);}
        else{drawJointedLimb(-7,uBy+4,-18,uBy+9,-24,uBy+15,6.0,4.6,3.4,'#111827');drawHand(-24,uBy+15,'open','#e0ac69',3.4,-1.9);}
      }else if(isStrike){
        drawJointedLimb(-6,uBy+5,-17,uBy+11,-22,uBy+17,6.0,4.6,3.4,'#111827');drawFist(-22,uBy+17,3.6,'#e0ac69');
      }else{drawJointedLimb(-7,uBy+4,-15,uBy+13,-14,uBy+20,6.0,4.6,3.4,'#111827');drawFist(-14,uBy+20,3.4,'#e0ac69');}
    }
    drawMartialTorso(0,uBy,12.0,6.8,28,'#111827',{giCollar:1});
    drawFrontBelt(0,uBy+21,6.8,'#ef4444');
    c.save();
    if(hurtHigh){c.translate(-2.5,0);c.rotate(-0.34);}else if(hurtMid){c.translate(1.5,2);c.rotate(0.18);}else if(isStun){c.translate(2.5,2.5);c.rotate(0.28+stSway*0.08);}else if(isSigRec){c.translate(2,2+recBr*0.3);c.rotate(0.22);}
    drawNeck(0,uBy-5,5,4.8,'#e0ac69','#c68b49');
    drawSideHead(0,uBy-9.5,5.2,6.0,'#e0ac69','#c68b49','sharp');
    drawHairProfile(0,uBy-9.5,5.2,6.0,'curly','#0f172a',{flutter:fl});
    drawCartoonEye(2.3,uBy-10.1);
    c.fillStyle='#0f172a';c.fillRect(1.0,uBy-7.3,4.2,1.5);
    c.restore();
    if(inoRearInFront){
      if(isHurt&&hurtMid){drawJointedLimb(-7,uBy+4,-2,uBy+15,4,uBy+19,6.0,4.6,3.4,'#111827');drawFist(4,uBy+19,3.4,'#e0ac69');}
      else if(isGuard){drawJointedLimb(-7,uBy+4,-2,uBy+9,8,uBy-3,6.0,4.6,3.4,'#111827');drawFist(9,uBy-4,3.6,'#e0ac69');}
      else if(isCounterStance){drawJointedLimb(-7,uBy+4,3,uBy+6,14,uBy+2,6.0,4.6,3.4,'#111827');drawHand(14,uBy+2,'open','#e0ac69',3.5,0.2);}
      else if(isSigRec){drawJointedLimb(-7,uBy+4,-3,uBy+17,6,uBy+25+recBr,6.0,4.6,3.4,'#111827');drawHand(6,uBy+25+recBr,'open','#e0ac69',3.4,0.3);}
      else if(isStrike&&isComboAlt){drawJointedLimb(-7,uBy+4,18,uBy-1,40,uBy-4,6.4,4.8,3.6,'#111827');drawFist(41,uBy-4,4.0,'#e0ac69');}
      else{drawJointedLimb(-7,uBy+4,-7+ba[0]-wSw*2.2,uBy+4+ba[1]+wSw*1.2,-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,6.0,4.6,3.4,'#111827');drawFist(-7+ba[2]-wSw*3.0,uBy+4+ba[3]-wSw*1.4,3.6,'#e0ac69');}
    }
    const ax=isRise?rp.fhX:(isStrike?(isLongStrike?48:(isDelayStrike?44:38)):(isDelayWind?-12:(isWindup?-5:(isCounterStance?19:(isAct?18:7+fa[2]+wSw*3.0))))),ay=isRise?rp.fhY:(isStrike&&isDelayStrike?uBy+6:(isDelayWind?uBy-2:(isWindup?uBy+1:(isCounterStance?uBy-7:(isAct?uBy+3:uBy+4+fa[3]-wSw*1.5)))));
    let iHx=ax,iHy=ay,nMode='idle';
    if(isKD){
      iHx=17;iHy=uBy+18;nMode='relaxed';
      drawJointedLimb(7,uBy+4,12,uBy+12,iHx,iHy,6.6,4.8,3.8,'#111827');drawHand(iHx,iHy,'open','#e0ac69',3.5,0.8);
    }else if(isRise){
      nMode='relaxed';
      drawJointedLimb(7,uBy+4,rp.feX,rp.feY,ax,ay,6.6,4.8,3.8,'#111827');
      if(rp.fhType==='open')drawHand(ax,ay,'open','#e0ac69',3.5,rp.fhAng);else drawFist(ax,ay,3.8,'#e0ac69');
    }else if(isHurt){
      nMode='relaxed';
      if(hurtMid){iHx=0;iHy=uBy+20;drawJointedLimb(7,uBy+4,4,uBy+16,iHx,iHy,6.6,4.8,3.8,'#111827');drawFist(iHx,iHy,3.5,'#e0ac69');}
      else{iHx=9;iHy=uBy-12;drawJointedLimb(7,uBy+4,12,uBy-3,iHx,iHy,6.6,4.8,3.8,'#111827');drawHand(iHx,iHy,'open','#e0ac69',3.5,-0.5);}
    }else if(isStun){
      iHx=10;iHy=uBy+26;nMode='relaxed';
      drawJointedLimb(7,uBy+4,12,uBy+15,iHx,iHy,6.6,4.8,3.8,'#111827');drawHand(iHx,iHy,'open','#e0ac69',3.5,1.2);
    }else if(isDashStep){
      nMode='relaxed';
      if(isDashFwd){iHx=-12;iHy=uBy+20;drawJointedLimb(7,uBy+4,-3,uBy+14,iHx,iHy,6.6,4.8,3.8,'#111827');drawHand(iHx,iHy,'open','#e0ac69',3.5,2.1);}
      else{iHx=21;iHy=uBy-2;drawJointedLimb(7,uBy+4,15,uBy+6,iHx,iHy,6.6,4.8,3.8,'#111827');drawFist(iHx,iHy,3.6,'#e0ac69');}
    }else if(isSigRec){
      iHx=15;iHy=uBy+25+recBr;nMode='relaxed';
      drawJointedLimb(7,uBy+4,12,uBy+16,iHx,iHy,6.6,4.8,3.8,'#111827');drawHand(iHx,iHy,'open','#e0ac69',3.5,0.35);
    }else if(isGuard){
      iHx=16;iHy=uBy-7;nMode='guard';
      drawJointedLimb(7,uBy+4,12,uBy-2,iHx,iHy,6.6,4.8,3.8,'#111827');drawFist(iHx,iHy,3.8,'#e0ac69');
    }else if(isCounterStance){
      nMode='guard';
      drawJointedLimb(7,uBy+4,14,uBy-1,19,uBy-7,6.6,4.8,3.8,'#111827');drawHand(19,uBy-7,'open','#e0ac69',3.8,-0.3);
    }else if(isStrike&&isComboAlt){
      iHx=13;iHy=uBy+1;nMode='guard';
      drawJointedLimb(7,uBy+4,10,uBy+11,iHx,iHy,6.6,4.8,3.8,'#111827');drawFist(iHx,iHy,3.7,'#e0ac69');
    }else{
      nMode=isStrike?'strike':(isWindup?'windup':'idle');
      if(!isAct)drawJointedLimb(7,uBy+4,7+fa[0]+wSw*2.0,uBy+4+fa[1]+Math.abs(wSw)*1.0,ax,ay,6.6,4.8,3.8,'#111827');
      else drawJointedLimb(7,uBy+4,(7+ax)*0.5,(uBy+4+ay)*0.5+(isStrike?0:4),ax,ay,6.6,4.8,3.8,'#111827');
      drawFist(ax,ay,3.8,'#e0ac69');
    }
    drawInosantoNunchaku(iHx,iHy,nMode);
    c.restore();
    if(isWindup&&b.atkKind!=='unblockable')drawTelegraph(ax,hipY+ay,1-(b.at-6)/Math.max(1,(b.atMax||22)-6),b.atkKind,(b.at<=16&&b.at>6)?2:0);
  }else{
    const map={
      foreman:{stance:'power',top:'#475569',arm:'#fed7aa',pants:'#1e293b',belt:'#0f172a',towel:'#e2e8f0',shW:11.8,waistW:7.2,weapon:'hook'},
      shaomi:{stance:'power',top:'#991b1b',arm:'#fed7aa',pants:'#111827',belt:'#fbbf24',towel:'#fde68a',shW:11.4,waistW:6.4,kick:1},
      misaki:{stance:'power',top:'#f5f5f4',pants:'#334155',belt:'#1e293b',vneck:1,mustache:1,shW:11.8,waistW:7.2,weapon:'knife'},
      sensei:{stance:'karate',top:'#f8fafc',giCollar:1,belly:1,pants:'#f8fafc',belt:'#0f172a',barefoot:1,hair:'#0f172a',hairStyle:'shortNeat',jaw:'square',sideburns:1,mustache:1,shW:13.8,waistW:10.6,thick:9.8,armW:7.8},
      western:{stance:'power',top:'#f8fafc',bowtie:'#0f172a',suspenders:'#0f172a',pants:'#111827',hair:'#92400e',hairStyle:'curly',sideburns:1,mustache:1,shW:13.2,waistW:8.4,thick:9.0},
      suzuki:{stance:'karate',top:'#111827',kimonoWhiteV:1,pants:'#090d16',hakama:'#090d16',belt:'#334155',knot:false,jaw:'square',mustache:1,shW:12.0,waistW:7.2,weapon:'katana'},
      antonio:{stance:'power',top:'#e2e8f0',skin:'#fed7aa',pants:'#090d16',belt:'#090d16',buckle:1,pattern:1,vneck:1,belly:1,hair:'#1c1917',hairStyle:'curly',fullBeard:1,shW:12.8,waistW:10.0,thick:8.8},
      mrkarate:{stance:'karate',top:'#f8fafc',skin:'#fed7aa',giCollar:1,openGi:1,pants:'#f8fafc',shoe:'#f8fafc',belt:'#0f172a',hairStyle:'bob70',shW:11.6,waistW:6.4,kick:1},
      masterkarate:{stance:'karate',top:'#fed7aa',bareChest:1,chestHair:1,pants:'#f8fafc',shoe:'#f8fafc',belt:'#0f172a',hair:'#92400e',hairStyle:'wavy',mustache:1,beard:1,shW:13.0,waistW:7.2,thick:8.8,kick:1},
      ohara:{stance:'karate',top:'#f8fafc',giCollar:1,pants:'#f8fafc',shoe:'#f8fafc',belt:'#0f172a',hair:'#78350f',hairStyle:'part',jaw:'square',scar:1,shW:12.4,waistW:7.4},
      bolo:{stance:'power',top:'#e0ac69',skin:'#e0ac69',bareChest:1,pants:'#0f172a',belt:'#ef4444',hairStyle:'bob70',jaw:'square',shW:14.8,waistW:8.2,thick:9.8,armW:8.2},
      mrhan:{stance:'power_han',top:'#312e81',pants:'#090d16',hair:'#cbd5e1',hairStyle:'slick',mandarin:1,btnCol:'#fbbf24',chineseButtons:1,shW:11.6,waistW:7.0,weapon:'claw'},
      jihanjai:{stance:'wushu_flow',top:'#f8fafc',giCollar:1,pants:'#f8fafc',shoe:'#1e293b',belt:'#eab308',hairStyle:'slick',shW:11.4,waistW:6.4,kick:1},
      jackie:{stance:'wushu_flow',top:'#111827',shortSleeve:'#111827',arm:'#fed7aa',mandarin:1,btnCol:'#f8fafc',pants:'#111827',belt:'#dc2626',hairStyle:'jackie80',nose:'round',shW:11.6,waistW:6.8,weapon:'gourd',kick:1},
      jetli:{stance:'wushu_jetli',top:'#f8fafc',mandarin:1,btnCol:'#1e293b',pants:'#0f172a',belt:'#1e293b',hairStyle:'jetli',shW:10.8,waistW:6.2,kick:1},
      donnie:{stance:'wingchun',top:'#111827',pants:'#090d16',hakama:'#111827',mandarin:1,btnCol:'#f8fafc',whiteCuffs:1,hairStyle:'donnie',jaw:'square',shW:12.0,waistW:6.8}
    };
    drawStyledBoss(b,map[b.type]||map.foreman);
  }
  if(b.armorFlash>0&&!b.dying){
    c.fillStyle='rgba(254,240,138,0.34)';
    c.beginPath();c.roundRect(-14,by,28,32,6);c.fill();
  }
  if(b.gd>0&&!b.dying&&!b.kdState){
    c.strokeStyle='rgba(96,165,250,0.75)';c.lineWidth=4.5;c.beginPath();c.arc(12,by+22,24,-0.9,0.85);c.stroke();
    c.strokeStyle='#e0f2fe';c.lineWidth=2.0;c.stroke();
  }
  c.restore();
}

function drawMinionWeapon(hx,hy,weaponKind,isWindup,isStrike,isGuard=false,isWarn2=false){
  if(!weaponKind)return;
  c.save();c.translate(hx,hy);
  const ang=isGuard?(isWarn2?-1.76:-1.48):(isStrike?0.42:(isWindup?-2.05:-0.88));
  c.rotate(ang);
  if(weaponKind==='plank'){
    c.fillStyle='#b45309';c.fillRect(-3,-2.5,33,5);
    c.fillStyle='#d97706';c.fillRect(-2,-2.2,31,1.6);
    c.fillStyle='#cbd5e1';c.fillRect(25,-3.8,2,1.6);c.fillRect(27,2.2,2,1.6);
  }else if(weaponKind==='club'){
    c.fillStyle='#78350f';c.beginPath();c.moveTo(-3,-1.6);c.lineTo(27,-3.2);c.lineTo(27,3.2);c.lineTo(-3,1.6);c.closePath();c.fill();
    c.fillStyle='#0f172a';c.fillRect(-3,-1.8,9,3.6);
    c.fillStyle='rgba(255,255,255,0.18)';c.fillRect(7,-2.4,19,1.2);
  }else if(weaponKind==='bokken'){
    c.fillStyle='#b45309';c.beginPath();c.moveTo(4,-2);c.quadraticCurveTo(18,-2.8,32,-0.8);c.lineTo(30,2);c.lineTo(4,2);c.closePath();c.fill();
    c.fillStyle='#78350f';c.fillRect(2,-3.8,2.6,7.6);
    c.fillStyle='#0f172a';c.fillRect(-5,-1.8,7,3.6);
  }else if(weaponKind==='pipe'){
    c.fillStyle='#94a3b8';c.fillRect(-3,-2.3,33,4.6);
    c.fillStyle='#f1f5f9';c.fillRect(-2,-1.9,31,1.4);
    c.fillStyle='#334155';c.fillRect(27,-2.3,3,4.6);
  }else if(weaponKind==='staff'){
    c.fillStyle='#92400e';c.fillRect(-15,-2.0,50,4.0);
    c.fillStyle='#d97706';c.fillRect(-14,-1.8,48,1.3);
    c.fillStyle='#0f172a';c.fillRect(-3,-2.2,6,4.4);
  }else if(weaponKind==='baton'){
    c.fillStyle='#1e293b';c.fillRect(-3,-2.0,27,4.0);
    c.fillStyle='#64748b';c.fillRect(5,-1.7,18,1.2);
    c.fillStyle='#ef4444';c.fillRect(2,-2.2,2.8,4.4);
    c.fillStyle='#fbbf24';c.fillRect(20,-2.1,2.2,4.2);
  }
  if(isStrike){
    c.strokeStyle='rgba(250,204,21,0.62)';c.lineWidth=5.0;c.lineCap='round';
    c.beginPath();c.arc(-6,-10,34,-1.55,0.35);c.stroke();
    c.strokeStyle='rgba(255,255,255,0.88)';c.lineWidth=2.2;
    c.beginPath();c.arc(-6,-10,34,-1.38,0.28);c.stroke();
  }else if(isGuard){
    c.strokeStyle='rgba(226,232,240,0.45)';c.lineWidth=2.5;c.lineCap='round';
    c.beginPath();c.moveTo(6,-5);c.lineTo(24,-5);c.stroke();
  }
  c.restore();
}
function getMinionLook(stageIdx,mType,isElite){
  const s=Math.max(0,Math.min(11,stageIdx|0));
  const look={
    stance:'power',top:'#64748b',arm:null,pants:'#1e293b',shoe:'#0f172a',
    skin:'#fed7aa',shade:'#f1b17e',hair:'#0f172a',hairStyle:mType==='speed'?'shortNeat':'flat',
    jaw:mType==='heavy'?'square':'round',barefoot:false,giCollar:false,vneck:false,openGi:false,
    vest:null,tie:null,towel:null,suit:false,mandarin:false,btnCol:'#f8fafc',belt:null,
    headband:null,cap:null,capBand:null,neckScarf:null,sunglasses:false,shoulderPips:null
  };
  if(s===0){
    look.top=mType==='heavy'?'#e2e8f0':(mType==='speed'?'#94a3b8':'#64748b');
    look.arm=mType==='heavy'?'#fed7aa':null;
    look.pants='#334155';look.towel='#f1f5f9';look.vneck=mType!=='heavy';
    if(mType==='heavy')look.hairStyle='shortNeat';
  }else if(s===1){
    look.top=mType==='heavy'?'#334155':'#475569';look.vest='#1e293b';look.pants='#111827';look.vneck=true;
    if(mType==='heavy')look.arm='#fed7aa';
  }else if(s===2){
    look.top='#e2e8f0';look.vest='#111827';look.tie='#b91c1c';look.arm='#111827';look.pants='#0f172a';
    look.hairStyle='slick';look.stance='reach_guard';
  }else if(s===3){
    look.stance='karate';look.top='#f8fafc';look.pants='#f8fafc';look.giCollar=true;look.barefoot=true;
    look.belt=(mType==='heavy'||mType==='weapon')?'#78350f':'#cbd5e1';
  }else if(s===4){
    look.stance='karate';look.top='#f8fafc';look.pants='#f8fafc';look.giCollar=true;look.barefoot=true;
    look.belt='#78350f';look.headband='#e2e8f0';
  }else if(s===5){
    look.stance='karate';look.top='#f8fafc';look.pants='#f8fafc';look.giCollar=true;look.barefoot=true;
    look.belt='#0f172a';look.jaw='square';look.hairStyle='shortNeat';
  }else if(s===6){
    if(mType==='heavy'||mType==='weapon'){
      look.top='#e2e8f0';look.vest='#1e293b';look.tie='#991b1b';look.arm='#e2e8f0';look.pants='#0f172a';
      look.hairStyle='slick';look.hair='#1c1917';
    }else{
      look.top='#cbd5e1';look.pants='#334155';look.vneck=true;look.openGi=true;
      look.hair='#451a03';look.hairStyle='curly';
    }
  }else if(s===7){
    look.top=mType==='heavy'?'#292524':'#1c1917';look.pants='#0f172a';look.vneck=true;
    look.hair='#1c1917';look.hairStyle='bob70';
  }else if(s===8){
    look.top='#0f172a';look.suit=true;look.pants='#090d16';look.sunglasses=true;look.hairStyle='slick';look.stance='reach_guard';
  }else if(s===9){
    const isAlt=(mType==='speed'||mType==='weapon');
    look.top=isAlt?'#475569':'#1e3a8a';look.pants='#0f172a';look.giCollar=true;look.belt='#fbbf24';
    look.stance=mType==='speed'?'jkd':'wushu_flow';look.hairStyle='shortNeat';
  }else if(s===10){
    look.top='#111827';look.mandarin=true;look.btnCol='#94a3b8';look.pants='#090d16';look.belt='#334155';
    look.cap='#0f172a';
  }else{
    look.top='#090d16';look.mandarin=true;look.btnCol='#ef4444';look.pants='#090d16';look.belt='#991b1b';
    look.stance=mType==='speed'?'wushu_flow':'power_han';look.hairStyle='shortNeat';
  }
  if(isElite){
    look.belt='#fbbf24';
    look.shoulderPips='#fbbf24';
    look.jaw='square';
    if(look.cap){look.capBand='#fbbf24';look.neckScarf='#ef4444';}
    else{look.headband='#ef4444';}
    if(look.hairStyle==='flat')look.hairStyle='shortNeat';
  }
  return look;
}
function drawMinion(x,y,w,h,f,act,at,mv,stun,gd,atMax=20,isElite=false,stateObj=null){
  c.save();const sx=stun>0&&!(stateObj&&stateObj.kdState)?Math.sin(frm*1.8)*3:0;
  let fadeA=1;
  if(stateObj&&stateObj.dying>0&&stateObj.kdState==='ground')fadeA=Math.max(0,Math.min(1,stateObj.dying/32));
  c.globalAlpha=fadeA;
  const mType=(stateObj&&stateObj.mType)||'standard';
  const stageIdx=(stateObj&&typeof stateObj.stageIdx==='number')?stateObj.stageIdx:fi;
  const atkStyle=(stateObj&&stateObj.atkStyle)||'punch';
  const weaponKind=(stateObj&&stateObj.weaponKind)||null;
  const ms=MINION_TYPES[mType]||MINION_TYPES.standard;
  const look=getMinionLook(stageIdx,mType,isElite);
  const eliteSc=isElite?1.07:1.0;
  c.translate(x+w/2+sx,y+h);c.scale(f*ms.bSc*eliteSc,ms.hSc*eliteSc);
  if(stateObj&&stateObj.kdState)applyBodyPoseTransform(stateObj);
  const sw=mv?Math.sin(frm*.35)*10:0,wSw=mv?Math.sin(frm*.35):0,by=-70,fl=(mv||at>0)?2.2+Math.sin(frm*0.26)*1.1:0.5;
  const col=look.top,armCol=look.arm||col,pantsCol=look.pants;
  const isRise=!!(stateObj&&stateObj.kdState==='rise'),isKD=!!(stateObj&&stateObj.kdState&&!isRise),isHurt=!isKD&&!isRise&&stateObj&&stateObj.hurtTm>0&&!stateObj.dying,hurtHigh=isHurt&&stateObj.hurtZone==='high',hurtMid=isHurt&&stateObj.hurtZone!=='high';
  const isWindup=!isKD&&!isRise&&at>5&&stun<=0,isStrike=!isKD&&!isRise&&at>0&&at<=5,isWepGuard=(mType==='weapon'&&!isKD&&!isRise&&!isHurt&&!(stateObj&&stateObj.dying>0)&&at<=0&&stun<=0),isAct=isWindup||isStrike||isHurt||isKD||isRise||stun>0||gd>0;
  const isStun=!isKD&&!isRise&&!isHurt&&stun>0;
  const isChargeRush=!!(stateObj&&stateObj.chargeActive&&at>=5&&at<=10&&!isKD&&!isRise&&!isHurt&&!isStun);
  const isStep=!!(stateObj&&(stateObj.stepTm||0)>0&&!isKD&&!isRise&&!isHurt&&!isStun&&!isWindup&&!isStrike);
  const isStepFwd=isStep&&(stateObj.stepDir===f);
  const isGuard=!isKD&&!isRise&&!isHurt&&!isStun&&gd>0;
  const isWepStrike=isStrike&&mType==='weapon';
  const isWalk=!!(mv&&!isAct&&!isStep);
  if(isChargeRush){
    c.strokeStyle='rgba(251,191,36,0.72)';c.lineWidth=2.6;c.lineCap='round';
    c.beginPath();c.moveTo(-42,-58);c.lineTo(-14,-58);c.moveTo(-48,-40);c.lineTo(-16,-40);c.moveTo(-38,-22);c.lineTo(-12,-22);c.stroke();
  }
  const isKickStrike=isStrike&&atkStyle==='kick',isKickWind=isWindup&&atkStyle==='kick',isPunchStrike=isStrike&&!isKickStrike&&!isWepStrike;
  const isHeavy=mType==='heavy';
  const isCalm=!!(stateObj&&stateObj.calm);
  const sp=isCalm?STANCE_PRESETS.civilian:(STANCE_PRESETS[look.stance]||STANCE_PRESETS.power),mot=getStanceMotion(sp,mv,isAct||isStep),rp=isRise?getRisePose(stateObj,by+27,-26):null,wp=isWalk?getWalkLegPose(frm*0.35,by+27+mot.byOff,12):null;
  const stSway=isStun?Math.sin(frm*0.22):0;
  const hipY=isRise?rp.hipY:(isWalk?wp.hipY:(isChargeRush?by+32:(isStep?(isStepFwd?by+34:by+31):(isGuard?by+31:(isStun?by+32:(by+27+mot.byOff))))));
  const bodyX=isRise?rp.bodyX:(isChargeRush?8:(isStep?(isStepFwd?4:-4):(isGuard?-2:(isStun?stSway*2.5:(mot.bx+(isKD?0:(isHurt?(hurtMid?-6:-3):(isWindup?(isHeavy?-7:-4):(isKickStrike?-7:((isPunchStrike||isWepStrike)?(isHeavy?10:(isWepStrike?8:7)):0))))))))));
  const bodyLean=isRise?rp.bodyLean:(isChargeRush?0.36:(isStep?(isStepFwd?0.38:-0.22):(isGuard?0.08:(isStun?0.26+stSway*0.08:(mot.lean+(isKD?(stateObj.kdKind==='dragon'?-0.22:0.08):(isHurt?(hurtMid?0.36:-0.20):(isWindup?(isHeavy?-0.22:-0.09):(isKickStrike?-0.35:(isWepStrike?0.26:(isPunchStrike?(isHeavy?0.24:0.18):0)))))))))));
  const bfX=isRise?rp.bfX:(isKD?-11:((isPunchStrike||isWepStrike)?-19:(isKickStrike?-10:(isAct?-5:sp.bfx)-sw)));
  const bkX=isRise?rp.bkX:(isKD?-7:((isPunchStrike||isWepStrike)?-11:(isKickStrike?-8:(isAct?-3.5:sp.bkx)-sw*0.45)));
  const drawFoot=(fx,fy,w0=11,h0=4.6)=>{if(look.barefoot)drawBareFoot(fx+3,fy+1.8,look.skin,look.shade);else drawKungFuShoe(fx,fy,w0,h0,look.shoe,'#0f172a');};
  const lw=ms.lw,armW=ms.armW;

  if(isRise){
    drawJointedLimb(bodyX-3.5,hipY,rp.bkX,rp.bkY,rp.bfX,rp.bfY,lw,lw*0.73,3.9,pantsCol);
    drawFoot(rp.bfX-4,-5.0,11,4.6);
    drawJointedLimb(bodyX+3.5,hipY,rp.fkX,rp.fkY,rp.ffX,rp.ffY,lw,lw*0.73,3.9,pantsCol);
    drawFoot(rp.ffX-4,-5.0,11,4.6);
  }else if(isWalk){
    drawJointedLimb(bodyX-3.5,hipY,wp.back.kx,wp.back.ky,wp.back.fx,wp.back.fy,lw,lw*0.73,3.9,pantsCol);
    if(look.barefoot)drawWalkBareFoot(wp.back.fx,wp.back.fy,wp.back.pitch,look.skin,look.shade);
    else drawWalkShoe(wp.back.fx,wp.back.fy,wp.back.pitch,11,4.6,look.shoe,'#0f172a');
    drawJointedLimb(bodyX+3.5,hipY,wp.front.kx,wp.front.ky,wp.front.fx,wp.front.fy,lw,lw*0.73,3.9,pantsCol);
    if(look.barefoot)drawWalkBareFoot(wp.front.fx,wp.front.fy,wp.front.pitch,look.skin,look.shade);
    else drawWalkShoe(wp.front.fx,wp.front.fy,wp.front.pitch,11,4.6,look.shoe,'#0f172a');
  }else if(isChargeRush){
    drawJointedLimb(bodyX-3.5,hipY,-14,hipY+14,-24,-3.2,lw,lw*0.73,3.9,pantsCol);
    if(look.barefoot)drawWalkBareFoot(-24,-3.2,0.35,look.skin,look.shade);else drawWalkShoe(-24,-3.2,0.35,11,4.6,look.shoe,'#0f172a');
    drawJointedLimb(bodyX+3.5,hipY,22,hipY+12,24,-3.2,lw,lw*0.73,3.9,pantsCol);
    drawFoot(20,-5.0,11,4.6);
  }else if(isStep){
    if(isStepFwd){
      drawJointedLimb(bodyX-3.5,hipY,-16,hipY+12,-25,-5.5,lw,lw*0.73,3.9,pantsCol);
      if(look.barefoot)drawWalkBareFoot(-25,-5.5,0.22,look.skin,look.shade);else drawWalkShoe(-25,-5.5,0.22,11,4.6,look.shoe,'#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,17,hipY+11,12,-3.2,lw,lw*0.73,3.9,pantsCol);
      drawFoot(8,-5.0,11,4.6);
    }else{
      drawJointedLimb(bodyX-3.5,hipY,-15,hipY+14,-21,-5.0,lw,lw*0.73,3.9,pantsCol);
      if(look.barefoot)drawWalkBareFoot(-21,-5.0,0.15,look.skin,look.shade);else drawWalkShoe(-21,-5.0,0.15,11,4.6,look.shoe,'#0f172a');
      drawJointedLimb(bodyX+3.5,hipY,12,hipY+13,15,-3.2,lw,lw*0.73,3.9,pantsCol);
      drawFoot(11,-5.0,11,4.6);
    }
  }else if(isGuard){
    drawJointedLimb(bodyX-3.5,hipY,-9,hipY+20,-14,-3.2,lw,lw*0.73,3.9,pantsCol);
    drawFoot(-18,-5.0,11,4.6);
    drawJointedLimb(bodyX+3.5,hipY,10,hipY+20,14,-3.2,lw,lw*0.73,3.9,pantsCol);
    drawFoot(10,-5.0,11,4.6);
  }else if(isStun){
    drawJointedLimb(bodyX-3.5,hipY,-7,hipY+19,-10,-3.2,lw,lw*0.73,3.9,pantsCol);
    drawFoot(-14,-5.0,11,4.6);
    drawJointedLimb(bodyX+3.5,hipY,9,hipY+19,10,-3.2,lw,lw*0.73,3.9,pantsCol);
    drawFoot(6,-5.0,11,4.6);
  }else{
    drawJointedLimb(bodyX-3.5,hipY,bkX,hipY+21,bfX,(isPunchStrike||isWepStrike)?-4.5:-3.2,lw,lw*0.73,3.9,pantsCol);
    if(isPunchStrike||isWepStrike){c.save();c.translate(bfX+1,-3.6);c.rotate(0.38);drawFoot(-4,-3.2,11,4.6);c.restore();}
    else drawFoot(bfX-4,-5.0,11,4.6);

    if(isKickStrike){
      drawJointedLimb(bodyX+3.5,hipY,22,hipY-11,45,hipY-24,lw,lw*0.73,4.0,pantsCol);
      c.save();c.translate(45,hipY-24);c.rotate(-0.45);drawFoot(-4,-3.5,11.5,4.8);c.restore();
    }else if(isKickWind){
      drawJointedLimb(bodyX+3.5,hipY,-3,hipY+6,-10,hipY-8,lw,lw*0.73,4.0,pantsCol);
      drawFoot(-14,hipY-13,10.5,4.6);
    }else if(isPunchStrike||isWepStrike){
      drawJointedLimb(bodyX+3.5,hipY,17,hipY+11,20,-3.2,lw,lw*0.73,3.9,pantsCol);
      drawFoot(16,-5.0,11,4.6);
    }else{
      drawJointedLimb(bodyX+3.5,hipY,(isAct?3.5:sp.fkx)+sw*0.45,hipY+21,(isAct?5:sp.ffx)+sw,-3.2,lw,lw*0.73,3.9,pantsCol);
      drawFoot((isAct?1:sp.ffx-4)+sw,-5.0,11,4.6);
    }
  }

  c.save();c.translate(bodyX,hipY);if(bodyLean)c.rotate(bodyLean);
  const uBy=-26,fa=sp.fa,ba=sp.ba;
  const rearArmInFront=(isHurt&&hurtMid)||isGuard||(!isAct&&!isStep&&ba[2]>=0);
  if(!rearArmInFront){
    if(isKD){drawJointedLimb(-7,uBy+4,-14,uBy-4,-20,uBy-11,armW*0.9,4.4,3.3,armCol);drawHand(-20,uBy-11,'open',look.skin,3.2,-2.2);}
    else if(isRise){drawJointedLimb(-7,uBy+4,rp.beX,rp.beY,rp.bhX,rp.bhY,armW*0.9,4.4,3.3,armCol);drawFist(rp.bhX,rp.bhY,3.2,look.skin);}
    else if(isHurt){drawJointedLimb(-7,uBy+4,-14,uBy-2,-17,uBy-11,armW*0.9,4.4,3.3,armCol);drawHand(-17,uBy-11,'open',look.skin,3.2,-1.8);}
    else if(isStun){drawJointedLimb(-7,uBy+4,-15,uBy+15,-13,uBy+26,armW*0.9,4.4,3.3,armCol);drawHand(-13,uBy+26,'open',look.skin,3.2,1.2);}
    else if(isChargeRush){drawJointedLimb(-7,uBy+4,-19,uBy+8,-25,uBy+16,armW*0.9,4.4,3.3,armCol);drawFist(-25,uBy+16,3.4,look.skin);}
    else if(isStep){
      if(isStepFwd){drawJointedLimb(-7,uBy+4,-19,uBy+10,-26,uBy+17,armW*0.9,4.4,3.3,armCol);drawHand(-26,uBy+17,'open',look.skin,3.2,2.1);}
      else{drawJointedLimb(-7,uBy+4,-18,uBy+9,-24,uBy+15,armW*0.9,4.4,3.3,armCol);drawHand(-24,uBy+15,'open',look.skin,3.2,-1.9);}
    }else if(isKickStrike){
      drawJointedLimb(-7,uBy+4,-16,uBy+11,-21,uBy+19,armW*0.9,4.4,3.3,armCol);drawFist(-21,uBy+19,3.3,look.skin);
    }else if(isPunchStrike||isWepStrike){
      drawJointedLimb(-6,uBy+5,-17,uBy+11,-22,uBy+17,armW*0.9,4.4,3.3,armCol);drawFist(-22,uBy+17,3.4,look.skin);
    }else if(!isAct){
      drawJointedLimb(-7,uBy+4,-7+ba[0]-wSw*2.0,uBy+4+ba[1]+wSw*1.2,-7+ba[2]-wSw*2.6,uBy+4+ba[3]-wSw*1.2,armW*0.9,4.4,3.3,armCol);
      drawHand(-7+ba[2]-wSw*2.6,uBy+4+ba[3]-wSw*1.2,ba[4],look.skin,3.2,ba[5]);
    }else{
      drawJointedLimb(-7,uBy+4,-15,uBy+13,-14,uBy+20,armW*0.9,4.4,3.3,armCol);drawFist(-14,uBy+20,3.2,look.skin);
    }
  }
  drawMartialTorso(0,uBy,isElite?ms.shW*1.04:ms.shW,ms.waistW,27,col,{
    skin:look.skin,giCollar:look.giCollar,vneck:look.vneck,openGi:look.openGi,vest:look.vest,tie:look.tie,
    towel:look.towel,suit:look.suit,mandarin:look.mandarin,btnCol:look.btnCol,belly:isHeavy
  });
  if(stateObj&&stateObj.armorFlash>0){
    c.fillStyle='rgba(254,240,138,0.38)';
    c.beginPath();c.roundRect(-ms.shW,uBy,ms.shW*2,27,5);c.fill();
  }
  if(look.belt)drawFrontBelt(0,uBy+20.5,ms.waistW,look.belt,true);
  if(look.neckScarf){
    c.fillStyle=look.neckScarf;c.fillRect(-5,uBy-1,10,3.2);
    drawFlowRibbon(-5,uBy+1,7+fl*1.1,2.4,look.neckScarf,0.5,-1);
  }
  if(look.shoulderPips){
    c.fillStyle=look.shoulderPips;c.fillRect(-ms.shW+1,uBy+1,5,2.8);c.fillRect(ms.shW-6,uBy+1,5,2.8);
  }

  c.save();
  if(hurtHigh){c.translate(-2.5,0);c.rotate(-0.34);}else if(hurtMid){c.translate(1.5,2);c.rotate(0.18);}else if(isStun){c.translate(2.5,2.5);c.rotate(0.28+stSway*0.08);}
  drawNeck(0,uBy-5,5,4.6,look.skin,look.shade);
  drawSideHead(0,uBy-9,5.0,5.8,look.skin,look.shade,look.jaw);
  drawHairProfile(0,uBy-9,5.0,5.8,look.hairStyle,look.hair,{flutter:isElite?fl:0});
  if(look.cap){
    c.fillStyle=look.cap;
    c.beginPath();c.arc(0,uBy-11.2,4.9,Math.PI,0);c.lineTo(7.7,uBy-11.2);c.lineTo(-5.1,uBy-10.6);c.closePath();c.fill();
    c.fillStyle=look.capBand||'#64748b';c.fillRect(-4.8,uBy-12.2,9.5,1.6);
    c.fillStyle='#fbbf24';c.fillRect(1.3,uBy-14.5,2.0,1.8);
  }
  if(look.sunglasses){
    c.fillStyle='#090d16';c.beginPath();c.roundRect(-0.4,uBy-11.8,5.6,3.0,0.9);c.fill();
    c.strokeStyle='rgba(248,250,252,0.5)';c.lineWidth=1;c.beginPath();c.moveTo(0.7,uBy-11.4);c.lineTo(2.1,uBy-9.2);c.stroke();
  }else{
    drawCartoonEye(2.2,uBy-9.7);
  }
  if(look.headband){
    drawFlowRibbon(-4.4,uBy-11.2,7.2+fl*1.1,2.3,look.headband,1,-1);
    c.fillStyle=look.headband;c.fillRect(-4.8,uBy-12.5,9.7,2.5);
    if(isElite){c.fillStyle='#fbbf24';c.fillRect(-4.8,uBy-10.6,9.7,0.9);}
  }
  if(stateObj&&stateObj.armorBroken>0&&stun>0){
    for(let s=0;s<3;s++){
      const ang=frm*0.22+s*(Math.PI*2/3);
      c.fillStyle=s%2===0?'#fbbf24':'#38bdf8';
      c.beginPath();c.arc(Math.cos(ang)*8,uBy-18+Math.sin(ang)*2.5,1.8,0,7);c.fill();
    }
  }
  c.restore();

  if(rearArmInFront){
    if(isHurt&&hurtMid){
      drawJointedLimb(-7,uBy+4,-2,uBy+15,4,uBy+19,armW*0.9,4.4,3.3,armCol);drawFist(4,uBy+19,3.2,look.skin);
    }else if(isGuard){
      drawJointedLimb(-7,uBy+4,-2,uBy+9,8,uBy-3,armW*0.9,4.4,3.3,armCol);drawFist(9,uBy-4,3.4,look.skin);
    }else{
      drawJointedLimb(-7,uBy+4,-7+ba[0]-wSw*2.0,uBy+4+ba[1]+wSw*1.2,-7+ba[2]-wSw*2.6,uBy+4+ba[3]-wSw*1.2,armW*0.9,4.4,3.3,armCol);
      drawHand(-7+ba[2]-wSw*2.6,uBy+4+ba[3]-wSw*1.2,ba[4],look.skin,3.2,ba[5]);
    }
  }

  const hx=isKickStrike?13:(isPunchStrike?(isHeavy?44:38):(isWindup?(isHeavy?-12:-7):(isAct?14:7+fa[2])));
  const hy=isKickStrike?uBy+8:(isWindup?(isHeavy?uBy-2:uBy+1):(isAct?uBy+3:uBy+4+fa[3]));
  if(isKD){
    drawJointedLimb(7,uBy+4,12,uBy+12,17,uBy+18,armW,4.6,3.6,armCol);drawHand(17,uBy+18,'open',look.skin,3.4,0.8);
    drawMinionWeapon(17,uBy+18,weaponKind,false,false,false,false);
  }else if(isRise){
    drawJointedLimb(7,uBy+4,rp.feX,rp.feY,rp.fhX,rp.fhY,armW,4.6,3.6,armCol);
    if(rp.fhType==='open')drawHand(rp.fhX,rp.fhY,'open',look.skin,3.5,rp.fhAng);else drawFist(rp.fhX,rp.fhY,3.6,look.skin);
    drawMinionWeapon(rp.fhX,rp.fhY,weaponKind,false,false,false,false);
  }else if(isHurt){
    if(hurtMid){
      drawJointedLimb(7,uBy+4,4,uBy+16,0,uBy+20,armW,4.6,3.6,armCol);drawFist(0,uBy+20,3.4,look.skin);
      drawMinionWeapon(0,uBy+20,weaponKind,false,false,false,false);
    }else{
      drawJointedLimb(7,uBy+4,12,uBy-3,9,uBy-12,armW,4.6,3.6,armCol);drawHand(9,uBy-12,'open',look.skin,3.4,-0.5);
      drawMinionWeapon(9,uBy-12,weaponKind,false,false,false,false);
    }
  }else if(isStun){
    drawJointedLimb(7,uBy+4,12,uBy+15,10,uBy+26,armW,4.6,3.6,armCol);drawHand(10,uBy+26,'open',look.skin,3.4,1.2);
    drawMinionWeapon(10,uBy+26,weaponKind,false,false,false,false);
  }else if(isChargeRush){
    drawJointedLimb(7,uBy+4,20,uBy+6,31,uBy+2,armW,4.6,3.8,armCol);drawFist(32,uBy+2,4.8,look.skin);
  }else if(isStep){
    if(isStepFwd){
      drawJointedLimb(7,uBy+4,-3,uBy+14,-12,uBy+20,armW,4.6,3.6,armCol);drawHand(-12,uBy+20,'open',look.skin,3.4,2.1);
      drawMinionWeapon(-12,uBy+20,weaponKind,false,false,false,false);
    }else{
      drawJointedLimb(7,uBy+4,15,uBy+6,21,uBy-2,armW,4.6,3.6,armCol);drawFist(21,uBy-2,3.5,look.skin);
      drawMinionWeapon(21,uBy-2,weaponKind,false,false,false,false);
    }
  }else if(isGuard||isWepGuard){
    const isWepWarn2=(isWepGuard&&!!(stateObj&&stateObj.guardHits===2));
    const twX=isWepWarn2?((frm%2===0?1:-1)*1.0):0,twY=isWepWarn2?(frm%4<2?0.6:-0.6):0,backPull=isWepWarn2?-2.5:0;
    drawJointedLimb(7,uBy+4,12+backPull*0.6+twX*0.5,uBy-2+twY*0.5,16+backPull+twX,uBy-7+twY,armW,4.6,3.6,armCol);
    drawFist(16+backPull+twX,uBy-8+twY,3.6,look.skin);
    drawMinionWeapon(16+backPull+twX,uBy-8+twY,weaponKind,false,false,true,isWepWarn2);
    if(isGuard){
      c.strokeStyle='rgba(96,165,250,0.78)';c.lineWidth=4;c.beginPath();c.arc(8,uBy-2,21,-0.85,0.85);c.stroke();
      c.strokeStyle='#e0f2fe';c.lineWidth=1.8;c.stroke();
    }else{
      c.strokeStyle=isWepWarn2?'rgba(250,204,21,0.88)':'rgba(226,232,240,0.62)';
      c.lineWidth=isWepWarn2?2.8:2.0;c.beginPath();c.arc(8+backPull*0.5+twX,uBy-2+twY,19,-0.78,0.78);c.stroke();
    }
  }else if(isWepStrike){
    drawJointedLimb(7,uBy+4,22,uBy+11,35,uBy+16,armW,4.6,3.6,armCol);drawFist(36,uBy+16,3.8,look.skin);
    drawMinionWeapon(35,uBy+16,weaponKind,false,true,false,false);
  }else if(isKickStrike){
    drawJointedLimb(7,uBy+4,11,uBy+11,13,uBy+2,armW,4.6,3.6,armCol);drawFist(13,uBy+1,3.5,look.skin);
  }else if(!isAct){
    const fxA=hx+wSw*2.6,fyA=hy-wSw*1.4;
    drawJointedLimb(7,uBy+4,7+fa[0]+wSw*1.8,uBy+4+fa[1]+Math.abs(wSw)*1.0,fxA,fyA,armW,4.6,3.6,armCol);
    drawHand(fxA,fyA,fa[4],look.skin,3.5,fa[5]);
    drawMinionWeapon(fxA,fyA,weaponKind,false,false);
  }else{
    const fx=hx+(isPunchStrike?2:-1);
    drawJointedLimb(7,uBy+4,(7+hx)*0.5,(uBy+4+hy)*0.5+(isStrike?0:3),hx,hy,armW,4.6,3.6,armCol);
    drawFist(fx,hy,isHeavy?4.6:3.8,look.skin);
    drawMinionWeapon(fx,hy,weaponKind,isWindup,isStrike);
  }
  if(isWindup&&!isChargeRush&&!isKD&&!isRise&&!isHurt&&!isStun){
    const fxTele=hx+(isPunchStrike?2:-1),hyTele=hy;
    const prog=1-(at-5)/Math.max(1,(atMax||20)-5);
    const tKind=isHeavy?'heavy':(weaponKind?'long':'normal');
    const tx=isKickWind?-10:fxTele,ty=isKickWind?hipY-6:hipY+hyTele;
    const isTutWarn=Boolean(stateObj&&(stateObj.tutRhythm||stateObj.tutPress));
    const isBackAmbush=(f===p.f),isStrongWarn=(isElite||mType!=='standard'||isBackAmbush||isTutWarn);
    const warnAt=isTutWarn?18:15;
    const wMode=(at<=warnAt&&at>5)?(isStrongWarn?2:1):0;
    if(!isStrongWarn&&wMode===0){c.restore();c.restore();return;}
    if(isHeavy){
      c.strokeStyle='rgba(254,240,138,0.65)';c.lineWidth=1.8;
      for(let g=0;g<4;g++){
        const ga=g*1.57+frm*0.2;
        c.beginPath();c.moveTo(fxTele+Math.cos(ga)*5,hyTele+Math.sin(ga)*5);c.lineTo(fxTele+Math.cos(ga)*11,hyTele+Math.sin(ga)*11);c.stroke();
      }
    }
    c.restore();drawTelegraph(tx,ty,prog,tKind,wMode);c.restore();return;
  }
  c.restore();
  c.restore();
}

function drawNPC(x,y,f,role,alpha=1){
  c.save();c.globalAlpha=alpha;c.translate(x,y);
  const hSc=role==='linda'?0.94:(role==='child'?0.68:1.03);
  const bSc=role==='linda'?0.92:(role==='child'?0.72:0.96);
  c.scale(f*bSc,hSc);const fl=1.2+Math.sin(frm*0.09)*1.1,br=Math.sin(frm*STANCE_PRESETS.civilian.bFreq)*STANCE_PRESETS.civilian.bY;
  if(role==='linda'){
    const by=-64+br;
    drawJointedLimb(-3,by+26,-3.5,by+44,-4,-3.2,5.6,4.2,3.2,'#fed7aa',0);
    drawJointedLimb(3,by+26,3.5,by+44,4,-3.2,5.6,4.2,3.2,'#fed7aa',0);
    drawKungFuShoe(-7,-5.0,10,4.4,'#f59e0b','#78350f');drawKungFuShoe(0,-5.0,10,4.4,'#f59e0b','#78350f');
    drawJointedLimb(-6,by+4,-8,by+16,-6,by+27,4.6,3.6,2.8,'#fed7aa',0);
    drawHand(-6,by+27,'relaxed','#fed7aa',2.8);
    c.fillStyle='#fef3c7';
    c.beginPath();c.moveTo(-7.2,by+2);c.quadraticCurveTo(0,by-1,7.2,by+2);c.lineTo(14,-6);c.quadraticCurveTo(0,-3,-15-fl*0.4,-6);c.closePath();
    c.fill();
    c.strokeStyle='rgba(120,53,15,0.22)';c.lineWidth=1.2;
    c.beginPath();c.moveTo(-2,by+24);c.lineTo(-4,-7);c.moveTo(3,by+24);c.lineTo(5,-7);c.stroke();
    drawFlowRibbon(-6.5,by+19,7+fl,2.4,'#eab308',0,-1);
    drawNeck(0,by-4.5,4.8,4.4,'#fed7aa','#f1b17e');
    drawSideHead(0,by-9,5.0,5.8,'#fed7aa','#f1b17e','round');
    drawHairProfile(0,by-9,5.0,5.8,'lindaBob','#eab308',{flutter:fl});
    drawCartoonEye(2.2,by-10,true);
    c.strokeStyle='#b91c1c';c.lineWidth=1.2;c.beginPath();c.arc(2.2,by-6.0,2.0,0.1,Math.PI*0.8);c.stroke();
    drawJointedLimb(6,by+4,8,by+16,6,by+27,4.6,3.6,2.8,'#fed7aa',0);
    drawHand(6,by+27,'relaxed','#fed7aa',2.8);
  }else if(role==='child'){
    const by=-50+br;
    drawJointedLimb(-3.5,by+23,-3.5,by+36,-4,-3.2,5.6,4.4,3.4,'#fed7aa',0);
    drawJointedLimb(3.5,by+23,3.5,by+36,4,-3.2,5.6,4.4,3.4,'#fed7aa',0);
    drawKungFuShoe(-8,-5.0,10,4.6,'#f8fafc','#0f172a');drawKungFuShoe(0,-5.0,10,4.6,'#f8fafc','#0f172a');
    drawJointedLimb(-6,by+4,-8,by+13,-6,by+22,4.6,3.6,2.8,'#fed7aa',0);
    drawHand(-6,by+22,'relaxed','#fed7aa',2.8);
    drawMartialTorso(0,by+13,7.8,7.4,13,'#2563eb',{kid:1});
    drawMartialTorso(0,by,9.0,7.0,14,'#f8fafc',{kid:1});
    c.fillStyle='#3b82f6';c.fillRect(-7.2,by+3.5,14.4,2.6);c.fillRect(-7.0,by+8.5,14.0,2.6);
    drawNeck(0,by-4.5,4.6,4.6,'#fed7aa','#f1b17e');
    drawSideHead(0,by-9.5,6.4,7.2,'#fed7aa','#f1b17e','round');
    drawHairProfile(0,by-9.5,6.4,7.2,'childBob','#78350f');
    drawCartoonEye(2.4,by-10.5);
    drawJointedLimb(6,by+4,11,by+9,9,by+1,4.8,3.6,3.0,'#fed7aa',0);
    drawHand(9,by,'fist','#fed7aa',3.2);
  }else{
    const by=-72+br;
    drawJointedLimb(-3.5,by+28,-3.5,by+48,-4,-3.2,7.8,5.8,3.8,'#0f172a');
    drawJointedLimb(3.5,by+28,3.5,by+48,4,-3.2,7.8,5.8,3.8,'#0f172a');
    drawKungFuShoe(-8,-5.0,11,4.8,'#0f172a','#0f172a');drawKungFuShoe(0,-5.0,11,4.8,'#0f172a','#0f172a');
    drawJointedLimb(-7,by+4,-9,by+19,-7,by+33,6.0,4.5,3.4,'#1e293b');
    drawHand(-7,by+34,'relaxed','#fed7aa',3.2);
    drawMartialTorso(0,by,11.2,6.8,35,'#1e293b',{vneck:1,skin:'#334155'});
    drawFlowRibbon(-8,by+32,8+fl*1.2,3.2,'#1e293b',1,-1);
    drawNeck(0,by-5,5,4.8,'#fed7aa','#f1b17e');
    drawSideHead(0,by-9.5,5.0,5.9,'#fed7aa','#f1b17e','sharp');
    drawHairProfile(0,by-9.5,5.0,5.9,'brandonLong','#090d16',{flutter:fl});
    drawCartoonEye(2.5,by-10.5);
    drawJointedLimb(7,by+4,9,by+19,7,by+33,6.0,4.5,3.4,'#1e293b');
    drawHand(7,by+34,'relaxed','#fed7aa',3.2);
  }
  c.restore();
}

function drawBg3TierRoom(ceilCol,wallTop,wallBot,flrTop,flrBot,trimCol,off,floorStyle='wood'){
  const wg=c.createLinearGradient(0,44,0,380);wg.addColorStop(0,wallTop);wg.addColorStop(1,wallBot);
  c.fillStyle=wg;c.fillRect(0,44,800,336);
  c.fillStyle=ceilCol;c.fillRect(0,0,800,44);
  c.fillStyle='rgba(2,6,23,0.34)';c.fillRect(0,38,800,6);
  c.fillStyle=trimCol;c.fillRect(0,42,800,4);
  for(let x=-200;x<980;x+=200){const px=x-off;c.fillStyle='rgba(2,6,23,0.22)';c.fillRect(px+16,0,22,42);}
  c.fillStyle=trimCol;c.fillRect(0,358,800,22);
  c.fillStyle='rgba(255,255,255,0.07)';c.fillRect(0,358,800,2);
  c.fillStyle='rgba(2,6,23,0.28)';c.fillRect(0,375,800,5);
  const fg=c.createLinearGradient(0,380,0,450);fg.addColorStop(0,flrTop);fg.addColorStop(1,flrBot);
  c.fillStyle=fg;c.fillRect(0,380,800,70);
  c.fillStyle='rgba(255,255,255,0.08)';c.fillRect(0,380,800,2);
  if(floorStyle==='wood'){
    c.strokeStyle='rgba(2,6,23,0.26)';c.lineWidth=1.3;
    for(let y=396;y<450;y+=16){c.beginPath();c.moveTo(0,y);c.lineTo(800,y);c.stroke();}
    for(let x=-200;x<980;x+=100){const px=x-(off%100);c.beginPath();c.moveTo(px,380);c.lineTo(px-18,450);c.stroke();}
  }else if(floorStyle==='stone'){
    c.strokeStyle='rgba(2,6,23,0.28)';c.lineWidth=1.4;
    for(let y=402;y<450;y+=22){c.beginPath();c.moveTo(0,y);c.lineTo(800,y);c.stroke();}
    for(let x=-200;x<980;x+=100){const px=x-(off%100);c.beginPath();c.moveTo(px,380);c.lineTo(px-12,402);c.moveTo(px+38,402);c.lineTo(px+26,424);c.moveTo(px-12,424);c.lineTo(px-24,450);c.stroke();}
  }else if(floorStyle==='concrete'){
    c.strokeStyle='rgba(2,6,23,0.22)';c.lineWidth=1.2;
    for(let x=-200;x<980;x+=100){const px=x-(off%100);c.beginPath();c.moveTo(px,380);c.lineTo(px-10,450);c.stroke();}
  }
}
function drawIceBlock(x,y,w,h){
  c.save();
  c.fillStyle='rgba(56,189,248,0.16)';c.beginPath();c.ellipse(x+w*0.5,y+h+1,w*0.64,4,0,0,7);c.fill();
  const g=c.createLinearGradient(x,y,x+w,y+h);
  g.addColorStop(0,'#bae6fd');g.addColorStop(0.55,'#7dd3fc');g.addColorStop(1,'#38bdf8');
  c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='#e0f2fe';c.beginPath();c.moveTo(x,y);c.lineTo(x+7,y-6);c.lineTo(x+w+7,y-6);c.lineTo(x+w,y);c.closePath();c.fill();
  c.fillStyle='#0284c7';c.beginPath();c.moveTo(x+w,y);c.lineTo(x+w+7,y-6);c.lineTo(x+w+7,y+h-6);c.lineTo(x+w,y+h);c.closePath();c.fill();
  c.fillStyle='rgba(255,255,255,0.52)';
  c.beginPath();c.moveTo(x+6,y+4);c.lineTo(x+14,y+4);c.lineTo(x+w*0.42,y+h-4);c.lineTo(x+w*0.28,y+h-4);c.closePath();c.fill();
  c.beginPath();c.moveTo(x+19,y+4);c.lineTo(x+23,y+4);c.lineTo(x+w*0.58,y+h-4);c.lineTo(x+w*0.50,y+h-4);c.closePath();c.fill();
  c.restore();
}
function drawWoodCrate(x,y,w,h){
  c.save();
  const g=c.createLinearGradient(x,y,x,y+h);
  g.addColorStop(0,'#92400e');g.addColorStop(1,'#5c280b');
  c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='rgba(2,6,23,0.28)';
  for(let py=y+Math.floor(h*0.33);py<y+h-4;py+=Math.floor(h*0.33))c.fillRect(x+2,py,w-4,1.6);
  c.strokeStyle='#b45309';c.lineWidth=4.5;
  c.strokeRect(x+2.5,y+2.5,w-5,h-5);
  c.beginPath();c.moveTo(x+4,y+4);c.lineTo(x+w-4,y+h-4);c.moveTo(x+w-4,y+4);c.lineTo(x+4,y+h-4);c.stroke();
  c.fillStyle='#cbd5e1';
  [[x+4,y+4],[x+w-6,y+4],[x+4,y+h-6],[x+w-6,y+h-6]].forEach(([nx,ny])=>c.fillRect(nx,ny,2,2));
  c.restore();
}
function drawFactoryLamp(x,y){
  c.save();
  c.fillStyle='#1e293b';c.fillRect(x-1.5,0,3,y-6);
  c.fillStyle='rgba(254,249,195,0.08)';c.beginPath();c.moveTo(x-16,y+6);c.lineTo(x+16,y+6);c.lineTo(x+68,380);c.lineTo(x-68,380);c.closePath();c.fill();
  c.fillStyle='rgba(254,240,138,0.12)';c.beginPath();c.moveTo(x-12,y+6);c.lineTo(x+12,y+6);c.lineTo(x+42,260);c.lineTo(x-42,260);c.closePath();c.fill();
  c.fillStyle='#334155';c.beginPath();c.moveTo(x-18,y+6);c.quadraticCurveTo(x,y-10,x+18,y+6);c.closePath();c.fill();
  c.fillStyle='#fef08a';c.beginPath();c.arc(x,y+7,5,0,7);c.fill();
  c.restore();
}
function drawChineseLantern(x,y,r=17,phase=0){
  const sway=Math.sin(frm*0.06+phase)*1.6;
  c.save();c.translate(x+sway,y);
  c.fillStyle='rgba(239,68,68,0.14)';c.beginPath();c.arc(0,0,r*2.4,0,7);c.fill();
  c.fillStyle='rgba(251,191,36,0.18)';c.beginPath();c.arc(0,0,r*1.6,0,7);c.fill();
  c.fillStyle='#450a0a';c.fillRect(-1,-r-16,2,14);
  const g=c.createRadialGradient(-r*0.2,-r*0.2,2,0,0,r*1.1);
  g.addColorStop(0,'#fca5a5');g.addColorStop(0.45,'#ef4444');g.addColorStop(1,'#991b1b');
  c.fillStyle=g;c.beginPath();c.ellipse(0,0,r*1.08,r*0.92,0,0,7);c.fill();
  c.strokeStyle='rgba(127,29,29,0.55)';c.lineWidth=1.2;
  c.beginPath();c.ellipse(0,0,r*0.58,r*0.90,0,0,7);c.moveTo(0,-r*0.92);c.lineTo(0,r*0.92);c.stroke();
  c.fillStyle='#0f172a';c.fillRect(-r*0.42,-r*0.98,r*0.84,4);c.fillRect(-r*0.38,r*0.82,r*0.76,4);
  c.fillStyle='#fbbf24';c.fillRect(-r*0.34,-r*0.84,r*0.68,2);c.fillRect(-r*0.32,r*0.76,r*0.64,2);
  c.strokeStyle='#dc2626';c.lineWidth=2.4;c.beginPath();c.moveTo(0,r+3);c.lineTo(sway*1.2,r+17);c.stroke();
  c.restore();
}
function drawShojiDoor(x,y,w,h,lightCol='#e7e5e4'){
  c.save();
  const g=c.createLinearGradient(x,y,x,y+h);
  g.addColorStop(0,lightCol);g.addColorStop(1,'#cbd5e1');
  c.fillStyle=g;c.fillRect(x,y,w,h);
  c.fillStyle='rgba(254,240,138,0.18)';c.fillRect(x+4,y+6,w-8,h*0.42);
  c.fillStyle='#5c2d16';
  for(let gx=x+Math.floor(w/4);gx<x+w-4;gx+=Math.floor(w/4))c.fillRect(gx-1,y,2,h);
  for(let gy=y+Math.floor(h/5);gy<y+h-4;gy+=Math.floor(h/5))c.fillRect(x,gy-1,w,2);
  c.fillRect(x,y,w,5);c.fillRect(x,y+h-26,w,26);c.fillRect(x,y,5,h);c.fillRect(x+w-5,y,5,h);
  c.restore();
}
function drawRedScroll(x,y,w,h){
  c.save();
  c.fillStyle='#b45309';c.fillRect(x-4,y,w+8,5);c.fillRect(x-4,y+h-5,w+8,5);
  const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'#991b1b');g.addColorStop(1,'#7f1d1d');
  c.fillStyle=g;c.fillRect(x,y+5,w,h-10);
  c.strokeStyle='#fbbf24';c.lineWidth=1.5;c.strokeRect(x+3,y+8,w-6,h-16);
  c.strokeStyle='rgba(254,240,138,0.75)';c.lineWidth=2.0;c.lineCap='round';
  for(let sy=y+18;sy<y+h-20;sy+=18){
    c.beginPath();c.moveTo(x+w*0.32,sy);c.lineTo(x+w*0.68,sy+2);c.moveTo(x+w*0.5,sy-3);c.lineTo(x+w*0.45,sy+8);c.stroke();
  }
  c.restore();
}
function drawBambooStalk(x,topY,botY,w){
  c.save();
  const g=c.createLinearGradient(x,topY,x+w,topY);
  g.addColorStop(0,'#14532d');g.addColorStop(0.45,'#22c55e');g.addColorStop(1,'#166534');
  c.fillStyle=g;c.fillRect(x,topY,w,botY-topY);
  c.fillStyle='#86efac';
  for(let ny=topY+36;ny<botY-12;ny+=44){
    c.fillRect(x-1,ny,w+2,2.2);
    c.fillStyle='#15803d';
    c.beginPath();c.ellipse(x+w+7,ny-4,9,2.4,-0.35,0,7);c.fill();
    c.fillStyle='#22c55e';
    c.beginPath();c.ellipse(x-6,ny+4,8,2.2,0.4,0,7);c.fill();
    c.fillStyle='#86efac';
  }
  c.restore();
}
function drawStoneLantern(x,y){
  c.save();
  c.fillStyle='rgba(251,191,36,0.16)';c.beginPath();c.arc(x,y-48,36,0,7);c.fill();
  c.fillStyle='#475569';c.fillRect(x-13,y-8,26,8);c.fillRect(x-5,y-38,10,30);c.fillRect(x-11,y-42,22,5);
  c.fillStyle='#64748b';c.fillRect(x-8,y-58,16,16);
  c.fillStyle='#fef08a';c.fillRect(x-5,y-54,10,9);
  c.fillStyle='#334155';c.beginPath();c.moveTo(x-16,y-58);c.lineTo(x,y-70);c.lineTo(x+16,y-58);c.closePath();c.fill();
  c.beginPath();c.arc(x,y-72,3,0,7);c.fill();
  c.restore();
}
function drawWaveFlag(x,y,poleH,col,trimCol,phase){
  const w1=Math.sin(frm*0.09+phase)*6,w2=Math.cos(frm*0.08+phase)*5;
  c.save();
  c.fillStyle='#78350f';c.fillRect(x-2.5,y,5,poleH);
  c.fillStyle='#fbbf24';c.beginPath();c.moveTo(x-4,y);c.lineTo(x,y-14);c.lineTo(x+4,y);c.closePath();c.fill();
  c.fillStyle=col;
  c.beginPath();c.moveTo(x+2,y+6);
  c.bezierCurveTo(x+32,y-2+w1,x+56,y+16+w2,x+84,y+10+w1);
  c.lineTo(x+76,y+52+w2);
  c.bezierCurveTo(x+50,y+58+w1,x+28,y+40+w2,x+2,y+48);
  c.closePath();c.fill();
  c.strokeStyle=trimCol;c.lineWidth=2.0;c.stroke();
  c.fillStyle=trimCol;c.fillRect(x+16,y+22+w1*0.3,22,4);
  c.restore();
}
function drawTorch(x,y,phase){
  const flk=Math.sin(frm*0.25+phase)*2.5;
  c.save();
  c.fillStyle='rgba(249,115,22,0.14)';c.beginPath();c.arc(x,y-14,34+flk,0,7);c.fill();
  c.fillStyle='rgba(253,224,71,0.18)';c.beginPath();c.arc(x,y-14,18+flk*0.5,0,7);c.fill();
  c.fillStyle='#334155';c.fillRect(x-3,y-2,6,20);c.fillRect(x-6,y-5,12,5);
  c.fillStyle='#ea580c';c.beginPath();c.moveTo(x-6,y-5);c.quadraticCurveTo(x-4,y-24+flk,x,y-28+flk);c.quadraticCurveTo(x+6,y-22-flk,x+6,y-5);c.closePath();c.fill();
  c.fillStyle='#fef08a';c.beginPath();c.moveTo(x-3,y-5);c.quadraticCurveTo(x,y-19+flk,x+3,y-5);c.closePath();c.fill();
  c.restore();
}
function drawNightHorizon(off,moonX){
  c.save();
  c.fillStyle='rgba(254,240,138,0.12)';c.beginPath();c.arc(moonX,82,66,0,7);c.fill();
  c.fillStyle='rgba(254,240,138,0.22)';c.beginPath();c.arc(moonX,82,46,0,7);c.fill();
  c.fillStyle='#fef9c3';c.beginPath();c.arc(moonX,82,30,0,7);c.fill();
  c.fillStyle='rgba(148,163,184,0.12)';
  c.beginPath();c.ellipse(220-((off*0.2)%800),96,110,12,0,0,7);c.ellipse(580-((off*0.25)%800),128,135,14,0,0,7);c.fill();
  c.fillStyle='#0f172a';
  c.beginPath();c.moveTo(0,260);c.lineTo(140,195);c.lineTo(290,240);c.lineTo(460,180);c.lineTo(640,235);c.lineTo(800,190);c.lineTo(800,380);c.lineTo(0,380);c.closePath();c.fill();
  c.fillStyle='#111827';
  for(let x=-200;x<980;x+=320){
    const px=x-(off*0.5);
    c.beginPath();c.moveTo(px+20,255);c.quadraticCurveTo(px+110,228,px+200,255);c.lineTo(px+185,270);c.lineTo(px+35,270);c.closePath();c.fill();
    c.fillRect(px+52,270,116,110);
  }
  c.restore();
}

function drawBg(idx){
  const off=((bgX%200)+200)%200;
  if(idx===0){
    drawBg3TierRoom('#0b172a','#0f223d','#163154','#1e293b','#0f172a','#334155',off,'concrete');
    c.fillStyle='#1e3a5f';c.fillRect(0,72,800,9);c.fillRect(0,88,800,6);
    c.fillStyle='#334155';c.fillRect(0,295,800,14);
    for(let rx=12;rx<800;rx+=28){c.fillStyle='#64748b';c.beginPath();c.arc(rx,302,3.5,0,7);c.fill();}
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#152c4a';c.fillRect(px,44,16,336);
      drawFactoryLamp(px+100,62);
      drawIceBlock(px+38,247,54,48);
      drawIceBlock(px+46,328,58,52);
      drawWoodCrate(px+128,326,52,54);
    }
  }else if(idx===1){
    const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#090d16');sky.addColorStop(1,'#1e1b24');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    c.fillStyle='#141824';c.fillRect(0,220,800,160);
    c.fillStyle='#291d18';c.fillRect(0,380,800,70);
    c.fillStyle='#5c2d16';c.fillRect(0,378,800,6);
    c.strokeStyle='rgba(2,6,23,0.32)';c.lineWidth=1.3;
    for(let y=396;y<450;y+=16){c.beginPath();c.moveTo(0,y);c.lineTo(800,y);c.stroke();}
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#3b1a0c';c.fillRect(px+12,46,20,334);
      c.fillStyle='#5c280e';c.fillRect(px+12,46,6,334);
      c.fillStyle='#451a03';c.fillRect(px+12,86,188,10);
      c.strokeStyle='#78350f';c.lineWidth=2.5;c.beginPath();c.moveTo(px+32,290);c.quadraticCurveTo(px+95,322,px+158,290);c.stroke();
      drawChineseLantern(px+105,112,16,px*0.02);
      drawWoodCrate(px+58,332,48,48);drawWoodCrate(px+110,342,40,38);
    }
  }else if(idx===2){
    const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#07101f');sky.addColorStop(1,'#10231b');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    drawNightHorizon(off,655);
    c.fillStyle='#13221a';c.fillRect(0,380,800,70);
    c.fillStyle='#1e3a2b';c.fillRect(0,378,800,5);
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      drawBambooStalk(px+26,28,380,10);drawBambooStalk(px+62,62,380,8);drawBambooStalk(px+166,46,380,9);
      c.fillStyle='#7f1d1d';c.fillRect(px,246,200,9);c.fillStyle='#450a0a';c.fillRect(px+94,255,12,125);
      drawStoneLantern(px+128,380);
    }
  }else if(idx===3){
    drawBg3TierRoom('#1c1917','#292524','#1f1b18','#2e2620','#1c1713','#44403c',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#3f2e22';c.fillRect(px,44,16,314);
      drawShojiDoor(px+24,86,126,256,'#d6d3d1');
      drawRedScroll(px+156,92,34,118);
    }
  }else if(idx===4){
    drawBg3TierRoom('#131722','#1e2433','#171c28','#27211c','#191512','#3f3f46',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#2b3347';c.fillRect(px,44,16,314);
      drawRedScroll(px+32,88,36,122);
      drawChineseLantern(px+110,76,14,px*0.01);
      c.fillStyle='#5c2d16';c.fillRect(px+96,246,16,134);c.fillRect(px+76,274,56,7);c.fillRect(px+80,308,48,6);
      c.fillStyle='#94a3b8';c.fillRect(px+148,140,4,110);c.fillRect(px+162,140,4,110);
    }
  }else if(idx===5){
    drawBg3TierRoom('#231015','#33161d','#241014','#2e1a18','#1c100f','#78350f',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#451a03';c.fillRect(px,44,18,314);
      drawShojiDoor(px+26,112,148,246,'#fde68a');
    }
    drawRedScroll(245,76,34,118);drawRedScroll(521,76,34,118);
    c.fillStyle='#450a0a';c.fillRect(306,48,188,42);
    c.fillStyle='#fbbf24';c.fillRect(306,48,188,2.5);c.fillRect(306,87.5,188,2.5);
    c.fillStyle='#fde047';c.font='bold 18px sans-serif';c.textAlign='center';c.fillText('東 亞 病 夫',400,75);
  }else if(idx===6){
    drawBg3TierRoom('#2e0f0f','#421515','#2a0f0f','#2c1815','#1a0d0b','#92400e',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#991b1b';c.fillRect(px,44,24,314);c.fillStyle='#fbbf24';c.fillRect(px+6,44,3.5,314);
      drawShojiDoor(px+40,94,106,142,'#fed7aa');
      drawChineseLantern(px+95,74,14,px*0.02);
      c.fillStyle='#7f1d1d';c.fillRect(px+72,324,14,56);c.fillStyle='#dc2626';c.fillRect(px+46,312,68,12);
      c.fillStyle='#f8fafc';c.fillRect(px+46,308,68,5);
    }
  }else if(idx===7){
    const sky=c.createLinearGradient(0,0,0,220);sky.addColorStop(0,'#1e3a5f');sky.addColorStop(1,'#475569');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    c.fillStyle='#334155';c.fillRect(0,175,800,55);
    c.fillStyle='#9a8c79';c.fillRect(0,220,800,160);
    c.fillStyle='#57534e';c.fillRect(0,380,800,70);c.fillStyle='#78716c';c.fillRect(0,378,800,4);
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#7c2d12';c.beginPath();c.moveTo(px+16,220);c.lineTo(px+100,192);c.lineTo(px+184,220);c.closePath();c.fill();
      c.fillStyle='#475569';c.fillRect(px+46,246,38,48);c.fillRect(px+122,246,38,48);
      c.fillStyle='#991b1b';c.beginPath();c.moveTo(px+32,296);c.lineTo(px+124,296);c.lineTo(px+114,316);c.lineTo(px+22,316);c.closePath();c.fill();
      c.fillStyle='#f8fafc';c.fillRect(px+48,296,12,20);c.fillRect(px+78,296,12,20);
    }
  }else if(idx===8){
    const sky=c.createLinearGradient(0,0,0,120);sky.addColorStop(0,'#7c2d12');sky.addColorStop(1,'#b45309');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    c.fillStyle='#78350f';c.fillRect(0,104,800,276);
    c.fillStyle='rgba(2,6,23,0.18)';for(let y=126;y<380;y+=28)c.fillRect(0,y,800,2);
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#451a03';c.beginPath();c.arc(px+100,226,52,Math.PI,0);c.fill();c.fillRect(px+48,226,104,154);
      c.fillStyle='#92400e';c.fillRect(px+10,104,22,276);c.fillRect(px+168,104,22,276);
    }
    const flg=c.createLinearGradient(0,380,0,450);flg.addColorStop(0,'#92400e');flg.addColorStop(1,'#5c280e');
    c.fillStyle=flg;c.fillRect(0,380,800,70);c.fillStyle='#b45309';c.fillRect(0,378,800,4);
    for(let s=0;s<36;s++){c.fillStyle='rgba(253,224,71,0.22)';c.fillRect((s*61-(off*1)%61+800)%800,388+(s*17)%52,3,2);}
    c.fillStyle='#0f172a';c.beginPath();c.arc(70,368,7,0,7);c.fill();c.beginPath();c.arc(74,356,5.2,0,7);c.fill();
  }else if(idx===9){
    const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#0b0d24');sky.addColorStop(1,'#1e1b4b');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    drawNightHorizon(off,640);
    c.fillStyle='#334155';c.fillRect(0,320,800,60);
    c.fillStyle='#1e293b';c.fillRect(0,380,800,70);c.fillStyle='#475569';c.fillRect(0,378,800,4);
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#475569';c.fillRect(px+26,320,16,60);c.fillRect(px+146,320,16,60);
      drawWaveFlag(px+26,56,264,'#991b1b','#fbbf24',px*0.02);
      drawTorch(px+104,296,px*0.03);
    }
  }else if(idx===10){
    drawBg3TierRoom('#070a12','#0b101b','#151e30','#1e293b','#0f172a','#334155',off,'stone');
    c.fillStyle='rgba(2,6,23,0.24)';for(let y=70;y<358;y+=32)c.fillRect(0,y,800,2);
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#334155';for(let b=0;b<5;b++)c.fillRect(px+22+b*24,62,6,296);
      drawTorch(px+166,184,px*0.04);
    }
  }else if(idx===11){
    drawBg3TierRoom('#090d16','#0f172a','#1e1b4b','#172038','#090d16','#334155',off,'stone');
    c.fillStyle='rgba(186,230,253,0.14)';c.fillRect(0,44,800,6);
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#94a3b8';c.fillRect(px+20,56,154,302);
      const mg=c.createLinearGradient(px+26,62,px+168,352);
      mg.addColorStop(0,'#0f172a');mg.addColorStop(0.45,'#1e3a8a');mg.addColorStop(0.55,'#7dd3fc');mg.addColorStop(1,'#090d16');
      c.fillStyle=mg;c.fillRect(px+26,62,142,290);
      c.fillStyle='rgba(255,255,255,0.42)';
      c.beginPath();c.moveTo(px+36,62);c.lineTo(px+64,62);c.lineTo(px+128,352);c.lineTo(px+104,352);c.closePath();c.fill();
      c.fillStyle='rgba(255,255,255,0.22)';
      c.beginPath();c.moveTo(px+74,62);c.lineTo(px+86,62);c.lineTo(px+148,352);c.lineTo(px+138,352);c.closePath();c.fill();
      c.fillStyle='rgba(56,189,248,0.12)';c.fillRect(px+26,382,142,24);
    }
  }else if(idx===12){
    drawBg3TierRoom('#1b0b0b','#291111','#1d0c0c','#2b1414','#170a0a','#7f1d1d',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#991b1b';c.fillRect(px,44,22,314);c.fillStyle='#fbbf24';c.fillRect(px+4,44,3,314);
      drawShojiDoor(px+34,88,132,226,'#fca5a5');
      drawTorch(px+176,192,px*0.02);
    }
  }else if(idx===13){
    drawBg3TierRoom('#1c160c','#292012','#1e170d','#2b2112','#1a1309','#92400e',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#451a03';c.fillRect(px,44,20,314);
      drawShojiDoor(px+30,72,140,236,'#fde68a');
      drawRedScroll(px+82,92,36,120);
      drawStoneLantern(px+160,380);
    }
  }else if(idx===14){
    const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#451a03');sky.addColorStop(1,'#7c2d12');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    c.fillStyle='rgba(254,240,138,0.14)';c.beginPath();c.arc(400,158,145,0,7);c.fill();
    c.fillStyle='rgba(254,240,138,0.22)';c.beginPath();c.arc(400,158,105,0,7);c.fill();
    c.fillStyle='#fef08a';c.beginPath();c.arc(400,158,74,0,7);c.fill();
    drawBg3TierRoom('#29150b','rgba(0,0,0,0)','rgba(0,0,0,0)','#292524','#181512','#78350f',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#5c2d16';c.fillRect(px+12,44,18,314);
      c.fillStyle='rgba(255,255,255,0.10)';c.fillRect(px+36,64,140,264);
      c.fillStyle='#78350f';c.fillRect(px+36,64,140,5);c.fillRect(px+36,323,140,5);c.fillRect(px+36,64,5,264);c.fillRect(px+171,64,5,264);
    }
  }else if(idx===15){
    drawBg3TierRoom('#091928','#0c2438','#13324c','#241914','#150e0b','#451a03',off,'wood');
    for(let x=-200;x<980;x+=200){
      const px=x-off;
      c.fillStyle='#451a03';c.fillRect(px+12,44,18,314);
      drawChineseLantern(px+105,86,15,px*0.02);
      drawWoodCrate(px+36,324,58,56);
      c.fillStyle='#b45309';c.beginPath();c.arc(px+150,356,20,0,7);c.fill();c.fillStyle='#78350f';c.fillRect(px+141,332,18,7);
    }
  }else if(idx===16){
    const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,frm%170<4?'#1e4e6e':'#071b2e');sky.addColorStop(1,'#0f2940');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    drawNightHorizon(off,660);
    c.fillStyle='#131c2e';c.fillRect(0,380,800,70);c.fillStyle='#1e3a5f';c.fillRect(0,378,800,4);
    for(let x=-200;x<980;x+=200){const px=x-off;c.fillStyle='rgba(56,189,248,0.14)';c.beginPath();c.ellipse(px+100,404,44,6,0,0,7);c.fill();}
    c.strokeStyle='rgba(186,230,253,0.38)';c.lineWidth=1.4;
    for(let r=0;r<36;r++){const rx=(r*47+frm*6)%800,ry=(r*31+frm*14)%380;c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-6,ry+18);c.stroke();}
  }else{
    const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#17153b');sky.addColorStop(1,'#231f4e');
    c.fillStyle=sky;c.fillRect(0,0,800,380);
    drawNightHorizon(off,620);
    c.fillStyle='#1b2234';c.fillRect(0,380,800,70);c.fillStyle='#4338ca';c.fillRect(0,378,800,4);
    drawShojiDoor(120,210,120,170,'#c7d2fe');drawShojiDoor(560,210,120,170,'#c7d2fe');
    c.fillStyle='#5c2d16';c.fillRect(390,235,18,145);c.fillRect(365,270,68,8);c.fillRect(370,305,58,6);
    c.fillStyle='rgba(249,168,212,0.82)';for(let f=0;f<24;f++){c.beginPath();c.arc((f*67+frm*1.8)%800,(f*43+frm*1.2)%380,3.2,0,7);c.fill();}
  }
  c.fillStyle='rgba(8,13,26,0.14)';c.fillRect(0,0,800,380);
  c.fillStyle='rgba(8,13,26,0.08)';c.fillRect(0,380,800,70);
}

function drawEscapeTerminalBg(off=0){
  const o=((off%200)+200)%200;
  // 지하 암반 동굴 + 철제 비상 터미널 배경
  const cg=c.createLinearGradient(0,0,0,380);
  cg.addColorStop(0,'#090d14');cg.addColorStop(0.55,'#141b29');cg.addColorStop(1,'#1e293b');
  c.fillStyle=cg;c.fillRect(0,0,800,380);
  // 암반 굴곡 실루엣
  c.fillStyle='#0f1520';
  c.beginPath();c.moveTo(0,0);c.lineTo(800,0);c.lineTo(800,66);
  for(let rx=800;rx>=0;rx-=50)c.lineTo(rx,44+Math.sin((rx+o)*0.04)*12);
  c.closePath();c.fill();
  // 배경 화물 승강기 / 철제 셔터 & H빔 기둥
  for(let x=-200;x<980;x+=200){
    const px=x-o;
    c.fillStyle='#182234';c.fillRect(px+30,78,140,260);
    c.strokeStyle='#334155';c.lineWidth=2;c.strokeRect(px+30,78,140,260);
    c.strokeStyle='rgba(71,85,105,0.45)';c.lineWidth=1.5;
    for(let sy=96;sy<328;sy+=18){c.beginPath();c.moveTo(px+34,sy);c.lineTo(px+166,sy);c.stroke();}
    // H빔 철제 기둥
    c.fillStyle='#273549';c.fillRect(px,46,24,334);
    c.fillStyle='#0f172a';c.fillRect(px+7,46,10,334);
    c.fillStyle='#475569';c.fillRect(px,46,24,6);c.fillRect(px,372,24,8);
    // 깜빡이는 붉은 비상등
    const blink=0.55+0.45*Math.sin(frm*0.18+(x*0.01));
    c.fillStyle=`rgba(239,68,68,${(0.06+blink*0.09).toFixed(3)})`;
    c.beginPath();c.arc(px+100,64,46,0,7);c.fill();
    c.fillStyle='#7f1d1d';c.fillRect(px+92,56,16,8);
    c.fillStyle=blink>0.55?'#ef4444':'#991b1b';c.beginPath();c.arc(px+100,62,4.5,0,7);c.fill();
  }
  // 노란/검정 경고 줄무늬 띠
  c.fillStyle='#111827';c.fillRect(0,356,800,24);
  c.save();c.beginPath();c.rect(0,356,800,12);c.clip();
  c.fillStyle='#eab308';
  for(let sx=-200;sx<840;sx+=28){
    const qx=sx-((o*1)%28);
    c.beginPath();c.moveTo(qx,356);c.lineTo(qx+14,356);c.lineTo(qx+6,368);c.lineTo(qx-8,368);c.closePath();c.fill();
  }
  c.restore();
  // 콘크리트 바닥
  const fg=c.createLinearGradient(0,380,0,450);fg.addColorStop(0,'#1e293b');fg.addColorStop(1,'#090d16');
  c.fillStyle=fg;c.fillRect(0,380,800,70);
  c.fillStyle='#475569';c.fillRect(0,378,800,3);
}

function drawTitleAndDoor(){
  drawTutorialDojoBg();
  drawTutorialMaster(false);
  drawTutorialDoor();
  const openRatio=st==='INTRO_DOOR'?Math.min(1,(65-introDoorTm)/45):0,slide=openRatio*410,df=DIFFS[diffIdx];
  if(diffIdx===0){
    c.fillStyle='#5c2d16';c.fillRect(-slide,0,400,450);c.fillRect(400+slide,0,400,450);
    c.strokeStyle='#3f1d0b';c.lineWidth=3;
    for(let gx=60;gx<380;gx+=60){c.beginPath();c.moveTo(gx-slide,0);c.lineTo(gx-slide,450);c.stroke();c.beginPath();c.moveTo(400+gx+slide,0);c.lineTo(400+gx+slide,450);c.stroke();}
    c.strokeStyle='#78350f';c.lineWidth=8;c.strokeRect(8-slide,8,384,434);c.strokeRect(408+slide,8,384,434);
    c.fillStyle='#d97706';c.beginPath();c.arc(365-slide,225,13,0,7);c.fill();c.beginPath();c.arc(435+slide,225,13,0,7);c.fill();
  }else if(diffIdx===1){
    c.fillStyle='#7f1d1d';c.fillRect(-slide,0,400,450);c.fillRect(400+slide,0,400,450);
    c.strokeStyle='#450a0a';c.lineWidth=10;c.strokeRect(8-slide,8,384,434);c.strokeRect(408+slide,8,384,434);
    c.fillStyle='#fbbf24';
    for(let r=0;r<4;r++)for(let col=0;col<4;col++){c.beginPath();c.arc(65+col*85-slide,70+r*100,7,0,7);c.fill();c.beginPath();c.arc(475+col*85+slide,70+r*100,7,0,7);c.fill();}
    c.strokeStyle='#fbbf24';c.lineWidth=5;c.beginPath();c.arc(362-slide,225,16,0,7);c.stroke();c.beginPath();c.arc(438+slide,225,16,0,7);c.stroke();
  }else{
    c.fillStyle='#111827';c.fillRect(-slide,0,400,450);c.fillRect(400+slide,0,400,450);
    c.strokeStyle='#334155';c.lineWidth=10;c.strokeRect(8-slide,8,384,434);c.strokeRect(408+slide,8,384,434);
    c.save();c.strokeStyle='#f59e0b';c.lineWidth=6;
    c.beginPath();c.arc(400-slide,225,110,Math.PI*0.5,Math.PI*1.5);c.stroke();
    c.beginPath();c.arc(400+slide,225,110,-Math.PI*0.5,Math.PI*0.5);c.stroke();c.restore();
    if(st==='TITLE'){
      const aura=0.35+0.25*Math.sin(frm*0.1),g=c.createLinearGradient(370,0,430,0);
      g.addColorStop(0,'rgba(239,68,68,0)');g.addColorStop(0.5,`rgba(239,68,68,${aura})`);g.addColorStop(1,'rgba(239,68,68,0)');
      c.fillStyle=g;c.fillRect(370,0,60,450);
    }
    c.fillStyle='#ef4444';c.beginPath();c.arc(360-slide,225,15,0,7);c.fill();c.beginPath();c.arc(440+slide,225,15,0,7);c.fill();
  }
  if(st==='TITLE'){
    c.fillStyle='rgba(0,0,0,0.42)';c.fillRect(0,0,800,450);
    drawArcadeText('THE WAY OF THE FIST',400,148,'#fbbf24',44,'center',6);
    c.save();c.textAlign='center';
    c.fillStyle='rgba(15,23,42,0.85)';c.strokeStyle=df.col;c.lineWidth=3;
    c.beginPath();c.roundRect(210,200,380,108,12);c.fill();c.stroke();
    c.fillStyle='#94a3b8';c.font='bold 12px sans-serif';c.fillText(T('title.selectDiff'),400,224);
    c.fillStyle=df.col;c.font='900 28px sans-serif';c.fillText(`◀   ${T(df.nameKey)} (${df.hanja})   ▶`,400,262,360);
    c.fillStyle='#e2e8f0';c.font='bold 13px sans-serif';c.fillText(T(df.descKey),400,292,356);
    if(Math.floor(frm/26)%2===0){c.fillStyle='#fef08a';c.font='bold 18px sans-serif';c.fillText('PRESS  [ Z ]  OR  [ X ]  TO START',400,368);}
    if(isIosSafariNonStandalone()){
      c.fillStyle='rgba(15,23,42,0.78)';c.beginPath();c.roundRect(218,408,364,24,12);c.fill();
      c.fillStyle='#cbd5e1';c.font='bold 11px sans-serif';c.fillText(T('title.iosTip'),400,424,344);
    }
    c.restore();
  }
}

function drawGate(gt,label){
  c.save();
  if(gt==='ship'){
    // 연락선(뱃머리·선실 창문·난간·연돌·승선 트랩)
    const hg=c.createLinearGradient(664,290,795,380);hg.addColorStop(0,'#1e3a8a');hg.addColorStop(1,'#0f172a');
    c.fillStyle=hg;c.beginPath();c.moveTo(662,306);c.lineTo(796,306);c.lineTo(784,380);c.lineTo(682,380);c.closePath();c.fill();
    c.fillStyle='#dc2626';c.fillRect(678,366,108,10);
    c.fillStyle='#f8fafc';c.beginPath();c.roundRect(682,248,96,58,6);c.fill();
    c.fillStyle='#e2e8f0';c.fillRect(674,292,118,5);
    for(let rx=676;rx<=788;rx+=14)c.fillRect(rx,295,2.5,11);
    c.fillStyle='#991b1b';c.fillRect(722,216,24,32);c.fillStyle='#0f172a';c.fillRect(722,216,24,8);
    c.fillStyle='rgba(226,232,240,0.28)';c.beginPath();c.arc(734,205-Math.sin(frm*0.08)*3,9,0,7);c.arc(744,196-Math.sin(frm*0.08)*4,11,0,7);c.fill();
    c.fillStyle='#38bdf8';c.beginPath();c.roundRect(693,262,24,18,3);c.roundRect(725,262,24,18,3);c.arc(763,271,6,0,7);c.fill();
    c.fillStyle='#78350f';c.beginPath();c.moveTo(644,380);c.lineTo(686,308);c.lineTo(698,308);c.lineTo(658,380);c.closePath();c.fill();
    c.fillStyle='#b45309';c.fillRect(656,338,32,4);
  }else if(gt==='plane'){
    // 여객기 선체 + 탑승 트랩 + 창문
    c.fillStyle='#e2e8f0';c.beginPath();c.moveTo(668,286);c.quadraticCurveTo(684,234,748,232);c.lineTo(796,232);c.lineTo(796,336);c.lineTo(676,336);c.closePath();c.fill();
    c.fillStyle='#0284c7';c.fillRect(672,276,124,16);
    c.fillStyle='#0f172a';c.beginPath();c.moveTo(676,258);c.lineTo(706,246);c.lineTo(712,264);c.lineTo(676,264);c.closePath();c.fill();
    c.fillStyle='#38bdf8';for(let wx=722;wx<790;wx+=16){c.beginPath();c.roundRect(wx,254,10,13,3);c.fill();}
    c.fillStyle='#0f172a';c.fillRect(718,286,28,50);
    c.fillStyle='#475569';c.beginPath();c.moveTo(660,380);c.lineTo(712,324);c.lineTo(744,324);c.lineTo(700,380);c.closePath();c.fill();
    c.fillStyle='#1e293b';c.font='bold 10px sans-serif';c.textAlign='center';c.fillText('ROME AIR',754,271);
  }else if(gt==='junk'){
    // 홍콩 정크선 선체 + 붉은 돛 + 선미 등불
    c.fillStyle='#5c280e';c.beginPath();c.moveTo(656,318);c.quadraticCurveTo(725,332,794,312);c.lineTo(780,380);c.lineTo(676,380);c.closePath();c.fill();
    c.fillStyle='#78350f';c.fillRect(722,196,6,126);
    c.fillStyle='#991b1b';c.beginPath();c.moveTo(728,200);c.quadraticCurveTo(784,218,788,266);c.quadraticCurveTo(778,308,728,314);c.closePath();c.fill();
    c.strokeStyle='#450a0a';c.lineWidth=2.2;
    for(let sy=226;sy<=298;sy+=24){c.beginPath();c.moveTo(728,sy);c.quadraticCurveTo(762,sy+5,784,sy-2);c.stroke();}
    drawChineseLantern(676,326,10,1.2);
  }else if(fi===12||fi===13){
    // 사망탑 내부 목재 계단 출구
    c.fillStyle='#1e140c';c.fillRect(686,216,102,164);
    c.fillStyle='rgba(254,240,138,0.18)';c.fillRect(692,222,90,46);
    for(let s=0;s<6;s++){
      const sx=672+s*18,sy=362-s*24;
      c.fillStyle='#78350f';c.fillRect(sx,sy,118-s*18,18);
      c.fillStyle='#b45309';c.fillRect(sx,sy,118-s*18,5);
    }
    c.strokeStyle='#92400e';c.lineWidth=4;c.beginPath();c.moveTo(670,336);c.lineTo(762,216);c.stroke();
  }else if(fi===7||fi===8||fi===9||fi===10){
    // 석조 아치문 (콜로세움·무술대회장·지하감옥)
    c.fillStyle='#334155';c.fillRect(674,212,116,168);
    c.fillStyle='#090d16';c.beginPath();c.arc(732,276,36,Math.PI,0);c.lineTo(768,380);c.lineTo(696,380);c.closePath();c.fill();
    c.strokeStyle='#64748b';c.lineWidth=6;c.beginPath();c.arc(732,276,38,Math.PI,0);c.stroke();
    c.fillStyle='rgba(251,191,36,0.16)';c.beginPath();c.ellipse(732,374,40,8,0,0,7);c.fill();
  }else if(fi===0||fi===1){
    // 공장/부두 철제 슬라이딩 출구문
    c.fillStyle='#334155';c.fillRect(678,214,108,166);
    c.fillStyle='#0c1524';c.fillRect(722,226,52,154);
    c.fillStyle='rgba(56,189,248,0.20)';c.fillRect(722,226,52,154);
    c.fillStyle='#475569';c.fillRect(682,222,42,158);
    c.fillStyle='#eab308';c.fillRect(682,354,42,8);
  }else if(gt==='escape'){
    // 비상 터미널 철제 방폭 슬라이딩 도어
    c.fillStyle='#1e293b';c.fillRect(676,208,112,172);
    c.strokeStyle='#475569';c.lineWidth=3;c.strokeRect(676,208,112,172);
    c.fillStyle='#090d16';c.fillRect(722,222,54,158);
    c.fillStyle='rgba(251,191,36,0.22)';c.fillRect(722,222,54,158);
    c.fillStyle='#334155';c.fillRect(680,218,44,162);
    c.fillStyle='#eab308';c.fillRect(680,348,44,8);
    c.fillStyle='#22c55e';c.beginPath();c.arc(694,232,4.5,0,7);c.fill();
  }else{
    // 반쯤 열린 목재 창살 미닫이문 (도장·식당·에필로그 포털)
    const glowCol=gt==='dream_end'?'rgba(254,240,138,0.68)':(gt==='legend_end'?'rgba(147,197,253,0.52)':'rgba(253,230,138,0.34)');
    c.fillStyle='#3f1d0b';c.fillRect(674,210,118,170);
    const og=c.createLinearGradient(730,220,782,380);og.addColorStop(0,glowCol);og.addColorStop(1,'rgba(15,23,42,0.75)');
    c.fillStyle=og;c.fillRect(728,220,56,160);
    c.fillStyle=glowCol;c.beginPath();c.moveTo(728,380);c.lineTo(784,380);c.lineTo(768,396);c.lineTo(702,396);c.closePath();c.fill();
    drawShojiDoor(680,220,52,160,'#e7e5e4');
    c.fillStyle='#5c2d16';c.fillRect(666,204,134,12);
  }
  c.restore();drawPrompt(732,196,`[ ↑ ] ${label}`,p.x>640?'#4ade80':'#fbbf24');
}

function drawBranchMirrors(){
  const gL=c.createLinearGradient(25,195,105,380);
  gL.addColorStop(0,'#ffffff');gL.addColorStop(0.5,'#fef08a');gL.addColorStop(1,'#e0f2fe');
  c.fillStyle=gL;c.fillRect(25,195,80,185);c.strokeStyle='#fbbf24';c.lineWidth=5;c.strokeRect(25,195,80,185);
  drawPrompt(65,185,T('branch.prompt.dream'),p.x<120?'#4ade80':'#fef08a');
  const gR=c.createLinearGradient(695,195,775,380);
  gR.addColorStop(0,'#0284c7');gR.addColorStop(0.5,'#1e1b4b');gR.addColorStop(1,'#38bdf8');
  c.fillStyle=gR;c.fillRect(695,195,80,185);c.strokeStyle='#38bdf8';c.lineWidth=5;c.strokeRect(695,195,80,185);
  c.strokeStyle='#e0f2fe';c.lineWidth=2;
  c.beginPath();c.moveTo(735,280);c.lineTo(695,220);c.moveTo(735,280);c.lineTo(775,245);c.moveTo(735,280);c.lineTo(705,375);c.moveTo(735,280);c.lineTo(770,350);c.stroke();
  drawPrompt(735,185,T('branch.prompt.legend'),p.x>640?'#4ade80':'#38bdf8');
}

function drawBranchBanner(alpha){
  if(alpha<=0.01)return;
  c.save();c.globalAlpha=alpha;
  c.fillStyle='rgba(2,6,23,0.70)';c.strokeStyle='rgba(226,232,240,0.34)';c.lineWidth=1.5;
  c.beginPath();c.roundRect(285,68,230,36,10);c.fill();c.stroke();
  c.fillStyle='#f8fafc';c.font='bold 15px sans-serif';c.textAlign='center';
  c.fillText(T('branch.banner'),400,91,210);
  c.restore();
}

function drawBossBanner(){
  if(!bossBanner)return;
  const el=bossBanner.maxTm-bossBanner.tm,al=Math.min(1,el<12?el/12:(bossBanner.tm<18?bossBanner.tm/18:1));
  const tagTxt=bossBanner.tagKey?T(bossBanner.tagKey):bossBanner.tag;
  const subTxt=bossBanner.titleKey?T(bossBanner.titleKey):(bossBanner.type?(getBossTitle(bossBanner.type)||bossBanner.sub):bossBanner.sub);
  c.save();c.globalAlpha=al;
  c.fillStyle='rgba(15,23,42,0.88)';
  c.beginPath();c.roundRect(150,118,500,72,10);c.fill();
  c.strokeStyle='#020617';c.lineWidth=5;c.stroke();
  c.strokeStyle=bossBanner.col;c.lineWidth=2.5;c.stroke();
  drawArcadeText(tagTxt,400,138,'#e2e8f0',11,'center',3);
  drawArcadeText(bossBanner.name,400,162,bossBanner.col,19,'center',4.5);
  drawArcadeText(subTxt,400,181,'#fef08a',12,'center',3);
  c.restore();
  if(--bossBanner.tm<=0)bossBanner=null;
}

function drawEpIntro(){
  if(!epIntro||epEndingNext)return;
  const el=epIntro.maxTm-epIntro.tm,al=Math.min(1,el<22?el/22:(epIntro.tm<30?epIntro.tm/30:1));
  const titleTxt=epIntro.titleKey?T(epIntro.titleKey):epIntro.title;
  const subTxt=epIntro.subKey?T(epIntro.subKey):epIntro.sub;
  c.save();c.globalAlpha=al;
  c.fillStyle='rgba(2,6,23,0.72)';c.strokeStyle=epIntro.col;c.lineWidth=1.4;
  c.beginPath();c.roundRect(185,72,430,58,12);c.fill();
  c.globalAlpha=al*0.48;c.stroke();
  c.globalAlpha=al;c.textAlign='center';
  c.fillStyle=epIntro.col;c.font='bold 15px sans-serif';c.fillText(titleTxt,400,96,404);
  c.fillStyle='#e2e8f0';c.font='13px sans-serif';c.fillText(subTxt,400,117,404);
  c.restore();
  if(--epIntro.tm<=0)epIntro=null;
}

const EP_CUTIN_IMGS={};
[['linda','assets/cutin_linda.png'],['young_brandon','assets/cutin_young_brandon.png'],['brandon','assets/cutin_brandon.png']].forEach(([key,src])=>{
  const img=new Image();
  const rec={img,ready:false,failed:false};
  img.onload=()=>{if(img.naturalWidth>0&&img.naturalHeight>0)rec.ready=true;else rec.failed=true;};
  img.onerror=()=>{rec.failed=true;};
  img.src=src;
  EP_CUTIN_IMGS[key]=rec;
});
function drawCoverImg(img,dx,dy,dw,dh){
  try{
    const iw=img.naturalWidth,ih=img.naturalHeight;
    if(!iw||!ih)return false;
    const tr=dw/dh,ir=iw/ih;
    let sx=0,sy=0,sw=iw,sh=ih;
    if(ir>tr){sw=ih*tr;sx=(iw-sw)*0.5;}
    else{sh=iw/tr;sy=(ih-sh)*0.25;}
    c.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);
    return true;
  }catch(e){return false;}
}

function drawEpCutin(){
  if(!epCutin)return;
  if(epCutin.closing){epCutin.alpha-=0.08;if(epCutin.alpha<=0){epCutin=null;return;}}
  else epCutin.alpha=Math.min(1,epCutin.alpha+0.08);
  const al=Math.max(0,Math.min(1,epCutin.alpha)),who=epCutin.who,isDream=(who==='linda'||who==='young_brandon');
  const accent=isDream?'#fde68a':'#60a5fa';
  c.save();c.globalAlpha=al;
  c.fillStyle='rgba(2,6,23,0.68)';c.fillRect(0,0,800,450);

  // 외곽 카툰 컷인 패널
  c.fillStyle='#0f172a';c.beginPath();c.roundRect(135,52,530,346,14);c.fill();
  c.strokeStyle='#020617';c.lineWidth=6;c.stroke();
  c.strokeStyle=accent;c.lineWidth=2.4;c.stroke();

  // 상단 카툰 일러스트 창 (외부 이미지 우선 -> 미존재/실패 시 벡터 폴백)
  c.save();c.beginPath();c.roundRect(151,68,498,196,10);c.clip();
  const imgRec=EP_CUTIN_IMGS[who];
  const drewImg=!!(imgRec&&imgRec.ready&&!imgRec.failed&&drawCoverImg(imgRec.img,151,68,498,196));
  if(!drewImg){
    if(isDream){
      const bg=c.createLinearGradient(151,68,151,264);
      bg.addColorStop(0,'#fef3c7');bg.addColorStop(0.55,'#fed7aa');bg.addColorStop(1,'#fda4af');
      c.fillStyle=bg;c.fillRect(151,68,498,196);
      c.fillStyle='rgba(255,255,255,0.45)';c.beginPath();c.arc(400,148,76,0,7);c.fill();
      c.fillStyle='rgba(254,240,138,0.45)';c.beginPath();c.arc(400,148,50,0,7);c.fill();
      if(who==='linda'){
        c.save();c.translate(400,225);
        c.fillStyle='#eab308';c.strokeStyle='#020617';c.lineWidth=3;
        c.beginPath();c.arc(0,-64,42,Math.PI*0.85,Math.PI*2.15);c.lineTo(38,28);c.lineTo(-38,28);c.closePath();c.fill();c.stroke();
        c.fillStyle='#fef3c7';c.beginPath();c.moveTo(-52,42);c.quadraticCurveTo(-42,-10,0,-10);c.quadraticCurveTo(42,-10,52,42);c.closePath();c.fill();c.stroke();
        c.fillStyle='#f1b17e';c.fillRect(-9,-26,18,22);
        drawCelHead(0,-54,31,'#fed7aa','#f1b17e');
        c.fillStyle='#eab308';c.strokeStyle='#020617';c.lineWidth=2.6;
        c.beginPath();c.arc(-2,-64,32,Math.PI*0.95,Math.PI*2.05);c.fill();c.stroke();
        c.strokeStyle='#020617';c.lineWidth=2.4;c.lineCap='round';
        c.beginPath();c.arc(-10,-54,5,Math.PI*1.1,Math.PI*1.9);c.stroke();
        c.beginPath();c.arc(10,-54,5,Math.PI*1.1,Math.PI*1.9);c.stroke();
        c.strokeStyle='#b91c1c';c.lineWidth=2.2;c.beginPath();c.arc(0,-42,8,0.15,Math.PI-0.15);c.stroke();
        c.restore();
      }else{
        c.save();c.translate(400,235);
        c.fillStyle='#f8fafc';c.strokeStyle='#020617';c.lineWidth=3;
        c.beginPath();c.moveTo(-46,35);c.quadraticCurveTo(-36,-10,0,-10);c.quadraticCurveTo(36,-10,46,35);c.closePath();c.fill();c.stroke();
        c.fillStyle='#3b82f6';c.fillRect(-34,0,68,8);c.fillRect(-38,16,76,8);
        c.strokeRect(-42,-10,84,45);
        c.fillStyle='#f1b17e';c.fillRect(-8,-26,16,18);
        drawCelHead(0,-50,28,'#fed7aa','#f1b17e');
        c.fillStyle='#78350f';c.strokeStyle='#020617';c.lineWidth=2.4;
        c.beginPath();c.arc(0,-58,29,Math.PI*0.95,Math.PI*2.05);c.lineTo(22,-58);c.lineTo(-22,-58);c.closePath();c.fill();c.stroke();
        c.fillStyle='#020617';c.beginPath();c.arc(-9,-49,3.4,0,7);c.arc(9,-49,3.4,0,7);c.fill();
        c.strokeStyle='#020617';c.lineWidth=2.2;c.beginPath();c.arc(0,-39,8,0.15,Math.PI-0.15);c.stroke();
        c.restore();
      }
    }else{
      const bg=c.createLinearGradient(151,68,151,264);
      bg.addColorStop(0,'#020617');bg.addColorStop(0.6,'#0f172a');bg.addColorStop(1,'#1e293b');
      c.fillStyle=bg;c.fillRect(151,68,498,196);
      c.fillStyle='rgba(226,232,240,0.75)';
      for(let i=0;i<24;i++)c.fillRect(165+(i*59)%470,76+(i*37)%115,2,2);
      c.fillStyle='rgba(224,242,254,0.16)';c.beginPath();c.arc(568,118,32,0,7);c.fill();
      c.fillStyle='#e2e8f0';c.beginPath();c.arc(568,118,18,0,7);c.fill();

      c.save();c.translate(400,224);
      c.fillStyle='#090d16';c.strokeStyle='#020617';c.lineWidth=2.8;
      c.beginPath();c.moveTo(-42,-66);c.lineTo(-48,18);c.lineTo(48,18);c.lineTo(42,-66);c.closePath();c.fill();c.stroke();
      c.fillStyle='#1e293b';c.strokeStyle='#020617';c.lineWidth=3.2;
      c.beginPath();c.moveTo(-72,44);c.quadraticCurveTo(-56,-14,0,-14);c.quadraticCurveTo(56,-14,72,44);c.closePath();c.fill();c.stroke();
      c.fillStyle='#0f172a';
      c.beginPath();c.moveTo(-22,-14);c.lineTo(0,40);c.lineTo(22,-14);c.closePath();c.fill();c.stroke();
      c.fillStyle='#334155';
      c.beginPath();c.moveTo(-22,-14);c.lineTo(-34,12);c.lineTo(-8,28);c.closePath();c.fill();c.stroke();
      c.beginPath();c.moveTo(22,-14);c.lineTo(34,12);c.lineTo(8,28);c.closePath();c.fill();c.stroke();
      c.fillStyle='#f1b17e';c.fillRect(-10,-32,20,22);
      drawCelHead(0,-64,33,'#fed7aa','#f1b17e');
      c.fillStyle='#090d16';c.strokeStyle='#020617';c.lineWidth=2.8;
      c.beginPath();c.moveTo(-36,-66);c.quadraticCurveTo(-24,-104,10,-100);c.lineTo(36,-80);c.lineTo(22,-72);c.lineTo(-10,-78);c.lineTo(-32,-48);c.closePath();c.fill();c.stroke();
      c.strokeStyle='rgba(147,197,253,0.45)';c.lineWidth=2;
      c.beginPath();c.moveTo(-22,-92);c.quadraticCurveTo(8,-102,32,-81);c.stroke();
      c.fillStyle='#ffffff';c.fillRect(-16,-67,9,4);c.fillRect(7,-67,9,4);
      c.fillStyle='#020617';c.fillRect(-13,-67,4.5,4);c.fillRect(10,-67,4.5,4);
      c.strokeStyle='#020617';c.lineWidth=2.6;c.beginPath();c.moveTo(-18,-74);c.lineTo(-6,-72);c.moveTo(6,-72);c.lineTo(18,-74);c.stroke();
      c.lineWidth=2.2;c.beginPath();c.moveTo(-8,-46);c.lineTo(8,-46);c.stroke();
      c.restore();
    }
  }
  c.restore();
  c.strokeStyle='#020617';c.lineWidth=3.5;c.beginPath();c.roundRect(151,68,498,196,10);c.stroke();

  // 하단 대사창
  c.fillStyle='#090d16';c.strokeStyle='#020617';c.lineWidth=3.5;
  c.beginPath();c.roundRect(151,274,498,108,10);c.fill();c.stroke();
  c.strokeStyle='rgba(248,250,252,0.22)';c.lineWidth=1.2;c.stroke();

  const tag=who==='linda'?T('ep.npc.linda'):(who==='young_brandon'?T('ep.npc.young_brandon'):T('ep.npc.brandon'));
  c.font='bold 13px sans-serif';const tw=c.measureText(tag).width+24;
  c.fillStyle=accent;c.strokeStyle='#020617';c.lineWidth=2.5;
  c.beginPath();c.roundRect(166,260,tw,26,8);c.fill();c.stroke();
  c.fillStyle='#020617';c.textAlign='center';c.fillText(tag,166+tw/2,277);

  c.fillStyle='#f8fafc';c.textAlign='left';
  if(epCutin.lineKey){
    c.font='bold 15px sans-serif';c.fillText(T(epCutin.lineKey),174,326,460);
  }else if(isDream){
    c.font='bold 22px sans-serif';c.fillText('...',174,328);
  }else{
    c.font='bold 15px sans-serif';c.fillText(T('ep.cutin.brandonLine'),174,326,460);
  }
  c.fillStyle='#94a3b8';c.font='11px sans-serif';c.textAlign='right';
  c.fillText(T('ep.cutin.closeHint'),634,368);
  c.restore();
}

function drawDreamEpilogue(){
  const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#ffffff');sky.addColorStop(1,'#e0f2fe');
  c.fillStyle=sky;c.fillRect(0,0,800,380);c.fillStyle='#f1f5f9';c.fillRect(0,380,800,70);c.fillStyle='#cbd5e1';c.fillRect(0,380,800,3);
  const wave=Math.sin(frm*0.04)*4;
  c.fillStyle='#334155';c.fillRect(60,80,8,300);c.fillRect(350,80,8,300);
  c.fillStyle='#ffffff';c.strokeStyle='#94a3b8';c.lineWidth=2;
  c.beginPath();c.moveTo(68,95);c.lineTo(350,95+wave);c.lineTo(350,275+wave);c.lineTo(68,275);c.closePath();c.fill();c.stroke();
  c.fillStyle='rgba(251,191,36,0.22)';c.beginPath();c.moveTo(575,305);c.lineTo(350,115);c.lineTo(350,260);c.closePath();c.fill();
  c.fillStyle='#1e293b';c.fillRect(580,295,46,28);c.fillRect(598,323,10,57);
  c.beginPath();c.arc(590,285,12,0,7);c.fill();c.beginPath();c.arc(616,285,12,0,7);c.fill();
  const lookDir=p.x<430?-1:1,near=!epEndingNext&&!epCutin&&isNearEpNpc(),px=p.x+p.w/2;
  drawGroundShadow(410,380,18,0,0.85);drawGroundShadow(465,380,14,0,0.85);
  drawNPC(410,380,lookDir,'linda');drawNPC(465,380,lookDir,'child');
  drawNpcTag(410,280,T('ep.npc.linda'),1,near&&px<440);drawNpcTag(465,306,T('ep.npc.young_brandon'),1,near&&px>=440);
  if(!epEndingNext&&!epCutin){p.mv=0;if(k.ArrowLeft){p.x=Math.max(20,p.x-3.5);p.f=-1;p.mv=1}if(k.ArrowRight){p.x=Math.min(740,p.x+3.5);p.f=1;p.mv=1}}else p.mv=0;
  drawGroundShadow(p.x+p.w/2,380,20,0,0.85);
  drawHero(p.x,p.y,p.w,p.h,p.f,null,0,p.mv,0,0);
  drawHeroOverheadMark(p.x+p.w/2,p.y-16,1);
  if(!epEndingNext&&!epCutin&&p.x>510&&p.x<680)drawPrompt(603,255,T('ep.dream.prompt'),'#f59e0b');
  drawEpIntro();
  drawEpCutin();
  if(epEndingNext==='END_DREAM'){
    epFade=Math.min(1,epFade+0.02);c.fillStyle=`rgba(255,255,255,${epFade})`;c.fillRect(0,0,800,450);
    if(epFade>=1){st='END_DREAM';Sound.playBgm('ending_dream');oEnd.classList.remove('hide');onEndingReached('END_DREAM',diffIdx);}
  }
}

function drawHelipadBg(){
  const sky=c.createLinearGradient(0,0,0,340);
  sky.addColorStop(0,'#020617');sky.addColorStop(0.55,'#0f172a');sky.addColorStop(1,'#1e293b');
  c.fillStyle=sky;c.fillRect(0,0,800,340);
  c.fillStyle='#e2e8f0';
  for(let i=0;i<50;i++){
    c.globalAlpha=0.35+0.65*Math.abs(Math.sin(frm*0.03+i));
    c.fillRect((i*139)%800,(i*71)%220,2,2);
  }
  c.globalAlpha=1;
  // 달 & 밤바다 수평선
  c.fillStyle='rgba(254,240,138,0.12)';c.beginPath();c.arc(140,86,44,0,7);c.fill();
  c.fillStyle='#fef3c7';c.beginPath();c.arc(140,86,22,0,7);c.fill();
  const sea=c.createLinearGradient(0,260,0,340);
  sea.addColorStop(0,'#0c1e38');sea.addColorStop(1,'#091326');
  c.fillStyle=sea;c.fillRect(0,260,800,80);
  c.fillStyle='rgba(254,240,138,0.18)';
  for(let w=0;w<6;w++)c.fillRect(115+w*6+Math.sin(frm*0.05+w)*6,274+w*10,44-w*5,2);
  // 옥상 안전 난간
  c.fillStyle='#334155';c.fillRect(0,308,800,4);c.fillRect(0,324,800,3);
  for(let rx=20;rx<800;rx+=44)c.fillRect(rx,308,4,32);
  // 콘크리트 옥상 바닥
  const flr=c.createLinearGradient(0,340,0,450);flr.addColorStop(0,'#334155');flr.addColorStop(1,'#1e293b');
  c.fillStyle=flr;c.fillRect(0,340,800,110);
  c.fillStyle='#475569';c.fillRect(0,338,800,4);
  // 노란 착륙장 원과 대형 H 마크
  c.save();
  c.strokeStyle='#eab308';c.lineWidth=4;
  c.beginPath();c.ellipse(620,384,96,22,0,0,7);c.stroke();
  c.fillStyle='rgba(234,179,8,0.88)';
  c.fillRect(592,374,10,20);c.fillRect(638,374,10,20);c.fillRect(602,381,36,6);
  c.restore();
  // 점멸 유도등
  const blink=Math.floor(frm/18)%2===0;
  [515,565,675,725].forEach((lx,idx)=>{
    const on=(idx%2===0)?blink:!blink;
    c.fillStyle=on?'rgba(251,191,36,0.28)':'rgba(251,191,36,0.08)';
    c.beginPath();c.arc(lx,384,9,0,7);c.fill();
    c.fillStyle=on?'#fde047':'#92400e';
    c.beginPath();c.arc(lx,384,3.5,0,7);c.fill();
  });
}

function drawEscapeHeli(x,y,rotorAng=frm*0.4){
  c.save();
  c.translate(x,y);
  // 착륙 스키드
  c.strokeStyle='#0f172a';c.lineWidth=5;c.lineCap='round';
  c.beginPath();c.moveTo(-26,56);c.lineTo(-18,40);c.moveTo(22,56);c.lineTo(14,40);c.moveTo(-36,56);c.lineTo(36,56);c.lineTo(44,50);c.stroke();
  c.strokeStyle='#94a3b8';c.lineWidth=2.5;c.stroke();
  // 꼬리 붐 & 꼬리 로터
  c.fillStyle='#1e293b';c.strokeStyle='#020617';c.lineWidth=2.2;
  c.beginPath();c.moveTo(-28,4);c.lineTo(-94,-4);c.lineTo(-98,-26);c.lineTo(-86,-26);c.lineTo(-78,-8);c.lineTo(-28,18);c.closePath();c.fill();c.stroke();
  c.fillStyle='#eab308';c.fillRect(-84,-4,48,4);
  c.save();c.translate(-92,-16);c.rotate(rotorAng*1.4);
  c.strokeStyle='#e2e8f0';c.lineWidth=2.4;
  c.beginPath();c.moveTo(-13,0);c.lineTo(13,0);c.moveTo(0,-13);c.lineTo(0,13);c.stroke();
  c.restore();
  // 동체
  c.fillStyle='#1e3a5f';c.strokeStyle='#020617';c.lineWidth=2.6;
  c.beginPath();c.moveTo(-36,24);c.quadraticCurveTo(-40,-16,6,-18);c.quadraticCurveTo(54,-18,66,14);c.quadraticCurveTo(66,38,32,40);c.lineTo(-24,40);c.closePath();c.fill();c.stroke();
  c.fillStyle='#f59e0b';c.fillRect(-26,18,76,7);
  // 조종석 유리 & 선실 창
  c.fillStyle='#38bdf8';c.strokeStyle='#0f172a';c.lineWidth=1.8;
  c.beginPath();c.moveTo(18,-10);c.quadraticCurveTo(48,-8,56,12);c.lineTo(18,14);c.closePath();c.fill();c.stroke();
  c.fillStyle='#bae6fd';c.fillRect(-10,-4,20,14);c.strokeRect(-10,-4,20,14);
  // 상단 메인 로터 마스트 & 회전 블레이드
  c.fillStyle='#475569';c.fillRect(-5,-28,10,12);
  const span=86*Math.abs(Math.cos(rotorAng))+18;
  c.fillStyle='rgba(226,232,240,0.22)';
  c.beginPath();c.ellipse(0,-28,88,7,0,0,7);c.fill();
  c.strokeStyle='#e2e8f0';c.lineWidth=3.2;
  c.beginPath();c.moveTo(-span,-28);c.lineTo(span,-28);c.stroke();
  c.fillStyle='#fbbf24';c.beginPath();c.arc(0,-28,4.5,0,7);c.fill();
  c.restore();
}

function drawNoviceHelipad(){
  drawHelipadBg();
  const takeoff=heliTakeoffTm>0;
  let hx=620,hy=326,rotorSpd=frm*0.26;
  if(takeoff){
    heliTakeoffTm++;
    const t=Math.min(1,heliTakeoffTm/75);
    hx=620+t*145;
    hy=326-t*t*195;
    rotorSpd=frm*(0.28+t*0.42);
  }
  drawEscapeHeli(hx,hy,rotorSpd);
  if(!takeoff){
    const lookDir=p.x<455?-1:1,near=!epEndingNext&&!epCutin&&isNearEpNpc();
    drawGroundShadow(470,380,18,0,0.85);
    drawNPC(470,380,lookDir,'linda');
    drawNpcTag(470,280,T('ep.npc.linda'),1,near);
    if(!epEndingNext&&!epCutin){p.mv=0;if(k.ArrowLeft){p.x=Math.max(20,p.x-3.5);p.f=-1;p.mv=1}if(k.ArrowRight){p.x=Math.min(740,p.x+3.5);p.f=1;p.mv=1}}else p.mv=0;
    drawGroundShadow(p.x+p.w/2,380,20,0,0.85);
    drawHero(p.x,p.y,p.w,p.h,p.f,null,0,p.mv,0,0);
    drawHeroOverheadMark(p.x+p.w/2,p.y-16,1);
    if(!epEndingNext&&!epCutin&&p.x>520)drawPrompt(620,255,T('ep.novice.prompt'),'#4ade80');
  }
  drawEpIntro();
  drawEpCutin();
  if(epEndingNext==='END_NOVICE'&&heliTakeoffTm>25){
    epFade=Math.min(1,epFade+0.02);c.fillStyle=`rgba(2,6,23,${epFade})`;c.fillRect(0,0,800,450);
    if(epFade>=1){st='END_NOVICE';Sound.playBgm('ending_dream');oEnd.classList.remove('hide');onEndingReached('END_NOVICE',diffIdx);}
  }
}

function drawEscapeEnding(){
  const sky=c.createLinearGradient(0,0,0,340);
  sky.addColorStop(0,'#020617');sky.addColorStop(0.65,'#0f172a');sky.addColorStop(1,'#1e3a5f');
  c.fillStyle=sky;c.fillRect(0,0,800,340);
  c.fillStyle='#e2e8f0';
  for(let i=0;i<52;i++){
    c.globalAlpha=0.35+0.65*Math.abs(Math.sin(frm*0.03+i));
    c.fillRect((i*137)%800,(i*73)%225,2,2);
  }
  c.globalAlpha=1;
  c.fillStyle='rgba(254,240,138,0.14)';c.beginPath();c.arc(650,90,46,0,7);c.fill();
  c.fillStyle='#fef3c7';c.beginPath();c.arc(650,90,24,0,7);c.fill();
  // 흐르는 구름
  c.fillStyle='rgba(148,163,184,0.14)';
  for(let ci=0;ci<5;ci++){
    const cx=((860-((frm*0.9+ci*190)%960)));
    const cy=95+(ci%3)*36;
    c.beginPath();c.ellipse(cx,cy,56,14,0,0,7);c.fill();
  }
  // 밤바다 & 스크롤 파도
  const sea=c.createLinearGradient(0,295,0,450);
  sea.addColorStop(0,'#0c1e38');sea.addColorStop(1,'#020617');
  c.fillStyle=sea;c.fillRect(0,295,800,155);
  c.fillStyle='rgba(56,189,248,0.18)';
  for(let w=0;w<10;w++){
    const wx=((840-((frm*1.8+w*96)%880)));
    c.fillRect(wx,312+(w%3)*12,46,2.5);
  }
  // 좌하단 멀어지는 비밀의 섬 실루엣
  c.fillStyle='#090d16';
  c.beginPath();c.moveTo(0,315);c.lineTo(34,274);c.lineTo(74,288);c.lineTo(116,268);c.lineTo(164,315);c.closePath();c.fill();
  // 중앙 상단 루프 비행 헬기
  const bobY=Math.sin(frm*0.07)*6;
  drawEscapeHeli(400,175+bobY,frm*0.58);
  // 하단 타이틀 & 부제
  c.fillStyle='#fde68a';c.font='900 44px serif';c.textAlign='center';
  c.fillText('HAPPY END?',400,348);
  c.fillStyle='#cbd5e1';c.font='13.5px sans-serif';
  c.fillText(T('end.novice.sub'),400,382,740);
}

function drawLegendEpilogue(){
  epTimer++;
  const sky=c.createLinearGradient(0,0,0,380);sky.addColorStop(0,'#020617');sky.addColorStop(0.6,'#0f172a');sky.addColorStop(1,'#1e293b');
  c.fillStyle=sky;c.fillRect(0,0,800,380);
  c.fillStyle='#e2e8f0';
  for(let i=0;i<55;i++){c.globalAlpha=0.4+0.6*Math.abs(Math.sin(frm*0.03+i));c.fillRect((i*137)%800,(i*73)%260,2,2);}
  c.globalAlpha=1;c.fillStyle='#090d16';c.fillRect(0,380,800,70);c.fillStyle='rgba(148,163,184,0.12)';c.fillRect(0,350,800,35);
  c.fillStyle='#1e293b';c.fillRect(605,362,80,18);
  c.fillStyle='#0f172a';c.strokeStyle='#475569';c.lineWidth=2;
  c.beginPath();c.roundRect(618,285,54,78,6);c.fill();c.stroke();
  c.fillStyle='#94a3b8';c.font='bold 10px sans-serif';c.textAlign='center';c.fillText('BRUCE',645,318);c.fillText('LEE',645,334);
  const fadeAlpha=epEndingNext==='END_LEGEND'?Math.max(0,1-epFade):1;
  if(!epEndingNext&&!epCutin){p.mv=0;if(k.ArrowLeft){p.x=Math.max(20,p.x-3.5);p.f=-1;p.mv=1}if(k.ArrowRight){p.x=Math.min(740,p.x+3.5);p.f=1;p.mv=1}}else p.mv=0;
  const near=!epEndingNext&&!epCutin&&isNearEpNpc();
  drawGroundShadow(515,380,19,0,fadeAlpha*0.85);
  drawNPC(515,380,p.x<515?-1:1,'brandon',fadeAlpha);
  drawNpcTag(515,260,T('ep.npc.brandon'),fadeAlpha,near);
  drawGroundShadow(p.x+p.w/2,380,20,0,fadeAlpha*0.85);
  drawHero(p.x,p.y,p.w,p.h,p.f,null,0,p.mv,0,0,fadeAlpha);
  drawHeroOverheadMark(p.x+p.w/2,p.y-16,fadeAlpha);
  if(!epEndingNext){
    if(!epCutin){
      if(p.x>530&&p.x<710){
        drawBubble(515,238,T('ep.brandon.enjoy'),'#1e293b','#f8fafc');
        drawPrompt(645,270,T('ep.legend.prompt'),'#38bdf8');
      }else if(epTimer<220){drawBubble(515,238,T('ep.brandon.wait'),'#1e293b','#f8fafc');}
    }
    drawEpIntro();
    drawEpCutin();
  }else{
    epFade=Math.min(1,epFade+0.015);c.fillStyle=`rgba(2,6,23,${epFade})`;c.fillRect(0,0,800,450);
    if(epFade>=1){st='END_LEGEND';Sound.playBgm('ending_legend');oEnd.classList.remove('hide');onEndingReached('END_LEGEND',diffIdx);}
  }
}

const CUTSCENE_DEFS={
  act1_intro:{steps:[{dur:72,speechKey:'cs.act1.guard'},{dur:58,speechKey:'cs.act1.hero'},{dur:90}]},
  act2_voyage:{steps:[{dur:115},{dur:95}]},
  act3_flight:{steps:[{dur:105},{dur:100}]},
  act4_island:{steps:[{dur:65},{dur:150,speechKey:'cs.act4.mono'}]},
  act4_branch:{steps:[{dur:95},{dur:120,speechKey:'cs.branch.mono'}]},
  act4_novice_kidnap:{steps:[{dur:65},{dur:95,speechKey:'cs.kidnap.linda'},{dur:75,speechKey:'cs.kidnap.hero'}]}
};
function playCutscene(id,onComplete){
  const def=CUTSCENE_DEFS[id];
  if(!def){if(typeof onComplete==='function')onComplete();return;}
  for(let w in k)k[w]=0;
  dustList=[];sparkList=[];fxList=[];dashGhosts=[];ultGhosts=[];enemyStepGhosts=[];
  bossBanner=null;epIntro=null;epCutin=null;actBanner=0;parryRing=null;
  hitStop=0;parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;bossKoSlowTm=0;bossKoSlowTick=0;
  resetCamSlow();
  cutscene={
    id,stepIdx:0,stepTm:0,totalTm:0,
    steps:def.steps,letterbox:0,shards:[],
    onComplete:typeof onComplete==='function'?onComplete:null,
    skipped:false,done:false
  };
  st='CUTSCENE';
  document.getElementById('dt').innerText=T('cs.dt');
  syncDojoOverlays();
}
function finishCutscene(wasSkipped=false){
  if(!cutscene||cutscene.done)return;
  cutscene.done=true;
  cutscene.skipped=!!wasSkipped;
  const cb=cutscene.onComplete;
  cutscene=null;
  for(let w in k)k[w]=0;
  flashTm=0;shk=0;dustList=[];sparkList=[];transFade=null;
  if(cb)cb();
  syncDojoOverlays();
}
function skipCutscene(force=false){
  if(st!=='CUTSCENE'||!cutscene||cutscene.done)return;
  if(!force&&cutscene.totalTm<12)return;
  finishCutscene(true);
}
function updateCutscene(){
  if(!cutscene||cutscene.done)return;
  const cur=cutscene.steps[cutscene.stepIdx];
  if(!cur){finishCutscene(false);return;}
  cutscene.totalTm++;
  cutscene.stepTm++;
  const isLastStep=(cutscene.stepIdx===cutscene.steps.length-1);
  if(isLastStep&&cur.dur-cutscene.stepTm<=10)cutscene.letterbox=Math.max(0,cutscene.letterbox-4.2);
  else cutscene.letterbox=Math.min(42,cutscene.letterbox+4.2);

  if(cutscene.id==='act1_intro'){
    if(cutscene.stepIdx===1&&cutscene.stepTm===22){
      Sound.sfxKick();Sound.sfxBreak();shk=14;flashTm=12;
      spawnHitSpark(616,304,'ult','#fde047');
      const cols=['#5c2d16','#78350f','#92400e','#b45309','#451a03'];
      for(let i=0;i<16;i++){
        cutscene.shards.push({
          x:638+Math.random()*36,y:210+Math.random()*130,
          vx:4.5+Math.random()*8.5,vy:-6.5+Math.random()*8.0,
          w:10+Math.random()*13,h:4+Math.random()*4,
          rot:Math.random()*6.28,vrot:(Math.random()-0.5)*0.45,
          col:cols[i%cols.length],tm:48
        });
      }
    }
  }else if(cutscene.id==='act4_branch'){
    if(cutscene.stepIdx===0&&cutscene.stepTm===8){Sound.sfxDoorOpen();shk=9;flashTm=7;}
    if(cutscene.stepIdx===0&&cutscene.stepTm===48){shk=8;flashTm=10;spawnDust(65,380,1,5);spawnDust(735,380,-1,5);}
  }else if(cutscene.id==='act4_novice_kidnap'){
    if(cutscene.stepIdx===0&&cutscene.stepTm===20)Sound.sfxDash();
    if(cutscene.stepIdx===1&&cutscene.stepTm===6)Sound.sfxWarn();
    if(cutscene.stepIdx===2&&cutscene.stepTm===1){Sound.sfxWarn();shk=6;}
    if(cutscene.stepIdx===2&&cutscene.stepTm>=18&&cutscene.stepTm%5===0){
      const hx=200+Math.min(1,(cutscene.stepTm-18)/54)*620;
      spawnDust(hx,380,-1,3);
    }
  }

  for(let i=cutscene.shards.length-1;i>=0;i--){
    const s=cutscene.shards[i];
    s.x+=s.vx;s.y+=s.vy;s.vy+=0.34;s.rot+=s.vrot;
    if(--s.tm<=0)cutscene.shards.splice(i,1);
  }
  for(let i=dustList.length-1;i>=0;i--){
    const d=dustList[i];d.x+=d.vx;d.y+=d.vy;d.r+=0.15;
    if(--d.tm<=0)dustList.splice(i,1);
  }
  for(let i=sparkList.length-1;i>=0;i--)if(--sparkList[i].tm<=0)sparkList.splice(i,1);

  if(cutscene.stepTm>=cur.dur){
    cutscene.stepIdx++;
    cutscene.stepTm=0;
    if(cutscene.stepIdx>=cutscene.steps.length)finishCutscene(false);
  }
}
function drawDustEffects(){
  dustList.forEach(d=>{
    c.save();c.globalAlpha=Math.max(0,d.tm/16)*0.55;c.fillStyle='#cbd5e1';
    c.beginPath();c.arc(d.x,d.y,d.r,0,7);c.fill();c.restore();
  });
}
function drawSparkEffects(){
  sparkList.forEach(sp=>{
    const prog=1-sp.tm/sp.maxTm,al=Math.max(0,1-prog);
    const isCtr=(sp.size==='counter');
    const baseR=sp.size==='ult'?44:(isCtr?46:(sp.size==='parry'?36:(sp.size==='heavy'?32:17)));
    const cnt=(sp.size==='ult'||isCtr)?12:(sp.size==='small'?7:10);
    const rOut=baseR*(0.65+prog*0.75),rIn=baseR*(isCtr?0.18:0.24)*(1-prog*0.35);
    c.save();c.globalAlpha=al;
    if(isCtr){
      c.strokeStyle='#fbbf24';c.lineWidth=3.2;c.beginPath();c.arc(sp.x,sp.y,12+prog*46,0,7);c.stroke();
      c.strokeStyle='#ffffff';c.lineWidth=1.8;c.beginPath();c.arc(sp.x,sp.y,6+prog*32,0,7);c.stroke();
    }
    c.fillStyle=sp.col;c.beginPath();
    for(let j=0;j<cnt*2;j++){
      const a=sp.seed+j*Math.PI/cnt,rad=j%2===0?rOut:rIn;
      const sx0=sp.x+Math.cos(a)*rad,sy0=sp.y+Math.sin(a)*rad;
      if(j===0)c.moveTo(sx0,sy0);else c.lineTo(sx0,sy0);
    }
    c.closePath();c.fill();
    c.fillStyle='#ffffff';c.beginPath();c.arc(sp.x,sp.y,baseR*(isCtr?0.34:0.26)*(1-prog*0.5),0,7);c.fill();
    c.strokeStyle=sp.size==='parry'?'#e0f2fe':(isCtr?'#ffffff':'#fef08a');c.lineWidth=sp.size==='small'?1.8:(isCtr?3.0:2.6);c.lineCap='round';
    for(let s=0;s<cnt;s++){
      const a=sp.seed+s*(Math.PI*2/cnt)+0.18;
      const d0=rOut*(isCtr?0.38:0.55),d1=rOut*(isCtr?(1.35+prog*0.55):(1.12+prog*0.45));
      c.beginPath();c.moveTo(sp.x+Math.cos(a)*d0,sp.y+Math.sin(a)*d0);c.lineTo(sp.x+Math.cos(a)*d1,sp.y+Math.sin(a)*d1);c.stroke();
    }
    c.restore();
  });
}
function drawCutscene(){
  if(!cutscene)return;
  const id=cutscene.id,si=cutscene.stepIdx,tm0=cutscene.stepTm;
  const cur=cutscene.steps[si]||{dur:60};
  const pr=Math.max(0,Math.min(1,tm0/Math.max(1,cur.dur)));
  const easeOut=t=>1-Math.pow(1-t,3);

  if(id==='act1_intro'){
    // 컷씬 전용 제빙 공장 외부 야경 (좌~중앙 야외 + 우측 공장 외벽 & 매립 나무문)
    const sky=c.createLinearGradient(0,0,0,380);
    sky.addColorStop(0,'#040914');sky.addColorStop(0.65,'#0b162a');sky.addColorStop(1,'#14223b');
    c.fillStyle=sky;c.fillRect(0,0,586,380);
    for(let i=0;i<24;i++){c.fillStyle='rgba(226,232,240,0.62)';c.fillRect((i*67)%560,48+(i*31)%145,2,2);}
    // 원경 공장 지붕 & 굴뚝 실루엣
    c.fillStyle='#0a1222';
    c.fillRect(36,246,195,134);c.fillRect(228,268,140,112);c.fillRect(374,238,165,142);
    c.beginPath();c.moveTo(36,246);c.lineTo(100,214);c.lineTo(165,246);c.lineTo(230,214);c.lineTo(231,246);c.closePath();c.fill();
    c.fillRect(88,162,20,58);c.fillRect(420,148,24,92);
    c.fillStyle='rgba(148,163,184,0.16)';
    c.beginPath();c.arc(102,150,12,0,7);c.arc(438,132,14,0,7);c.fill();
    // 야외 콘크리트 지면
    c.fillStyle='#1e293b';c.fillRect(0,380,800,70);
    c.fillStyle='#334155';c.fillRect(0,378,800,5);
    c.strokeStyle='rgba(15,23,42,0.5)';c.lineWidth=1.5;
    for(let gx=40;gx<800;gx+=95){c.beginPath();c.moveTo(gx,383);c.lineTo(gx-18,450);c.stroke();}
    // 우측 공장 외벽 (x=585~800) & 간판/외부 벽등
    c.fillStyle='#1e293b';c.fillRect(585,44,215,336);
    c.fillStyle='#283548';c.fillRect(592,48,208,328);
    c.strokeStyle='#0f172a';c.lineWidth=1.5;
    for(let wy=96;wy<380;wy+=46){c.beginPath();c.moveTo(585,wy);c.lineTo(800,wy);c.stroke();}
    c.fillStyle='#0f172a';c.fillRect(580,44,14,336);c.fillRect(764,44,16,336);
    // 공장 상단 간판 & 외부 벽등 1개 + 원뿔 빛
    c.fillStyle='#0b1324';c.strokeStyle='#38bdf8';c.lineWidth=1.5;
    c.fillRect(612,92,130,28);c.strokeRect(612,92,130,28);
    c.fillStyle='#bae6fd';c.font='bold 11px sans-serif';c.textAlign='center';
    c.fillText('ICE FACTORY',677,110);
    c.fillStyle='#334155';c.fillRect(671,126,12,6);
    c.fillStyle='#e0f2fe';c.beginPath();c.arc(677,134,5,0,Math.PI);c.fill();
    const lg=c.createLinearGradient(677,134,677,260);
    lg.addColorStop(0,'rgba(224,242,254,0.16)');lg.addColorStop(1,'rgba(56,189,248,0)');
    c.fillStyle=lg;c.beginPath();c.moveTo(667,134);c.lineTo(687,134);c.lineTo(748,265);c.lineTo(606,265);c.closePath();c.fill();

    // 외벽에 매립된 대형 나무 출입문 & 사람 형상 관통 구멍 연출 (당산대형 오마주)
    const dx=618,dy=178,dw=118,dh=202;
    const smashed=(si>1)||(si===1&&tm0>=22);
    c.save();
    c.fillStyle='#0f172a';c.fillRect(dx-6,dy-6,dw+12,dh+8);
    const dg=c.createLinearGradient(dx,dy,dx+dw,dy+dh);
    dg.addColorStop(0,'#78350f');dg.addColorStop(0.55,'#92400e');dg.addColorStop(1,'#451a03');
    c.fillStyle=dg;c.fillRect(dx,dy,dw,dh);
    c.strokeStyle='#451a03';c.lineWidth=2;
    for(let px0=dx+20;px0<dx+dw;px0+=20){c.beginPath();c.moveTo(px0,dy);c.lineTo(px0,dy+dh);c.stroke();}
    c.strokeRect(dx,dy,dw,dh);
    if(smashed){
      // 문 중앙에 뚫린 사람 형상 실루엣 구멍 내부를 어두운 공장 실내 톤으로 채움
      const hx=dx+59,hy=dy+92;
      const inG=c.createLinearGradient(hx,dy+45,hx,dy+dh);
      inG.addColorStop(0,'#0f223d');inG.addColorStop(0.65,'#163154');inG.addColorStop(1,'#0b172a');
      c.fillStyle=inG;
      c.beginPath();
      c.arc(hx,hy-38,13,0,Math.PI*2);
      c.moveTo(hx-12,hy-22);c.lineTo(hx-42,hy-8);c.lineTo(hx-36,hy+4);c.lineTo(hx-14,hy-6);
      c.lineTo(hx-14,hy+24);c.lineTo(hx-28,hy+74);c.lineTo(hx-10,hy+74);c.lineTo(hx,hy+32);
      c.lineTo(hx+10,hy+74);c.lineTo(hx+28,hy+74);c.lineTo(hx+14,hy+24);
      c.lineTo(hx+14,hy-6);c.lineTo(hx+36,hy+4);c.lineTo(hx+42,hy-8);c.lineTo(hx+12,hy-22);
      c.closePath();c.fill();
      c.save();c.clip();
      c.fillStyle='rgba(56,189,248,0.22)';c.fillRect(hx-46,hy-52,92,42);
      c.fillStyle='rgba(56,189,248,0.12)';c.fillRect(hx-16,hy-10,32,86);
      c.restore();
      c.strokeStyle='#451a03';c.lineWidth=3.2;c.stroke();
    }else{
      c.fillStyle='#fbbf24';c.fillRect(dx+12,dy+100,8,16);
    }
    c.restore();

    const gObj={mType:'standard',stageIdx:0};
    if(si===0){
      const hx=120+easeOut(Math.min(1,pr*1.15))*175;
      drawGroundShadow(hx+18,380,20,0,0.85);
      drawHero(hx,305,36,75,1,null,0,pr<0.82?1:0,0,0,1);
      drawGroundShadow(535,380,20,0,0.85);
      drawMinion(515,294,40,86,-1,1,0,0,0,0,20,false,gObj);
      if(cur.speechKey)drawBubble(535,282,T(cur.speechKey));
    }else if(si===1){
      const dashP=easeOut(Math.min(1,tm0/22));
      const hx=295+dashP*225,hy=305-Math.sin(dashP*Math.PI)*24;
      if(tm0<22){
        drawGroundShadow(535,380,20,0,0.85);
        drawMinion(515,294,40,86,-1,1,0,0,0,0,20,false,gObj);
      }else{
        const fp=(tm0-22)/36;
        const gx=515+fp*250,gy=294-Math.sin(fp*Math.PI)*48;
        c.save();c.translate(gx+20,gy+43);c.rotate(fp*2.4);
        drawMinion(-20,-43,40,86,-1,1,0,0,20,0,20,false,gObj);
        c.restore();
      }
      drawGroundShadow(hx+18,380,20,305-hy,0.85);
      drawHero(hx,hy,36,75,1,'k',0,0,0,0,1,0,0,9,{isCounterAnim:true});
      if(cur.speechKey)drawBubble(hx+18,hy-10,T(cur.speechKey),'#fef08a','#7f1d1d');
    }else{
      drawGroundShadow(538,380,20,0,0.85);
      drawHero(520,305,36,75,1,null,0,0,0,0,1);
      const fp=Math.min(1,tm0/30);
      if(fp<0.85){
        const gx=765+fp*110,gy=276+fp*45;
        c.save();c.globalAlpha=Math.max(0,1-fp/0.85);c.translate(gx,gy);c.rotate(2.4+fp*1.2);
        drawMinion(-20,-43,40,86,-1,1,0,0,20,0,20,false,gObj);
        c.restore();
      }
    }
    cutscene.shards.forEach(s=>{
      c.save();c.globalAlpha=Math.min(1,s.tm/12);c.translate(s.x,s.y);c.rotate(s.rot);
      c.fillStyle=s.col;c.strokeStyle='#291005';c.lineWidth=1.3;
      c.fillRect(-s.w/2,-s.h/2,s.w,s.h);c.strokeRect(-s.w/2,-s.h/2,s.w,s.h);
      c.restore();
    });
  }else if(id==='act2_voyage'){
    if(si===0){
      // 스텝 1: 밤바다 위 HONGKONG 연락선 갑판과 주인공의 뒷모습/오버더숄더 구도
      const sky=c.createLinearGradient(0,0,0,295);
      sky.addColorStop(0,'#020617');sky.addColorStop(0.65,'#0c1a34');sky.addColorStop(1,'#1e293b');
      c.fillStyle=sky;c.fillRect(0,0,800,295);
      for(let i=0;i<28;i++){c.fillStyle='rgba(226,232,240,0.65)';c.fillRect((i*73)%780,46+(i*31)%145,2,2);}
      c.fillStyle='rgba(254,240,138,0.16)';c.beginPath();c.arc(650,98,36,0,7);c.fill();
      c.fillStyle='#fef08a';c.beginPath();c.arc(650,98,19,0,7);c.fill();
      // 원경 홍콩 마천루 불빛
      c.fillStyle='#090d16';
      [[540,210,24,65],[572,190,26,85],[606,204,22,71],[635,178,28,97],[670,196,24,79],[702,212,26,63]].forEach(([bx,by,bw,bh])=>{
        c.fillRect(bx,by,bw,bh);
        c.fillStyle='#fbbf24';
        for(let wy=by+10;wy<266;wy+=12){c.fillRect(bx+6,wy,3,4);c.fillRect(bx+bw-9,wy+4,3,4);}
        c.fillStyle='#090d16';
      });
      // 밤바다 물결
      const sea=c.createLinearGradient(0,266,0,450);
      sea.addColorStop(0,'#07172e');sea.addColorStop(1,'#020617');
      c.fillStyle=sea;c.fillRect(0,266,800,184);
      c.strokeStyle='rgba(56,189,248,0.32)';c.lineWidth=1.8;
      for(let w=0;w<10;w++){
        const wy=278+w*15,wx=((w*95-frm*1.8)%840+840)%840-40;
        c.beginPath();c.moveTo(wx,wy);c.lineTo(wx+58,wy);c.stroke();
      }
      // 연락선 선체 측면 + HONGKONG 레터링 + 갑판 뒷모습 주인공
      const bob=Math.sin(frm*0.07)*2.2,sx=52+pr*42,sy=274+bob;
      c.fillStyle='#0f172a';
      c.beginPath();c.moveTo(sx,sy+14);c.lineTo(sx+500,sy+14);c.lineTo(sx+548,sy-16);c.lineTo(sx-22,sy-12);c.closePath();c.fill();
      c.fillStyle='#e2e8f0';
      c.beginPath();c.moveTo(sx-10,sy-12);c.lineTo(sx+538,sy-16);c.lineTo(sx+516,sy-54);c.lineTo(sx+10,sy-54);c.closePath();c.fill();
      c.fillStyle='#dc2626';c.fillRect(sx+2,sy-24,522,5);
      c.fillStyle='#1e293b';c.fillRect(sx+50,sy-86,250,32);
      c.fillStyle='#fef08a';
      for(let wi=0;wi<5;wi++)c.fillRect(sx+68+wi*46,sy-78,24,13);
      c.fillStyle='#0f172a';c.font='900 18px sans-serif';c.textAlign='center';
      c.fillText('HONGKONG',sx+395,sy-30);
      // 갑판 난간 & 달빛을 등진 역광 실루엣 주인공
      c.strokeStyle='#cbd5e1';c.lineWidth=2;
      c.beginPath();c.moveTo(sx+298,sy-68);c.lineTo(sx+510,sy-68);c.stroke();
      for(let rx=sx+304;rx<=sx+504;rx+=28){c.beginPath();c.moveTo(rx,sy-68);c.lineTo(rx,sy-54);c.stroke();}
      const hx=sx+418,hy=sy-54;
      c.save();
      c.fillStyle='#090d16';
      c.beginPath();
      c.moveTo(hx-3,hy-57);
      c.lineTo(hx-14,hy-52);c.quadraticCurveTo(hx-18,hy-42,hx-16,hy-25);
      c.lineTo(hx-12,hy-25);c.lineTo(hx-10,hy-43);
      c.lineTo(hx-8,hy-24);c.lineTo(hx-9.5,hy);c.lineTo(hx-2,hy);c.lineTo(hx,hy-21);
      c.lineTo(hx+2,hy);c.lineTo(hx+9.5,hy);c.lineTo(hx+8,hy-24);
      c.lineTo(hx+10,hy-43);c.lineTo(hx+12,hy-25);c.lineTo(hx+16,hy-25);
      c.quadraticCurveTo(hx+18,hy-42,hx+14,hy-52);c.lineTo(hx+3,hy-57);
      c.closePath();c.fill();
      c.beginPath();c.ellipse(hx,hy-65,6.8,7.8,0,0,Math.PI*2);c.fill();
      // 달빛(우측 상단) 방향 은은한 림라이트
      c.strokeStyle='rgba(254,240,138,0.48)';c.lineWidth=1.5;c.lineCap='round';
      c.beginPath();
      c.arc(hx,hy-65,7.4,-Math.PI*0.65,Math.PI*0.18);
      c.moveTo(hx+3,hy-57);c.lineTo(hx+14,hy-52);c.quadraticCurveTo(hx+18,hy-42,hx+16,hy-26);
      c.stroke();
      c.restore();
    }else{
      // 스텝 2: 홍구도장 정면 외관 (기와지붕 · 붉은 등불 · 현판)
      const sky=c.createLinearGradient(0,0,0,380);
      sky.addColorStop(0,'#060913');sky.addColorStop(1,'#1c1917');
      c.fillStyle=sky;c.fillRect(0,0,800,380);
      c.fillStyle='rgba(226,232,240,0.6)';
      for(let i=0;i<20;i++)c.fillRect((i*83)%790,52+(i*29)%100,2,2);
      c.fillStyle='#1e293b';c.fillRect(0,368,800,82);
      c.fillStyle='#334155';c.fillRect(250,342,300,28);c.fillStyle='#475569';c.fillRect(280,328,240,14);
      // 도장 벽체 & 기둥
      c.fillStyle='#291d18';c.fillRect(195,168,410,160);
      c.fillStyle='#991b1b';
      [205,295,485,575].forEach(px=>c.fillRect(px,168,20,160));
      // 대문 & 정면 현판
      c.fillStyle='#5c2d16';c.fillRect(340,214,120,114);
      c.strokeStyle='#fbbf24';c.lineWidth=2.4;c.strokeRect(340,214,120,114);
      c.fillStyle='#0f172a';c.beginPath();c.moveTo(400,214);c.lineTo(400,328);c.stroke();
      c.fillStyle='#111827';c.strokeStyle='#fbbf24';c.lineWidth=2.6;
      c.fillRect(326,154,148,38);c.strokeRect(326,154,148,38);
      c.fillStyle='#fde047';c.font='900 17px serif';c.textAlign='center';
      c.fillText('虹 口 道 場',400,179);
      // 기와지붕 2단 처마
      c.fillStyle='#0f172a';c.strokeStyle='#334155';c.lineWidth=2;
      c.beginPath();c.moveTo(132,168);c.quadraticCurveTo(400,126,668,168);c.lineTo(632,140);c.quadraticCurveTo(400,104,168,140);c.closePath();c.fill();c.stroke();
      c.beginPath();c.moveTo(212,126);c.quadraticCurveTo(400,82,588,126);c.lineTo(548,96);c.quadraticCurveTo(400,66,252,96);c.closePath();c.fill();c.stroke();
      drawChineseLantern(260,210,17,0.4);
      drawChineseLantern(540,210,17,1.4);
    }
  }else if(id==='act3_flight'){
    // 스텝 1: 석양 여객기 비행 -> 스텝 2: 구름 걷히며 로마 콜로세움 실루엣
    const sky=c.createLinearGradient(0,0,0,450);
    sky.addColorStop(0,'#1e1b4b');sky.addColorStop(0.45,'#9a3412');sky.addColorStop(0.8,'#f59e0b');sky.addColorStop(1,'#451a03');
    c.fillStyle=sky;c.fillRect(0,0,800,450);
    c.fillStyle='rgba(254,240,138,0.24)';c.beginPath();c.arc(620,248,96,0,7);c.fill();
    c.fillStyle='#fef08a';c.beginPath();c.arc(620,248,54,0,7);c.fill();
    if(si===0){
      const px=-40+easeOut(pr)*660,py=215-pr*58;
      c.strokeStyle='rgba(255,255,255,0.42)';c.lineWidth=5;
      c.beginPath();c.moveTo(Math.max(-20,px-260),py+24);c.lineTo(px-18,py+4);c.stroke();
      c.save();c.translate(px,py);c.rotate(-0.08);
      c.fillStyle='#f8fafc';c.strokeStyle='#334155';c.lineWidth=2;
      c.beginPath();c.moveTo(-48,0);c.quadraticCurveTo(-8,-13,48,-4);c.quadraticCurveTo(64,0,48,6);c.lineTo(-42,8);c.closePath();c.fill();c.stroke();
      c.fillStyle='#dc2626';c.fillRect(-38,0,82,3);
      c.fillStyle='#e2e8f0';c.beginPath();c.moveTo(-36,-1);c.lineTo(-54,-22);c.lineTo(-42,-22);c.lineTo(-22,-2);c.closePath();c.fill();
      c.beginPath();c.moveTo(-6,2);c.lineTo(-28,24);c.lineTo(-10,24);c.lineTo(14,4);c.closePath();c.fill();
      c.restore();
      for(let cl=0;cl<6;cl++){
        const cx=((860-frm*2.8+cl*160)%960)-80,cy=125+(cl%3)*85;
        c.fillStyle='rgba(254,215,170,0.48)';
        c.beginPath();c.arc(cx,cy,28,0,7);c.arc(cx+26,cy+4,22,0,7);c.arc(cx-24,cy+6,20,0,7);c.fill();
      }
    }else{
      const split=easeOut(pr);
      // 로마 콜로세움 아치 실루엣
      c.fillStyle='#29120a';
      c.fillRect(0,334,800,116);
      c.fillStyle='#431407';c.strokeStyle='#9a3412';c.lineWidth=2;
      c.beginPath();
      c.moveTo(190,334);c.lineTo(190,196);c.lineTo(445,196);c.lineTo(475,236);c.lineTo(610,236);c.lineTo(610,334);
      c.closePath();c.fill();c.stroke();
      c.fillStyle='#f59e0b';
      for(let row=0;row<3;row++){
        for(let col=0;col<8;col++){
          const ax=212+col*48,ay=214+row*40;
          if(ax>448&&row===0)continue;
          c.beginPath();c.arc(ax,ay+10,11,Math.PI,0);c.lineTo(ax+11,ay+26);c.lineTo(ax-11,ay+26);c.closePath();c.fill();
        }
      }
      // 양옆으로 걷히는 구름 막
      const sep=split*420;
      c.fillStyle='rgba(254,215,170,0.82)';
      c.beginPath();c.arc(280-sep,250,95,0,7);c.arc(160-sep,270,82,0,7);c.fill();
      c.beginPath();c.arc(520+sep,250,95,0,7);c.arc(640+sep,270,82,0,7);c.fill();
    }
  }else if(id==='act4_island'){
    // 안개 낀 밤바다 위 홍콩 정크선 + 뱃사공(졸개 외형) + 비밀의 섬 붉은 횃불
    const sky=c.createLinearGradient(0,0,0,280);
    sky.addColorStop(0,'#040711');sky.addColorStop(1,'#17142b');
    c.fillStyle=sky;c.fillRect(0,0,800,280);
    // 비밀의 섬 암초 실루엣 & 붉은 횃불
    c.fillStyle='#090d16';
    c.beginPath();c.moveTo(570,296);c.lineTo(635,205);c.lineTo(695,222);c.lineTo(755,178);c.lineTo(800,192);c.lineTo(800,296);c.closePath();c.fill();
    c.fillStyle='#291d18';c.fillRect(622,286,178,18);
    [[640,268],[710,256],[768,266]].forEach(([tx,ty],ti)=>{
      c.fillStyle='#451a03';c.fillRect(tx-2,ty,4,22);
      const flr=Math.sin(frm*0.25+ti)*2.5;
      c.fillStyle='#ef4444';c.beginPath();c.arc(tx,ty-3,8+flr*0.3,0,7);c.fill();
      c.fillStyle='#fde047';c.beginPath();c.arc(tx,ty-4,4,0,7);c.fill();
    });
    // 밤바다
    const sea=c.createLinearGradient(0,286,0,450);
    sea.addColorStop(0,'#09182e');sea.addColorStop(1,'#020617');
    c.fillStyle=sea;c.fillRect(0,286,800,164);
    // 홍콩 정크선 (좌 -> 우 서서히 전진)
    const tot=(si===0?pr*0.38:0.38+pr*0.62);
    const jx=30+easeOut(tot)*190,jy=300+Math.sin(frm*0.07)*3;
    // 정크선 붉은 돛 2개
    c.fillStyle='#451a03';c.fillRect(jx+135,jy-138,6,138);c.fillRect(jx+250,jy-112,5,112);
    c.fillStyle='#991b1b';c.strokeStyle='#450a0a';c.lineWidth=1.8;
    c.beginPath();c.moveTo(jx+92,jy-132);c.lineTo(jx+178,jy-120);c.lineTo(jx+186,jy-32);c.lineTo(jx+84,jy-36);c.closePath();c.fill();c.stroke();
    c.beginPath();c.moveTo(jx+220,jy-106);c.lineTo(jx+292,jy-94);c.lineTo(jx+298,jy-30);c.lineTo(jx+214,jy-32);c.closePath();c.fill();c.stroke();
    c.strokeStyle='#7f1d1d';
    for(let b=0;b<4;b++){c.beginPath();c.moveTo(jx+88,jy-110+b*22);c.lineTo(jx+182,jy-102+b*20);c.stroke();}
    // 갑판 위 주인공(calm 직립) & 배 앞머리 졸개 뱃사공(calm 직립 + 앞손 삿대 정렬)
    drawHero(jx+166,jy-84,36,75,1,null,0,0,0,0,1,0,0,0,{calm:true});
    drawMinion(jx+286,jy-88,38,84,1,0,0,0,0,0,20,false,{mType:'standard',stageIdx:0,calm:true});
    const oarSway=Math.sin(frm*0.06)*4;
    c.strokeStyle='#a16207';c.lineWidth=4;c.lineCap='round';
    c.beginPath();c.moveTo(jx+301,jy-66);c.lineTo(jx+315,jy-45);c.lineTo(jx+368+oarSway,jy+34);c.stroke();
    c.fillStyle='#78350f';
    c.beginPath();c.moveTo(jx+358+oarSway*0.8,jy+20);c.lineTo(jx+373+oarSway,jy+32);c.lineTo(jx+365+oarSway,jy+38);c.lineTo(jx+353+oarSway*0.8,jy+24);c.closePath();c.fill();
    // 정크선 선체
    c.fillStyle='#5c2d16';c.strokeStyle='#291005';c.lineWidth=2.5;
    c.beginPath();c.moveTo(jx+26,jy-22);c.lineTo(jx+336,jy-14);c.lineTo(jx+308,jy+16);c.lineTo(jx+54,jy+16);c.closePath();c.fill();c.stroke();
    // 안개 레이어
    for(let m=0;m<5;m++){
      const mx=((m*190+frm*0.8)%920)-90;
      c.fillStyle='rgba(148,163,184,0.16)';
      c.beginPath();c.ellipse(mx,292+(m%2)*28,110,18,0,0,7);c.fill();
    }
    if(si===1&&cur.speechKey)drawBubble(jx+184,jy-88,T(cur.speechKey));
  }else if(id==='act4_branch'){
    drawBg(11);
    const rise=(si===0)?easeOut(Math.min(1,tm0/62)):1;
    const mh=Math.round(185*rise),my=380-mh;
    if(si===0&&rise<1){
      c.fillStyle='rgba(251,191,36,0.18)';c.fillRect(25,95,80,285);
      c.fillStyle='rgba(56,189,248,0.18)';c.fillRect(695,95,80,285);
    }
    if(mh>4){
      const gL=c.createLinearGradient(25,my,105,380);
      gL.addColorStop(0,'#ffffff');gL.addColorStop(0.5,'#fef08a');gL.addColorStop(1,'#e0f2fe');
      c.fillStyle=gL;c.fillRect(25,my,80,mh);c.strokeStyle='#fbbf24';c.lineWidth=5;c.strokeRect(25,my,80,mh);
      const gR=c.createLinearGradient(695,my,775,380);
      gR.addColorStop(0,'#0284c7');gR.addColorStop(0.5,'#1e1b4b');gR.addColorStop(1,'#38bdf8');
      c.fillStyle=gR;c.fillRect(695,my,80,mh);c.strokeStyle='#38bdf8';c.lineWidth=5;c.strokeRect(695,my,80,mh);
      if(rise>0.65){
        c.strokeStyle='#e0f2fe';c.lineWidth=2;
        c.beginPath();c.moveTo(735,my+85*rise);c.lineTo(695,my+25*rise);c.moveTo(735,my+85*rise);c.lineTo(775,my+50*rise);c.moveTo(735,my+85*rise);c.lineTo(705,375);c.moveTo(735,my+85*rise);c.lineTo(770,350);c.stroke();
      }
    }
    drawGroundShadow(400,380,20,0,0.85);
    drawHero(382,305,36,75,1,null,0,0,0,0,1);
    if(si===1&&cur.speechKey)drawBubble(400,295,T(cur.speechKey));
  }else if(id==='act4_novice_kidnap'){
    drawBg(11);
    const guardObj={mType:'standard',stageIdx:11};
    if(si===0){
      drawGroundShadow(218,380,20,0,0.85);
      drawHero(200,305,36,75,1,null,0,0,0,0,1);
      drawGroundShadow(560,380,18,0,0.85);
      drawNPC(560,380,-1,'linda');
      const dashP=easeOut(Math.max(0,(tm0-14)/48));
      const g1x=370+dashP*142,g2x=790-dashP*194;
      drawMinion(g1x,290,42,90,1,0,0,dashP>0&&dashP<0.95?1:0,0,0,20,true,guardObj);
      drawMinion(g2x,290,42,90,-1,0,0,dashP>0&&dashP<0.95?1:0,0,0,20,true,guardObj);
    }else if(si===1){
      drawGroundShadow(218,380,20,0,0.85);
      drawHero(200,305,36,75,1,null,0,0,0,0,1);
      const dragX=560+pr*290;
      // 레이어 순서: 뒤쪽 친위대 -> 버둥거리는 린다 -> 앞쪽 친위대
      drawMinion(dragX-28,290,42,90,1,0,0,1,0,0,20,true,guardObj);
      c.save();
      c.translate(dragX,372+Math.sin(tm0*0.42)*3);
      c.rotate(-0.18+Math.sin(tm0*0.5)*0.08);
      drawNPC(0,0,-1,'linda');
      c.restore();
      drawMinion(dragX+16,290,42,90,1,0,0,1,0,0,20,true,guardObj);
      if(tm0<54)drawBubble(Math.min(730,dragX),300,T('cs.kidnap.linda'),'#fef3c7','#991b1b');
      if(tm0>=36)drawBubble(Math.min(730,dragX+40),276,T('cs.kidnap.guard'),'#1e293b','#f8fafc');
    }else{
      const spr=Math.max(0,(tm0-18)/57);
      const hx=200+easeOut(spr)*630;
      drawGroundShadow(hx+18,380,20,0,0.85);
      drawHero(hx,305,36,75,1,null,0,spr>0?1:0,0,0,1,0,spr>0?1:0);
      if(tm0<28)drawBubble(hx+18,295,T('cs.kidnap.hero'),'#fef08a','#991b1b');
    }
  }

  drawDustEffects();
  drawSparkEffects();

  // 시네마틱 상/하단 레터박스 & 우하단 스킵 안내
  const lb=Math.max(0,Math.min(42,cutscene.letterbox));
  if(lb>0.5){
    c.save();
    c.fillStyle='#020617';
    c.fillRect(0,0,800,lb);
    c.fillRect(0,450-lb,800,lb);
    c.strokeStyle='rgba(251,191,36,0.28)';c.lineWidth=1;
    c.beginPath();c.moveTo(0,lb);c.lineTo(800,lb);c.moveTo(0,450-lb);c.lineTo(800,450-lb);c.stroke();
    if(lb>18){
      c.globalAlpha=Math.min(1,(lb-18)/18);
      c.fillStyle='#cbd5e1';c.font='bold 11px sans-serif';c.textAlign='right';
      c.fillText(T('cs.skip'),784,450-lb/2+4);
    }
    c.restore();
  }
}

function drawGoldenDragon(){
  const N=26,pts=[];
  for(let i=0;i<N;i++){
    const t=i/(N-1),ang=frm*0.065-i*0.44;
    pts.push({x:175+t*410+Math.cos(ang*0.6)*6,y:272-t*158+Math.sin(ang)*22});
  }
  const dir=[],nor=[],rad=[];
  for(let i=0;i<N;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[Math.min(N-1,i+1)];
    const dx=p1.x-p0.x,dy=p1.y-p0.y,len=Math.hypot(dx,dy)||1;
    dir.push({x:dx/len,y:dy/len});
    nor.push({x:dy/len,y:-dx/len});
    const t=i/(N-1);
    rad.push(3.5+Math.sin(Math.pow(t,0.72)*Math.PI)*10.5+t*3.2);
  }
  c.save();
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='rgba(245,158,11,0.14)';c.lineWidth=38;
  c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y));c.stroke();
  c.strokeStyle='rgba(253,224,71,0.22)';c.lineWidth=22;c.stroke();

  const tail=pts[0];
  c.fillStyle='#f59e0b';c.strokeStyle='#020617';c.lineWidth=1.8;
  c.beginPath();c.moveTo(tail.x,tail.y);c.quadraticCurveTo(tail.x-24,tail.y-18,tail.x-36,tail.y-4+Math.sin(frm*0.14)*5);
  c.quadraticCurveTo(tail.x-20,tail.y+4,tail.x-34,tail.y+15+Math.sin(frm*0.14)*4);
  c.quadraticCurveTo(tail.x-15,tail.y+8,tail.x,tail.y+4);c.closePath();c.fill();c.stroke();

  const drawClawLimb=(idx,side)=>{
    const p=pts[idx],nx=nor[idx].x*side,ny=nor[idx].y*side;
    const kx=p.x+nx*14-dir[idx].x*6,ky=p.y+ny*14+8;
    const fx=kx+dir[idx].x*10,fy=ky+9;
    c.strokeStyle='#020617';c.lineWidth=8;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(kx,ky);c.lineTo(fx,fy);c.stroke();
    c.strokeStyle='#d97706';c.lineWidth=4.6;c.stroke();
    c.strokeStyle='#fef3c7';c.lineWidth=1.8;
    for(let k=-1;k<=1;k++){c.beginPath();c.moveTo(fx,fy);c.lineTo(fx+8+k*2,fy+5+Math.abs(k)*2);c.stroke();}
  };
  drawClawLimb(7,1);drawClawLimb(7,-1);drawClawLimb(17,1);drawClawLimb(17,-1);

  const bodyGrad=c.createLinearGradient(175,110,590,275);
  bodyGrad.addColorStop(0,'#b45309');bodyGrad.addColorStop(0.5,'#fbbf24');bodyGrad.addColorStop(1,'#fef08a');
  c.beginPath();
  for(let i=0;i<N;i++){const x=pts[i].x+nor[i].x*rad[i],y=pts[i].y+nor[i].y*rad[i];if(i===0)c.moveTo(x,y);else c.lineTo(x,y);}
  for(let i=N-1;i>=0;i--){c.lineTo(pts[i].x-nor[i].x*rad[i],pts[i].y-nor[i].y*rad[i]);}
  c.closePath();c.fillStyle=bodyGrad;c.fill();c.strokeStyle='#020617';c.lineWidth=2.2;c.stroke();

  c.beginPath();
  for(let i=2;i<N;i++){const x=pts[i].x-nor[i].x*rad[i]*0.15,y=pts[i].y-nor[i].y*rad[i]*0.15;if(i===2)c.moveTo(x,y);else c.lineTo(x,y);}
  for(let i=N-1;i>=2;i--){c.lineTo(pts[i].x-nor[i].x*rad[i]*0.9,pts[i].y-nor[i].y*rad[i]*0.9);}
  c.closePath();c.fillStyle='#fef3c7';c.fill();
  c.strokeStyle='rgba(146,64,14,0.55)';c.lineWidth=1.3;
  for(let i=3;i<N-1;i++){
    c.beginPath();
    c.moveTo(pts[i].x-nor[i].x*rad[i]*0.15,pts[i].y-nor[i].y*rad[i]*0.15);
    c.lineTo(pts[i].x-nor[i].x*rad[i]*0.88,pts[i].y-nor[i].y*rad[i]*0.88);
    c.stroke();
  }
  for(let i=2;i<N-1;i++){
    const sx=pts[i].x+nor[i].x*rad[i]*0.92,sy=pts[i].y+nor[i].y*rad[i]*0.92;
    const tx=sx+nor[i].x*8.5-dir[i].x*5,ty=sy+nor[i].y*8.5-dir[i].y*5;
    c.fillStyle=i%2?'#fef08a':'#f59e0b';c.strokeStyle='#020617';c.lineWidth=1.3;
    c.beginPath();c.moveTo(sx-dir[i].x*4,sy-dir[i].y*4);c.lineTo(tx,ty);c.lineTo(sx+dir[i].x*4,sy+dir[i].y*4);c.closePath();c.fill();c.stroke();
  }

  const hd=pts[N-1],ha=Math.atan2(dir[N-1].y,dir[N-1].x)*0.45;
  c.translate(hd.x+4,hd.y);c.rotate(ha);
  c.fillStyle='#dc2626';c.strokeStyle='#020617';c.lineWidth=1.8;
  c.beginPath();c.moveTo(-4,-10);c.lineTo(-26,-20);c.lineTo(-16,-6);c.lineTo(-28,0);c.lineTo(-14,8);c.lineTo(-4,10);c.closePath();c.fill();c.stroke();
  c.strokeStyle='#020617';c.lineWidth=5;c.beginPath();c.moveTo(-2,-12);c.quadraticCurveTo(-14,-28,-28,-24);c.moveTo(-12,-21);c.lineTo(-16,-31);c.stroke();
  c.strokeStyle='#fef3c7';c.lineWidth=2.6;c.stroke();
  c.fillStyle='#fbbf24';c.strokeStyle='#020617';c.lineWidth=2.2;
  c.beginPath();c.moveTo(-8,-13);c.lineTo(14,-14);c.lineTo(28,-6);c.lineTo(31,0);c.lineTo(14,2);c.lineTo(8,0);c.lineTo(-4,4);c.closePath();c.fill();c.stroke();
  c.fillStyle='#f59e0b';c.beginPath();c.moveTo(-4,4);c.lineTo(12,6);c.lineTo(25,11);c.lineTo(10,13);c.lineTo(-6,9);c.closePath();c.fill();c.stroke();
  c.fillStyle='#dc2626';c.beginPath();c.moveTo(4,2);c.lineTo(20,5);c.lineTo(10,8);c.closePath();c.fill();
  c.fillStyle='#ffffff';
  for(const fx of [14,20,26]){c.beginPath();c.moveTo(fx-2,1);c.lineTo(fx,6);c.lineTo(fx+2,1);c.fill();}
  for(const fx of [12,19]){c.beginPath();c.moveTo(fx-1.5,8);c.lineTo(fx,3);c.lineTo(fx+1.5,8);c.fill();}
  c.fillStyle='#fef08a';c.strokeStyle='#020617';c.lineWidth=1.5;
  c.beginPath();c.ellipse(7,-7,4.2,2.6,-0.25,0,7);c.fill();c.stroke();
  c.fillStyle='#b91c1c';c.fillRect(6.5,-9,1.8,4);
  c.strokeStyle='#020617';c.lineWidth=2.4;c.beginPath();c.moveTo(1,-10);c.lineTo(14,-12);c.stroke();
  const wv1=Math.sin(frm*0.1)*7,wv2=Math.cos(frm*0.09)*6;
  c.strokeStyle='#fef08a';c.lineWidth=2.0;c.beginPath();
  c.moveTo(25,-3);c.quadraticCurveTo(42,-16+wv1,58,-6-wv1);
  c.moveTo(24,0);c.quadraticCurveTo(44,12+wv2,56,22-wv2);
  c.stroke();
  c.restore();
}

function drawFinalEnding(){
  if(st==='END_DREAM'){
    c.fillStyle='#f8fafc';c.fillRect(0,0,800,450);
    c.fillStyle='#0f172a';c.font='900 48px serif';c.textAlign='center';c.fillText('THE END?',400,205);
    c.fillStyle='#64748b';c.font='15px sans-serif';c.fillText(T('end.dream.sub'),400,250,760);
  }else{
    const bg=c.createLinearGradient(0,0,0,450);bg.addColorStop(0,'#020617');bg.addColorStop(1,'#0f172a');
    c.fillStyle=bg;c.fillRect(0,0,800,450);
    drawGoldenDragon();
    c.fillStyle='#fbbf24';c.font='900 36px serif';c.textAlign='center';c.fillText('THE LEGEND CONTINUES...',400,340);
    c.fillStyle='#94a3b8';c.font='14px sans-serif';c.fillText(T('end.legend.sub'),400,375,760);
  }
  if(diffIdx===2){
    const isDream=(st==='END_DREAM'),ty=isDream?302:38;
    c.save();
    c.fillStyle=isDream?'rgba(15,23,42,0.88)':'rgba(15,23,42,0.82)';
    c.strokeStyle='#fbbf24';c.lineWidth=2;
    c.beginPath();c.roundRect(245,ty-22,310,48,10);c.fill();c.stroke();
    c.textAlign='center';
    c.fillStyle='#fbbf24';c.font='900 13px sans-serif';
    c.fillText('★ MASTER CLEAR ★',400,ty-2);
    c.fillStyle='#fef3c7';c.font='bold 12px sans-serif';
    c.fillText(T('end.master.tribute'),400,ty+16,290);
    c.restore();
  }
}

function drawBossRushEnding(){
  const bg=c.createLinearGradient(0,0,0,450);
  bg.addColorStop(0,'#090d16');bg.addColorStop(0.55,'#1e1b2e');bg.addColorStop(1,'#020617');
  c.fillStyle=bg;c.fillRect(0,0,800,450);
  for(let i=0;i<26;i++){
    const ex=(i*97+frm*0.6)%800;
    const ey=450-((i*53+frm*1.1)%450);
    c.globalAlpha=0.25+0.45*Math.abs(Math.sin(frm*0.05+i));
    c.fillStyle=i%2===0?'#fbbf24':'#f97316';
    c.beginPath();c.arc(ex,ey,2.2,0,7);c.fill();
  }
  c.globalAlpha=1;
  c.save();
  c.strokeStyle='#fbbf24';c.lineWidth=2;
  c.strokeRect(110,58,580,290);
  c.strokeStyle='rgba(251,191,36,0.35)';c.lineWidth=1;
  c.strokeRect(118,66,564,274);
  c.textAlign='center';
  c.fillStyle='#fde68a';c.font='900 42px serif';
  c.fillText('BOSS RUSH CLEAR!',400,132);
  const routeKey=bossRush.route==='dream'?'rush.end.routeDream':'rush.end.routeLegend';
  c.fillStyle=bossRush.route==='dream'?'#fef08a':'#38bdf8';c.font='bold 18px sans-serif';
  c.fillText(T(routeKey),400,176);
  c.fillStyle=bossRush.usedCoin?'#cbd5e1':'#4ade80';c.font='bold 16px sans-serif';
  c.fillText(T(bossRush.usedCoin?'rush.end.usedCoin':'rush.end.noCoin'),400,214);
  const tCnt=getBossRushTrophyCount();
  c.fillStyle='#fbbf24';c.font='bold 16px sans-serif';
  c.fillText(T('rush.end.trophies',{n:tCnt}),400,264);
  const tr=save.bossRushTrophies||{};
  const keys=['r1','r2','r3','r4','d1','d2','d3','l1','l2','l3'];
  keys.forEach((k0,idx)=>{
    const px=256+idx*32,py=292,on=!!tr[k0];
    c.fillStyle=on?'#fbbf24':'rgba(51,65,85,0.65)';
    c.strokeStyle=on?'#fef08a':'#475569';
    c.lineWidth=1.5;
    c.beginPath();c.roundRect(px-10,py-10,20,20,5);c.fill();c.stroke();
  });
  c.restore();
}

function drawWoodenDummyProp(dx,baseY){
  c.save();
  // 하단 십자 목재 받침대
  c.fillStyle='#3f1d0b';c.fillRect(dx-24,baseY-8,48,8);
  c.fillStyle='#5c2d16';c.fillRect(dx-18,baseY-14,36,6);
  // 중앙 원목 기둥 (입체 그라데이션)
  const pg=c.createLinearGradient(dx-11,baseY-148,dx+11,baseY-148);
  pg.addColorStop(0,'#451a03');pg.addColorStop(0.35,'#92400e');pg.addColorStop(0.75,'#78350f');pg.addColorStop(1,'#3b1505');
  c.fillStyle=pg;c.beginPath();c.roundRect(dx-11,baseY-148,22,136,4);c.fill();
  c.strokeStyle='#291005';c.lineWidth=1.5;c.stroke();
  // 기둥 상단 캡 & 붉은 띠
  c.fillStyle='#5c2d16';c.fillRect(dx-12,baseY-152,24,6);
  c.fillStyle='#991b1b';c.fillRect(dx-11,baseY-132,22,5);
  // 목인장 팔 3개 (상단 좌우 + 중단 중앙)
  c.fillStyle='#78350f';c.strokeStyle='#291005';c.lineWidth=1.4;
  c.beginPath();c.roundRect(dx-34,baseY-118,24,7,3);c.fill();c.stroke();
  c.beginPath();c.roundRect(dx+10,baseY-114,24,7,3);c.fill();c.stroke();
  c.beginPath();c.roundRect(dx-28,baseY-94,20,7,3);c.fill();c.stroke();
  // 목인장 굽은 다리 막대
  c.beginPath();
  c.moveTo(dx+9,baseY-64);c.lineTo(dx+26,baseY-46);c.lineTo(dx+22,baseY-24);
  c.lineTo(dx+14,baseY-25);c.lineTo(dx+17,baseY-44);c.lineTo(dx+6,baseY-56);c.closePath();
  c.fill();c.stroke();
  c.restore();
}

function drawTutorialDojoBg(){
  c.save();
  // 따뜻한 도장 벽면 그라데이션
  const wg=c.createLinearGradient(0,0,0,380);
  wg.addColorStop(0,'#29170b');wg.addColorStop(0.16,'#3f2312');wg.addColorStop(0.161,'#d6c7a9');wg.addColorStop(0.86,'#c2ae89');wg.addColorStop(1,'#9f8965');
  c.fillStyle=wg;c.fillRect(0,0,800,380);
  // 천장 대들보 & 상단 몰딩
  c.fillStyle='#3b1d0c';c.fillRect(0,0,800,56);
  c.fillStyle='#5c2d16';c.fillRect(0,52,800,8);
  c.fillStyle='#291005';c.fillRect(0,60,800,3);
  // 하단 목재 웨이인스코팅 (걸레받이 벽판)
  c.fillStyle='#6b3818';c.fillRect(0,308,800,72);
  c.fillStyle='#4a230d';c.fillRect(0,306,800,5);
  c.strokeStyle='rgba(41,16,5,0.45)';c.lineWidth=1.5;
  for(let wx=0;wx<800;wx+=40){c.beginPath();c.moveTo(wx,311);c.lineTo(wx,380);c.stroke();}
  // 좌·우·중앙 한지 창호 (햇살 비침)
  drawShojiDoor(44,86,126,204,'#fef3c7');
  drawShojiDoor(520,86,126,204,'#fef3c7');
  // 햇살 사선 빔
  c.fillStyle='rgba(254,243,199,0.09)';
  c.beginPath();c.moveTo(44,86);c.lineTo(170,86);c.lineTo(255,380);c.lineTo(100,380);c.closePath();c.fill();
  c.beginPath();c.moveTo(520,86);c.lineTo(646,86);c.lineTo(710,380);c.lineTo(560,380);c.closePath();c.fill();
  // 도장 목재 기둥
  [18,186,300,484,664].forEach(px=>{
    const pg=c.createLinearGradient(px,56,px+18,56);
    pg.addColorStop(0,'#3b1a09');pg.addColorStop(0.5,'#6b3818');pg.addColorStop(1,'#2e1306');
    c.fillStyle=pg;c.fillRect(px,56,18,324);
  });
  // 중앙 서예 족자 ("截拳道")
  c.fillStyle='#5c2d16';c.fillRect(352,78,96,174);
  c.fillStyle='#f5ebd1';c.fillRect(360,86,80,158);
  c.fillStyle='#3b1a09';c.fillRect(346,74,108,7);c.fillRect(346,250,108,7);
  c.fillStyle='#b45309';c.fillRect(342,75,6,5);c.fillRect(452,75,6,5);c.fillRect(342,251,6,5);c.fillRect(452,251,6,5);
  c.fillStyle='#1c1917';c.font='900 32px serif';c.textAlign='center';
  c.fillText('截',400,130);c.fillText('拳',400,176);c.fillText('道',400,222);
  c.fillStyle='#b91c1c';c.fillRect(421,218,12,12);
  // 배경 목인장 2기
  drawWoodenDummyProp(238,380);
  drawWoodenDummyProp(585,380);
  // 따뜻한 목재 마루 바닥 (y=380~450)
  const fg=c.createLinearGradient(0,380,0,450);
  fg.addColorStop(0,'#8c5228');fg.addColorStop(0.28,'#75401d');fg.addColorStop(1,'#4a250e');
  c.fillStyle=fg;c.fillRect(0,380,800,70);
  c.fillStyle='#b5723c';c.fillRect(0,378,800,4);
  c.strokeStyle='rgba(41,16,5,0.42)';c.lineWidth=1.4;
  for(let fy=394;fy<=442;fy+=16){c.beginPath();c.moveTo(0,fy);c.lineTo(800,fy);c.stroke();}
  for(let fx=30;fx<800;fx+=90){c.beginPath();c.moveTo(fx,380);c.lineTo(fx-28,450);c.stroke();}
  c.restore();
}

function drawTutorialMaster(showBubble=true){
  const mx=292,my=380;
  c.save();
  // 배경 톤으로 살짝 가라앉혀 전경 전투와 시인성 분리
  c.globalAlpha=0.86;
  c.fillStyle='rgba(15,23,42,0.28)';
  c.beginPath();c.ellipse(mx,my-1,22,5,0,0,7);c.fill();
  c.translate(mx,my);c.scale(0.88,0.88);
  // 하의 (차분한 백색 도복 바지 + 검은 무술화)
  c.fillStyle='#cbd5e1';c.strokeStyle='#1e293b';c.lineWidth=1.8;
  c.beginPath();c.roundRect(-13,-38,11,35,3);c.fill();c.stroke();
  c.beginPath();c.roundRect(2,-38,11,35,3);c.fill();c.stroke();
  c.fillStyle='#1e293b';
  c.beginPath();c.roundRect(-15,-6,13,6,2);c.fill();
  c.beginPath();c.roundRect(2,-6,13,6,2);c.fill();
  // 상의 (도복 + V깃 + 검은 띠)
  const tg=c.createLinearGradient(-17,-74,17,-74);
  tg.addColorStop(0,'#cbd5e1');tg.addColorStop(0.5,'#e2e8f0');tg.addColorStop(1,'#94a3b8');
  c.fillStyle=tg;
  c.beginPath();c.moveTo(-16,-74);c.lineTo(16,-74);c.lineTo(13,-37);c.lineTo(-13,-37);c.closePath();c.fill();c.stroke();
  // V자 도복 깃 & 속피부
  c.fillStyle='#d6a77a';
  c.beginPath();c.moveTo(-5,-74);c.lineTo(5,-74);c.lineTo(0,-61);c.closePath();c.fill();
  c.strokeStyle='#475569';c.lineWidth=1.6;
  c.beginPath();c.moveTo(-6,-74);c.lineTo(2,-57);c.moveTo(6,-74);c.lineTo(-2,-57);c.stroke();
  // 검은 띠 + 매듭
  c.fillStyle='#0f172a';c.fillRect(-14,-44,28,6);
  c.beginPath();c.moveTo(-3,-38);c.lineTo(-6,-25);c.lineTo(-1,-26);c.lineTo(1,-38);c.closePath();c.fill();
  c.beginPath();c.moveTo(3,-38);c.lineTo(7,-26);c.lineTo(2,-25);c.lineTo(-1,-38);c.closePath();c.fill();
  // 팔짱 낀 팔 실루엣
  c.fillStyle='#dbe4ee';c.strokeStyle='#1e293b';c.lineWidth=1.7;
  c.beginPath();c.roundRect(-19,-72,8,20,3);c.fill();c.stroke();
  c.beginPath();c.roundRect(11,-72,8,20,3);c.fill();c.stroke();
  c.beginPath();c.roundRect(-15,-59,30,10,4);c.fill();c.stroke();
  c.beginPath();c.moveTo(-2,-59);c.lineTo(4,-49);c.stroke();
  // 머리 (회백 혼합 머리 + 단정한 수염)
  c.fillStyle='#d6a77a';c.strokeStyle='#1e293b';c.lineWidth=1.6;
  c.beginPath();c.arc(0,-84,9.5,0,7);c.fill();c.stroke();
  c.fillStyle='#334155';
  c.beginPath();c.arc(0,-86,9.6,Math.PI,Math.PI*2);c.fill();
  // 눈썹·눈·수염
  c.strokeStyle='#1e293b';c.lineWidth=1.6;
  c.beginPath();c.moveTo(-5,-86);c.lineTo(-1,-85);c.moveTo(1,-85);c.lineTo(5,-86);c.stroke();
  c.fillStyle='#0f172a';c.fillRect(-4,-83,2,2);c.fillRect(2,-83,2,2);
  c.fillStyle='#475569';
  c.beginPath();c.moveTo(-4,-77);c.lineTo(4,-77);c.lineTo(2,-72);c.lineTo(-2,-72);c.closePath();c.fill();
  c.restore();

  if(!showBubble||!tut.active||tut.doorBroken||tut.skipDashTm>0)return;
  const isHint=tut.masterHintTm>0&&!!tut.masterHint;
  const rawTxt=isHint?T(tut.masterHint):T('tut.master.'+Math.min(6,Math.max(1,tut.step)));
  // 2줄 자동 분리 (최대 폭 깔끔하게 유지)
  c.save();
  c.font='bold 11.5px sans-serif';
  const maxW=290;
  const words=rawTxt.split(' ');
  const lines=[];let cur='';
  words.forEach(w=>{
    const test=cur?(cur+' '+w):w;
    if(c.measureText(test).width>maxW&&cur){lines.push(cur);cur=w;}
    else cur=test;
  });
  if(cur)lines.push(cur);
  const bw=Math.min(316,Math.max(180,Math.max(...lines.map(l=>c.measureText(l).width))+28));
  const bh=lines.length>1?(lines.length*16+12):28;
  const bx=Math.max(12,Math.min(470,mx-bw/2+18)),by=264-bh;
  // 한지풍 말주머니 + 꼬리
  c.fillStyle=isHint?'rgba(254,242,242,0.94)':'rgba(248,242,226,0.92)';
  c.strokeStyle=isHint?'#dc2626':'#78350f';
  c.lineWidth=isHint?2.4:1.8;
  c.beginPath();c.roundRect(bx,by,bw,bh,8);c.fill();c.stroke();
  c.beginPath();c.moveTo(mx-4,by+bh);c.lineTo(mx+2,by+bh+9);c.lineTo(mx+8,by+bh);c.closePath();c.fill();c.stroke();
  // 사범 라벨 & 대사
  c.fillStyle=isHint?'#991b1b':'#29170b';
  c.textAlign='center';
  lines.forEach((ln,idx)=>{
    c.fillText(ln,bx+bw/2,by+17+idx*16);
  });
  c.restore();
}

function drawCalloutPill(cx,cy,txt,col='#fde047'){
  c.save();
  c.font='900 12px sans-serif';
  const w=c.measureText(txt).width+20,h=22;
  const x=Math.max(8,Math.min(792-w,cx-w/2)),y=Math.max(58,cy-h);
  c.fillStyle='rgba(2,6,23,0.88)';c.strokeStyle=col;c.lineWidth=2;
  c.beginPath();c.roundRect(x,y,w,h,6);c.fill();c.stroke();
  c.fillStyle=col;c.textAlign='center';
  c.fillText(txt,x+w/2,y+15);
  c.restore();
}

function drawTutorialCallouts(){
  if(!tut.active||tut.doorBroken||tut.skipDashTm>0||tut.stepClearTm>0)return;
  const bob=Math.sin(frm*0.24)*2.5;
  // 1) 이벤트성 콜아웃 우선 표시 (피격/정면가드 등)
  if(tut.callout&&tut.callout.tm>0){
    const tgt=tut.callout.target==='enemy'&&ens[0]?ens[0]:p;
    drawCalloutPill(tgt.x+tgt.w/2,tgt.y-18+bob,T(tut.callout.txt),tut.callout.col);
    return;
  }
  // 2) 단계별 실시간 타이밍 콜아웃
  if(tut.step===2){
    if(p.counterTm>0){
      drawCalloutPill(p.x+p.w/2,p.y-20+bob,T('tut.call.counterNow'),'#4ade80');
    }else if(ens[0]&&ens[0].at>5&&ens[0].at<=24){
      drawCalloutPill(ens[0].x+ens[0].w/2,ens[0].y-22+bob,T('tut.call.parryNow'),'#fde047');
    }
  }else if(tut.step===4){
    const danger=ens.some(e=>e.at>5||Math.abs((e.x+e.w/2)-(p.x+p.w/2))<135);
    if(danger&&p.at!=='fly'){
      drawCalloutPill(p.x+p.w/2,p.y-20+bob,T('tut.call.flipNow'),'#fde047');
    }
  }else if(tut.step===5){
    if(p.ki>=100&&p.ultTm<=0){
      drawCalloutPill(p.x+p.w/2,p.y-20+bob,T('tut.call.dragonNow'),'#fbbf24');
    }
  }
}

function drawTutorialDoor(){
  c.save();
  const dx=716,dy=226,dw=52,dh=154;
  // 문틀
  c.fillStyle='#2e1306';c.fillRect(dx-6,dy-8,dw+12,dh+8);
  if(!tut.doorBroken){
    // 닫힌 묵직한 목재 양문
    const dg=c.createLinearGradient(dx,dy,dx+dw,dy);
    dg.addColorStop(0,'#5c2d16');dg.addColorStop(0.48,'#78350f');dg.addColorStop(0.52,'#3b1505');dg.addColorStop(1,'#5c2d16');
    c.fillStyle=dg;c.fillRect(dx,dy,dw,dh);
    c.strokeStyle='#291005';c.lineWidth=2;c.strokeRect(dx,dy,dw,dh);
    // 중앙 문틈 & 목재 가로대
    c.fillStyle='#291005';c.fillRect(dx+dw/2-1.5,dy,3,dh);
    c.fillStyle='#451a03';c.fillRect(dx,dy+22,dw,8);c.fillRect(dx,dy+124,dw,8);
    // 철제 징(스터드)
    c.fillStyle='#cbd5e1';
    [dy+26,dy+128].forEach(sy=>{[dx+8,dx+19,dx+33,dx+44].forEach(sx=>{c.beginPath();c.arc(sx,sy,2.1,0,7);c.fill();});});
    // 문패 ("出")
    c.fillStyle='#991b1b';c.strokeStyle='#fbbf24';c.lineWidth=1.5;
    c.beginPath();c.roundRect(dx+12,dy+50,28,32,3);c.fill();c.stroke();
    c.fillStyle='#fef08a';c.font='900 18px serif';c.textAlign='center';c.fillText('出',dx+26,dy+72);
    // Step 6(수련 완료) 강조 테두리 & 황금 화살표 (STEP 1~5는 오폭 방지를 위해 물리 파괴 잠금)
    if(tut.step>=6){
      const pulse=0.55+0.45*Math.sin(frm*0.18);
      c.strokeStyle=`rgba(251,191,36,${pulse.toFixed(2)})`;c.lineWidth=3.5;
      c.strokeRect(dx-3,dy-3,dw+6,dh+6);
      const ay=dy-36+Math.sin(frm*0.16)*6;
      c.fillStyle='#fbbf24';c.strokeStyle='#020617';c.lineWidth=2.5;
      c.beginPath();
      c.moveTo(dx+26,ay+22);c.lineTo(dx+13,ay+8);c.lineTo(dx+21,ay+8);c.lineTo(dx+21,ay-6);
      c.lineTo(dx+31,ay-6);c.lineTo(dx+31,ay+8);c.lineTo(dx+39,ay+8);c.closePath();
      c.fill();c.stroke();
      drawArcadeText(T('tut.door.break'),dx+10,ay-14,'#fde047',13,'center',3.5);
    }
  }else{
    // 부서진 문: 바깥 황금빛 출구 + 바닥 빛줄기 + 깨진 문틀 파편
    const og=c.createLinearGradient(dx,dy,dx+dw,dy+dh);
    og.addColorStop(0,'#fef9c3');og.addColorStop(0.55,'#fde047');og.addColorStop(1,'#f59e0b');
    c.fillStyle=og;c.fillRect(dx,dy,dw,dh);
    c.fillStyle='rgba(254,240,138,0.42)';
    c.beginPath();c.moveTo(dx,380);c.lineTo(dx+dw,380);c.lineTo(dx+dw+16,414);c.lineTo(dx-36,414);c.closePath();c.fill();
    // 좌측 잔여 파손 목재
    c.fillStyle='#5c2d16';
    c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+10,dy+12);c.lineTo(dx+4,dy+28);c.lineTo(dx+12,dy+44);c.lineTo(dx,dy+58);c.closePath();c.fill();
    c.beginPath();c.moveTo(dx,dy+110);c.lineTo(dx+9,dy+126);c.lineTo(dx+3,dy+142);c.lineTo(dx+11,dy+dh);c.lineTo(dx,dy+dh);c.closePath();c.fill();
  }
  // 날아가는 나무 파편 파티클
  tut.shards.forEach(s=>{
    c.save();
    c.globalAlpha=Math.min(1,s.tm/10);
    c.translate(s.x,s.y);c.rotate(s.rot);
    c.fillStyle=s.col;c.strokeStyle='#291005';c.lineWidth=1.4;
    c.fillRect(-s.w/2,-s.h/2,s.w,s.h);c.strokeRect(-s.w/2,-s.h/2,s.w,s.h);
    c.restore();
  });
  c.restore();
}

function drawTutorialHud(){
  c.save();
  // 상단 중앙 1줄 가이드 바 (플레이어 좌상단 HUD와 비겹침)
  const bx=226,by=8,bw=358,bh=44;
  c.fillStyle='rgba(15,23,42,0.82)';c.strokeStyle='rgba(251,191,36,0.55)';c.lineWidth=1.6;
  c.beginPath();c.roundRect(bx,by,bw,bh,8);c.fill();c.stroke();
  c.textAlign='center';
  let title='',detail='';
  if(tut.step===1){
    title=T('tut.hud.s1.title');
    detail=T('tut.hud.s1.detail',{p:tut.hitP?'✓':'○',k:tut.hitK?'✓':'○',l:tut.hitLow?'✓':'○'});
  }else if(tut.step===2){
    title=T('tut.hud.s2.title');
    detail=T('tut.hud.s2.detail',{n:Math.min(2,tut.parryCnt),c:tut.counterDone?'✓':'○'});
  }else if(tut.step===3){
    title=T('tut.hud.s3.title');
    detail=T('tut.hud.s3.detail',{n:Math.min(2,tut.backHitCnt)});
  }else if(tut.step===4){
    title=T('tut.hud.s4.title');
    detail=T('tut.hud.s4.detail',{f:tut.flyDone?'✓':'○'});
  }else if(tut.step===5){
    title=T('tut.hud.s5.title');
    detail=T('tut.hud.s5.detail');
  }else{
    title=T('tut.hud.s6.title');
    detail=T('tut.hud.s6.detail');
  }
  c.fillStyle=tut.step>=6?'#4ade80':'#fbbf24';c.font='bold 12px sans-serif';
  c.fillText(title,bx+bw/2,by+18,bw-16);
  c.fillStyle='#f1f5f9';c.font='bold 11.5px sans-serif';
  c.fillText(detail,bx+bw/2,by+36,bw-16);

  // 문 부수기 직후 'ENTER THE DRAGON!' 연출 텍스트
  if(tut.doorBroken&&tut.doorBreakTm>0){
    drawArcadeText('ENTER THE DRAGON!',400,192,'#fde047',40,'center',7);
  }
  c.restore();
}

// === [7. 메인 게임 루프] ===
function loop(){
  if(oVault&&!oVault.classList.contains('hide')){vaultFrm++;drawVaultTrophyTree();}
  if(paused){requestAnimationFrame(loop);return;}
  const frozen=(st==='P'&&hitStop>0);
  if(frozen)hitStop--;else frm++;
  if(shk>0)shk--;c.save();
  if(shk>0)c.translate((Math.random()-0.5)*shk,(Math.random()-0.5)*shk);

  if(st==='TITLE'||st==='INTRO_DOOR'){
    drawTitleAndDoor();
    if(st==='INTRO_DOOR'&&--introDoorTm<=0)startTutorialDojo();
  }else if(st==='CUTSCENE'){updateCutscene();drawCutscene();}
  else if(st==='EP_DREAM'){drawDreamEpilogue();}
  else if(st==='EP_LEGEND'){drawLegendEpilogue();}
  else if(st==='EP_NOVICE'){drawNoviceHelipad();}
  else if(st==='END_NOVICE'){drawEscapeEnding();}
  else if(st==='END_BOSSRUSH'){drawBossRushEnding();}
  else if(st==='END_DREAM'||st==='END_LEGEND'){drawFinalEnding();}
  else if(st==='P'||st==='O'){
    const curAct=fls[fi].act,df=DIFFS[diffIdx];

    let slowSkip=false;
    if(st==='P'&&!frozen&&bossKoSlowTm>0){
      bossKoSlowTm--;bossKoSlowTick++;
      slowSkip=(bossKoSlowTick%3!==0);
    }
    if(st==='P'&&!frozen&&!slowSkip&&slowTm>0){
      slowTm--;slowAcc+=slowRate;
      if(slowAcc>=1-1e-6)slowAcc=Math.max(0,slowAcc-1);
      else slowSkip=true;
      if(slowTm<=0){slowRate=1;slowAcc=0;}
    }
    if(st==='P'&&!frozen&&camZoom>camZoomTarget){
      camZoom=Math.max(camZoomTarget,camZoom-camZoomStep);
      if(camZoom<=1){camZoom=1;camZoomTarget=1;}
    }
    if(ultFlashTm>0)ultFlashTm--;
    if(ultSpeedTm>0&&!frozen)ultSpeedTm--;
    if(st==='P'&&!frozen&&!slowSkip&&!(transFade&&transFade.phase==='out')){
      if(p.iv>0)p.iv--;if(p.speechTm>0)p.speechTm--;if(p.hurtTm>0)p.hurtTm--;if(warnSfxCd>0)warnSfxCd--;
      if(p.parryTm>0&&--p.parryTm<=0)p.slipMode=false;if(p.parryCd>0)p.parryCd--;if(p.counterTm>0&&--p.counterTm<=0)p.parryHealReady=false;
      if(p.flyCd>0)p.flyCd--;if(p.flyLandLag>0)p.flyLandLag--;
      if(p.dashTm<=0&&p.dashCd>0)p.dashCd--;
      dashBtns.forEach(b=>b.classList.toggle('cd',p.dashCd>0));
      if(p.tm>0&&!--p.tm){p.at=null;p.isCounterAnim=false;}
      if(!p.kdState&&Math.abs(p.vx)>0.1){p.x=Math.max(10,Math.min(754,p.x+p.vx));p.vx*=0.72}else if(!p.kdState)p.vx=0;
      let enemyStep=true;
      if(parrySlowTm>0){parrySlowTm--;parrySlowTick++;enemyStep=(parrySlowTick%4===0);}
      else{
        parrySlowTick=0;
        if(deflectSlowTm>0){deflectSlowTm--;deflectSlowTick++;enemyStep=(deflectSlowTick%2===0);}else deflectSlowTick=0;
      }
      if(parryRing&&--parryRing.tm<=0)parryRing=null;
      for(let i=dashGhosts.length-1;i>=0;i--)if(--dashGhosts[i].tm<=0)dashGhosts.splice(i,1);
      for(let i=ultGhosts.length-1;i>=0;i--)if(--ultGhosts[i].tm<=0)ultGhosts.splice(i,1);
      for(let i=enemyStepGhosts.length-1;i>=0;i--)if(--enemyStepGhosts[i].tm<=0)enemyStepGhosts.splice(i,1);
      for(let i=sparkList.length-1;i>=0;i--)if(--sparkList[i].tm<=0)sparkList.splice(i,1);
      for(let i=dustList.length-1;i>=0;i--){
        const d=dustList[i];d.x+=d.vx;d.y+=d.vy;d.r+=0.22;
        if(--d.tm<=0)dustList.splice(i,1);
      }

      if(p.dying>0){
        p.mv=0;updateKnockdown(p,true);
        if(p.kdState==='ground'){
          if(--p.dying<=0){
            st='O';parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;resetCamSlow();parryRing=null;Sound.playBgm('gameover');document.getElementById('fs').innerText=sc;
            if(bossRush.active){
              if(bossRush.coins>0){btnCont.classList.remove('hide');btnCont.innerText=T('rush.btn.continue');}
              else btnCont.classList.add('hide');
              if(btnRushRetry)btnRushRetry.classList.remove('hide');
            }else{
              if(coins>0){btnCont.classList.remove('hide');btnCont.innerText=T('game.btn.continue',{n:coins});}
              else btnCont.classList.add('hide');
              if(btnRushRetry)btnRushRetry.classList.add('hide');
            }
            o2.classList.remove('hide');
          }
        }else{p.dying=Math.max(34,p.dying-1);}
      }else if(p.kdState){
        p.mv=0;updateKnockdown(p,true);
      }else if(tut.active&&tut.skipDashTm>0){
        p.mv=0;
      }else if(p.ultTm>0){
        p.ultTm--;const spd=p.f*13;p.x=Math.max(10,Math.min(754,p.x+spd));bgX+=spd;
        if(p.ultTm%3===1){ultGhosts.push({x:p.x,y:p.y,f:p.f,tm:10,maxTm:10});if(ultGhosts.length>3)ultGhosts.shift();}
        const ub={x:p.f>0?p.x-20:p.x-90,y:p.y-10,w:145,h:90};
        ens.forEach(e=>{if(hit(ub,e))resolvePlayerHit(e,60,18,16,false)});
        if(bs&&hit(ub,bs))resolvePlayerHit(bs,60,12,10,true);
        if(tut.active&&tut.step>=6&&!tut.doorBroken&&!tut.skipDashTm&&p.x>=630&&p.f===1)triggerDoorBreak(false);
      }else if(p.dashTm>0){
        const spd=p.dashDir*DASH_SPD;p.x=Math.max(10,Math.min(754,p.x+spd));bgX+=spd;p.mv=1;
        if(p.dashTm%3===1){
          dashGhosts.push({x:p.x,y:p.y,f:p.f,tm:12});if(dashGhosts.length>3)dashGhosts.shift();
          spawnDust(p.x+p.w/2,p.y+p.h,-p.dashDir,2);
        }
        if(--p.dashTm<=0)p.dashCd=DASH_CD;
        if(!p.g){p.y+=p.vy;p.vy+=0.72;if(p.y>=305){p.y=305;p.g=1;p.vy=0;if(p.flyUsed){p.flyCd=Math.max(p.flyCd,28);p.flyUsed=false;}}}
      }else{
        const cr=k.ArrowDown&&p.g;p.mv=0;
        if(p.at==='fly'&&!p.g){const spd=p.flyDir*7.8;p.x=Math.max(10,Math.min(754,p.x+spd));bgX+=spd;p.mv=1;}
        else if(!cr&&!p.parryTm&&p.hurtTm<=4){
          const sp=p.at?2:4.6;
          if(k.ArrowLeft){p.x=Math.max(10,p.x-sp);p.f=-1;p.mv=1;bgX-=sp}
          if(k.ArrowRight){p.x=Math.min(754,p.x+sp);p.f=1;p.mv=1;bgX+=sp}
        }
        if(!p.g){p.y+=p.vy;p.vy+=0.72;if(p.y>=305){p.y=305;p.g=1;p.vy=0;if(p.at==='fly'||p.flyUsed){p.at=null;p.tm=0;p.isCounterAnim=false;p.flyUsed=false;p.flyLandLag=6;p.flyCd=28;spawnDust(p.x+p.w/2,380,-p.f,3);}}}
      }

      const effFi=getEffFi();
      if(tut.active){
        updateTutorialDojo(enemyStep);
      }else if(enemyStep){
        const maxOnScreen=diffIdx===0?3:(diffIdx===1?4:5),maxStrong=noviceEscStage>0?2:(diffIdx===0?1:(diffIdx===1?2:3));
        let aliveCnt=0,activeStrong=0;
        for(let i=0;i<ens.length;i++){
          if(ens[i].dying<=0){aliveCnt++;if(isStrongMinion(ens[i]))activeStrong++;}
        }
        if(spawnQueue.length>0&&!bs&&!door&&!branchMode){
          if(wavePause>0){
            if(aliveCnt===0&&wavePause>16)wavePause=16;
            wavePause--;
          }else if(aliveCnt<maxOnScreen&&ens.length<maxOnScreen+1){
            let pickIdx=-1;
            if(!isStrongMinion(spawnQueue[0])||activeStrong<maxStrong)pickIdx=0;
            else{
              for(let qi=1;qi<spawnQueue.length;qi++){
                if(!isStrongMinion(spawnQueue[qi])){pickIdx=qi;break;}
              }
            }
            if(pickIdx>=0){
              const needTm=aliveCnt===0?(diffIdx===0?18:12):(diffIdx===2?22:(diffIdx===1?30:46));
              if(++tm>=needTm){
                const [unit]=spawnQueue.splice(pickIdx,1);
                spawnLeft=spawnQueue.length;tm=0;
                spawnMinionFromSpec(unit,fi,effFi,df);
                if(unit.waveBreak)wavePause=unit.waveBreak;
                hud();
              }
            }
          }
        }
        if(spawnQueue.length<=0&&spawnLeft<=0&&!bs&&!door&&!branchMode&&!ens.length){
          if(noviceEscStage===1||noviceEscStage===2){
            healItem={x:460,y:344,w:32,h:32,act:4};
            door=1;
            hud();
          }else if(noviceEscStage===0&&!bossRush.active){
            spawnStageBoss();
            hud();
          }
        }
      }

      const hb=(!p.dying&&!p.kdState&&p.at)?(p.at==='fly'?{x:p.f>0?p.x+16:p.x-48,y:p.y+10,w:68,h:50}:p.at==='low'?{x:p.f>0?p.x+18:p.x-46,y:p.y+45,w:64,h:30}:{x:p.f>0?p.x+24:p.x-38,y:p.y+(p.at==='k'?28:12),w:50,h:32}):null;
      const pb={x:p.x+4,y:p.y+(k.ArrowDown&&p.g?32:0),w:p.w-8,h:p.h-(k.ArrowDown&&p.g?32:0)};

      if(!p.dying&&healItem&&hit(pb,healItem)){
        p.hp=Math.min(100,p.hp+df.heal);pHud.hpTrail=Math.max(pHud.hpTrail,p.hp);Sound.sfxHeal();addFx(p.x+18,p.y-12,`+${df.heal} HP!`,'#4ade80');healItem=null;
      }

      const mCdLimit=Math.max(5,14-Math.floor(effFi/3)+df.cdAdd),mWindup=26;
      for(let i=ens.length-1;i>=0;i--){
        let e=ens[i];
        const ms=MINION_TYPES[e.mType]||MINION_TYPES.standard;
        if(e.dying>0){
          if(enemyStep){
            updateKnockdown(e,false);
            if(e.kdState==='ground')e.dying--;
            else e.dying=Math.max(30,e.dying-1);
          }
          if(e.dying<=0){ens.splice(i,1);hud();}
          continue;
        }
        if(enemyStep){
          if(e.hitCd>0)e.hitCd--;if(e.gd>0)e.gd--;if(e.parryCd>0)e.parryCd--;if(e.hurtTm>0)e.hurtTm--;
          if(e.armorBroken>0)e.armorBroken--;if(e.armorFlash>0)e.armorFlash--;if(e.armorTxtCd>0)e.armorTxtCd--;if(e.retreatTm>0)e.retreatTm--;
          if(e.guardDecayTm>0){if(--e.guardDecayTm<=0)e.guardHits=0;}
          if(e.stepCd>0)e.stepCd--;
          if(e.chargeCd>0)e.chargeCd--;
          if(e.kdState){e.mv=0;e.stepTm=0;updateKnockdown(e,false);}
          else if(e.stepTm>0){
            const sSpd=e.stepKind==='crossup'?12.2:9.8;
            e.x=Math.max(16,Math.min(748,e.x+e.stepDir*sSpd));e.mv=1;e.hitCd=Math.max(e.hitCd,2);
            if(e.stepTm%2===1){
              enemyStepGhosts.push({x:e.x,y:e.y,w:e.w,h:e.h,f:e.f,tm:9,maxTm:9,col:e.isElite?'#fbbf24':'#38bdf8'});
              spawnDust(e.x+e.w/2,e.y+e.h,-e.stepDir,1);
            }
            if(--e.stepTm<=0){e.f=e.x>p.x?-1:1;if(e.stepKind==='crossup'){e.cd=99;if(e.isElite)e.crossupComboPending=true;}e.stepKind=null;}
          }else{
            if(Math.abs(e.vx)>0.1){e.x=Math.max(10,Math.min(760,e.x+e.vx));e.vx*=0.72}else e.vx=0;
            if(e.stun>0)e.stun--;
            else if(e.tutPassive){
              e.f=e.x>p.x?-1:1;e.mv=0;e.at=0;e.gd=0;
            }else if(e.tutGuardOnly){
              e.f=e.x>p.x?-1:1;e.mv=0;e.at=0;e.gd=30;
            }else if(e.gd<=0){
              if(e.at<=0){
                const wantF=e.x>p.x?-1:1;
                if(e.mType==='weapon'&&e.f!==wantF){
                  if((e.turnDelay||0)<=0)e.turnDelay=e.tutDummy?34:26;
                  else if(--e.turnDelay<=0)e.f=wantF;
                }else{
                  e.f=wantF;e.turnDelay=0;
                }
              }
              const spdM=(2.9+Math.min(2,effFi*0.12))*ms.spdMul+(e.isElite?0.25:0);
              const cdM=Math.max(e.isElite?3:4,mCdLimit+ms.cdOff-(e.isElite?(e.mType==='heavy'?4:3):0));
              const wM=Math.max(8,mWindup+ms.windOff);
              const dist=Math.abs((e.x+e.w/2)-(p.x+p.w/2)),onScr=(e.x>=2&&e.x<=762);
              const spStepCd=getSpeedStepCd(e.isElite);
              const spCrossTick=diffIdx===0?12:10;
              const spCrossProb=diffIdx===0?(e.isElite?0.48:0.30):(diffIdx===1?(e.isElite?0.60:0.42):(e.isElite?0.72:0.54));
              if(e.tutRhythm){
                if(e.at<=0){
                  if(dist>ms.rng){e.x=Math.max(24,Math.min(610,e.x+e.f*spdM));e.mv=1;}
                  else{
                    e.mv=0;
                    if((e.tutWaitTm||0)>0){e.tutWaitTm--;}
                    else{
                      e.atMax=34;e.at=34;e.cd=0;e.warned=false;e.atkStyle='punch';e.tutWaitTm=45;
                    }
                  }
                }else{e.mv=0;}
              }else if(e.tutPress){
                if(e.at<=0){
                  if(dist>ms.rng+6){e.x=Math.max(24,Math.min(610,e.x+e.f*spdM*0.58));e.mv=1;}
                  else{
                    e.mv=0;
                    if((e.tutWaitTm||0)>0){e.tutWaitTm--;}
                    else{
                      e.atMax=32;e.at=32;e.cd=0;e.warned=false;e.atkStyle='punch';e.tutWaitTm=52;
                    }
                  }
                }else{e.mv=0;}
              }else if(e.mType==='speed'&&e.at<=0&&(e.stepCd||0)<=0&&onScr&&dist>=75&&dist<=175&&frm%spCrossTick===0&&Math.random()<spCrossProb){
                e.stepTm=10;e.stepDir=e.f;e.stepKind='crossup';e.stepCd=spStepCd;e.hitCd=10;
                spawnDust(e.x+e.w/2,e.y+e.h,-e.f,4);
              }else if(e.isElite&&e.mType==='heavy'&&e.at<=0&&(e.chargeCd||0)<=0&&onScr&&dist>=80&&dist<=190){
                e.atMax=44;e.at=44;e.cd=0;e.warned=false;e.chargeActive=true;e.chargeCd=diffIdx===0?160:(diffIdx===1?115:85);e.atkStyle='heavy';e.mv=0;
              }else if(e.retreatTm>0&&e.at<=0){
                if(dist<95){e.x=Math.max(12,Math.min(755,e.x-e.f*spdM*0.55));e.mv=1;}
                else e.mv=0;
              }else if(e.mType==='weapon'&&e.turnDelay>0){
                e.mv=0;
              }else if(e.at<=0){
                if(dist>ms.rng||!onScr){e.x+=e.f*spdM;e.mv=1;}
                else{
                  e.mv=0;
                  if(++e.cd>cdM){
                    e.atMax=wM+5;e.at=e.atMax;e.cd=0;e.warned=false;e.guardHits=0;e.guardDecayTm=0;
                    if(e.isElite&&e.mType==='speed'&&e.crossupComboPending){e.crossupComboPending=false;e.comboLeft=1;}
                    e.atkStyle=(e.mType==='standard'||e.mType==='speed')?(Math.random()<0.42?'kick':'punch'):(e.mType==='weapon'?'weapon':'heavy');
                  }
                }
              }else{e.mv=0;}
            }
          }
        }
        if(!e.kdState&&e.stepTm<=0&&hb&&hit(hb,e))resolvePlayerHit(e,p.at==='fly'?26:p.at==='low'?20:p.at==='k'?21:14,p.at==='fly'?10:p.at==='low'?6:7,5,false);
        if(enemyStep&&!e.kdState&&e.stun<=0&&e.at>0){
          e.at--;
          if(e.chargeActive){
            if(e.at===28&&!e.warned){e.warned=true;Sound.sfxUnblockable();}
          }else if(((e.tutRhythm||e.tutPress)?e.at===18:e.at===15)&&!e.warned){
            e.warned=true;
            if(e.tutRhythm||e.tutPress||e.isElite||e.mType!=='standard'||e.f===p.f)playWarnSignal();
          }
          if(e.chargeActive){
            if(e.at>10&&e.at%4===0)spawnDust(e.x+e.w/2,e.y+e.h,-e.f,2);
            if(e.at>=5&&e.at<=10){e.x=Math.max(10,Math.min(754,e.x+e.f*9.5));if(e.at%2===1)spawnDust(e.x+e.w/2,e.y+e.h,-e.f,2);}
          }
          if(e.at===5){
            const ax=e.f>0?e.x+Math.round(e.w*0.5):e.x+Math.round(e.w*0.5)-ms.atkW;
            const ab={x:ax,y:e.y+ms.atkY,w:ms.atkW,h:ms.atkH};
            if(hit(ab,pb)&&!p.iv&&!p.dying&&!p.kdState){
              if(p.parryTm>0){
                onParrySuccess(e,false);
              }else{
                const actDmgMul=1+Math.floor(effFi/3)*0.10,rawD=ms.dmg*(e.isElite?1.25:1.0)*actDmgMul,mDmg=Math.max(1,Math.round(rawD*df.dmgMul)),isHeavyHit=(e.mType==='heavy');
                p.hp=tut.active?Math.max(1,p.hp-mDmg):(p.hp-mDmg);p.iv=isHeavyHit?42:26;p.tm=0;p.at=null;p.parryTm=0;p.slipMode=false;p.flyLandLag=0;p.flyUsed=false;p.isCounterAnim=false;
                if(tut.active&&tut.step>=2&&tut.step<=4){
                  setTutCallout('player','tut.call.avoidHit','#fca5a5',40);
                  if(++tut.hurtCnt>=2){
                    if(tut.step===2)setTutMasterHint('tut.hint.parry','warn');
                    else if(tut.step===3)setTutMasterHint('tut.hint.step','warn');
                    else if(tut.step===4)setTutMasterHint('tut.hint.flip','warn');
                  }
                }
                p.hurtZone=(e.atkStyle==='kick'||isHeavyHit)?'mid':(Math.random()<0.5?'high':'mid');
                spawnHitSpark(p.x+p.w/2,p.y+(p.hurtZone==='high'?20:38),isHeavyHit?'heavy':'small','#fde047');
                shk=Math.max(shk,isHeavyHit?7:4);pHud.shakeTm=9;pHud.trailHold=10;Sound.sfxHurt();
                if(!tut.active&&p.hp<=0){p.hp=0;p.dying=68;triggerKnockdown(p,e.f,'ko',true);Sound.stopBgm();}
                else if(isHeavyHit){hitStop=Math.max(hitStop,3);triggerKnockdown(p,e.f,'heavy',true);}
                else{p.hurtTm=12;p.vx=e.f*5;}
              }
            }
          }
          if(e.at===2&&!e.kdState&&e.dying<=0&&e.hp>0&&e.stun<=0&&e.isElite&&(e.comboLeft||0)>0){
            e.comboLeft--;
            const nextW=getEliteFollowupWindup(e.mType);
            e.atMax=nextW+5;e.at=e.atMax;e.f=e.x>p.x?-1:1;e.warned=false;
            e.atkStyle=e.mType==='weapon'?'weapon':'kick';
          }
          if(e.at===1&&e.mType==='speed'){
            if((e.stepCd||0)<=0&&Math.random()<0.55){
              e.stepTm=8;e.stepDir=-e.f;e.stepKind='back';e.stepCd=getSpeedStepCd(e.isElite);
              spawnDust(e.x+e.w/2,e.y+e.h,e.f,3);
            }else if(Math.random()<0.6){e.retreatTm=14;e.vx=-e.f*5.0;}
          }
          if(e.at===0)e.chargeActive=false;
        }
        if(tut.active&&e.x>610)e.x=610;
        if(e.hp<=0&&!e.dying){
          if(tut.active){
            e.hp=e.m;e.scored=false;
          }else{
            if(!e.scored){
              e.scored=true;
              if(e.isElite){sc+=200;p.ki=Math.min(100,p.ki+18);addFx(e.x+e.w/2,e.y-10,'+18 KI!','#fbbf24');}
              else{sc+=ms.score;p.ki=Math.min(100,p.ki+ms.ki);}
            }
            e.hp=0;e.dying=54;e.at=0;e.gd=0;e.stepTm=0;e.comboLeft=0;e.crossupComboPending=false;e.chargeActive=false;
            if(!e.kdState)triggerKnockdown(e,p.f,'ko',false);
            hud();
          }
        }
      }

      if(bs){
        if(bs.speechTm>0)bs.speechTm--;
        if(bs.dying>0){
          updateKnockdown(bs,false);
          if(bs.kdState==='ground')bs.dying--;
          else bs.dying=Math.max(42,bs.dying-1);
          if(bs.dying<=0){
            const dropX=Math.max(180,Math.min(580,bs.x));
            bs=null;sc+=600;p.ki=Math.min(100,p.ki+15);bossKoSlowTm=0;bossKoSlowTick=0;
            if(bossRush.active){
              recordBossRushTrophy(bossRush.round,bossRush.route);
              if(bossRush.round>=7){
                unlockBossRushClear();
                if(!bossRush.usedCoin){save.clears.noContinue=true;grantAchievement('undefeated');persistSave();syncVaultUI();}
                st='END_BOSSRUSH';
                Sound.playBgm(bossRush.route==='dream'?'ending_dream':'ending_legend');
                oEnd.classList.remove('hide');
                fl.innerText=T('rush.end.fl');
                document.getElementById('dt').innerText=T('rush.end.dt');
                syncDojoOverlays();
              }else{
                const maxHp=p.maxHp||100,beforeHp=p.hp;
                p.hp=Math.min(maxHp,p.hp+45);
                pHud.hpTrail=Math.max(pHud.hpTrail,p.hp);
                if(p.hp>beforeHp)pHud.healFlashTm=18;
                Sound.sfxHeal();
                addFx(p.x+18,p.y-12,'+45 HP!','#4ade80');
                if(bossRush.round===4){branchMode=1;p.x=382;p.f=1;fl.innerText=T('branch.fl');}
                else door=1;
                hud();
              }
            }else{
              if(noviceEscStage===3){healItem={x:dropX,y:344,w:32,h:32,act:curAct};door=1;hud();}
              else if(fls[fi].gateType==='branch'){
                if(diffIdx===0){
                  healItem=null;
                  playCutscene('act4_novice_kidnap',()=>{startNoviceEscapeRoom(1);});
                }else{
                  healItem=null;
                  playCutscene('act4_branch',()=>{
                    st='P';branchMode=1;p.x=382;p.f=1;
                    Object.assign(p,{y:305,vy:0,vx:0,g:1,mv:0,at:null,tm:0,ultTm:0,dashTm:0,parryTm:0});
                    healItem={x:445,y:344,w:32,h:32,act:4};
                    fl.innerText=T('branch.fl');
                    hud();
                  });
                }
              }else{healItem={x:dropX,y:344,w:32,h:32,act:curAct};door=1;hud();}
            }
          }
        }else{
          if(enemyStep){
            if(bs.hitCd>0)bs.hitCd--;if(bs.gd>0)bs.gd--;if(bs.parryCd>0)bs.parryCd--;if(bs.hurtTm>0)bs.hurtTm--;
            if(bs.sigCd>0)bs.sigCd--;
            if(bs.armorBroken>0)bs.armorBroken--;if(bs.armorFlash>0)bs.armorFlash--;if(bs.armorTxtCd>0)bs.armorTxtCd--;if(bs.stepCd>0)bs.stepCd--;
            if(bs.streakDecayTm>0)bs.streakDecayTm--;else bs.hitStreak=0;
            if(bs.phase2Tm>0){bs.phase2Tm--;bs.mv=0;}
            else if(bs.kdState){bs.mv=0;bs.stepTm=0;updateKnockdown(bs,false);}
            else if((bs.phantomTm||0)>0){
              bs.x=Math.max(10,Math.min(754,bs.x+bs.phantomDir*15));bs.mv=1;bs.hitCd=Math.max(bs.hitCd,2);
              if(bs.phantomTm===10||bs.phantomTm===8||bs.phantomTm===5||bs.phantomTm===2){
                enemyStepGhosts.push({x:bs.x,y:bs.y,w:bs.w,h:bs.h,f:bs.f,tm:12,maxTm:12,col:(bs.phantomTm===8||bs.phantomTm===2)?'#facc15':'#e0f2fe'});
                spawnDust(bs.x+bs.w/2,bs.y+bs.h,-bs.phantomDir,2);
              }
              if(--bs.phantomTm<=0){
                if(p.x<40)bs.x=Math.min(754,p.x+54);
                else if(p.x>720)bs.x=Math.max(10,p.x-54);
                else if((bs.phantomDir>0&&bs.x<p.x+32)||(bs.phantomDir<0&&bs.x>p.x-32)){
                  bs.x=Math.max(10,Math.min(754,p.x+bs.phantomDir*52));
                }
                bs.f=bs.x>p.x?-1:1;bs.mv=0;
                const pw=22;
                bs.atkKind='phantomCross';bs.comboLeft=bs.phase2?1:0;bs.atMax=pw+6;bs.at=bs.atMax;bs.warned=false;bs.cd=0;
              }
            }else if((bs.counterStanceTm||0)>0){
              bs.mv=0;
              if(--bs.counterStanceTm<=0){bs.sigRecoverTm=16;bs.sigRecoverBoost=false;}
            }else if((bs.sigRecoverTm||0)>0){
              if(Math.abs(bs.vx)>0.1){bs.x=Math.max(10,Math.min(750,bs.x+bs.vx));bs.vx*=0.68}else bs.vx=0;
              if(bs.stun>0)bs.stun--;
              bs.mv=0;bs.gd=0;
              if(--bs.sigRecoverTm<=0)bs.sigRecoverBoost=false;
            }else if(bs.stepTm>0){
              const bStSpd=bs.stepKind==='crossup'?13.0:10.5;
              bs.x=Math.max(18,Math.min(736,bs.x+bs.stepDir*bStSpd));bs.mv=1;bs.hitCd=Math.max(bs.hitCd,2);
              if(bs.stepTm%2===1){
                enemyStepGhosts.push({x:bs.x,y:bs.y,w:bs.w,h:bs.h,f:bs.f,tm:10,maxTm:10,col:bs.phase2?'#fbbf24':'#38bdf8'});
                spawnDust(bs.x+bs.w/2,bs.y+bs.h,-bs.stepDir,2);
              }
              if(--bs.stepTm<=0){bs.f=bs.x>p.x?-1:1;if(bs.stepKind==='crossup')bs.cd=99;bs.stepKind=null;}
            }else{
              if(Math.abs(bs.vx)>0.1){bs.x=Math.max(10,Math.min(750,bs.x+bs.vx));bs.vx*=0.68}else bs.vx=0;
              if(bs.stun>0)bs.stun--;
              else if(bs.gd<=0){
                if(bs.at<=0)bs.f=bs.x>p.x?-1:1;
                const baseRng=bs.type==='kareem'?62:56,baseCd=Math.max(4,12-Math.floor(effFi/3)+df.cdAdd);
                const bCdLimit=Math.max(bs.phase2?3:4,Math.round(baseCd*(bs.tier?bs.tier.cdMul:1)*(bs.phase2?0.75:1)));
                const bSpd=Math.min(df.spdCap,(3.4+Math.min(2.2,effFi*0.12))*df.spdMul*(bs.phase2?1.08:1));
                const dist=Math.abs(bs.x-p.x),prof=bs.profile||{},effRng=baseRng+(prof.longRange||0);
                if(bs.at<=0){
                  const bSpecTick=diffIdx===0?14:(diffIdx===1?10:8);
                  if((bs.sigCd||0)<=0&&dist>=95&&dist<=220&&frm%bSpecTick===0&&tryStartBossSignature(bs,df,dist,true)){
                    bs.mv=0;
                  }else if((bs.sigCd||0)<=0&&dist<=135&&frm%bSpecTick===0&&tryStartBossSignature(bs,df,dist,false)){
                    bs.mv=0;
                  }else if(prof.hasSpeed&&(bs.stepCd||0)<=0&&dist>=85&&dist<=195&&frm%bSpecTick===0&&Math.random()<((bs.phase2?0.42:0.28)*(diffIdx===0?0.65:diffIdx===2?1.25:1))){
                    const scd=Math.round((prof.stepCd||155)*(bs.phase2?0.75:1)*(diffIdx===0?1.3:diffIdx===2?0.8:1));
                    bs.stepTm=10;bs.stepDir=bs.f;bs.stepKind='crossup';bs.stepCd=scd;bs.hitCd=10;bs.mv=1;
                    spawnDust(bs.x+bs.w/2,bs.y+bs.h,-bs.f,4);
                  }else if(dist>baseRng&&dist<=185&&prof.dashChance&&++bs.cd>bCdLimit&&Math.random()<(prof.dashChance+(bs.phase2?0.12:0))){
                    bs.mv=0;startBossAttack(bs,df,dist,baseRng);
                  }else if(dist>effRng){bs.x+=bs.f*bSpd;bs.mv=1;}
                  else{bs.mv=0;if(++bs.cd>bCdLimit){if(!tryStartBossSignature(bs,df,dist,false))startBossAttack(bs,df,dist,baseRng);}}
                }else{bs.mv=0;}
              }
            }
          }
          if(!bs.kdState&&bs.stepTm<=0&&(bs.phantomTm||0)<=0&&bs.phase2Tm<=0&&hb&&hit(hb,bs)){
            const bStn=(p.at==='fly'||p.at==='low')?10:8;
            resolvePlayerHit(bs,p.at==='fly'?23:p.at==='low'?17:p.at==='k'?18:12,p.at==='fly'?7:3,bStn,true);
          }
          if(!bs.isMiniBoss&&bs.hp>0&&bs.hp<=bs.m*0.5&&!bs.phase2&&!bs.dying){
            clearBossSignature(bs);
            bs.phase2=true;bs.phase2Tm=26;bs.stun=0;bs.kdState=null;bs.y=380-bs.h;bs.vy=0;bs.at=0;bs.gd=0;bs.hitCd=26;bs.hitStreak=0;bs.guardHits=0;bs.stepTm=0;
            if(Math.abs((p.x+p.w/2)-(bs.x+bs.w/2))<115)p.vx=(p.x<bs.x?-1:1)*7.5;
            bs.speechKey=bs.profile?.p2Key||'boss.default.p2';bs.speech=T(bs.speechKey);bs.speechTm=85;
            shk=Math.max(shk,10);flashTm=8;Sound.sfxBreak();
            spawnHitSpark(bs.x+bs.w/2,bs.y+bs.h*0.45,'heavy','#ef4444');
            parryRing={x:bs.x+bs.w/2,y:bs.y+bs.h*0.45,tm:20,maxTm:20,target:bs,col:'#ef4444'};
            addFx(bs.x+bs.w/2,bs.y-18,'PHASE 2!','#fbbf24',1);
          }
          if(enemyStep&&!bs.kdState&&bs.phase2Tm<=0&&bs.stun<=0&&bs.at>0){
            bs.at--;
            if(bs.atkKind==='unblockable'&&bs.at===34&&!bs.unblockWarned){bs.unblockWarned=true;Sound.sfxUnblockable();}
            if(bs.at===16&&!bs.warned&&bs.atkKind!=='unblockable'){bs.warned=true;playWarnSignal();}
            if(bs.atkKind==='dashAtk'){
              if(bs.at>10&&bs.at%4===0)spawnDust(bs.x+bs.w/2,bs.y+bs.h,-bs.f,2);
              if(bs.at>=5&&bs.at<=9){bs.x=Math.max(10,Math.min(750,bs.x+bs.f*10.5));if(bs.at%2===1)spawnDust(bs.x+bs.w/2,bs.y+bs.h,-bs.f,2);}
            }
            if(bs.at===6){
              const isUnblock=(bs.atkKind==='unblockable');
              const aw=isUnblock?115:((bs.atkKind==='long'||bs.atkKind==='dashAtk')?86:(bs.type==='kareem'?76:66));
              const ab={x:isUnblock?(bs.f>0?bs.x+12:bs.x+bs.w-12-aw):(bs.f>0?bs.x+18:bs.x+bs.w-18-aw),y:isUnblock?(bs.y+bs.h-70):(bs.y+20),w:aw,h:isUnblock?68:55};
              if(isUnblock){
                shk=Math.max(shk,14);Sound.sfxBreak();
                spawnDust(bs.x+bs.w/2+bs.f*48,380,bs.f,8);
                spawnHitSpark(bs.x+bs.w/2+bs.f*52,360,'heavy','#c084fc');
              }
              if(hit(ab,pb)&&!p.iv&&!p.dying&&!p.kdState){
                if(p.parryTm>0&&!isUnblock){
                  onParrySuccess(bs,true);
                }else{
                  const isHeavy=(isUnblock||bs.atkKind==='delay'||bs.atkKind==='dashAtk');
                  const mul=(isUnblock?1.35:(bs.atkKind==='delay'?1.25:1));
                  const tierDmg=bs.tier?bs.tier.dmgMul:1;
                  const rawDmg=Math.max(1,Math.round((12+Math.min(10,effFi))*df.dmgMul*tierDmg*mul));
                  p.hp-=rawDmg;p.iv=isHeavy?46:28;p.tm=0;p.at=null;p.parryTm=0;p.slipMode=false;p.flyLandLag=0;p.flyUsed=false;p.isCounterAnim=false;
                  p.hurtZone=(['shaomi','mrkarate','masterkarate','jihanjai','kareem','jackie','jetli'].includes(bs.type))?'mid':'high';
                  spawnHitSpark(p.x+p.w/2,p.y+(p.hurtZone==='high'?20:38),isHeavy?'heavy':'small',isUnblock?'#c084fc':'#fde047');
                  if(isUnblock)addFx(p.x+p.w/2,p.y-14,'UNBLOCKABLE!','#c084fc',1);
                  shk=Math.max(shk,isUnblock?14:(isHeavy?7:4));pHud.shakeTm=9;pHud.trailHold=10;Sound.sfxHurt();
                  if(p.hp<=0){p.hp=0;p.dying=68;triggerKnockdown(p,bs.f,'ko',true);Sound.stopBgm();}
                  else if(isHeavy){hitStop=Math.max(hitStop,3);triggerKnockdown(p,bs.f,'heavy',true);}
                  else{p.hurtTm=12;p.vx=bs.f*5;}
                }
              }
            }
            if(bs.at===2){
              if((bs.atkKind==='combo'||bs.atkKind==='phantomCross')&&bs.comboLeft>0){
                bs.comboLeft--;
                const nextW=bs.atkKind==='phantomCross'?19:Math.max(18,Math.round(df.bossWindup*0.72));
                bs.atMax=nextW+6;bs.at=bs.atMax;bs.f=bs.x>p.x?-1:1;bs.warned=false;
              }else if(bs.backstepPending){
                bs.backstepPending=false;bs.vx=-bs.f*13;spawnDust(bs.x+bs.w/2,bs.y+bs.h,bs.f,4);
              }
            }
            if(bs.at===0){
              if(bs.atkKind==='unblockable'){bs.sigRecoverTm=36;bs.sigRecoverBoost=true;bs.gd=0;}
              bs.atkKind='normal';bs.backstepPending=false;bs.unblockWarned=false;
            }
          }
          if(bs.hp<=0){
            clearBossSignature(bs);
            const deathKey=bs.deathKey||('stg.'+fi+'.death');
            bs.hp=0;bs.dying=95;bs.speechKey=deathKey;bs.speech=T(deathKey);bs.speechTm=95;bs.stepTm=0;
            bossKoSlowTm=22;bossKoSlowTick=0;resetCamSlow();
            if(!bs.kdState||bs.kdState==='rise')triggerKnockdown(bs,p.f,p.at==='ult'?'dragon':(p.at==='fly'?'somersault':'ko'),false);
            Sound.stopBgm();Sound.sfxBossKO();hitStop=Math.max(hitStop,5);parrySlowTm=0;parrySlowTick=0;deflectSlowTm=0;deflectSlowTick=0;hud();
          }
        }
      }

      if(tut.active){
        if(p.hp<1)p.hp=1;
      }else if(p.hp<=0&&!p.dying){
        p.hp=0;p.dying=68;triggerKnockdown(p,-p.f,'ko',true);Sound.stopBgm();
      }
      if(pHud.shakeTm>0)pHud.shakeTm--;
      if(pHud.healFlashTm>0)pHud.healFlashTm--;
      if(pHud.trailHold>0)pHud.trailHold--;
      else if(pHud.hpTrail>p.hp)pHud.hpTrail=Math.max(p.hp,pHud.hpTrail-0.9);
      else pHud.hpTrail=p.hp;
      if(bs){
        if(bsHud.ref!==bs)bsHud={hpTrail:bs.hp,trailHold:0,shakeTm:0,ref:bs};
        if(bsHud.shakeTm>0)bsHud.shakeTm--;
        if(bsHud.trailHold>0)bsHud.trailHold--;
        else if(bsHud.hpTrail>bs.hp)bsHud.hpTrail=Math.max(bs.hp,bsHud.hpTrail-Math.max(1.2,bs.m*0.008));
        else bsHud.hpTrail=bs.hp;
      }else bsHud.ref=null;
    }

    c.save();
    if(camZoom>1){
      const co=getClampedCamOffset(camZoom,camFocusX,camFocusY);
      c.translate(co.tx,co.ty);c.scale(camZoom,camZoom);
    }
    if(tut.active){
      drawTutorialDojoBg();
      drawTutorialMaster(tut.mode==='story');
      drawTutorialDoor();
    }else{
      if(noviceEscStage>0)drawEscapeTerminalBg(bgX);
      else drawBg(fi);
      if(branchMode)drawBranchMirrors();
      else if(door)drawGate(getCurrentGateType(),getCurrentGateLabel());
    }
    if(healItem)drawHealItem(healItem);

    if(parrySlowTm>0||deflectSlowTm>0){
      const isDeflect=parrySlowTm<=0&&deflectSlowTm>0;
      c.fillStyle=isDeflect?'rgba(0,12,28,0.35)':'rgba(0,0,0,0.45)';c.fillRect(0,0,800,450);
      const spot=(sx,sy,r)=>{
        const g=c.createRadialGradient(sx,sy,8,sx,sy,r);
        if(isDeflect){g.addColorStop(0,'rgba(224,242,254,0.30)');g.addColorStop(0.55,'rgba(56,189,248,0.12)');g.addColorStop(1,'rgba(56,189,248,0)');}
        else{g.addColorStop(0,'rgba(254,240,138,0.32)');g.addColorStop(0.55,'rgba(251,191,36,0.12)');g.addColorStop(1,'rgba(251,191,36,0)');}
        c.fillStyle=g;c.beginPath();c.arc(sx,sy,r,0,7);c.fill();
      };
      c.save();c.globalCompositeOperation='lighter';
      spot(p.x+p.w/2,p.y+p.h/2,95);
      if(parryRing&&parryRing.target&&parryRing.target.hp>0)spot(parryRing.target.x+parryRing.target.w/2,parryRing.target.y+parryRing.target.h/2,105);
      c.restore();
    }

    enemyStepGhosts.forEach(g=>{
      const ga=Math.max(0.08,g.tm/(g.maxTm||10)*0.48),col=g.col||'#38bdf8',sc=g.h/75;
      c.save();c.globalAlpha=ga;c.translate(g.x+g.w/2,g.y+g.h);c.scale(g.f*sc,sc);
      c.fillStyle=col;c.strokeStyle=col;c.lineCap='round';c.lineJoin='round';
      c.beginPath();c.arc(10,-57,5.2,0,7);c.fill();
      c.beginPath();c.moveTo(-4,-50);c.lineTo(14,-49);c.lineTo(5,-29);c.lineTo(-9,-30);c.closePath();c.fill();
      c.lineWidth=5.2;c.beginPath();
      c.moveTo(2,-32);c.lineTo(-14,-18);c.lineTo(-24,-5);
      c.moveTo(5,-31);c.lineTo(17,-18);c.lineTo(13,-3);
      c.stroke();
      c.lineWidth=4.0;c.beginPath();
      c.moveTo(-3,-48);c.lineTo(-17,-38);c.lineTo(-25,-31);
      c.moveTo(10,-47);c.lineTo(-1,-37);c.lineTo(-9,-30);
      c.stroke();
      c.strokeStyle='#e0f2fe';c.lineWidth=1.5;c.beginPath();
      c.moveTo(-32,-48);c.lineTo(-10,-48);
      c.moveTo(-36,-33);c.lineTo(-12,-33);
      c.moveTo(-28,-18);c.lineTo(-12,-18);
      c.stroke();
      c.restore();
    });
    ens.forEach(e=>{
      const ea=e.dying>0&&e.kdState==='ground'?Math.max(0,e.dying/32):1;
      const baseRx=e.mType==='heavy'?25:(e.mType==='speed'?16:19);
      const sRx=e.kdState==='ground'?(e.mType==='heavy'?33:28):Math.round(baseRx*(e.isElite?1.07:1));
      drawGroundShadow(e.x+e.w/2,380,sRx,Math.max(0,380-(e.y+e.h)),ea);
      drawMinion(e.x,e.y,e.w,e.h,e.f,curAct,e.at,e.mv,e.stun,e.gd,e.atMax,e.isElite,e);
      if(e.chargeActive&&e.at<=28&&e.at>5&&!e.kdState&&e.stun<=0&&e.dying<=0)drawAvoidFrontMark(e,T('warn.charge'));
      if(isWeaponGuardActive(e)&&(e.guardHits||0)===2)drawWeaponWarnMark(e);
      if(e.dying<=0){
        c.fillStyle='#334155';c.fillRect(e.x,e.y-12,e.w,4);
        const barCol=e.isElite?'#f59e0b':(e.mType==='heavy'?'#ea580c':'#ef4444');
        c.fillStyle=barCol;c.fillRect(e.x,e.y-12,e.w*(Math.max(0,e.hp)/e.m),4);
        if(e.isElite){
          c.strokeStyle='#fbbf24';c.lineWidth=1;c.strokeRect(e.x,e.y-12,e.w,4);
          c.fillStyle='#fbbf24';c.font='bold 11px sans-serif';c.textAlign='left';c.fillText('★',e.x+e.w+2,e.y-6);
        }else if(e.mType==='heavy'){
          c.strokeStyle=(e.armorBroken||0)>0?'#38bdf8':'#cbd5e1';c.lineWidth=1;c.strokeRect(e.x,e.y-12,e.w,4);
        }
      }
    });
    if(bs){
      const ba0=bs.dying>0&&bs.kdState==='ground'?Math.max(0,bs.dying/42):1;
      drawGroundShadow(bs.x+bs.w/2,380,bs.kdState==='ground'?34:24,Math.max(0,380-(bs.y+bs.h)),ba0);
      drawBoss(bs);drawBossSignatureOverlays(bs);if(bs.speechTm>0)drawBubble(bs.x+bs.w/2,bs.y-8,bs.speechKey?T(bs.speechKey):bs.speech);
    }
    drawDustEffects();
    dashGhosts.forEach(g=>drawHero(g.x,g.y,p.w,p.h,g.f,null,0,1,0,0,Math.max(0.08,g.tm/16*0.42),0,1));
    ultGhosts.forEach(g=>{
      const ga=Math.max(0.14,g.tm/g.maxTm*0.44);
      c.save();c.globalAlpha=ga*0.55;c.fillStyle='#facc15';
      c.beginPath();c.ellipse(g.x+p.w/2,g.y+p.h*0.42,34,12,0,0,7);c.fill();c.restore();
      drawHero(g.x,g.y,p.w,p.h,g.f,'ult',0,0,0,0,ga,0,0,0,null);
    });
    const pa0=p.dying>0&&p.kdState==='ground'?Math.max(0,p.dying/34):1;
    drawGroundShadow(p.x+p.w/2,380,p.kdState==='ground'?28:20,Math.max(0,380-(p.y+p.h)),pa0);
    if(p.dying>0||!(p.iv>0&&frm%4<2&&p.ultTm<=0&&p.at!=='fly')||p.dashTm>0)drawHero(p.x,p.y,p.w,p.h,p.f,p.at,k.ArrowDown&&p.g,p.mv,p.parryTm,p.ultTm,1,p.counterTm,p.dashTm,p.tm,p);
    if(p.dying<=0&&!p.kdState)drawHeroOverheadMark(p.x+p.w/2,p.y-16,1);
    drawUltCastFlash();
    drawSparkEffects();
    if(parryRing){
      const prog=1-parryRing.tm/parryRing.maxTm,al=Math.max(0,1-prog),ringCol=parryRing.col||'#38bdf8';
      c.save();
      [14+prog*66,8+prog*46,4+prog*26].forEach((rad,idx)=>{
        c.globalAlpha=al*(idx===1?0.95:0.72);
        c.strokeStyle=idx===1?'#ffffff':ringCol;c.lineWidth=idx===1?3.2:2.2;
        c.beginPath();c.arc(parryRing.x,parryRing.y,rad,0,7);c.stroke();
      });
      c.restore();
    }
    if(p.speechTm>0)drawBubble(p.x+p.w/2,p.y-8,p.speech,'#fef08a','#7f1d1d');
    if(tut.active&&tut.mode==='story')drawTutorialCallouts();

    for(let i=fxList.length-1;i>=0;i--){
      const fx=fxList[i];if(!frozen){fx.tm--;fx.y-=0.6;}
      c.save();c.globalAlpha=Math.min(1,fx.tm/12);
      if(fx.spark){
        const sy=fx.y+10,rOut=11+(24-fx.tm)*0.65,rIn=5+(24-fx.tm)*0.22;
        c.beginPath();
        for(let p0=0;p0<12;p0++){
          const a=p0*Math.PI/6+frm*0.08,rad=p0%2===0?rOut:rIn;
          const px0=fx.x+Math.cos(a)*rad,py0=sy+Math.sin(a)*rad;
          if(p0===0)c.moveTo(px0,py0);else c.lineTo(px0,py0);
        }
        c.closePath();
        c.fillStyle=fx.col;c.fill();c.strokeStyle='#020617';c.lineWidth=2.4;c.stroke();
        c.fillStyle='#ffffff';c.beginPath();c.arc(fx.x,sy,4.2,0,7);c.fill();
        for(let s=0;s<6;s++){
          const a=s*1.05+frm*0.18,r=(24-fx.tm)*1.45;
          drawOutLimb(fx.x+Math.cos(a)*8,sy+Math.sin(a)*8,fx.x+Math.cos(a)*(14+r),sy+Math.sin(a)*(14+r),2.2,fx.col);
        }
      }
      const bigCall=/PARRY|SLIP|COUNTER|BREAK|DEFLECT|CLASH/.test(fx.txt),isCtrCall=(fx.txt==='COUNTER!');
      drawArcadeText(fx.txt,fx.x,fx.y,fx.col,isCtrCall?20:(bigCall?18:14),'center',isCtrCall?5:(bigCall?4.5:3.5));
      c.restore();
      if(fx.tm<=0)fxList.splice(i,1);
    }
    c.restore();
    if(ultSpeedTm>0)drawUltSpeedLines();

    if(st==='P'||st==='O'){
      drawCombatHud();
      if(tut.active&&tut.mode==='story')drawTutorialHud();
      if(branchMode)branchBannerAlpha=Math.min(1,branchBannerAlpha+0.04);
      else if(branchBannerFade>0)branchBannerFade=Math.max(0,branchBannerFade-0.04);
      drawBranchBanner(branchMode?branchBannerAlpha:branchBannerFade);
      if(bs&&bs.dying>55)drawArcadeText('K.O.!',400,145,'#ef4444',38,'center',6);

      if(actBanner>0){
        const el=105-actBanner,al=Math.min(1,el<14?el/14:(actBanner<20?actBanner/20:1));
        actBanner--;
        c.save();c.globalAlpha=al;
        c.fillStyle='rgba(2,6,23,0.72)';c.beginPath();c.roundRect(220,62,360,44,22);c.fill();
        c.fillStyle=noviceEscStage>0?'#ef4444':(bossRush.active?'#fbbf24':fls[fi].c);c.fillRect(240,83,16,2.5);c.fillRect(544,83,16,2.5);
        c.fillStyle='#94a3b8';c.font='bold 10px sans-serif';c.textAlign='center';c.fillText('ZONE TRANSITION',400,76);
        c.fillStyle='#fef3c7';c.font='bold 15px sans-serif';c.fillText(noviceEscStage>0?T('esc.zone.'+noviceEscStage):(bossRush.active?T('rush.banner',{r:bossRush.round,name:getStageLoc(fi)}):getStageLoc(fi)),400,97,320);
        c.restore();
      }
      drawBossBanner();
    }
  }

  if(flashTm>0){flashTm--;c.fillStyle=`rgba(255,255,255,${flashTm/18})`;c.fillRect(0,0,800,450);}
  if(transFade){
    if(transFade.phase==='out'){
      transFade.alpha=Math.min(1,transFade.alpha+1/12);
      if(transFade.alpha>=1){const fn=transFade.onMid;transFade.onMid=null;transFade.phase='in';if(fn)fn();}
    }else{
      transFade.alpha=Math.max(0,transFade.alpha-1/12);
    }
    if(transFade){
      c.fillStyle=`rgba(2,6,23,${transFade.alpha.toFixed(3)})`;c.fillRect(0,0,800,450);
      if(transFade.phase==='in'&&transFade.alpha<=0)transFade=null;
    }
  }
  c.restore();requestAnimationFrame(loop);
}
if(window.SbdLang){
  const syncGameLang=()=>{
    document.title=T('game.pageTitle');
    syncMuteUI();
    syncDevJumpLabels();
    syncVaultUI();
    renderActiveToast();
    hud();
    if(st==='P'&&!tut.active){
      fl.innerText=bossRush.active?(branchMode?T('branch.fl'):getBossRushFlText()):(noviceEscStage>0?T('esc.fl.'+noviceEscStage):(branchMode?T('branch.fl'):getStageName(fi)));
      if(bs&&bs.speechKey)bs.speech=T(bs.speechKey);
      if(bossBanner){
        if(bossBanner.tagKey)bossBanner.tag=T(bossBanner.tagKey);
        if(bossBanner.titleKey)bossBanner.sub=T(bossBanner.titleKey);
        else if(bossBanner.type)bossBanner.sub=getBossTitle(bossBanner.type);
      }
    }else if(st==='CUTSCENE'){
      document.getElementById('dt').innerText=T('cs.dt');
    }else if(st==='END_BOSSRUSH'){
      fl.innerText=T('rush.end.fl');
      document.getElementById('dt').innerText=T('rush.end.dt');
    }else if(st==='EP_DREAM'){
      fl.innerText=T('ep.dream.fl');
      document.getElementById('dt').innerText=T('ep.dream.dt');
      if(epIntro&&epIntro.titleKey){epIntro.title=T(epIntro.titleKey);epIntro.sub=T(epIntro.subKey);}
    }else if(st==='EP_LEGEND'){
      fl.innerText=T('ep.legend.fl');
      document.getElementById('dt').innerText=T('ep.legend.dt');
      if(epIntro&&epIntro.titleKey){epIntro.title=T(epIntro.titleKey);epIntro.sub=T(epIntro.subKey);}
    }else if(st==='EP_NOVICE'){
      fl.innerText=T('ep.novice.fl');
      document.getElementById('dt').innerText=T('ep.novice.dt');
      if(epIntro&&epIntro.titleKey){epIntro.title=T(epIntro.titleKey);epIntro.sub=T(epIntro.subKey);}
    }
  };
  SbdLang.applyDom();
  document.title=T('game.pageTitle');
  syncDevJumpLabels();
  SbdLang.onChange(syncGameLang);
}
syncMuteUI();
applyCtrlCfg();
(function initFsQuickBtn(){
  const btn=document.getElementById('fsQuickBtn');
  if(!btn)return;
  const el=document.documentElement;
  if(el&&(el.requestFullscreen||el.webkitRequestFullscreen))btn.classList.remove('hide');
})();
goTitle();
loop();
