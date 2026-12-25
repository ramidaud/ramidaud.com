// Studio cast. Each prop is an independent asset in the space of the right-hand grip.
const usesStudioDrink = n => ['Idle-Sip','Level-up-Toast','Task-Water','Task-Snack'].includes(n);
function createStudioHero(game,prop,slug){
 const T=THREE,root=game.scene, mixer=new T.AnimationMixer(root);
 root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(root);
 root.scale.setScalar(OFFICE.body.hero/(box.max.y-box.min.y));
 const mug=prop?.scene.getObjectByName("Mug");
 if(mug){root.getObjectByName('MugSocket').add(mug);mug.visible=false;}
 const face=root.getObjectByName('Face');
 const eyes=slug==='ben'?['EyeL','EyeR'].map(n=>root.getObjectByName(n)).filter(Boolean)
  .map(eye=>({eye,rotation:new T.Quaternion()})):[];
 let idleBlink=null;
 root.traverse(o=>{
  if(!o.isMesh)return;
  o.frustumCulled=false;
  o.castShadow=true;
  const m=o.material;
  m.skinning=!!o.isSkinnedMesh;
  m.morphTargets=!!o.morphTargetInfluences;
  applyCastSurface(o,slug,face);
 });
 // Sample this character's own grip, including all finger joints. Build
 // local carry tracks so sip, task and locomotion transitions crossfade
 // through the same mixer. Source GLBs and their animations stay intact.
 const sip=game.animations.find(c=>c.name==='Idle-Sip');
 const grip=mug&&sip?sip.tracks.filter(t=>/^Right(Shoulder|Arm|ForeArm|Hand[^.]*)\.quaternion$/.test(t.name)):[];
 const carries=n=>grip.length&&['Idle','Walking','Jog','Sprint'].includes(n);
 function withDrink(clip){
  if(!carries(clip.name))return clip;
  const tracks=clip.tracks.filter(t=>!grip.some(g=>g.name===t.name));
  const x=new T.Vector3(1,0,0),z=new T.Vector3(0,0,1),offset=new T.Quaternion();
  for(const g of grip){
   const arm=g.name==='RightArm.quaternion',fore=g.name==='RightForeArm.quaternion';
   const steps=(arm||fore)&&clip.name!=='Idle'?16:1;
   const times=[],values=[],q=new T.Quaternion();
   for(let i=0;i<=steps;i++){
    const phase=2*Math.PI*i/steps;
    q.fromArray(g.values);
    if(arm)q.multiply(offset.setFromAxisAngle(z,(slug==='grad-student'?.04:.13)+.045*Math.sin(phase)));
    if(fore&&steps>1)q.multiply(offset.setFromAxisAngle(x,.055*Math.cos(phase)));
    times.push(clip.duration*i/steps);
    q.toArray(values,values.length);
   }
   tracks.push(new T.QuaternionKeyframeTrack(g.name,times,values));
  }
  return new T.AnimationClip(clip.name,clip.duration,tracks);
 }
 const actions=Object.fromEntries(game.animations.map(c=>[c.name,mixer.clipAction(withDrink(c))]));
 const flinch=actions.Hurt.getClip().clone();
 flinch.tracks=flinch.tracks.filter(t=>!/Hips|Leg|Foot|Toe/.test(t.name));
 const hit=mixer.clipAction(T.AnimationUtils.makeClipAdditive(flinch,0)).setLoop(T.LoopOnce,1);
 const stride=n=>['Walking','Jog','Sprint'].includes(n);
 const tasks=Object.fromEntries(Object.keys(actions).filter(n=>n.startsWith('Task-')).map(n=>[n.slice(5).toLowerCase(),n]));
 let current,rest=0,alternate=0;
 function play(n){
  if(n==='Hurt'){hit.reset().play();return}
  if(!mug && n==='Idle-Sip')n='Idle-Watch';
  if(n==='Show')n='Show-Aim';
  if(n===current||!actions[n])return;
  const prev=actions[current],next=actions[n],match=stride(n)&&stride(current);
  const phase=match?prev.time/prev.getClip().duration%1:0;
  const fade=match ? .19 : .14;
  if(prev)prev.fadeOut(fade);
  next.reset().setEffectiveWeight(1).play();
  if(prev)next.fadeIn(fade);
  next.time=phase*next.getClip().duration;
  current=n;
  if(mug)mug.visible=usesStudioDrink(n)||!!carries(n);
 }
 // The office looks down 40 degrees. Tilt about character-local X only on
 // locomotion and neutral idle. Clear before the mixer samples another pose.
 const neck=root.getObjectByName('Neck'),base=new T.Quaternion(),axis=new T.Vector3();
 const space=new T.Quaternion(),tilt=new T.Quaternion();
 let applied=false,pitch=0;
 const lift=new URLSearchParams(location.search).get('lift')!=='0';
 function frameHead(dt,cameraLift){
  const target=lift&&(stride(current)||current==='Idle')?(current==='Idle' ? .245 : .17)*cameraLift:0;
  pitch+=THREE.MathUtils.clamp(target-pitch,-dt*1.95,dt*.95);
  if(pitch<.00001)return;
  base.copy(neck.quaternion);space.identity();
  for(let p=neck.parent;p&&p!==root;p=p.parent)space.premultiply(p.quaternion);
  axis.set(1,0,0).applyQuaternion(space.invert());
  tilt.setFromAxisAngle(axis,-pitch);
  neck.quaternion.premultiply(tilt);applied=true;
 }

 let gazeClock=0,blinkAt=2.32,blinkIndex=0;
 function expression(dt){
  // The short idle blink peaks below full closure between clip samples.
  if(eyes.length&&face?.morphTargetInfluences&&current==='Idle'){
   const blink=face.morphTargetInfluences;
   idleBlink=blink[0];
   blink[0]=T.MathUtils.smoothstep(idleBlink,0,.74);
   // Ben glances ahead of each idle head turn.
   const t=actions.Idle.time,step=T.MathUtils.smoothstep;
   const right=step(t,.76,.88)-step(t,1.54,1.73);
   const left=step(t,2.49,2.61)-step(t,3.65,3.84);
   for(const {eye,rotation} of eyes){
    rotation.copy(eye.quaternion);
    eye.rotateZ(.147*right-.13*left);
    eye.rotateX(.035+.048*left);
   }
  }
  // Coach and Ben have their own authored moving blinks.
  if(!stride(current) || !face || slug==='coach' || slug==='ben')return;
  gazeClock+=dt;
  const t=gazeClock-blinkAt;
  if(t>.19){blinkAt+=[4.16,2.85,5.08,3.44][blinkIndex++%4];return}
  if(t>=0){
   const shut=Math.max(0,Math.min(1,t/.06,(.19-t)/.104));
   face.morphTargetInfluences[0]=Math.max(face.morphTargetInfluences[0],shut*shut*(3-2*shut))
  }
 }
 function tick(hero,dt,celebrating,cameraLift=1){
  // Restore the sampled pose even on repeated or zero-duration frames.
  if(idleBlink!==null){
   face.morphTargetInfluences[0]=idleBlink;idleBlink=null;
   for(const {eye,rotation} of eyes)eye.quaternion.copy(rotation);
  }
  if(applied){neck.quaternion.copy(base);applied=false}
  const active=actions[current];
  const finishing=active&&active.time<active.getClip().duration-.14;
  const travelling=hero.walking&&!celebrating;
  const task=!travelling&&tasks[hero.task];
  const idle=!celebrating&&!travelling&&!task;
  rest=idle&&current==='Idle'?rest+dt:0;
  let n=celebrating?'Level-up':travelling?(hero.drink>0?'Sprint':hero.jogging?'Jog':'Walking'):task||
   (/^(Show-|Idle-)/.test(current)&&finishing?current:hero.showOff?'Show-Aim':rest>5.2?(!mug||alternate++%2?'Idle-Watch':'Idle-Sip'):'Idle');
  hero.showOff=false;
  play(n);
  mixer.update(dt);frameHead(dt,cameraLift);expression(dt);
  root.position.set(hero.x,0,hero.z);
  root.rotation.y=hero.face;
 }
 return {root,actions,play,tick,fullClock:true,get pose(){return current},get duration(){return actions['Level-up'].getClip().duration}};
}
