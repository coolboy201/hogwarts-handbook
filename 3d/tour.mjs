import * as T from 'three';
import { buildLab, buildLake, courtyardOffset, world } from './world.mjs?v=passage2';
import { createAmbience } from './audio.mjs';
import { applyIngredient } from './recipe.mjs';

const physicsURL = 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js';
const reducedMotion = () => document.body.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function startTour(dialog, area, close) {
  const app=window.HogwartsApp;
  const recipe=app.DATA.POTION_DATA;
  const query=(selector)=>dialog.querySelector(selector);
  const heading=query('h1');
  const status=query('.night-status');
  const action=query('.night-action');
  const help=query('.night-help');
  const panel=query('.night-panel');
  const stick=query('.night-stick');
  const jump=query('.night-jump');
  const touch=matchMedia('(pointer: coarse)').matches;
  dialog.classList.toggle('night-touch',touch);
  const skip=query('[data-skip]');
  const walk=query('[data-walk]');
  const focus=query('[data-focus]');
  const labShortcut=query('[data-lab]');
  const sound=query('[data-sound]');
  const canvasHost=query('.night-canvas');

  const { default: R }=await import(physicsURL);
  await R.init();
  if(!dialog.isConnected) return ()=>{};
  const renderer=new T.WebGLRenderer({antialias:!touch,powerPreference:touch?'default':'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,touch?1.25:1.7));
  renderer.shadowMap.enabled=!touch;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.24;
  renderer.outputColorSpace=T.SRGBColorSpace;
  canvasHost.append(renderer.domElement);
  const canvas=renderer.domElement;
  const camera=new T.PerspectiveCamera(61,1,.055,230);
  camera.rotation.order='YXZ';
  const lens = new T.Vector3();
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const events=new AbortController();
  const keys=new Set();
  const listen=(object,event,cb,options={})=>object.addEventListener(event,cb,{...options,signal:events.signal});
  const mixer={};
  let scene, physics, control, player, capsule, models, effects, targets, listener, ambience;
  let mode='loading', yaw=0, pitch=0, verticalSpeed=0, footDistance=0, gate=0, secret=0;
  let selected=null, held=null, pouring=null, lastFocus=null, statusTone='', hit=null, steps=0, runeRead=false;
  let ride=0, time=0, last=performance.now(), frame, burst=null;
  let stepColor = new T.Color('#24374e');
  const movement=new T.Vector3();
  const stickInput=new T.Vector2();
  let stickPointer=null, drag=null, suppressClick=false;
  let grounded=false, jumpBufferedUntil=0;
  const cameraGoal=new T.Vector3();
  const reactColor = new T.Color();
  const focusDistance=2.85;

  function resize(){
    const {clientWidth:w,clientHeight:h}=canvasHost;
    if(!w||!h) return;
    camera.aspect=w/h;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvasHost);
  resize();

  function resetStick(){
    const id=stickPointer;
    stickPointer=null;
    stickInput.set(0,0);
    stick.style.removeProperty('--stick-x');
    stick.style.removeProperty('--stick-y');
    if(id!==null && stick.hasPointerCapture(id)) stick.releasePointerCapture(id);
  }

  function resetInput(){
    keys.clear();
    jumpBufferedUntil=0;
    resetStick();
    const id=drag?.id;
    if(drag) suppressClick=true;
    drag=null;
    if(id!==undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  function releaseMouse(){
    resetInput();
    if(document.pointerLockElement===canvas) document.exitPointerLock();
  }

  function setMode(next){
    mode=next;
    dialog.dataset.mode=mode;
    stick.hidden=jump.hidden=!touch||mode!=='walk';
    if(mode==='walk') canvas.focus({preventScroll:true});
  }

  function queueJump(){
    if(mode==='walk') jumpBufferedUntil=time+.12;
  }

  function collider(x,y,z,w,h,d,tilt=0){
    const shape = R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z);
    if (tilt) shape.setRotation({x: Math.sin(tilt/2), y: 0, z: 0, w: Math.cos(tilt/2)});
    return physics.createCollider(shape);
  }

  function bindTarget(object,label,id){
    object.userData.action={label,id};
    targets.push(object);
  }

  function disposeScene(){
    if(!scene) return;
    if(held) dropHeld();
    if(listener) camera.remove(listener);
    ambience?.dispose();
    ambience=null;
    listener?.getInput().disconnect();
    listener=null;
    const resources=new Set();
    scene.traverse((object)=>{
      if(object.geometry) resources.add(object.geometry);
      if(!object.material) return;
      for(const mat of [].concat(object.material)){
        resources.add(mat);
        for(const value of Object.values(mat)) if(value?.isTexture) resources.add(value);
        for(const uniform of Object.values(mat.uniforms||{})) if(uniform.value?.isTexture) resources.add(uniform.value);
      }
    });
    for(const resource of resources) resource.dispose();
    physics.free();
  }

  function positionPlayer(position) {
    const foot=position.y-1.64;
    player.setTranslation({x:position.x,y:foot+.83,z:position.z},true);
    player.setNextKinematicTranslation({x:position.x,y:foot+.83,z:position.z});
    physics.step();
    camera.position.copy(position);
    verticalSpeed=0;
    grounded=false;
    jumpBufferedUntil=0;
    footDistance=0;
  }

  function loadZone(zone, boat=false){
    releaseMouse();
    disposeScene();
    area=zone;
    scene=new T.Scene();
    scene.add(camera);
    physics=new R.World({x:0,y:-9.8,z:0});
    control=physics.createCharacterController(.015);
    control.enableAutostep(.26,.23,false);
    control.enableSnapToGround(.34);
    player=physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
    capsule=physics.createCollider(R.ColliderDesc.capsule(.53,.29),player);
    const {m,fx,dust}=world(scene);
    effects={...fx,dust};
    targets=[];
    const lab = buildLab(scene,m,effects,collider,bindTarget,recipe.ingredients);
    const exterior = new T.Group();
    exterior.position.copy(courtyardOffset);
    scene.add(exterior);
    const outsideCollider = (x,y,z,...shape) =>
      collider(x,y+courtyardOffset.y,z+courtyardOffset.z,...shape);
    const outside = buildLake(exterior,m,effects,outsideCollider,bindTarget,{reflectionSize:touch?256:512});
    scene.background = exterior.background;
    scene.fog = exterior.fog;
    const dockSpawn = outside.spawn.add(courtyardOffset);
    models = {...outside, ...lab, dockSpawn, labSpawn:lab.spawn,
      spawn: area==='lake' ? dockSpawn : lab.spawn,
      gateZ: outside.door.position.z + courtyardOffset.z};
    heading.textContent=area==='lake' ? '黑湖' : '魔药教室';
    gate=0; secret=0; ride=0; steps=0; selected=null; held=null; pouring=null; burst=null; hit=null; runeRead=false;
    stepColor.set('#24374e');
    yaw=0; pitch=0;
    positionPlayer(models.spawn);
    camera.rotation.set(-.025,0,0);
    setMode(boat ? 'ride' : 'walk');
    panel.hidden=true;
    action.hidden=true;
    skip.hidden=mode!=='ride';
    walk.hidden=mode==='ride'||touch;
    labShortcut.hidden=area!=='lake';
    focus.hidden=area!=='lab';
    query('.night-crosshair').hidden=mode!=='walk';
    help.textContent=mode==='ride' ? '你可以随时跳过这段渡船。' : walkHelp();
    status.textContent=area==='lake' ? (boat?'前方的塔楼已经亮灯。':'沿石阶直走，靠近大门会自动开门。') : '走向烛光下的操作台。也可以沿两侧过道寻找藏室。';
    if(sound.getAttribute('aria-pressed')==='true') enableSound();
  }

  function walkHelp(){
    return touch?'左手摇杆移动 · 右侧滑动转向 · 点击物件互动':'WASD 移动 · 鼠标环视 · 空格跳跃 · E 互动 · Esc 释放鼠标';
  }
  function enableSound(){
    if(!listener){
      listener=new T.AudioListener();
      camera.add(listener);
      ambience=createAmbience(listener);
      ambience.source(5.3,.7,3.6,'fire',.60);
        ambience.source(-5.6,4.8,-3.5,'rain',.36);
      ambience.source(1,17,courtyardOffset.z-11,'bell',.52);
      ambience.source(-3,-.9,courtyardOffset.z+12,'rain',.47);
    }
    listener.context.resume().catch(()=>{});
    listener.setMasterVolume(.75);
  }
  sound.onclick=()=>{
    const enabled=sound.getAttribute('aria-pressed')!=='true';
    sound.setAttribute('aria-pressed',String(enabled));
    sound.textContent=enabled?'关闭环境音':'开启环境音';
    if(enabled) enableSound();
    else listener?.setMasterVolume(0);
    if(mode==='walk'&&!touch) canvas.focus({preventScroll:true});
  };

  function endRide(){
    if(mode!=='ride') return;
    setMode('walk');
    ride=1;
    models.boat.position.set(1.28,-.5,17);
    models.boat.rotation.set(0,Math.PI,0);
    positionPlayer(models.spawn);
    camera.rotation.set(-.025,0,0);
    heading.textContent='城堡码头';
    status.textContent='沿石阶直走，靠近大门会自动开门。';
    help.textContent=walkHelp();
    skip.hidden=true;
    walk.hidden=touch;
    query('.night-crosshair').hidden=false;
  }

  const requestLook = () => {
    try { canvas.requestPointerLock?.()?.catch?.(()=>{}); } catch { /* Drag to look is still available. */ }
  };
  walk.onclick=()=>{
    canvas.focus();
    requestLook();
  };
  skip.onclick=endRide;
  labShortcut.onclick=enterLab;
  focus.onclick=()=>approach();

  function enterLab(){
    if (mode==='ride') endRide();
    positionPlayer(models.labSpawn);
    yaw = pitch = 0;
    syncArea(models.labSpawn.z);
  }

  function approach(){
    if(mode!=='walk') return;
    releaseMouse();
    lastFocus={position:camera.position.clone(),yaw,pitch};
    if(camera.position.distanceTo(new T.Vector3(0,1.65,-.15))>3) lastFocus={position:new T.Vector3(0,1.65,.55),yaw:0,pitch:0};
    setMode('bench');
    camera.position.set(.10,2.22,innerWidth<700?.95:.71);
    camera.lookAt(innerWidth<700? .12:.47,1.39,-1.47);
    query('.night-crosshair').hidden=true;
    action.hidden=true;
    walk.hidden=true;
    focus.hidden=true;
    help.textContent='点击药瓶拿起。拖动观察瓶身，然后倾倒。';
    status.textContent=steps ? '可以继续调配。' : '从操作台上的药瓶中选择第一样材料。';
    renderBench();
  }

  function dropHeld(){
    if(!held) return;
    const data=held.userData.home;
    held.userData.bottle.cork.visible = true;
    held.position.copy(data.position);
    held.rotation.copy(data.rotation);
    held=null;
    selected=null;
  }

  function backToWalk(){
    if(pouring) return;
    dropHeld();
    setMode('walk');
    panel.hidden=true;
    query('.night-crosshair').hidden=false;
    walk.hidden=touch;
    focus.hidden=false;
    if(lastFocus){
      positionPlayer(lastFocus.position);
      yaw=lastFocus.yaw;
      pitch=lastFocus.pitch;
    }
    help.textContent=walkHelp();
  }

  function inspect(id){
    if(pouring||steps===recipe.correctOrder.length) return;
    if(mode==='walk') approach();
    if(mode!=='bench') return;
    dropHeld();
    const index=recipe.ingredients.findIndex(item=>item.id===id);
    if(index<0) return;
    selected=recipe.ingredients[index];
    held=models.bottles[index].body;
    held.userData.home={position:held.position.clone(),rotation:held.rotation.clone()};
    held.position.set(camera.aspect < .8 ? -.03 : -.24, 1.97, -.30);
    held.rotation.set(.24,-.20,-.10);
    renderBench();
  }

  function renderBench(){
    if(mode!=='bench')return;
    const complete=steps===recipe.correctOrder.length;
    panel.hidden=false;
    const destination=app.State.get().clues.library ? ['forbidden_forest','前往禁林入口'] : ['library','前往图书馆'];
    panel.innerHTML=`
      <h2>${selected ? selected.name : '夜雾澄明剂'}</h2>
      ${selected ? `<p>${selected.sub}</p><p>在画面上拖动药瓶，查看瓶身与材料。</p>`
         : `<p>调配进度 ${steps} / ${recipe.correctOrder.length}</p>
            ${complete ? (runeRead ? '<p>锅底秘文已收录进手册。</p>' : '<p>雾散后，锅底出现了两行字。</p>')
            : `<details><summary>展开配方</summary><ol>${recipe.recipeLines.map(line=>`<li>${line.slice(2)}</li>`).join('')}</ol></details>`}
            ${complete?'':`<div class="night-ingredients">${recipe.ingredients.map(item=>`<button type="button" data-ingredient="${item.id}">${item.name}</button>`).join('')}</div>`}`}
      <div class="night-panel-actions">
        ${selected ? '<button type="button" data-pour>倾倒入坩埚</button><button type="button" data-put>放回药瓶</button>' : ''}
        ${complete&&!runeRead ? '<button type="button" data-rune>查看锅底秘文</button>' : ''}
        ${runeRead ? `<button type="button" data-next>${destination[1]}</button>` : ''}
        <button type="button" data-back>离开操作台</button>
      </div>`;
    panel.querySelectorAll('[data-ingredient]').forEach(btn=>btn.onclick=()=>inspect(btn.dataset.ingredient));
    const pourBtn=query('[data-pour]');
    if(pourBtn) pourBtn.onclick=pour;
    const put=query('[data-put]');
    if(put) put.onclick=()=>{if(!pouring){dropHeld();renderBench();}};
    const rune=query('[data-rune]');
    if(rune) rune.onclick=recordRune;
    const next=query('[data-next]');
    if(next) next.onclick=()=>close(()=>app.navigateToLocation(destination[0]));
    query('[data-back]').onclick=backToWalk;
  }
  function recordRune(){
    if(steps!==recipe.correctOrder.length||runeRead) return;
    runeRead=true;
    if(app.State.setClue('potions',recipe.clueText)){
      app.pulseHandbook('魔药课线索已写入手册！');
      app.Map.render();
    }
    status.textContent=recipe.clueText;
    renderBench();
  }

  function effectParticles(mode,color){
    if(burst){scene.remove(burst);burst.geometry.dispose();burst.material.dispose();}
    const count=mode===1?170:115;
    const positions=new Float32Array(count*3);
    const seeds=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random()]);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    const material=new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color(color)},opacity:{value:.8},scale:{value:mode===1?20:7}},
      transparent:true,depthWrite:false,
      vertexShader:`uniform float scale; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(scale/-p.z,1.,15.);gl_Position=projectionMatrix*p;}`,
      fragmentShader:`uniform vec3 tint;uniform float opacity;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,opacity*(1.-smoothstep(.02,.50,r)));}`
    });
    burst=new T.Points(geometry,material);
    burst.frustumCulled=false;
    burst.userData={mode,seeds,start:time};
    scene.add(burst);
  }

  function pour(){
    if(!selected||pouring)return;
    const { halfHeight, cork } = held.userData.bottle;
    const home = held.userData.home.position;
    const pot = models.cauldron.position;
    // Keep even the widest shoulder above the rim while rotating.
    const lip = new T.Vector3(pot.x - .08, pot.y + .93, pot.z);
    pouring = {
      start: time,
      from: held.position.clone(),
      rotation: held.quaternion.clone(),
      upright: new T.Quaternion(),
      lip,
      overPot: lip.clone().add(new T.Vector3(0, halfHeight, 0)),
      overSlot: new T.Vector3(home.x, lip.y + halfHeight, home.z),
      result: applyIngredient(recipe, steps, selected.id),
      applied: false,
    };
    cork.visible = false;
    panel.querySelectorAll('button').forEach(btn=>{btn.disabled=true;});
  }

  function updatePour(){
    if(!pouring)return;
    const p = pouring;
    const t = Math.min(1, (time - p.start) / (reducedMotion() ? .55 : 1.85));
    const phase = (a, b) => T.MathUtils.smoothstep(t, a, b);
    const { halfHeight } = held.userData.bottle;
    // First undo any inspection rotation in free space, then cross the rack.
    if (t < .15) {
      held.quaternion.slerpQuaternions(p.rotation, p.upright, phase(0, .15));
    } else if (t < .33) {
      held.quaternion.identity();
      held.position.lerpVectors(p.from, p.overPot, phase(.15, .33));
    } else if (t < .76) {
      const tilt = 2.12 * (phase(.33, .49) - phase(.63, .76));
      held.rotation.set(0, 0, -tilt);
      held.position.copy(p.overPot);
      held.position.x -= halfHeight * Math.sin(tilt);
    } else {
      held.quaternion.identity();
      held.userData.bottle.cork.visible = true;
      held.position.lerpVectors(p.overPot, p.overSlot, phase(.76, .90));
      held.position.lerp(held.userData.home.position, phase(.90, 1));
    }
    models.stream.visible = t >= .46 && t < .65;
    if (models.stream.visible) {
      const positions = models.stream.geometry.attributes.position;
      const surface = models.liquid.getWorldPosition(lens);
      const mouth = held.localToWorld(p.lip.set(0, halfHeight, 0));
      for (let i = 0; i < positions.count; i++) {
        const f = (t * 9 + i * .071) % 1;
        const spread = Math.sin(f * Math.PI) * .018;
        positions.setXYZ(i,
          T.MathUtils.lerp(mouth.x, surface.x, f) + Math.sin(i * 18.7) * spread,
          T.MathUtils.lerp(mouth.y, surface.y, f * f),
          T.MathUtils.lerp(mouth.z, surface.z, f) + Math.cos(i * 19.2) * spread);
      }
      positions.needsUpdate = true;
      models.stream.material.color.set(selected.color);
    }
    if(t>.53&&!p.applied){
      p.applied=true;
      const state=p.result;
      steps=state.step;
      stepColor.set(state.color);
      statusTone=state.correct?'correct':'wrong';
      status.textContent=state.message;
      effectParticles(state.correct?steps:0,state.particles);
      if(state.correct) app.Sound.playPotionOk();
      else app.Sound.playPotionErr();
    }
    if(t>=1){
      models.stream.visible=false;
      pouring=null;
      dropHeld();
      renderBench();
    }
  }

  function updateBurst(){
    if(!burst)return;
    const {mode:reaction,seeds,start}=burst.userData;
    const elapsed=time-start;
    const t=elapsed/2.1;
    const positions=burst.geometry.attributes.position;
    for(let i=0;i<seeds.length;i++){
      const [a,b,c]=seeds[i];
      const angle=a*Math.PI*2+elapsed*(c-.5);
      const radius=reaction===1 ? .10+b*.31+t*.08 : .02+b*(.17+t*.48);
      const height=reaction===1 ? .27*(1-Math.min(t,1))+c*.09 : c*.13+(reaction===2?.28:.58)*t*b;
      positions.setXYZ(i,Math.cos(angle)*radius,1.41+height,-1.82+Math.sin(angle)*radius);
    }
    positions.needsUpdate=true;
    burst.material.uniforms.opacity.value=Math.max(0,(reaction===1?.42:.84)*(1-t));
    if(t>1){
      scene.remove(burst);
      burst.geometry.dispose();
      burst.material.dispose();
      burst=null;
    }
  }

  function openGate(){
    if (gate) return;
    gate = 1;
    status.textContent = '大门正在开启，向前走入魔药教室。';
  }

  function syncArea(z){
    const next = z < 8.65 ? 'lab' : z < models.gateZ ? 'passage' : 'lake';
    if (next === area) return;
    area = next;
    const inside = area === 'lab';
    models.spawn = inside ? models.labSpawn : models.dockSpawn;
    labShortcut.hidden = inside;
    focus.hidden = !inside;
    heading.textContent = inside ? '魔药教室' : area === 'passage' ? '北门拱廊' : '城堡码头';
    status.textContent = inside ? '走近坩埚，或沿两侧过道探索。' :
      area === 'passage' ? '红毯通向魔药教室，身后是黑湖。' : '沿石阶可以返回码头。';
    if (inside && app.State.get().currentLocation !== 'potions') app.navigateToLocation('potions');
  }

  function crossGate(position){
    if (Math.abs(position.x) < 1.38 && Math.abs(position.z - models.gateZ) < 2.7) openGate();
    if (models.gateBody && models.door.rotation.y > 1.43) {
      physics.removeCollider(models.gateBody, true);
      models.gateBody = null;
    }
    syncArea(position.z);
  }

  function interact(hitTarget){
    if(!hitTarget)return;
    const {id}=hitTarget;
    if(id==='gate'){
      openGate();
    }else if(id==='hidden'){
      secret=1;
      models.hiddenBody.setEnabled(false);
      status.textContent='门后是一间狭小的藏室。架上的纸条还在。';
    }else if(id==='note'){
      if(secret)status.textContent='巡夜备忘：林间提灯不得用冷焰。放学后，把旧灯送回北坡。';
    }else if(id==='workbench'){
      approach();
    }else{
      inspect(id);
    }
  }

  function aim(x=0,y=0){
    ray.setFromCamera(pointer.set(x,y),camera);
    ray.far=mode==='bench'?5.5:focusDistance;
    const intersections=ray.intersectObjects(targets,true);
    for(const intersection of intersections){
      let object=intersection.object;
      while(object&&!object.userData.action) object=object.parent;
      const result=object?.userData.action;
      if(!result||(result.id==='gate' && gate)||result.id==='note'&&!secret) continue;
      return result;
    }
    return null;
  }

  function move(dt){
    const x=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
    const z=Number(keys.has('KeyS'))-Number(keys.has('KeyW'));
    movement.set(x+stickInput.x,0,z+stickInput.y).clampLength(0,1);
    movement.applyAxisAngle(T.Object3D.DEFAULT_UP,yaw).multiplyScalar(dt*3);
    if(grounded && jumpBufferedUntil>time){
      verticalSpeed=4.35;
      grounded=false;
      jumpBufferedUntil=0;
      footDistance=0;
    }
    verticalSpeed=Math.max(-7,verticalSpeed-dt*13);
    movement.y=dt*verticalSpeed;
    control.computeColliderMovement(capsule,movement);
    const delta=control.computedMovement();
    const origin=player.translation();
    player.setNextKinematicTranslation({x:origin.x+delta.x,y:origin.y+delta.y,z:origin.z+delta.z});
    physics.timestep=dt;
    physics.step();
    grounded=verticalSpeed<=0 && control.computedGrounded();
    if(grounded) verticalSpeed=-.36;
    else if(verticalSpeed>0 && delta.y<movement.y-.001) verticalSpeed=0;
    if(grounded) footDistance+=Math.hypot(delta.x,delta.z);
    if(footDistance>.73&&grounded){
      footDistance=0;
      if(sound.getAttribute('aria-pressed')==='true') ambience?.step(camera.position.z < courtyardOffset.z + 9);
    }
    const position=player.translation();
    if(position.y < -3){positionPlayer(models.spawn);return;}
    crossGate(position);
    cameraGoal.set(position.x,position.y+.81,position.z);
    camera.position.lerp(cameraGoal,1-Math.exp(-dt*26));
    camera.rotation.set(pitch,yaw,0);
    hit=aim();
    action.hidden=!hit;
    if(hit){
      const label=touch?hit.label:hit.label+' · E';
      if(action.textContent!==label) action.textContent=label;
    }
  }

  action.onclick=()=>{
    interact(hit);
    if(mode==='walk'&&!touch) canvas.focus({preventScroll:true});
  };
  listen(jump,'pointerdown',(event)=>{
    if(event.button!==0) return;
    event.preventDefault();
    queueJump();
  });
  listen(jump,'click',(event)=>{
    if(event.detail===0) queueJump();
  });

  function updateStick(event){
    const rect=stick.getBoundingClientRect();
    const radius=rect.width*.32;
    const x=(event.clientX-rect.left-rect.width/2)/radius;
    const y=(event.clientY-rect.top-rect.height/2)/radius;
    const length=Math.hypot(x,y);
    stickInput.set(x,y).clampLength(0,1);
    if(length<.12) stickInput.set(0,0);
    else stickInput.multiplyScalar(Math.min(1,(length-.12)/.88));
    stick.style.setProperty('--stick-x',stickInput.x*radius+'px');
    stick.style.setProperty('--stick-y',stickInput.y*radius+'px');
  }

  listen(stick,'pointerdown',(event)=>{
    if(mode!=='walk'||stickPointer!==null||event.button!==0) return;
    stickPointer=event.pointerId;
    stick.setPointerCapture(stickPointer);
    updateStick(event);
  });
  listen(stick,'pointermove',(event)=>{
    if(event.pointerId===stickPointer) updateStick(event);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    listen(stick,type,(event)=>{
      if(event.pointerId===stickPointer) resetStick();
    });
  }

  listen(canvas,'pointerdown',(event)=>{
    if(drag||event.button!==0||mode==='ride') return;
    const {left,width}=canvas.getBoundingClientRect();
    const look=mode==='bench'||!touch||event.pointerType==='mouse'||event.clientX>=left+width/2;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,distance:0,look};
    suppressClick=false;
    canvas.setPointerCapture(event.pointerId);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    listen(canvas,type,(event)=>{
      if(drag?.id!==event.pointerId) return;
      suppressClick=type!=='pointerup'||drag.distance>5;
      drag=null;
    });
  }
  listen(document,'pointermove',(event)=>{
    const locked=document.pointerLockElement===canvas&&event.pointerType==='mouse';
    if(!locked&&drag?.id!==event.pointerId) return;
    const dx=locked?event.movementX:event.clientX-drag.x;
    const dy=locked?event.movementY:event.clientY-drag.y;
    if(!locked){
      drag.x=event.clientX;
      drag.y=event.clientY;
      drag.distance+=Math.abs(dx)+Math.abs(dy);
      if(!drag.look) return;
    }
    if(mode==='walk'){
      yaw-=dx*.0034;
      pitch=T.MathUtils.clamp(pitch-dy*.0034,-1.29,1.29);
    }else if(mode==='bench'&&held&&!pouring){
      held.rotation.y+=dx*.012;
      held.rotation.x+=dy*.012;
    }
  });
  listen(canvas,'click',(event)=>{
    if(suppressClick||mode==='ride'||pouring)return;
    const rect=canvas.getBoundingClientRect();
    const chosen=document.pointerLockElement===canvas?hit:aim((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    if(chosen) interact(chosen);
    else if(mode==='walk'&&!touch&&document.pointerLockElement!==canvas) requestLook();
  });
  listen(window,'keydown',(event)=>{
    if(mode!=='walk'||event.altKey||event.ctrlKey||event.metaKey)return;
    if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(event.code)){
      event.preventDefault();
      keys.add(mixer[event.code]||event.code);
    }
    if(event.code==='Space' && !event.target.closest?.('button')){
      event.preventDefault();
      if(!event.repeat) queueJump();
    }
    if(event.code==='KeyE'&&!event.repeat)interact(hit);
  });
  Object.assign(mixer,{ArrowUp:'KeyW',ArrowLeft:'KeyA',ArrowDown:'KeyS',ArrowRight:'KeyD'});
  listen(window,'keyup',(event)=>keys.delete(mixer[event.code]||event.code));
  listen(window,'blur',resetInput);
  listen(window,'orientationchange',resetInput);
  listen(document,'visibilitychange',()=>{
    if(document.hidden) resetInput();
  });
  listen(document,'pointerlockchange',()=>{
    if(document.pointerLockElement!==canvas) resetInput();
  });

  function tick(now){
    const dt=Math.min(.034,Math.max(.001,(now-last)/1000));
    last=now;
    time+=dt;
    if(mode==='ride'){
      ride=Math.min(1,ride+dt/9);
      const z=T.MathUtils.lerp(52,17,T.MathUtils.smoothstep(ride,0,1));
      models.boat.position.set(1.28,-.45+.055*Math.sin(time*2.6),z);
      models.boat.rotation.set(.028*Math.sin(time*2),Math.PI,.036*Math.cos(time*1.8));
      camera.position.set(1.28,1.15+.055*Math.sin(time*2.6),z+.52).add(courtyardOffset);
      camera.lookAt(-1,3.6,courtyardOffset.z-6);
      if(ride>=1)endRide();
    }else if(mode==='walk')move(dt);

    effects.flame.uniforms.time.value=reducedMotion()?0:time;
    effects.dust.material.uniforms.time.value=reducedMotion()?0:time;
    for(const [index,source] of effects.candles.entries()){
      source.f.getWorldPosition(lens);
      source.f.lookAt(camera.position.x,lens.y,camera.position.z);
      source.light.intensity=source.strength*(.96+.07*Math.sin(time*8+index)+.04*Math.sin(time*19+index*.83));
    }
    // Skip the reflection pass when the player is looking into the room.
    models.lake.visible = camera.position.z > models.gateZ || camera.getWorldDirection(lens).z > 0;
    if(models.lake.visible){
      models.lake.material.uniforms.time.value=reducedMotion()?0:time*.54;
      models.mist.uniforms.time.value=reducedMotion()?0:time;
      if(mode!=='ride'&&!reducedMotion()){
        models.boat.position.y=-.50+.055*Math.sin(time*2.2);
        models.boat.rotation.z=.035*Math.sin(time*1.75);
      }
    }
    models.door.rotation.y=T.MathUtils.lerp(models.door.rotation.y,gate*Math.PI/2,1-Math.exp(-dt*6));
    if(area==='lab' || area==='passage'){
      updatePour();
      updateBurst();
      models.hiddenDoor.rotation.y=T.MathUtils.lerp(models.hiddenDoor.rotation.y,secret*1.50,dt*5);
      const {uniforms}=models.liquid.material;
      uniforms.time.value=reducedMotion()?0:time;
      uniforms.color.value.lerp(stepColor,dt*4);
      const reaction=burst?1:0;
      uniforms.strength.value=T.MathUtils.lerp(uniforms.strength.value,reaction,dt*6);
      reactColor.set(statusTone==='wrong'?'#c480ce':steps===2?'#63aaff':'#ffc56b');
      models.reactionLight.color.lerp(reactColor,dt*4);
      const strength=steps===3&&statusTone==='correct'?6:reaction*(steps===2?11:2);
      models.reactionLight.intensity=T.MathUtils.lerp(models.reactionLight.intensity,strength,dt*5);
      models.rune.material.opacity=T.MathUtils.lerp(models.rune.material.opacity,steps===3&&!burst?1:0,dt*3);
    }
    renderer.render(scene,camera);
    frame=requestAnimationFrame(tick);
  }

  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','3D 场景。可拖动环视。');
  loadZone(area,area==='lake'&&!reducedMotion());
  query('.night-load').hidden=true;
  query('.night-controls').hidden=false;
  frame=requestAnimationFrame(tick);
  return ()=>{
    cancelAnimationFrame(frame);
    releaseMouse();
    events.abort();
    observer.disconnect();
    disposeScene();
    renderer.dispose();
  };
}
