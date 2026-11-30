import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const $=id=>document.getElementById(id);
const desktop=matchMedia('(pointer:fine)').matches&&innerWidth>800;if(!desktop)$('mobileBlock').classList.remove('hidden');
let scene,camera,renderer,clock,flash,hand,enemy,enemyParts=[],keys={},yaw=0,pitch=0,locked=false,playing=false,paused=false,dead=false;
let sensitivity=.7,volume=.75,battery=100,flashOn=true,activeFloor=0,hasKey=false,puzzleSolved=false,maskLevel=0,maskActive=false,maskLeft=0,maskCooldown=0,elapsed=0,near=null,cinemaQueue=[],cinemaNext=null,audio=null;
const floors=[
 {name:'ГОСТЕВОЙ ЭТАЖ',chapter:'ГЛАВА I / VI',title:'THE CHECK-IN',intro:'Дверь номера 407 закрылась за спиной. В коридоре погас свет. Из вентиляции донёсся шёпот: «Первый ключ всегда оставляют там, где никто не смотрит».',monster:'THE BELLHOP',desc:'Служащий',mask:'ЧЕШУЯ',ability:'Q — СЛУХ',power:'На короткое время подсвечивает предметы и следы ключа.',color:0x263b32,kind:'stalker',key:'Медный ключ',puzzle:'Найди код в записке у кровати и введи его на панели у лифта.',code:'407',scare:'Он услышал, как ты дышишь.'},
 {name:'ЗАБЫТЫЙ РЕСТОРАН',chapter:'ГЛАВА II / VI',title:'DINNER IS SERVED',intro:'Лифт открылся прямо в старом ресторане. Столы накрыты, свечи горят. За дальним столом кто-то медленно поворачивает голову.',monster:'THE WAITER',desc:'Официант',mask:'ПАНЦИРЬ',ability:'Q — КАМЕННАЯ КОЖА',power:'На 20 секунд ты становишься неподвижной статуей: монстр теряет интерес.',color:0x59402a,kind:'patrol',key:'Ключ от кухни',puzzle:'Собери три цифры с табличек столов и открой кухонный сейф.',code:'216',scare:'Официант не любит, когда гости уходят без оплаты.'},
 {name:'КРЫЛО НОМЕРОВ',chapter:'ГЛАВА III / VI',title:'DO NOT DISTURB',intro:'На третьем этаже десятки дверей. За одной из них звучит телефон. Он звонит каждый раз, когда ты проходишь мимо.',monster:'THE HOUSEKEEPER',desc:'Горничная',mask:'ПРИЛИПАЛА',ability:'Q — СТЕНЫ',power:'На 20 секунд можно ползать по стенам и потолку, обходя патруль.',color:0x4a4b4d,kind:'ceiling',key:'Мастер-карта',puzzle:'Найди три фрагмента карты доступа в разных номерах.',code:'3',scare:'Она всегда знает, в каком номере ты находишься.'},
 {name:'БОЛЬНИЧНЫЙ БЛОК',chapter:'ГЛАВА IV / VI',title:'ROOM SERVICE',intro:'Белые стены пахнут лекарствами. На каталке лежит журнал пациентов. В графе «время выписки» у всех стоит 03:17.',monster:'THE PATIENT',desc:'Пациент',mask:'ЗЕРКАЛО',ability:'Q — ОТРАЖЕНИЕ',power:'Создаёт призрачную копию, отвлекая монстра на 20 секунд.',color:0x8c9694,kind:'rush',key:'Ключ от архива',puzzle:'Восстанови питание и включи три распределительных щитка.',code:'3',scare:'Он не должен был проснуться.'},
 {name:'ЗАКРЫТЫЙ ЭТАЖ',chapter:'ГЛАВА V / VI',title:'THE FORGOTTEN FLOOR',intro:'Этого этажа нет на плане здания. На стенах висят фотографии постояльцев. На каждой — ты, но снятый в разные годы.',monster:'THE MANAGER',desc:'Управляющий',mask:'ПРИЗРАК',ability:'Q — ФАЗА',power:'На 20 секунд проходишь сквозь специальные решётки и скрываешься от взгляда.',color:0x382a45,kind:'warden',key:'Ключ от крыши',puzzle:'Найди пять символов в портретах и открой дверь на крышу.',code:'00000',scare:'Ты уже подписал договор о проживании.'},
 {name:'КРЫША',chapter:'ГЛАВА VI / VI',title:'CHECK OUT',intro:'Ветер рвёт одежду. Внизу мерцают огни города. Ты подходишь к краю крыши и впервые видишь отель целиком. Он не стоит на земле. Он висит над чёрной пустотой.',monster:'THE LAST GUEST',desc:'Последний гость',mask:'ПОСЛЕДНЯЯ ФОРМА',ability:'Q — ПОСЛЕДНИЙ ВЗДОХ',power:'Маска больше не спасает. Босс ждёт финальной встречи.',color:0x20232b,kind:'boss',key:'',puzzle:'Подойди к краю крыши.',code:'',scare:'Он стоял прямо за тобой.'}
];
const mat=(c,r=.86,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function box(w,h,d,m,x,y,z,sh=true){let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;scene.add(o);return o}
function sound(f=130,d=.15,type='sine',g=.04){try{if(!audio)audio=new AudioContext();let o=audio.createOscillator(),v=audio.createGain();o.type=type;o.frequency.value=f;v.gain.value=g*volume;o.connect(v);v.connect(audio.destination);o.start();v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.stop(audio.currentTime+d)}catch(e){}}
function notice(t){$('notice').textContent=t;$('notice').style.opacity=1;clearTimeout(notice.t);notice.t=setTimeout(()=>$('notice').style.opacity=0,2600)}
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0x09090b);scene.fog=new THREE.FogExp2(0x09090b,.027);
 camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,120);camera.position.set(0,1.65,4);
 renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;$('game').appendChild(renderer.domElement);
 clock=new THREE.Clock();scene.add(new THREE.HemisphereLight(0x9ca1aa,0x211710,.5));
 buildHand();window.addEventListener('resize',resize);
 renderer.domElement.addEventListener('click',()=>{if(playing&&!paused&&!dead)renderer.domElement.requestPointerLock()});
 document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
 document.addEventListener('mousemove',e=>{if(!locked||!playing||paused)return;yaw-=e.movementX*.002*sensitivity;pitch=Math.max(-1.35,Math.min(1.35,pitch-e.movementY*.002*sensitivity))});
 document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'&&playing&&!dead)pause();if(e.code==='Space'&&!$('cinema').classList.contains('hidden'))advanceCinema();if(e.code==='KeyF'&&playing&&!paused){flashOn=!flashOn;flash.intensity=flashOn?3.4:0;sound(400,.06)}if(e.code==='KeyE'&&playing&&!paused)interact();if(e.code==='KeyQ'&&playing&&!paused)useMask()});
 document.addEventListener('keyup',e=>keys[e.code]=false);animate();
}
function buildHand(){hand=new THREE.Group();camera.add(hand);hand.position.set(.39,-.35,-.62);let sleeve=new THREE.Mesh(new THREE.BoxGeometry(.19,.22,.38),mat(0x25282b));sleeve.position.set(0,-.08,.12);hand.add(sleeve);let palm=new THREE.Mesh(new THREE.BoxGeometry(.13,.12,.19),mat(0x9b755d));palm.position.set(0,.01,-.08);hand.add(palm);let tube=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.34,14),mat(0x202426,.3,.7));tube.rotation.x=Math.PI/2;tube.position.set(0,.07,-.2);hand.add(tube);flash=new THREE.SpotLight(0xffe6bd,3.4,25,Math.PI/7,.4,1.4);flash.position.set(0,.07,-.36);flash.target.position.set(0,0,-8);hand.add(flash,flash.target)}
let props=[],monsterGroup=null,doorMesh=null,elevatorMesh=null,keyMesh=null,puzzleMesh=null,roofEdge=null;
function clearFloor(){for(const o of props)if(o)scene.remove(o);props=[];if(monsterGroup)scene.remove(monsterGroup);monsterGroup=null;scene.children.filter(o=>o.userData.floorLight).forEach(o=>scene.remove(o));}
function add(o){scene.add(o);props.push(o);return o}
function buildFloor(i){
 if(maskObject && maskObject.parent) maskObject.parent.remove(maskObject); clearFloor();const f=floors[i];scene.background=new THREE.Color(i===5?0x141923:0x09090b);scene.fog=new THREE.FogExp2(i===5?0x171d28:0x09090b,i===5?.012:.03);
 scene.add(new THREE.HemisphereLight(i===3?0xcbd6d8:0x9ca1aa,0x211710,.48));
 let wall=mat(i===1?0x57463a:i===3?0x9a9b91:i===4?0x3c3341:0x62574e),floor=mat(i===5?0x343b45:i===1?0x3d2921:i===3?0x4b4e4c:0x382e2b),trim=mat(0x9a7954,.45,.5),wood=mat(0x38271e),carpet=mat(i===1?0x492c25:0x34201e);
 add(box(18,.3,32,floor,0,-.15,0));add(box(18,.3,32,mat(0x211d1a),0,4.4,0));
 add(box(18,4.4,.3,wall,0,2.05,-16));add(box(18,4.4,.3,wall,0,2.05,16));add(box(.3,4.4,32,wall,-9,2,0));add(box(.3,4.4,32,wall,9,2,0));
 add(box(5,.025,30,carpet,0,.02,0,false));
 // wall panel rhythm and sconces
 for(let z=-13;z<=13;z+=4){for(let x of [-8.7,8.7]){let s=box(.08,3.2,.08,trim,x,2,z,false);const l=new THREE.PointLight(i===3?0xd9e8ee:0xffbd83,i===5?1.1:.7,8);l.position.set(x<0?-8:8,3,z);l.userData.floorLight=true;scene.add(l)}}
 // furniture varies per chapter
 if(i===0){add(box(3.6,.4,4,wood,-5,.4,-10));add(box(3.5,.18,3.8,mat(0xb9ac9c),-5,.7,-10));add(box(3.7,1.2,.2,wood,-5,1.1,-12));add(box(2.2,.18,.9,wood,5,1.15,-7));add(box(1.5,.9,.15,mat(0x121416),5,1.7,-7.3));add(box(1.6,2.9,.8,wood,7,1.5,-12));}
 if(i===1){for(let z=-10;z<=10;z+=5){for(let x of [-5,0,5]){add(box(2,.18,1.2,wood,x,.95,z));add(box(.45,.6,.45,mat(0x5c5144),x,.55,z));add(box(.8,.08,.8,mat(0x8b7b68),x,1.08,z));}}add(box(3,1,.6,wood,0,.5,-14));}
 if(i===2){for(let z=-12;z<=12;z+=4){for(let x of [-6,6]){add(box(2.3,2.6,1.2,wood,x,1.3,z));add(box(1.8,.08,1.5,mat(0x8b8175),x,1.4,z));}}}
 if(i===3){for(let z=-11;z<=11;z+=5){add(box(1.5,.5,3,mat(0xb6b9b4),-5,.5,z));add(box(1.5,.5,3,mat(0xb6b9b4),5,.5,z));add(box(.15,1.8,3,mat(0x777e7c),-5,1.4,z));add(box(.15,1.8,3,mat(0x777e7c),5,1.4,z));}}
 if(i===4){for(let x=-7;x<=7;x+=3.5){add(box(1.6,2.4,.18,wood,x,1.5,-14));add(box(1.25,1.5,.03,mat(0x25202a),x,1.6,-13.88));}}
 if(i===5){ // rooftop parapets and city skyline
  add(box(18,1.1,.4,mat(0x454b55),0,.45,-15.7));add(box(.4,1.1,32,mat(0x454b55),-8.8,.45,0));add(box(.4,1.1,32,mat(0x454b55),8.8,.45,0));
  for(let n=0;n<24;n++){let h=2+Math.random()*8,x=(Math.random()-.5)*70,z=-24-Math.random()*22;let b=box(2+Math.random()*3,h,2,mat(0x18202b),x,h/2-1,z,false);b.material.emissive=new THREE.Color(0x101b2c);add(b)}
  roofEdge=box(2,.12,.3,mat(0x777d86),0,.1,-13,false);
 }
 // exit elevator on far wall, door locked until key and puzzle
 elevatorMesh=add(box(3.2,3.5,.28,mat(0x242322,.35,.7),0,1.75,-15.45));add(box(.08,3.2,.1,trim,-1.55,1.75,-15.25));add(box(.08,3.2,.1,trim,1.55,1.75,-15.25));
 // key item is in a different location each level; use a glowing hovering token.
 const positions=[[-6,0,-6],[5,0,8],[-6,0,11],[6,0,-5],[0,0,11]];
 if(i<5){let p=positions[i];keyMesh=new THREE.Group();keyMesh.position.set(p[0],.85,p[2]);let k=new THREE.Mesh(new THREE.TorusGeometry(.24,.055,8,18),mat(0xd5b16e,.3,.8));k.rotation.x=Math.PI/2;keyMesh.add(k);let stem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.5,8),mat(0xd5b16e,.3,.8));stem.rotation.z=Math.PI/2;stem.position.x=.28;keyMesh.add(stem);add(keyMesh);}
 // puzzle terminal and environmental clue objects
 puzzleMesh=add(box(1.1,1.5,.25,mat(0x17191b,.3,.5),-7,1,-14.5));add(box(.75,.55,.04,mat(0x253b35,.2),-7,1.3,-14.34));
 const clue=add(box(.6,.04,.45,mat(0xb8a98e),-7,.82,-14));
 // unique props and light color
 let ambient=new THREE.PointLight(i===3?0xb7d8e2:i===5?0x7188aa:0xffb77a,i===5?1.8:1.0,28);ambient.position.set(0,3.5,0);ambient.userData.floorLight=true;scene.add(ambient);
 buildMonster(i);
 camera.position.set(0,1.65,11.8);yaw=Math.PI;pitch=0;
 props.push(doorMesh);
}
function buildMonster(i){
 let g=new THREE.Group(),dark=mat([0x090909,0x17100c,0x141516,0xadb4b1,0x08070b,0x090b10][i]),eye= new THREE.MeshBasicMaterial({color:[0xb42c22,0xe6b65c,0xd7d8df,0x80e5ee,0x9c5be0,0xff2920][i]});
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(i===5?.8:.42,i===5?1.8:1.2,5,9),dark);body.position.y=i===5?1.8:1.25;g.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(i===2?.5:.34,18,14),dark);head.position.y=i===5?3.1:2.25;g.add(head);
 for(let x of [-.14,.14]){let e=new THREE.Mesh(new THREE.SphereGeometry(i===5?.11:.055,10,8),eye);e.position.set(x*(i===5?1.8:1),i===5?3.12:2.25,-.3);g.add(e)}
 if(i===1){for(let x of [-.7,.7]){let arm=new THREE.Mesh(new THREE.CylinderGeometry(.12,.08,1.6,8),dark);arm.position.set(x,1.5,-.05);arm.rotation.z=x*.4;g.add(arm)}}
 if(i===2){for(let x of [-.55,.55]){let arm=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,2.4,8),dark);arm.position.set(x,1.4,0);arm.rotation.z=x*.7;g.add(arm)}}
 if(i===3){head.scale.set(1.3,.8,1.2);let mouth=new THREE.Mesh(new THREE.BoxGeometry(.4,.1,.06),eye);mouth.position.set(0,2.1,-.3);g.add(mouth)}
 if(i===4){let crown=new THREE.Mesh(new THREE.ConeGeometry(.5,.8,5),dark);crown.position.y=3;g.add(crown)}
 if(i===5){for(let x of [-1,1]){let horn=new THREE.Mesh(new THREE.ConeGeometry(.22,1.3,7),dark);horn.position.set(x*.55,3.9,0);horn.rotation.z=x*-.45;g.add(horn)}}
 g.position.set(i===5?0:((i%2)?6:-6),0,-5);g.visible=i!==5;scene.add(g);monsterGroup=g;
}
function floorIntro(i,done){const f=floors[i];$('cinemaTag').textContent=f.chapter+' · '+f.name;$('cinemaTitle').textContent=f.title;$('cinemaText').textContent=f.intro;$('cinema').classList.remove('hidden');cinemaNext=done;renderer.domElement.requestPointerLock?.();document.exitPointerLock?.()}
function advanceCinema(){if($('cinema').classList.contains('hidden'))return;$('cinema').classList.add('hidden');if(cinemaNext){let fn=cinemaNext;cinemaNext=null;fn()}}
function begin(){if(!desktop)return;Object.keys(keys).forEach(k=>keys[k]=false);activeFloor=0;maskLevel=0;hasKey=false;puzzleSolved=false;battery=100;dead=false;playing=true;paused=false;buildFloor(0);buildMask();$('menu').classList.add('hidden');$('hud').classList.remove('hidden');$('chapter').textContent=floors[0].chapter;$('floorLabel').textContent='ЭТАЖ 1 · НОМЕР 407';$('maskName').textContent='МАСКА · НЕ ПРОБУЖДЕНА';$('ability').textContent='Q — ЭВОЛЮЦИЯ';floorIntro(0,()=>{notice('Осмотри номер. Маска где-то рядом.');renderer.domElement.requestPointerLock()});}
function useMask(){if(maskLevel===0){notice('Маска ещё не найдена. Ищи её в комнате.');return}if(maskActive){notice('Маска уже активна.');return}if(maskCooldown>0){notice('Маска восстанавливается: '+Math.ceil(maskCooldown)+' сек.');return}maskActive=true;maskLeft=20;let ability=floors[activeFloor].ability;notice('ЭВОЛЮЦИЯ: '+floors[activeFloor].mask);sound(90+activeFloor*30,.5,'sawtooth');$('maskClock').textContent='20 СЕК';}
function interact(){
 if(!near)return;
 if(near==='mask'){maskLevel=1;scene.remove(maskObject);near=null;$('maskName').textContent='МАСКА · '+floors[0].mask;$('ability').textContent=floors[0].ability;notice('МАСКА НАЙДЕНА. ЕЁ ФОРМА МЕНЯЕТСЯ НА КАЖДОМ ЭТАЖЕ.');sound(250,.3);return}
 if(near==='key'){hasKey=true;if(keyMesh)keyMesh.visible=false;notice('НАЙДЕН ПРЕДМЕТ: '+floors[activeFloor].key);sound(620,.15);return}
 if(near==='puzzle'){const f=floors[activeFloor];let answer=prompt(f.puzzle+'\n\nПодсказка: код этого этажа — '+f.code+' (введи его, если разгадал загадку).');if(answer!==null){if(answer.trim()===f.code){puzzleSolved=true;notice('ЗАГАДКА РЕШЕНА. ЛИФТ РАЗБЛОКИРОВАН.');sound(520,.25)}else{notice('НЕВЕРНО. ИЩИ ПОДСКАЗКИ НА ЭТАЖЕ.');sound(85,.3,'sawtooth')}}return}
 if(near==='elevator'){if(activeFloor===5){roofFinal();return}if(!hasKey){notice('ЛИФТ ЗАПЕРТ. НУЖЕН КЛЮЧ ЭТОГО ЭТАЖА.');sound(100,.2);return}if(!puzzleSolved){notice('СИСТЕМА БЕЗОПАСНОСТИ: СНАЧАЛА РЕШИ ЗАГАДКУ.');return}activeFloor++;maskLevel=activeFloor+1;hasKey=false;puzzleSolved=false;battery=Math.max(50,battery);$('floorLabel').textContent='ЭТАЖ '+(activeFloor+1)+' · '+floors[activeFloor].name;$('chapter').textContent=floors[activeFloor].chapter;$('maskName').textContent='МАСКА · '+floors[activeFloor].mask;$('ability').textContent=floors[activeFloor].ability;buildFloor(activeFloor);floorIntro(activeFloor,()=>{renderer.domElement.requestPointerLock();notice('Новая эволюция маски: '+floors[activeFloor].power)});return}
}
let maskObject;
function buildMask(){maskObject=new THREE.Group();maskObject.position.set(-5,.9,-10);let shell=new THREE.Mesh(new THREE.SphereGeometry(.32,18,12),mat(0x38533e));shell.scale.set(1,.7,.5);maskObject.add(shell);for(let x of [-.14,.14]){let e=new THREE.Mesh(new THREE.SphereGeometry(.065,10,8),mat(0xe8c98a));e.position.set(x,.04,-.2);maskObject.add(e)}let horn=new THREE.Mesh(new THREE.ConeGeometry(.13,.32,5),mat(0x536e4b));horn.position.y=.28;maskObject.add(horn);scene.add(maskObject);props.push(maskObject)}
function update(dt){
 elapsed+=dt;camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 const fwd=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));let dir=new THREE.Vector3();if(keys.KeyW)dir.add(fwd);if(keys.KeyS)dir.sub(fwd);if(keys.KeyD)dir.add(right);if(keys.KeyA)dir.sub(right);
 if(dir.lengthSq()){dir.normalize();let sp=keys.ShiftLeft?4.8:2.8;if(maskActive&&activeFloor===2)sp=4.2;camera.position.addScaledVector(dir,sp*dt)}
 camera.position.x=THREE.MathUtils.clamp(camera.position.x,-8,8);camera.position.z=THREE.MathUtils.clamp(camera.position.z,-14,14);
 if(maskActive&&activeFloor===2&&keys.Space)camera.position.y=THREE.MathUtils.clamp(camera.position.y+2*dt,1.65,3.8);else camera.position.y=1.65;
 hand.visible=!maskActive;hand.position.y=-.35+Math.sin(elapsed*7)*.008;
 battery=Math.max(0,battery-(flashOn?.012:0));if(battery===0){flashOn=false;flash.intensity=0}$('battery').style.width=battery+'%';if(flashOn)flash.intensity=3.4;
 if(maskActive){maskLeft-=dt;if(maskLeft<=0){maskActive=false;maskCooldown=40;notice('ЭВОЛЮЦИЯ ЗАВЕРШЕНА · ПЕРЕЗАРЯДКА 40 СЕК');$('maskClock').textContent='';}}
 if(maskCooldown>0){maskCooldown-=dt;$('maskClock').textContent='ЗАРЯДКА '+Math.ceil(maskCooldown)+'С'}else if(!maskActive)$('maskClock').textContent='';
 if(maskActive)$('maskClock').textContent=Math.ceil(maskLeft)+' СЕК';
 // floor-specific enemy logic. Mask abilities disrupt its detection.
 if(monsterGroup&&activeFloor<5){let dx=camera.position.x-monsterGroup.position.x,dz=camera.position.z-monsterGroup.position.z,dist=Math.hypot(dx,dz);monsterGroup.visible=true;
  let speed=[.8,1.1,1.45,2.1,.95][activeFloor];let canDetect=!maskActive;
  if(activeFloor===1&&maskActive)canDetect=false;
  if(activeFloor===3&&maskActive)canDetect=false;
  if(activeFloor===4&&maskActive)canDetect=false;
  if(canDetect&&dist<13){monsterGroup.position.x+=dx/(dist||1)*speed*dt;monsterGroup.position.z+=dz/(dist||1)*speed*dt;monsterGroup.lookAt(camera.position.x,1.4,camera.position.z);if(dist<1.55)triggerScare()}
  else{monsterGroup.position.x+=Math.sin(elapsed*.7+activeFloor)*dt*.35;monsterGroup.position.z+=Math.cos(elapsed*.5)*dt*.2}
 }
 if(activeFloor===0&&!maskLevel&&camera.position.distanceTo(new THREE.Vector3(-5,1.65,-10))<2.1)near='mask';
 else if(keyMesh&&keyMesh.visible&&camera.position.distanceTo(keyMesh.position)<2.1)near='key';
 else if(puzzleMesh&&camera.position.distanceTo(puzzleMesh.position)<2.5)near='puzzle';
 else if(elevatorMesh&&camera.position.distanceTo(elevatorMesh.position)<3.2)near='elevator';
 else near=null;
 $('prompt').textContent=near?({mask:'[E] ВЗЯТЬ МАСКУ',key:'[E] ПОДОБРАТЬ '+floors[activeFloor].key,puzzle:'[E] ИСПОЛЬЗОВАТЬ ТЕРМИНАЛ',elevator:'[E] ВЫЗВАТЬ ЛИФТ'}[near]):'';
 if(activeFloor===5&&camera.position.z<-10&&!dead)roofFinal();
}
function triggerScare(){if(dead)return;dead=true;playing=false;document.exitPointerLock?.();$('hud').classList.add('hidden');$('scareName').textContent=floors[activeFloor].monster+' — '+floors[activeFloor].scare;$('scareFace').textContent=['◉','♟','◒','☻','♜','☠'][activeFloor];$('jumpscare').classList.remove('hidden');sound(45,.9,'sawtooth',.16);setTimeout(()=>{$('jumpscare').classList.add('hidden');$('cinemaTag').textContent='YOU WERE NEVER CHECKED OUT';$('cinemaTitle').textContent='ROOM '+String(407+activeFloor);$('cinemaText').textContent='Тьма снова поглотила коридор. Отель изменился, но твоя история ещё не закончена.';$('cinema').classList.remove('hidden');cinemaNext=()=>{dead=false;playing=true;buildFloor(activeFloor);renderer.domElement.requestPointerLock()};},1500)}
function roofFinal(){
 if(dead)return;
 dead=true;playing=false;document.exitPointerLock?.();$('hud').classList.add('hidden');
 $('cinemaTag').textContent='THE ROOFTOP · FINAL CUTSCENE';$('cinemaTitle').textContent='ONE LAST LOOK';
 $('cinemaText').textContent='Ты подходишь к самому краю крыши. Внизу раскинулся ночной город. Ветер стихает. На мгновение кажется, что всё закончилось...';
 $('cinema').classList.remove('hidden');
 cinemaNext=()=>{
  setTimeout(()=>{
   $('cinemaTag').textContent='BEHIND YOU';$('cinemaTitle').textContent='FOOTSTEPS';
   $('cinemaText').textContent='Шаг. Ещё один. Ты медленно оборачиваешься. Последний гость стоит совсем близко.';
   cinemaNext=()=>{
    $('cinema').classList.add('hidden');$('jumpscare').classList.remove('hidden');$('scareFace').textContent='☠';
    $('scareName').textContent='THE LAST GUEST';sound(38,1.2,'sawtooth',.2);
    setTimeout(()=>{
     $('jumpscare').classList.add('hidden');$('cinema').classList.remove('hidden');
     $('cinemaTag').textContent='FINAL MOMENT';$('cinemaTitle').textContent='THE FALL';
     $('cinemaText').textContent='Монстр толкает тебя в спину. Ноги отрываются от крыши. Отель исчезает над головой. Ты падаешь в темноту...';
     cinemaNext=()=>{$('cinema').classList.add('hidden');$('ending').classList.remove('hidden')};
    },1800);
   };
  },1800);
 };
}
function pause(){paused=!paused;if(paused){document.exitPointerLock?.();$('pause').classList.remove('hidden')}else{$('pause').classList.add('hidden');renderer.domElement.requestPointerLock()}}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function animate(){requestAnimationFrame(animate);let dt=Math.min(clock.getDelta(),.04);if(playing&&!paused&&!dead)update(dt);renderer.render(scene,camera)}
function startGame(){begin()}
$('newGame').onclick=startGame;$('openOptions').onclick=()=>{$('menu').classList.add('hidden');$('options').classList.remove('hidden')};$('optionsBack').onclick=()=>{$('options').classList.add('hidden');$('menu').classList.remove('hidden')};$('resume').onclick=pause;$('pauseOptions').onclick=()=>{$('pause').classList.add('hidden');$('options').classList.remove('hidden')};$('toMenu').onclick=()=>{playing=false;paused=false;$('pause').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden')};$('restart').onclick=()=>{$('ending').classList.add('hidden');$('menu').classList.remove('hidden')};
$('sens').oninput=e=>{sensitivity=+e.target.value;$('sensOut').textContent=sensitivity.toFixed(2)};$('vol').oninput=e=>{volume=+e.target.value;$('volOut').textContent=Math.round(volume*100)+'%'};
init();
