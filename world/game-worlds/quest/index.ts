import { MathUtils, LoadingManager, PointLight, TextureLoader } from "three";
import type { CreateWorld } from "../../src/lib/game-studio/worlds/contract";
import { createWorldControls } from "../../src/lib/game-studio/worlds/engine/controls";
import { watchWorldQuality } from "../../src/lib/game-studio/worlds/engine/presentation";
import { anchorages, bearing, bit, clamp, guardians, harbours, moves, sail, wind } from "./chart";
import { act, checkpoint, enemyMax, openBook, openDoor, readRules, tell, token } from "./voyage";
import { language } from "./words";
import { createHud } from "./hud";
import { type Overlay } from "./story";
import { createBelfry } from "./belfry";
import { createShore } from "./shores";
import { createBoat, createGuardian } from "./marine";
import { makeWater, tide } from "./water";
import { makeWeather } from "./weather";
import { placeGuardian, viewpoint } from "./camera";
import { surfaces } from "./surfaces";
import { dockwork } from "./dockwork";
import { conductor } from "./cues";

const shortcuts: Record<string,string> = {
  KeyE:"E", Space:"E", KeyW:"W", ArrowUp:"W", KeyS:"S", ArrowDown:"S", KeyF:"F", KeyL:"L",
  Escape:"Esc", Digit1:"1", Digit2:"2", Digit3:"3", Digit4:"4", Digit5:"5", KeyR:"R",
};
const create:CreateWorld = async ctx => {
  const { scene, camera, signal }=ctx;
  // One loading manager per mount. Start decoding while we build the hull
  // and piers, then release the camera only after every map is available.
  const manager=new LoadingManager();
  const loader=new TextureLoader(manager);
  const asset=(key:string)=>loader.load(ctx.asset(key));
  const finished=new Promise<void>((resolve,reject)=>{
    manager.onLoad=resolve;
    manager.onError=()=>reject(new DOMException("Unavailable quest material","NetworkError"));
  });
  const r=readRules(ctx), book=openBook(ctx.resume,r), s=book.state, text=language(ctx.locale);
  const water=makeWater(ctx,asset("whitecaps")), tower=createBelfry(ctx,r,asset("patina"));
  const shores=(["home","reef","grove","kiln"] as const).map((id,i)=>{
    const shore=createShore(id,asset), h=harbours[i];
    shore.root.position.set(h.x,0,h.z);shore.root.rotation.y=h.yaw;
    scene.add(shore.root);
    return shore;
  });
  const material=surfaces(ctx,[...shores.map(p=>p.root),tower.root,tower.props],asset("staves"));
  const stock=dockwork(shores.map(p=>p.root),material.material);
  const weather=makeWeather(ctx,asset("gneiss"));
  const hull=createBoat(asset);scene.add(hull.root);
  // Hiding the boat must not change the number of point lights and
  // compile the entire harbour a second time while the player moors.
  const wick=hull.root.children.find((child):child is PointLight=>child instanceof PointLight);
  const lightSocket=wick?.position.clone();
  if(wick)scene.add(wick);
  const spirits=guardians.map((kind,i)=>{
    const spirit=createGuardian(kind,asset);placeGuardian(spirit.root,i+1);
    scene.add(spirit.root);return spirit;
  });
  function releaseScene(){
    wick?.removeFromParent();
    wick?.dispose();
    for(const component of [...shores,...spirits,hull,tower,weather,water,material])component.dispose();
  }
  try {
    await finished;
    signal.throwIfAborted();
  } catch(error) {
    releaseScene();
    throw error;
  }
  const unwatch=watchWorldQuality(ctx,level=>{water.quality(level);weather.quality(level);});
  const view=viewpoint(camera,s);
  const audio=conductor(ctx,s,r);
  const controls=createWorldControls(ctx,{keys:[...Object.keys(shortcuts),"KeyA","KeyD","KeyP","KeyJ","KeyC","ArrowLeft","ArrowRight"]});
  let overlay:Overlay="", wrong=false, feedback="", lastSave=s.time;
  let hurt=0,strike=0,busy=0,impulse=0,manual=0,lag=0,reef=s.started&&!s.sail?1:0;
  const hud=createHud(ctx,s,r,text,command,view.clearView,view.walkTarget);
  const redraw=()=>hud.build(overlay,wrong,feedback,busy>0&&!overlay);
  const snapshot=()=>checkpoint(book);
  const save=()=>{lastSave=s.time;ctx.checkpoint(snapshot());};
  const start=()=>{if(!s.started){s.started=true;ctx.emit("start",{seed:ctx.seed});redraw();}};
  function command(id:string){
    if(ctx.signal.aborted||ctx.canvas.dataset.worldPaused==="true")return;
    if(id==="pause"||id==="book"||id==="chart"&&s.page==="sea"){
      overlay=overlay===id?"":id;hud.clear();controls.reset();
      if(overlay==="pause")audio.stop();
      if(s.started)save();
      redraw();return;
    }
    if(id==="continue"||id==="back"&&overlay){overlay="";redraw();return;}
    if(overlay==="pause"){
      if(id==="reduced"||id==="larger"||id==="guidance"||id==="contrast"){
        s[id]=!s[id];save();redraw();
      }
      return;
    }
    if(overlay==="chart"){
      const index=harbours.findIndex((_,i)=>id==="port"+i);
      if(index>=0){
        s.course=index;overlay="";s.assist=false;
        start();audio.trigger("call");water.pulse(s.x,s.z);view.reset();
        ctx.emit("choice",{action:"chart",shore:harbours[index].id});redraw();save();
      }
      return;
    }
    if(id==="reprise"&&s.ending&&book.decision){
      Object.assign(s,structuredClone(book.decision));overlay="";wrong=false;feedback="";
      ctx.emit("restart",{from:"decision"});audio.trigger("toll");save();redraw();return;
    }
    if(overlay)return;
    if((id==="left"||id==="right")&&s.page==="sea"){start();manual=id==="left"?-1:1;lag=.115;return;}
    if(!hud.allowed(id)||busy>0)return;
    start();
    const page=s.page,oldHp=s.hp,oldEnemy=s.enemyHp,signal=s.signal;
    const effect=act(s,r,id,page==="walk"?view.walkTarget():"");
    if(s.page!==page)view.reset();
    const attack=page==="fight"&&moves.some(m=>m===id);
    wrong=page==="signal"&&id!=="back"&&signal===s.signal;
    feedback="";
    if(attack){
      hurt=oldEnemy>s.enemyHp?1:0;strike=oldHp>s.hp?1:0;busy=s.reduced?.12:.51;
      const spirit=spirits[s.port-1].root;
      water.pulse(spirit.position.x,spirit.position.z);
      feedback=hurt?text("dealt")+" −"+(oldEnemy-s.enemyHp):text("miss")+" −"+(oldHp-s.hp);
    } else if(id==="moor"||id==="listen"||id==="course"||page==="choice"){
      water.pulse(page==="choice"?0:s.x,page==="choice"?-5:s.z);
    }
    if(page!=="sea"&&s.page==="sea"){
      // Cast off into open water. The rudder remains live through the turn.
      s.heading=bearing(s,anchorages[s.course]);s.assist=s.sail=false;
    }
    let signalPort=s.course;
    if(page==="signal")signalPort=harbours.findIndex(h=>h.id===id);
    if(!s.reduced&&(effect==="toll"||effect==="call"||effect==="clash"))weather.startle(s.x,s.z,s.time);
    audio.trigger(effect,signalPort);
    if(s.page==="choice"&&page!=="choice"){
      book.decision=structuredClone(s);audio.trigger("toll");
    }
    if(s.page==="lost")ctx.emit("loss",{shore:harbours[s.port].id,turn:s.turn});
    const details={action:id,shore:harbours[s.port].id,page:s.page,returned:s.returned,sold:s.sold,
      hp:s.hp,enemy:s.enemyHp,move:attack?id:"",turn:s.turn,signal:s.signal};
    ctx.emit("choice",details);
    if(page==="choice"&&s.ending){
      ctx.emit("win",{ending:s.ending,relationship:r.mother?"mother":"sister",keepsake:token(1,r),
        answerCue:r.answer,door:openDoor(s,r),returned:s.returned,sold:s.sold,rescued:s.signal===3});
    }
    redraw();save();
  }

  function input(dt:number){
    if(controls.pressed("KeyJ"))command("book");
    if(controls.pressed("KeyP"))command("pause");
    if(controls.pressed("KeyC"))command("chart");
    for(const [code,key] of Object.entries(shortcuts)){
      if(!controls.pressed(code))continue;
      const id=key==="Esc"&&overlay?"continue":hud.option(key);
      if(id)command(id);
    }
    const drag=controls.drag();
    if(overlay)return;
    const near=s.page==="walk"?view.walkTarget():"";
    view.drag(drag.x,drag.y);
    if(s.page==="walk"){
      const held=hud.steer();
      const key=(code:string,arrow:string)=>Number(controls.down(code)||controls.down(arrow));
      view.walk(dt,key("KeyD","ArrowRight")-key("KeyA","ArrowLeft")+(Math.abs(held)===1?held:0),
        key("KeyW","ArrowUp")-key("KeyS","ArrowDown")+(Math.abs(held)===2?held*.5:0));
      if(near!==view.walkTarget())redraw();
      return;
    }
    if(s.page!=="sea")return;
    const steer=hud.steer()||Number(controls.down("KeyD")||controls.down("ArrowRight"))-
      Number(controls.down("KeyA")||controls.down("ArrowLeft"))||(lag>0?manual:0);
    lag-=dt;
    if(steer)start();
    const assist=s.assist;
    sail(s,steer,wind(s.time,r.seed,s),dt);
    if(assist!==s.assist){redraw();save();}
    hud.update(overlay);
  }
  function animate(dt:number) {
    const t=s.time,air=wind(t,r.seed,s);
    const rain=s.reduced?0:clamp(.44+.33*Math.sin(t*.087+s.z*.035)-.27*Math.cos(.041*s.x)-.6*Number(!!s.ending),
      s.page==="sea"||s.ending?0:.57,1);
    impulse=MathUtils.damp(impulse,Number(!!s.ending),.33,dt);
    strike=Math.max(0,strike-dt*1.96);hurt=Math.max(0,hurt-dt*1.65);
    if(busy>0){busy=Math.max(0,busy-dt);if(!busy)redraw();}
    view.pose(dt);
    weather.update(t,s,rain,impulse,s.page!=="sea",air,s.reduced);
    const ray=s.port===1&&(s.page==="fight"||s.page==="lost")?spirits[0].root.position:undefined;
    water.update(t,dt,s,rain,impulse,s.page!=="sea",ray);
    if(ray)ray.y=tide(ray.x,ray.z,t)*.58;
    tower.update(s,t,dt);
    stock(s.blade);
    material.update(t,s,s.page==="sea"?s.course:s.port,s.page==="forge");
    for(let i=0;i<shores.length;i++){
      const mask=bit(i);
      shores[i].update(t,{
        returned:s.page==="interview"&&s.port===i?s.returned&~mask:s.returned,
        sold:s.sold, ending:s.ending, rescued:s.signal===3, lit:s.lamps[i-1]===7,
        lamps:s.lamps[i-1]??0,mother:r.mother,key:r.key,
        speaking:s.port===i&&s.page!=="sea"?s.page:"",reduced:s.reduced,rain,blade:s.blade,look:s.port===i?view.bearing():0,
      });
    }
    const sailing=s.page==="sea", adverse=Math.sin(air.angle-s.heading);
    hull.root.visible=sailing;
    if(sailing){
      const sin=Math.sin(s.heading),cos=Math.cos(s.heading);
      const height=(side:number,ahead:number)=>tide(s.x+side*cos+ahead*sin,s.z+side*sin-ahead*cos,t);
      const pitch=.65*(height(0,1.7)-height(0,-1.7))/3.4+.35*(height(0,.95)-height(0,-.95))/1.9;
      const roll=(height(.71,-.29)-height(-.71,-.29))/1.42+s.rudder*.06-adverse*s.speed*.009;
      const heave=.43*height(0,0)+.285*(height(0,1.63)+height(0,-1.63));
      hull.root.position.set(s.x,heave-.209,s.z);
      hull.root.rotation.set(pitch,-s.heading,roll,"YXZ");
      water.fitHull(hull.root);
      const gust=(adverse<0?-1:1)*air.power*(.47+Math.abs(adverse)*.53)*(s.sail?1:.23);
      const furl=Number(s.started&&!s.sail);
      reef=s.reduced?furl:MathUtils.damp(reef,furl,furl?1.77:2.88,dt);
      hull.update(t,{speed:s.speed,helm:s.rudder,wind:gust,rain,blade:s.blade,charm:s.signal===3,reef});
      if(wick&&lightSocket)hull.root.localToWorld(wick.position.copy(lightSocket));
    }else if(wick)wick.intensity=0;
    for(let i=0;i<spirits.length;i++){
      const spirit=spirits[i];
      spirit.root.visible=s.port===i+1&&(s.page==="fight"||s.page==="lost");
      if(spirit.root.visible)spirit.update(t,{tell:tell(s,r),strike,hurt,health:s.enemyHp/enemyMax(s,r)});
    }
  }
  redraw();hud.update(overlay);animate(0);
  return {
    step(dt){
      input(dt);
      if(overlay)return;
      s.time+=dt;animate(dt);audio.update(dt);
      if(s.started&&s.page==="sea"&&s.time-lastSave>4&&s.speed>0)save();
    },
    frame(alpha){view.frame(alpha);},
    resize(){view.resize();},
    pause(paused){if(paused){hud.clear();lag=0;if(s.started)save();}},
    snapshot,
    dispose(){
      unwatch();controls.dispose();hud.dispose();releaseScene();
    },
  };
};
export default create;
