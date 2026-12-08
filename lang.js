(function(global){
  'use strict';

  const STORAGE_KEY='sbd_lang';
  const DICT={
    ko:{
      // Lobby (index.html)
      'lobby.title':'SBD 아케이드',
      'lobby.nav.home':'🏠 홈',
      'lobby.nav.games':'🕹️ 게임 목록',
      'lobby.nav.info':'ℹ️ 안내',
      'lobby.home.heading':'환영합니다! SBD 아케이드입니다 👋',
      'lobby.home.desc':'직접 기획하고 제작한 오리지널 웹 미니게임들을 즐길 수 있는 공간입니다.<br>아래 게임 목록에서 원하는 오락기를 선택해 보세요!',
      'lobby.home.cta':'🕹️ 게임 목록 보기',
      'lobby.game.fist.desc':'전설의 무술가와 함께 주먹의 길을 떠나보세요.',
      'lobby.game.play':'게임 실행 ▶',
      'lobby.game.soon.title':'신작 오락기 준비 중',
      'lobby.game.soon.desc1':'새로운 장르의 미니게임이 곧 입고될 예정입니다.',
      'lobby.game.soon.desc2':'다음 도전 과제가 이곳에 추가될 예정입니다.',
      'lobby.game.soon.btn':'출시 예정',
      'lobby.info.heading':'ℹ️ SBD 아케이드 안내',
      'lobby.info.desc1':'SBD 아케이드는 별도 설치 없이 브라우저에서 바로 즐길 수 있는 개인 제작 아케이드 게임 공간입니다.<br>PC 키보드와 모바일 터치 환경을 모두 지원하며, 앞으로 다양한 장르의 신작 미니게임이 순차적으로 업데이트됩니다.',
      'lobby.info.desc2':'• 각 게임의 상세 조작법과 규칙은 게임 실행 화면 상단의 <b>[📖 조작 안내]</b> 버튼에서 확인하실 수 있습니다.',
      'lobby.info.cta':'🕹️ 게임 목록으로',

      // Game Static UI (dragon.html)
      'game.pageTitle':'The Way of the Fist - SBD 아케이드',
      'game.btn.lobby':'← 로비',
      'game.btn.help':'📖 조작',
      'game.btn.ctrl':'⚙️ 조작 설정',
      'game.btn.dojo':'🥋 수련장',
      'game.btn.fs':'⛶ 전체화면',
      'game.btn.sfx':'🔊 소리',
      'game.btn.muted':'🔇 음소거',
      'game.btn.exit':'✕ 나가기',
      'game.btn.freeDojo':'🥋 자유 수련장',
      'game.btn.tutSkip':'⏭ 바로 출격 (ENTER)',
      'game.btn.closeResume':'닫고 계속하기',
      'game.btn.continueShort':'🪙 이어하기',
      'game.btn.continue':'🪙 이어하기 (남은 코인: {n} · 점수 0 리셋)',
      'game.btn.toTitleRestart':'타이틀로 (처음부터)',
      'game.btn.toTitle':'타이틀로 돌아가기',
      'game.jump':'점프:',
      'game.hud.score':'점수:',
      'game.hud.hi':'최고:',

      // Practice Bar
      'prac.passive':'샌드백',
      'prac.rhythm':'패링',
      'prac.weapon':'무기',
      'prac.heavy':'덩치',
      'prac.speed':'스피드',
      'prac.ki':'⚡ KI 100%',
      'prac.exit':'✕ 나가기',

      // Gamepad Buttons
      'pad.ult':'🐉(Q)<br>드래곤킥',
      'pad.guard':'⚡패링<br>(C)',
      'pad.dash':'💨스텝<br>(Shift)',
      'pad.punch':'주먹<br>(Z)',
      'pad.kick':'발차기<br>(X)',

      // Help Popup (#oHelp)
      'help.title':'📖 The Way of the Fist 조작 안내',
      'help.basic':'<b style="color:#f8fafc">기본 조작:</b> 이동 <b>← →</b> / 점프·입장 <b>↑</b> / 앉기·안식 <b>↓</b> / 주먹 <b>Z</b> / 발차기 <b>X</b> / 패링(흘려치기) <b>C</b> / 회피 스텝 <b>Shift</b> / 드래곤킥 <b>Q</b>',
      'help.titleTip':'• <b style="color:#fbbf24">타이틀:</b> ← → 로 난이도(입문·숙련·고수) 선택 후 Z 또는 X로 시작',
      'help.step':'• <b style="color:#2dd4bf">STEP (회피 스텝 · Shift):</b> 짧은 무적·통과 보법으로 구석 탈출 및 패턴 회피 (쿨타임 1.0초 · 패링 성공 시 즉시 초기화)',
      'help.parry':'• <b style="color:#38bdf8">PARRY (흘려치기 · C):</b> 적 공격 직전 C를 짧게 눌러 쳐내면 노데미지 + 슬로우 + <b>COUNTER (1.5배)</b> 반격 기회',
      'help.clash':'• <b style="color:#fde047">CLASH (상쇄):</b> 정면 기본기(Z/X)가 적 공격과 겹치면 노데미지 + 적 경직 + KI 보너스',
      'help.break':'• <b style="color:#f97316">BREAK (파훼):</b> 적이 가드를 올리면 <b>하단(↓+Z/X)</b>이나 <b>날아차기(↑+Z/X)</b>로 파훼',
      'help.mobile':'• <b style="color:#4ade80">모바일 팁:</b> 상단 <b>[⛶ 전체화면]</b>을 누르면 반투명 게임패드로 쾌적하게 즐길 수 있습니다!',
      'help.continue':'• <b style="color:#38bdf8">컨티뉴:</b> 코인 사용 시 현재 스테이지 풀피 부활 (점수는 0으로 초기화)',

      // Control Settings Popup (#oCtrl)
      'ctrl.title':'⚙️ 조작 설정',
      'ctrl.moveMode':'이동 방식',
      'ctrl.dpad':'➕ 십자키',
      'ctrl.stick':'🕹️ 원형 스틱',
      'ctrl.btnScale':'공격 버튼 크기',
      'ctrl.scaleSm':'작게 (85%)',
      'ctrl.scaleMd':'보통 (100%)',
      'ctrl.scaleLg':'크게 (115%)',
      'ctrl.stickSens':'스틱 민감도',
      'ctrl.sensLow':'둔감',
      'ctrl.sensNormal':'보통',
      'ctrl.sensHigh':'민감',
      'ctrl.padOpacity':'패드 투명도',
      'ctrl.opHigh':'선명 (100%)',
      'ctrl.opNormal':'보통 (75%)',
      'ctrl.opLow':'은은하게 (45%)',
      'ctrl.leftHand':'좌우 반전 (왼손잡이)',
      'ctrl.vibrate':'터치 진동',
      'ctrl.reset':'↺ 기본값 초기화',

      // Title & Difficulties
      'diff.0.name':'입문',
      'diff.0.desc':'코인 10개 · 회복 +60 · 스토리를 즐기는 입문 코스',
      'diff.1.name':'숙련',
      'diff.1.desc':'코인 8개 · 회복 +45 · 공방을 익히는 정통 아케이드',
      'diff.2.name':'고수',
      'diff.2.desc':'코인 5개 · 회복 +30 · 도전 모드 전 최종 리허설',
      'title.selectDiff':'◀  방향키로 난이도 선택  ▶',
      'title.iosTip':"iOS 전체화면: 공유 버튼 → '홈 화면에 추가'",

      // HUD & Dojo Status
      'hud.dt.title':'← → 로 난이도 선택 후  Z(주먹) 또는 X(발차기)로 시작!',
      'hud.dt.practice':'자유 수련장 · 상단 바에서 상대 타입 변경 / [ESC] 나가기',
      'hud.dt.tut.1':'수련 STEP 1/5 · [Z]주먹 · [X]발차기 · [↓+Z]하단  |  [ENTER] 바로 출격',
      'hud.dt.tut.2':'수련 STEP 2/5 · 붉은 ! 타이밍에 [C]패링 2회 + 카운터  |  [ENTER] 바로 출격',
      'hud.dt.tut.3':'수련 STEP 3/5 · [Shift]스텝으로 뒤잡기 타격 2회  |  [ENTER] 바로 출격',
      'hud.dt.tut.4':'수련 STEP 4/5 · [↑+Z/X] 공중 무적 플립킥 적중  |  [ENTER] 바로 출격',
      'hud.dt.tut.5':'수련 STEP 5/5 · [Q]드래곤킥으로 가드·슈퍼아머 관통  |  [ENTER] 바로 출격',
      'hud.dt.tut.6':'수련 완료! 오른쪽 나무 문을 부수거나 [ENTER]로 출격!',
      'hud.dt.enemies':'남은 적: {n}명',
      'hud.dt.door':'문 앞에서 [ ↑ ] {gate}',
      'hud.dt.branch':'⬅️ [ ↑ ] 꿈의 길 (온전한 거울)  |  ➡️ [ ↑ ] 전설의 길 (깨진 거울)',
      'hud.dragonKickMax':'🐉 드래곤킥 MAX! [Q]',
      'dojo.title.practice':'목인장 도장 · 자유 수련장',
      'dojo.title.tutorial':'목인장 수련도장 · 튜토리얼',

      // Tutorial Master, Hints, Callouts, Door, HUD
      'tut.master.1':'기본이 곧 최강이다. 주먹, 발차기, 하단을 몸에 익혀라.',
      'tut.master.2':'붉은 빛에 맞춰 패링하라! 막는 데 그치지 않고 강력한 카운터로 꽂아 넣는다!',
      'tut.master.3':'무기 든 적은 정면이 단단하다. 스탭으로 파고들어 등 뒤를 쳐라!',
      'tut.master.4':'포위됐을 땐 플립킥! 공중 무적으로 위기를 흘리고 적을 날려버린다!',
      'tut.master.5':'드래곤킥은 가드와 슈퍼아머를 모두 부순다! 카운터로 꽂으면 위력이 배가된다!',
      'tut.master.6':'수련은 끝났다. 오른쪽 문을 부수고 전장으로 나가라!',
      'tut.hint.parry':'조급해 마라, 붉은 [!] 순간에 [C] 패링이다!',
      'tut.hint.step':'정면은 막힌다! [Shift] 스탭으로 등을 잡아라!',
      'tut.hint.flip':'포위되면 점프 후 [↑+Z/X] 플립킥으로 빠져나가라!',
      'tut.call.parryNow':'지금 [C] 패링!',
      'tut.call.counterNow':'지금 카운터 반격!',
      'tut.call.guardFront':'정면 가드! [Shift] 스탭으로 뒤잡기!',
      'tut.call.flipNow':'위기! [↑+Z/X] 무적 플립킥!',
      'tut.call.dragonNow':'[Q] 드래곤킥으로 관통!',
      'tut.call.avoidHit':'패링/스탭으로 회피!',
      'tut.door.break':'문을 부수고 출격!',
      'tut.hud.s1.title':'STEP 1/5 · 기본 타격 & 콤보',
      'tut.hud.s1.detail':'[Z]주먹 {p}   [X]발차기 {k}   [↓+Z]하단 {l}',
      'tut.hud.s2.title':'STEP 2/5 · 패링 & 2배 카운터',
      'tut.hud.s2.detail':'[C]패링 {n}/2   →   즉시 반격(COUNTER) {c}',
      'tut.hud.s3.title':'STEP 3/5 · 스텝 회피 & 등 뒤 잡기',
      'tut.hud.s3.detail':'[Shift]스텝으로 뒤잡기 타격 {n}/2',
      'tut.hud.s4.title':'STEP 4/5 · 플립킥 무적 회피 & 포위 탈출',
      'tut.hud.s4.detail':'[↑+Z/X] 공중 무적 플립킥 적중 {f}',
      'tut.hud.s5.title':'STEP 5/5 · 필살기 드래곤킥 (가드·아머 관통)',
      'tut.hud.s5.detail':'KI 100% 충전! [Q]드래곤킥으로 적중',
      'tut.hud.s6.title':'수련 완료! 문을 부수고 출격하라!',
      'tut.hud.s6.detail':'오른쪽 나무 문을 공격하거나 [ENTER]로 바로 출격',

      // Front Warning Marks
      'warn.dodge':'회피!',
      'warn.charge':'돌진!',

      // 18 Stages (fls 0..17)
      'stg.0.n':'1막 1장 · 십장 (Foreman)',
      'stg.0.loc':'1막 1장 · 제빙 공장',
      'stg.0.intro':'작업 방해하면 뼈도 못 추린다!',
      'stg.0.death':'사, 사장님…!',
      'stg.0.gate':'다음 방',
      'stg.1.n':'1막 2장 · 샤오 미 (Shao Mi)',
      'stg.1.loc':'1막 2장 · 홍등가 골목',
      'stg.1.intro':'내 구역을 망쳐놔?!',
      'stg.1.death':'아, 아버지이이!!',
      'stg.1.gate':'다음 방',
      'stg.2.n':'1막 3장 · 미사키 (Misaki)',
      'stg.2.loc':'1막 3장 · 대저택 정원',
      'stg.2.intro':'비밀을 본 이상 살려둘 수 없다!',
      'stg.2.death':'말도 안 돼…!',
      'stg.2.gate':'정무문',
      'stg.3.n':'2막 1장 · 홍구도장 사범 (Dojo Master)',
      'stg.3.loc':'2막 1장 · 홍구도장',
      'stg.3.intro':'하하하하!!!',
      'stg.3.death':'흐어억…',
      'stg.3.gate':'다음 방',
      'stg.4.n':'2막 2장 · 베이커 (Baker)',
      'stg.4.loc':'2막 2장 · 수련장',
      'stg.4.intro':'Let me take care of him.',
      'stg.4.death':'No…',
      'stg.4.gate':'다음 방',
      'stg.5.n':'2막 3장 · 스즈키 관장 (Suzuki)',
      'stg.5.loc':'2막 3장 · 동아병부 대강당',
      'stg.5.intro':'동아병부 주제에! 덤벼라!',
      'stg.5.death':'젠장… 이럴 리가…',
      'stg.5.gate':'로마식당',
      'stg.6.n':'3막 1장 · 안토니오 (Antonio)',
      'stg.6.loc':'3막 1장 · 로마 식당',
      'stg.6.intro':'Chinese boxing? Ha ha ha ha!',
      'stg.6.death':'Mamma mia!',
      'stg.6.gate':'다음 방',
      'stg.7.n':'3막 2장 · 미스터 가라테 (Mr. Karate)',
      'stg.7.loc':'3막 2장 · 로마 뒷골목',
      'stg.7.intro':'네놈이 당룡이냐!',
      'stg.7.death':'졌다…!',
      'stg.7.gate':'다음 방',
      'stg.8.n':'3막 3장 · 마스터 가라테 (Master Karate)',
      'stg.8.loc':'3막 3장 · 콜로세움',
      'stg.8.intro':'Osu!',
      'stg.8.death':'Good fight…',
      'stg.8.gate':'비밀의섬',
      'stg.9.n':"4막 1장 · 오하라 (O'Hara)",
      'stg.9.loc':'4막 1장 · 비밀의 섬 무술대회장',
      'stg.9.intro':'Sensei…',
      'stg.9.death':'GYAAAH!!',
      'stg.9.gate':'다음 방',
      'stg.10.n':'4막 2장 · 보로 (Bolo)',
      'stg.10.loc':'4막 2장 · 지하 감옥',
      'stg.10.intro':'근육으로 뭉개주마!',
      'stg.10.death':'내, 내 근육이…!',
      'stg.10.gate':'거울의방',
      'stg.11.n':'4막 3장 · 미스터 한 (Mr. Han)',
      'stg.11.loc':'4막 3장 · 거울의 방',
      'stg.11.intro':'내 거울의 방에서 살아나간 자는 없다!',
      'stg.11.death':'크아악! 내 손이…!',
      'stg.11.gate':'BRANCH',
      'stg.12.n':'[꿈의 길] 사망탑 1층 · 칼리 수호자',
      'stg.12.intro':'쌍절곤과 칼리, 어느 쪽이 빠를까?',
      'stg.12.death':'훌륭한 솜씨다…',
      'stg.12.gate':'사망탑2층',
      'stg.13.n':'[꿈의 길] 사망탑 2층 · 합기도 고수',
      'stg.13.intro':'힘으로 누르려 하면 꺾일 뿐이다.',
      'stg.13.death':'허허… 내가 졌구나.',
      'stg.13.gate':'최상층',
      'stg.14.n':'[꿈의 길] 사망탑 최상층 · 거인 수호자',
      'stg.14.intro':'내 발끝조차 닿지 못할 것이다.',
      'stg.14.death':'으아아악!! 빛이…!',
      'stg.14.gate':'꿈의 길',
      'stg.15.n':'[전설의 길] 1관문 · 성룡 (Jackie Chan)',
      'stg.15.intro':'오랜만이에요, 대형!',
      'stg.15.death':'소룡은… 이제 성룡이 되었습니다.',
      'stg.15.gate':'2관문',
      'stg.16.n':'[전설의 길] 2관문 · 이연걸 (Jet Li)',
      'stg.16.intro':'속도로는 저도 뒤처지지 않습니다.',
      'stg.16.death':'역시… 대단하십니다.',
      'stg.16.gate':'3관문',
      'stg.17.n':'[전설의 길] 3관문 · 견자단 (Donnie Yen)',
      'stg.17.intro':'제자가 스승을 뵙습니다.',
      'stg.17.death':'계보는… 계속 이어집니다.',
      'stg.17.gate':'전설의 길',

      // 18 Boss Titles
      'boss.foreman.title':'1막 1장 · 십장',
      'boss.shaomi.title':'1막 2장 · 샤오 미',
      'boss.misaki.title':'1막 3장 · 미사키',
      'boss.sensei.title':'2막 1장 · 홍구도장 사범',
      'boss.western.title':'2막 2장 · 베이커',
      'boss.suzuki.title':'2막 3장 · 스즈키 관장',
      'boss.antonio.title':'3막 1장 · 안토니오',
      'boss.mrkarate.title':'3막 2장 · 미스터 가라테',
      'boss.masterkarate.title':'3막 3장 · 마스터 가라테',
      'boss.ohara.title':'4막 1장 · 오하라',
      'boss.bolo.title':'4막 2장 · 보로',
      'boss.mrhan.title':'4막 3장 · 미스터 한',
      'boss.inosanto.title':'사망탑 1층 · 칼리 수호자',
      'boss.jihanjai.title':'사망탑 2층 · 합기도 고수',
      'boss.kareem.title':'사망탑 최상층 · 거인 수호자',
      'boss.jackie.title':'전설 1관문 · 성룡',
      'boss.jetli.title':'전설 2관문 · 이연걸',
      'boss.donnie.title':'전설 3관문 · 견자단',

      // 18 Boss Phase 2 Lines + Default
      'boss.foreman.p2':'이 힘으로 짓눌러주마!',
      'boss.shaomi.p2':'놓칠 성싶으냐!',
      'boss.misaki.p2':'감히 내 앞에서 버티다니!',
      'boss.sensei.p2':'정권의 무게를 맛보아라!',
      'boss.western.p2':'Now I get serious!',
      'boss.suzuki.p2':'빈틈이 훤히 보이는군!',
      'boss.antonio.p2':'Basta! 끝장을 내주마!',
      'boss.mrkarate.p2':'기술의 차이를 보여주지!',
      'boss.masterkarate.p2':'Now the real fight begins!',
      'boss.ohara.p2':'부숴버리겠다!',
      'boss.bolo.p2':'근육의 벽을 뚫을 순 없다!',
      'boss.mrhan.p2':'거울 속 환영을 잡을 수 있겠나!',
      'boss.inosanto.p2':'이 속도를 따라올 수 있겠나!',
      'boss.jihanjai.p2':'힘을 흘려 되돌려주마!',
      'boss.kareem.p2':'내 그림자조차 넘지 못한다!',
      'boss.jackie.p2':'허허, 취권은 이제부터예요!',
      'boss.jetli.p2':'전력을 다하겠습니다!',
      'boss.donnie.p2':'영춘권의 진수를 보여드리죠!',
      'boss.default.p2':'이제부터가 진짜다!',

      // Boss Signature Lines
      'boss.sig.unblockable.0':'피해봐라!',
      'boss.sig.unblockable.1':'부숴주마!',
      'boss.sig.unblockable.2':'막을 수 있겠나!',
      'boss.sig.phantomCross.0':'늦었어!',
      'boss.sig.phantomCross.1':'뒤를 봐라!',
      'boss.sig.phantomCross.2':'따라올 수 있나?',
      'boss.sig.counterStance.0':'덤벼봐라.',
      'boss.sig.counterStance.1':'빈틈투성이군.',
      'boss.sig.counterStance.2':'어디 쳐보시지.',

      // Boss Banner & Hall of Mirrors Branch
      'boss.banner.dream':'꿈의 길 · 결투',
      'boss.banner.legend':'전설의 길 · 결투',
      'branch.banner':'운명의 갈림길',
      'branch.fl':'운명의 대분기점 · 거울의 방',
      'branch.prompt.dream':'[ ↑ ] 꿈의 길',
      'branch.prompt.legend':'[ ↑ ] 전설의 길',
      'branch.dt.jump':'왼쪽 [ ↑ ] 꿈의 길  |  오른쪽 [ ↑ ] 전설의 길',

      // Epilogues, NPCs, Cut-in, Final Ending
      'ep.dream.introTitle':'에필로그 · 꿈의 길',
      'ep.dream.introSub':'야외 시사회장 — 꿈속 가족의 방',
      'ep.dream.fl':'에필로그 · 꿈의 길 (야외 시사회장)',
      'ep.dream.dt':'영사기 앞에서 [ ↑ ] 리플레이 (REPLAY)',
      'ep.dream.prompt':'[ ↑ ] 리플레이 (REPLAY)',
      'ep.legend.introTitle':'에필로그 · 전설의 길',
      'ep.legend.introSub':'안식의 묘역 — 검은 비석 앞',
      'ep.legend.fl':'에필로그 · 전설의 길 (검은 비석의 무덤)',
      'ep.legend.dt':'무덤 앞에서 [ ↓ ] 전설로 돌아간다 (RETURN TO LEGEND)',
      'ep.legend.prompt':'[ ↓ ] 전설로 돌아간다 (RETURN TO LEGEND)',
      'ep.npc.linda':'린다',
      'ep.npc.young_brandon':'어린 브랜든',
      'ep.npc.brandon':'브랜든',
      'ep.brandon.wait':'오래 기다렸습니다, 아버지.',
      'ep.brandon.enjoy':'여행은 즐거우셨나요?',
      'ep.cutin.brandonLine':'여기까지 오시느라 수고하셨습니다. 준비되시면 말씀해 주세요.',
      'ep.cutin.closeHint':'아무 키나 화면 터치로 닫기',
      'end.dream.sub':'— 눈부신 백일몽 속, 영사기는 다시 돌아간다 —',
      'end.legend.sub':'— 전설은 끝나지 않는다 —',

      // devJump Special Options
      'devJump.branch':'★ [대분기점] 거울의 방 (꿈 vs 전설)',
      'devJump.epDream':'★ [에필로그 A] 꿈의 길 (린다 & 어린 브랜든)',
      'devJump.epLegend':'★ [에필로그 B] 전설의 길 (성인 브랜든 & 무덤)'
    },
    en:{
      // Lobby (index.html)
      'lobby.title':'SBD Arcade',
      'lobby.nav.home':'🏠 Home',
      'lobby.nav.games':'🕹️ Games',
      'lobby.nav.info':'ℹ️ Info',
      'lobby.home.heading':'Welcome to SBD Arcade! 👋',
      'lobby.home.desc':'Play original web mini-games crafted from scratch.<br>Pick an arcade cabinet from the game list below!',
      'lobby.home.cta':'🕹️ Browse Games',
      'lobby.game.fist.desc':'Walk the Way of the Fist alongside a legendary martial artist.',
      'lobby.game.play':'PLAY ▶',
      'lobby.game.soon.title':'New Arcade Cabinet Coming',
      'lobby.game.soon.desc1':'A new genre of mini-game is arriving soon.',
      'lobby.game.soon.desc2':'The next arcade challenge will be added here.',
      'lobby.game.soon.btn':'Coming Soon',
      'lobby.info.heading':'ℹ️ About SBD Arcade',
      'lobby.info.desc1':'SBD Arcade is an indie web arcade you can play right in your browser with no installation.<br>Both PC keyboard and mobile touch controls are supported, with more original mini-games on the way.',
      'lobby.info.desc2':'• Check detailed controls and rules for each game via the <b>[📖 Controls]</b> button at the top of the game screen.',
      'lobby.info.cta':'🕹️ Go to Games',

      // Game Static UI (dragon.html)
      'game.pageTitle':'The Way of the Fist - SBD Arcade',
      'game.btn.lobby':'← Lobby',
      'game.btn.help':'📖 Controls',
      'game.btn.ctrl':'⚙️ Settings',
      'game.btn.dojo':'🥋 Dojo',
      'game.btn.fs':'⛶ Fullscreen',
      'game.btn.sfx':'🔊 SFX',
      'game.btn.muted':'🔇 Muted',
      'game.btn.exit':'✕ Exit',
      'game.btn.freeDojo':'🥋 Free Dojo',
      'game.btn.tutSkip':'⏭ Skip to Stage (ENTER)',
      'game.btn.closeResume':'Close & Resume',
      'game.btn.continueShort':'🪙 Continue',
      'game.btn.continue':'🪙 Continue (Coins: {n} · Score resets to 0)',
      'game.btn.toTitleRestart':'Back to Title (Restart)',
      'game.btn.toTitle':'Return to Title',
      'game.jump':'Jump:',
      'game.hud.score':'Score:',
      'game.hud.hi':'Best:',

      // Practice Bar
      'prac.passive':'Dummy',
      'prac.rhythm':'Parry',
      'prac.weapon':'Weapon',
      'prac.heavy':'Heavy',
      'prac.speed':'Speed',
      'prac.ki':'⚡ KI 100%',
      'prac.exit':'✕ Exit',

      // Gamepad Buttons
      'pad.ult':'🐉(Q)<br>DRAGON',
      'pad.guard':'⚡PARRY<br>(C)',
      'pad.dash':'💨STEP<br>(Shift)',
      'pad.punch':'PUNCH<br>(Z)',
      'pad.kick':'KICK<br>(X)',

      // Help Popup (#oHelp)
      'help.title':'📖 The Way of the Fist — Controls',
      'help.basic':'<b style="color:#f8fafc">Controls:</b> Move <b>← →</b> / Jump &amp; Enter <b>↑</b> / Crouch &amp; Rest <b>↓</b> / Punch <b>Z</b> / Kick <b>X</b> / Parry <b>C</b> / Evade Step <b>Shift</b> / Dragon Kick <b>Q</b>',
      'help.titleTip':'• <b style="color:#fbbf24">Title:</b> Select difficulty (Novice · Veteran · Master) with ← →, then press Z or X to start',
      'help.step':'• <b style="color:#2dd4bf">STEP (Shift):</b> Short invincible dash-through to escape corners and evade attacks (1.0s cooldown · resets instantly on Parry)',
      'help.parry':'• <b style="color:#38bdf8">PARRY (C):</b> Tap C right before impact for zero damage + slow-mo + <b>COUNTER (1.5x)</b> window',
      'help.clash':'• <b style="color:#fde047">CLASH:</b> Meeting an enemy attack head-on with Z/X cancels damage, stuns the foe, and grants bonus KI',
      'help.break':'• <b style="color:#f97316">BREAK:</b> Break enemy guards using <b>Low strikes (↓+Z/X)</b> or <b>Flying Kicks (↑+Z/X)</b>',
      'help.mobile':'• <b style="color:#4ade80">Mobile Tip:</b> Tap <b>[⛶ Fullscreen]</b> at the top for a translucent arcade gamepad overlay!',
      'help.continue':'• <b style="color:#38bdf8">Continue:</b> Spend a coin to revive with full HP on the current stage (score resets to 0)',

      // Control Settings Popup (#oCtrl)
      'ctrl.title':'⚙️ Control Settings',
      'ctrl.moveMode':'Move Input',
      'ctrl.dpad':'➕ D-Pad',
      'ctrl.stick':'🕹️ Analog Stick',
      'ctrl.btnScale':'Button Size',
      'ctrl.scaleSm':'Small (85%)',
      'ctrl.scaleMd':'Normal (100%)',
      'ctrl.scaleLg':'Large (115%)',
      'ctrl.stickSens':'Stick Sensitivity',
      'ctrl.sensLow':'Low',
      'ctrl.sensNormal':'Normal',
      'ctrl.sensHigh':'High',
      'ctrl.padOpacity':'Pad Opacity',
      'ctrl.opHigh':'High (100%)',
      'ctrl.opNormal':'Normal (75%)',
      'ctrl.opLow':'Low (45%)',
      'ctrl.leftHand':'Swap Layout (Left-Handed)',
      'ctrl.vibrate':'Haptic Vibration',
      'ctrl.reset':'↺ Reset Defaults',

      // Title & Difficulties
      'diff.0.name':'NOVICE',
      'diff.0.desc':'10 Coins · Heal +60 · Story-friendly entry course',
      'diff.1.name':'VETERAN',
      'diff.1.desc':'8 Coins · Heal +45 · Classic arcade combat balance',
      'diff.2.name':'MASTER',
      'diff.2.desc':'5 Coins · Heal +30 · Intense martial arts challenge',
      'title.selectDiff':'◀  SELECT DIFFICULTY  ▶',
      'title.iosTip':"iOS Fullscreen: Share → 'Add to Home Screen'",

      // HUD & Dojo Status
      'hud.dt.title':'Use ← → to choose difficulty, then press Z (Punch) or X (Kick) to start!',
      'hud.dt.practice':'Free Dojo · Switch sparring dummy above / [ESC] Exit',
      'hud.dt.tut.1':'STEP 1/5 · [Z] Punch · [X] Kick · [↓+Z] Low  |  [ENTER] Skip',
      'hud.dt.tut.2':'STEP 2/5 · [C] Parry x2 on red ! + Counter  |  [ENTER] Skip',
      'hud.dt.tut.3':'STEP 3/5 · [Shift] Step behind & Back-Hit x2  |  [ENTER] Skip',
      'hud.dt.tut.4':'STEP 4/5 · Land [↑+Z/X] Invincible Flip Kick  |  [ENTER] Skip',
      'hud.dt.tut.5':'STEP 5/5 · Pierce guard/armor with [Q] Dragon Kick  |  [ENTER] Skip',
      'hud.dt.tut.6':'Training Complete! Break the right wooden door or press [ENTER]!',
      'hud.dt.enemies':'Enemies left: {n}',
      'hud.dt.door':'At the door: [ ↑ ] {gate}',
      'hud.dt.branch':'⬅️ [ ↑ ] Path of Dreams (Intact Mirror)  |  ➡️ [ ↑ ] Path of Legend (Shattered Mirror)',
      'hud.dragonKickMax':'🐉 DRAGON KICK MAX! [Q]',
      'dojo.title.practice':'Wooden Dummy Dojo · Free Practice',
      'dojo.title.tutorial':'Wooden Dummy Dojo · Tutorial',

      // Tutorial Master, Hints, Callouts, Door, HUD
      'tut.master.1':'Master the basics first. Train your punch, kick, and low strike.',
      'tut.master.2':'Parry on the red flash! Do not just block—unleash a fierce counter!',
      'tut.master.3':'Armed foes guard their front well. Step past them and strike the back!',
      'tut.master.4':'When surrounded, use Flip Kick! Phase through danger and launch them back!',
      'tut.master.5':'Dragon Kick shatters guard and super armor! Countering doubles its fury!',
      'tut.master.6':'Your training is done. Smash the right door and enter the battle!',
      'tut.hint.parry':"Don't rush—tap [C] to parry on the red [!] flash!",
      'tut.hint.step':'Front is guarded! Use [Shift] Step to take their back!',
      'tut.hint.flip':'Surrounded! Jump and press [↑+Z/X] Flip Kick to break out!',
      'tut.call.parryNow':'PARRY NOW [C]!',
      'tut.call.counterNow':'COUNTER STRIKE NOW!',
      'tut.call.guardFront':'Front Guard! [Shift] Step behind!',
      'tut.call.flipNow':'Danger! [↑+Z/X] Invincible Flip Kick!',
      'tut.call.dragonNow':'Pierce with [Q] Dragon Kick!',
      'tut.call.avoidHit':'Evade with Parry / Step!',
      'tut.door.break':'BREAK THE DOOR!',
      'tut.hud.s1.title':'STEP 1/5 · Basic Strikes & Combo',
      'tut.hud.s1.detail':'[Z] Punch {p}   [X] Kick {k}   [↓+Z] Low {l}',
      'tut.hud.s2.title':'STEP 2/5 · Parry & 2x Counter',
      'tut.hud.s2.detail':'[C] Parry {n}/2   →   Instant COUNTER {c}',
      'tut.hud.s3.title':'STEP 3/5 · Evade Step & Back-Attack',
      'tut.hud.s3.detail':'Back-Hit via [Shift] Step {n}/2',
      'tut.hud.s4.title':'STEP 4/5 · Flip Kick Escape',
      'tut.hud.s4.detail':'Land [↑+Z/X] Airborne Flip Kick {f}',
      'tut.hud.s5.title':'STEP 5/5 · Dragon Kick (Guard/Armor Pierce)',
      'tut.hud.s5.detail':'KI 100% Full! Hit with [Q] Dragon Kick',
      'tut.hud.s6.title':'Training Complete! Break the Door!',
      'tut.hud.s6.detail':'Attack the right wooden door or press [ENTER]',

      // Front Warning Marks
      'warn.dodge':'DODGE!',
      'warn.charge':'CHARGE!',

      // 18 Stages (fls 0..17)
      'stg.0.n':'Act 1-1 · Foreman',
      'stg.0.loc':'Act 1-1 · Ice Factory',
      'stg.0.intro':"Mess with my shift and you're dead!",
      'stg.0.death':'B-Boss…!',
      'stg.0.gate':'Next Room',
      'stg.1.n':'Act 1-2 · Shao Mi',
      'stg.1.loc':'Act 1-2 · Red-Light Alley',
      'stg.1.intro':'You dare wreck my turf?!',
      'stg.1.death':'F-Father!!',
      'stg.1.gate':'Next Room',
      'stg.2.n':'Act 1-3 · Misaki',
      'stg.2.loc':'Act 1-3 · Mansion Garden',
      'stg.2.intro':'You know too much. You die here!',
      'stg.2.death':'Impossible…!',
      'stg.2.gate':'Fist of Fury',
      'stg.3.n':'Act 2-1 · Dojo Master',
      'stg.3.loc':'Act 2-1 · Hongkou Dojo',
      'stg.3.intro':'Ha ha ha ha!!!',
      'stg.3.death':'Gaaah…',
      'stg.3.gate':'Next Room',
      'stg.4.n':'Act 2-2 · Baker',
      'stg.4.loc':'Act 2-2 · Training Hall',
      'stg.4.intro':'Let me take care of him.',
      'stg.4.death':'No…',
      'stg.4.gate':'Next Room',
      'stg.5.n':'Act 2-3 · Master Suzuki',
      'stg.5.loc':'Act 2-3 · Grand Dojo Hall',
      'stg.5.intro':'Sick man of Asia! Come at me!',
      'stg.5.death':'Damn… how could this be…',
      'stg.5.gate':'Rome Restaurant',
      'stg.6.n':'Act 3-1 · Antonio',
      'stg.6.loc':'Act 3-1 · Rome Restaurant',
      'stg.6.intro':'Chinese boxing? Ha ha ha ha!',
      'stg.6.death':'Mamma mia!',
      'stg.6.gate':'Next Room',
      'stg.7.n':'Act 3-2 · Mr. Karate',
      'stg.7.loc':'Act 3-2 · Rome Back Alley',
      'stg.7.intro':"So you're Tang Lung!",
      'stg.7.death':'Defeated…!',
      'stg.7.gate':'Next Room',
      'stg.8.n':'Act 3-3 · Master Karate',
      'stg.8.loc':'Act 3-3 · Colosseum',
      'stg.8.intro':'Osu!',
      'stg.8.death':'Good fight…',
      'stg.8.gate':'Secret Island',
      'stg.9.n':"Act 4-1 · O'Hara",
      'stg.9.loc':'Act 4-1 · Island Tournament',
      'stg.9.intro':'Sensei…',
      'stg.9.death':'GYAAAH!!',
      'stg.9.gate':'Next Room',
      'stg.10.n':'Act 4-2 · Bolo',
      'stg.10.loc':'Act 4-2 · Underground Dungeon',
      'stg.10.intro':"I'll crush you with pure muscle!",
      'stg.10.death':'M-My muscles…!',
      'stg.10.gate':'Hall of Mirrors',
      'stg.11.n':'Act 4-3 · Mr. Han',
      'stg.11.loc':'Act 4-3 · Hall of Mirrors',
      'stg.11.intro':'No one leaves my Hall of Mirrors alive!',
      'stg.11.death':'Gaaah! My hand…!',
      'stg.11.gate':'BRANCH',
      'stg.12.n':'[Path of Dreams] Tower 1F · Kali Guardian',
      'stg.12.intro':'Nunchaku or Kali—which is faster?',
      'stg.12.death':'Superb technique…',
      'stg.12.gate':'Tower 2F',
      'stg.13.n':'[Path of Dreams] Tower 2F · Hapkido Master',
      'stg.13.intro':'Brute force only shatters itself.',
      'stg.13.death':"Heh… you've bested me.",
      'stg.13.gate':'Top Floor',
      'stg.14.n':'[Path of Dreams] Top Floor · Giant Guardian',
      'stg.14.intro':"You won't even reach my heel.",
      'stg.14.death':'Aaargh!! The light…!',
      'stg.14.gate':'Path of Dreams',
      'stg.15.n':'[Path of Legend] Gate 1 · Jackie Chan',
      'stg.15.intro':'Long time no see, Big Brother!',
      'stg.15.death':'Little Dragon… has become a legend.',
      'stg.15.gate':'Gate 2',
      'stg.16.n':'[Path of Legend] Gate 2 · Jet Li',
      'stg.16.intro':'In speed, I yield to no one.',
      'stg.16.death':'Truly… extraordinary.',
      'stg.16.gate':'Gate 3',
      'stg.17.n':'[Path of Legend] Gate 3 · Donnie Yen',
      'stg.17.intro':'A student greets the Master.',
      'stg.17.death':'The lineage… lives on.',
      'stg.17.gate':'Path of Legend',

      // 18 Boss Titles
      'boss.foreman.title':'Act 1-1 · Foreman',
      'boss.shaomi.title':'Act 1-2 · Shao Mi',
      'boss.misaki.title':'Act 1-3 · Misaki',
      'boss.sensei.title':'Act 2-1 · Dojo Master',
      'boss.western.title':'Act 2-2 · Baker',
      'boss.suzuki.title':'Act 2-3 · Master Suzuki',
      'boss.antonio.title':'Act 3-1 · Antonio',
      'boss.mrkarate.title':'Act 3-2 · Mr. Karate',
      'boss.masterkarate.title':'Act 3-3 · Master Karate',
      'boss.ohara.title':"Act 4-1 · O'Hara",
      'boss.bolo.title':'Act 4-2 · Bolo',
      'boss.mrhan.title':'Act 4-3 · Mr. Han',
      'boss.inosanto.title':'Tower 1F · Kali Guardian',
      'boss.jihanjai.title':'Tower 2F · Hapkido Master',
      'boss.kareem.title':'Top Floor · Giant Guardian',
      'boss.jackie.title':'Legend Gate 1 · Jackie Chan',
      'boss.jetli.title':'Legend Gate 2 · Jet Li',
      'boss.donnie.title':'Legend Gate 3 · Donnie Yen',

      // 18 Boss Phase 2 Lines + Default
      'boss.foreman.p2':"I'll crush you with sheer force!",
      'boss.shaomi.p2':"You won't escape me!",
      'boss.misaki.p2':'How dare you stand against me!',
      'boss.sensei.p2':'Taste the weight of a true fist!',
      'boss.western.p2':'Now I get serious!',
      'boss.suzuki.p2':"You're wide open!",
      'boss.antonio.p2':"Basta! I'll finish you!",
      'boss.mrkarate.p2':'Witness the gap in our skill!',
      'boss.masterkarate.p2':'Now the real fight begins!',
      'boss.ohara.p2':"I'll break you in two!",
      'boss.bolo.p2':'Nothing pierces this wall of muscle!',
      'boss.mrhan.p2':'Can you catch a phantom in the mirrors?',
      'boss.inosanto.p2':'Can you keep up with this speed?',
      'boss.jihanjai.p2':"I'll turn your own power against you!",
      'boss.kareem.p2':"You can't even cross my shadow!",
      'boss.jackie.p2':'Heh, now the real Drunken Fist begins!',
      'boss.jetli.p2':'I will hold nothing back!',
      'boss.donnie.p2':'Witness the true Wing Chun!',
      'boss.default.p2':'Now it gets real!',

      // Boss Signature Lines
      'boss.sig.unblockable.0':'Dodge this!',
      'boss.sig.unblockable.1':"I'll shatter you!",
      'boss.sig.unblockable.2':'Try blocking this!',
      'boss.sig.phantomCross.0':'Too slow!',
      'boss.sig.phantomCross.1':'Watch your back!',
      'boss.sig.phantomCross.2':'Can you keep up?',
      'boss.sig.counterStance.0':'Come at me.',
      'boss.sig.counterStance.1':'Wide open.',
      'boss.sig.counterStance.2':'Take your best shot.',

      // Boss Banner & Hall of Mirrors Branch
      'boss.banner.dream':'PATH OF DREAMS · DUEL',
      'boss.banner.legend':'PATH OF LEGEND · DUEL',
      'branch.banner':'CROSSROADS OF FATE',
      'branch.fl':'FATEFUL CROSSROADS · HALL OF MIRRORS',
      'branch.prompt.dream':'[ ↑ ] Path of Dreams',
      'branch.prompt.legend':'[ ↑ ] Path of Legend',
      'branch.dt.jump':'Left [ ↑ ] Path of Dreams  |  Right [ ↑ ] Path of Legend',

      // Epilogues, NPCs, Cut-in, Final Ending
      'ep.dream.introTitle':'Epilogue · Path of Dreams',
      'ep.dream.introSub':'Outdoor Screening — Family Room in a Dream',
      'ep.dream.fl':'Epilogue · Path of Dreams (Outdoor Screening)',
      'ep.dream.dt':'At the projector: [ ↑ ] REPLAY',
      'ep.dream.prompt':'[ ↑ ] REPLAY',
      'ep.legend.introTitle':'Epilogue · Path of Legend',
      'ep.legend.introSub':'Quiet Resting Ground — Before the Black Stone',
      'ep.legend.fl':'Epilogue · Path of Legend (The Black Tombstone)',
      'ep.legend.dt':'At the grave: [ ↓ ] RETURN TO LEGEND',
      'ep.legend.prompt':'[ ↓ ] RETURN TO LEGEND',
      'ep.npc.linda':'Linda',
      'ep.npc.young_brandon':'Young Brandon',
      'ep.npc.brandon':'Brandon',
      'ep.brandon.wait':"I've waited a long time, Father.",
      'ep.brandon.enjoy':'Did you enjoy your journey?',
      'ep.cutin.brandonLine':"You've come a long way. Let me know when you're ready.",
      'ep.cutin.closeHint':'Press any key or tap to close',
      'end.dream.sub':'— In a dazzling daydream, the projector rolls again —',
      'end.legend.sub':'— The legend never ends —',

      // devJump Special Options
      'devJump.branch':'★ [Branch] Hall of Mirrors (Dream vs Legend)',
      'devJump.epDream':'★ [Epilogue A] Path of Dreams (Linda & Young Brandon)',
      'devJump.epLegend':'★ [Epilogue B] Path of Legend (Brandon & Grave)'
    }
  };

  function detectInitialLang(){
    try{
      const saved=global.localStorage?global.localStorage.getItem(STORAGE_KEY):null;
      if(saved&&Object.prototype.hasOwnProperty.call(DICT,saved))return saved;
    }catch(e){}
    const navLang=(global.navigator&&(global.navigator.language||global.navigator.userLanguage)||'').toLowerCase();
    return navLang.startsWith('ko')?'ko':'en';
  }

  let curLang=detectInitialLang();
  const listeners=[];
  if(global.document&&global.document.documentElement){
    global.document.documentElement.lang=curLang;
  }

  function t(key,vars){
    const table=DICT[curLang]||DICT.ko;
    let str=Object.prototype.hasOwnProperty.call(table,key)
      ?table[key]
      :(Object.prototype.hasOwnProperty.call(DICT.ko,key)?DICT.ko[key]:key);
    if(vars&&typeof str==='string'){
      str=str.replace(/\{(\w+)\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(vars,k)&&vars[k]!==undefined?String(vars[k]):m);
    }
    return str;
  }

  function applyDom(root){
    const doc=global.document;
    if(!doc)return;
    const scope=root||doc;
    if(doc.documentElement)doc.documentElement.lang=curLang;
    scope.querySelectorAll('[data-i18n]').forEach(el=>{
      el.textContent=t(el.dataset.i18n);
    });
    scope.querySelectorAll('[data-i18n-html]').forEach(el=>{
      el.innerHTML=t(el.dataset.i18nHtml);
    });
    scope.querySelectorAll('.lang-btn').forEach(el=>{
      el.innerHTML=curLang==='ko'
        ?'🌐 <span class="lang-on">KR</span> / <span class="lang-off">EN</span>'
        :'🌐 <span class="lang-off">KR</span> / <span class="lang-on">EN</span>';
      el.dataset.lang=curLang;
      el.setAttribute('aria-label',curLang==='ko'?'Switch language to English':'한국어로 언어 전환');
    });
  }

  function set(lang){
    if(!Object.prototype.hasOwnProperty.call(DICT,lang))return curLang;
    curLang=lang;
    try{
      if(global.localStorage)global.localStorage.setItem(STORAGE_KEY,lang);
    }catch(e){}
    applyDom();
    listeners.forEach(fn=>{
      try{fn(lang);}catch(e){}
    });
    return curLang;
  }

  function toggle(){
    return set(curLang==='ko'?'en':'ko');
  }

  function get(){
    return curLang;
  }

  function onChange(fn){
    if(typeof fn==='function'&&listeners.indexOf(fn)===-1){
      listeners.push(fn);
    }
  }

  global.SbdLang={get,set,toggle,t,applyDom,onChange,DICT,STORAGE_KEY};
})(window);
