import { playTake } from "../../src/lib/game-studio/worlds/audio/takes";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";
import { bearing, count, distance, harbours, turn } from "./chart";
import { settled, type Effect, type Journey, type Rules } from "./voyage";

// Editable cue sheet. All takes are declared in world.json. A shore sends a
// short phrase; a returning family adds their phrase to the homeward round.
// The creator controls the lead voice independently in Studio (answerCue).
export const score = {
  departure: { take:"crossing", gain:.56, seconds:16.9 },
  sea: { take:"hull", gain:.88, seconds:13.52 },
  rig: { take:"cloth", gain:.62 },
  exchange: { take:"clash", gain:.69 },
  challenge: { take:"undertow", gain:.63 },
  bronze: { take:"toll", gain:.81 },
  signals: ["crossing","callGlass","callSilk","callFire","toll"],
  answer: {choir:"choir", bells:"bells"},
  phraseGap: 7.8,
};

export function conductor(ctx:WorldContext,s:Journey,r:Rules) {
  let surf=0, echo=0, tune=6, family=0, voice=0;
  const { cue }=ctx;
  let source=-1,panning=0,room=-1,track=0;
  function project(port:number):[number,number,number]{
    const azimuth=bearing(s,harbours[port]),eye=ctx.camera.position;
    return [eye.x+Math.sin(azimuth)*6,eye.y,eye.z-Math.cos(azimuth)*6];
  }
  const answer=score.answer[r.answer];
  function stopMusic(){
    for(const key of new Set([score.challenge.take,score.departure.take,answer,...score.signals]))cue(key,{stop:true});
    family=0;source=-1;
  }
  function call(port:number,volume=1) {
    const h=harbours[port],d=distance(s,h);
    const delta=turn(bearing(s,h)-s.heading);
    // Project distant sources onto the audible sphere while preserving azimuth.
    const power=s.page==="sea"?(.49+.26*Math.cos(delta)+.24*Math.max(0,1-d/110)):1;
    if(s.page==="sea"){
      source=port;
      panning=[16.9,3.1,3.1,3.1,4.7][port];
      playTake(cue,score.signals[port],{position:project(port),intensity:volume*power,radius:5.4});
    }else{
      source=-1;
      playTake(cue,score.signals[port],{bus:family||volume<.5?"music":"effects",intensity:volume*power});
    }
    echo=score.phraseGap;
  }
  return {
    trigger(effect:Effect|null,port=s.course){
      if(!effect)return;
      if(effect==="answer"){
        stopMusic();
        cue(answer,{intensity:.54+.13*count(s.returned)});
        family=s.returned;voice=1.56;
        tune=16;echo=10;
      } else if(effect==="call") call(port);
      else {
        const mark=effect==="undertow"?score.challenge:effect==="clash"?score.exchange:
          effect==="toll"?score.bronze:effect==="crossing"?score.departure:score.rig;
        if(effect==="undertow"||effect==="toll"||effect==="crossing")stopMusic();
        cue(mark.take,{intensity:mark.gain});
      }
    },
    update(dt:number){
      if(!s.started)return;
      const covered=s.page==="forge"?.58:s.page==="inn"?.49:
        s.page==="walk"||s.page==="interview"||s.page==="pier"?.22:0;
      if(room!==covered){room=covered;cue("room",{intensity:room});}
      if(source>=0){
        panning-=dt;
        if(panning<=0||s.page!=="sea")source=-1;
        else if(++track%4===0)playTake(cue,score.signals[source],{track:true,position:project(source)});
      }
      surf-=dt;
      if(surf<=0){cue(score.sea.take,{intensity:score.sea.gain});surf=score.sea.seconds;}
      if(family){
        voice-=dt;
        if(voice<=0){
          const i=family&1?1:family&2?2:3;
          family&=~(1<<(i-1));call(i,.36);voice=1.93;
        }
        return;
      }
      if(s.page!=="sea")return;
      echo-=dt;tune-=dt;
      if(echo<=0&&s.speed>.4)call(s.course,.83);
      if(tune<=0&&s.sail){
        const recovered=count(settled(s));
        const key=recovered===0?score.departure.take:recovered===1?score.signals[2]:recovered===2?score.signals[3]:answer;
        cue(key,{intensity:score.departure.gain});tune=score.departure.seconds+6;
      }
    },
    stop(){stopMusic();cue(score.sea.take,{stop:true});surf=0;},
  };
}
