import type { WalkTarget } from "./footpath";
import { bit, count, family, guardians, harbours, moves, nearest, tells } from "./chart";
import { armour, canSing, enemyMax, maxLife, openDoor, phase, power, rescue, settled, tell, token,
  type Journey, type Rules } from "./voyage";
import type { Word, language } from "./words";

export type Overlay = "" | "book" | "chart" | "pause";
type Language = ReturnType<typeof language>;
export type Option = {id:string; name:string; key?:string; disabled?:boolean; active?:boolean};
export type Panel = {title:string; line:string; body:string; actions:Option[]; health?:number; colour?:string};

function lastWords(t:Language,s:Journey,r:Rules) {
  return [
    t(s.ending === "raised" ? "ringEnd" : s.ending === "quiet" ? "quietEnd" : "choirEnd"),
    (s.returned & 1) ? t(r.mother ? "motherEnd" : "sisterEnd") : t("reefSold"),
    openDoor(s,r) ? t("keyAlly") : "",
  ].filter(Boolean).join(" ");
}
const join = (...parts:string[]) => parts.filter(Boolean).join("   ·   ");
const track = (s:Journey,t:Language) => s.ending ? t("port") : settled(s)===7 ? t("ready") : t("map");

export function describe(s:Journey,r:Rules,t:Language,overlay:Overlay,wrong:boolean,feedback:string,near:WalkTarget):Panel {
  const i=s.port, mask=bit(i), done=settled(s)&mask;
  const name=family[i-1], item=token(i,r), h=harbours[i], visit=nearest(s);
  const p:Panel={title:t(h.name),line:"",body:"",actions:[]};
  const choice=(id:string,label:string,key?:string,disabled=false,active=false)=>{
    p.actions.push({id,name:label,key:key??String(p.actions.length+1),disabled,active});
  };
  const opt=(id:Word,key?:string)=>choice(id,t(id),key);
  const back=()=>opt("back","Esc");
  const stats=join(t("life")+" "+s.hp+"/"+maxLife(s),t("power")+" "+power(s,r),t("armor")+" "+armour(s),t("coins")+" "+s.coins);
  const clue= i===2?t("groveClue"):i===3?t("kilnClue"):t(r.mother?"motherAsk":"sisterAsk");
  const about=()=>join(name,t(item));
  const title=()=> join(t("title"),t("keepsakes")+" "+count(settled(s))+"/3");
  const portraits=family.map((person,k)=>join(person,t(token(k+1,r)),s.sold&(1<<k)?t("sold"):s.returned&(1<<k)?"✓":"○"));
  if(overlay==="chart"){
    p.title=t("destination");p.line=title();p.body=track(s,t);
    harbours.forEach((shore,k)=>choice("port"+k,join(t(shore.name),bit(k)&settled(s)?"✓":""),undefined,false,s.course===k));
    back();return p;
  }
  if(overlay==="book"){
    p.title=t("book");p.line=stats;
    p.body=[
      track(s,t), t("bearing"),"W · "+t("sail")+"     A D · "+t("steer")+"     S · "+t("stop")+"     E · "+t("moor"),
      join(...moves.map((move,j)=>t(tells[j])+" → "+t(move))), ...portraits,
      join("Luma",t(r.mother?"mother":"sister"),t("lamps")+" "+s.lamps.filter(v=>v===7).length+"/3",s.signal===3?t("lantern"):""),
      s.ending?lastWords(t,s,r):t("welcome"),
    ].join("\n");
    opt("continue","J");opt("pause","P");
    if(s.ending)choice("reprise",t("fate"),"R");
    return p;
  }
  if(overlay==="pause"){
    p.title=t("pause");p.line=t("title");
    for(const option of ["guidance","reduced","larger","contrast"] as const)
      choice(option,join(t(option==="reduced"?"reduce":option),t(s[option]?"on":"off")),undefined,false,s[option]);
    opt("continue","P");
    return p;
  }
  switch(s.page){
    case "sea":
      p.title="";p.line="";p.body=s.started?"":t("bearing");
      if(visit!==-1 && (!s.assist || visit===s.course))choice("moor",join(t("moor"),t(harbours[visit].name)),"E");
      if(!s.assist)opt("course",p.actions.length?"F":"E");
      opt(s.sail?"stop":"sail",s.sail?"S":"W");opt("listen","L");
      break;
    case "walk":
      p.title="";p.body=t("walkTip");
      if(near==="forge")choice(near,t("smith"),"E");
      else if(near==="interview")choice(near,name,"E");
      else if(near)opt(near,"E");
      back();break;
    case "pier":
      p.line=title();
      if(i===0) {
        p.body=s.ending?lastWords(t,s,r):s.signal===3?t("found"):rescue(s)?t("riddle"):t("welcome");
        if(rescue(s)&&s.signal<3) choice("signal","Luma");
        opt("sail");opt("inn");choice("forge",t("smith"));
        if(!rescue(s))choice("signal",join("Luma",t("lamps")));
        if(s.returned) opt("listen");
      } else if(i===4){
        p.body=s.ending?lastWords(t,s,r):settled(s)===7?t("truth"):t("map");
        if(s.ending)choice("ending",t("fate"));
        else if(settled(s)===7)choice("fight",t("battle"));
        opt("sail");
      } else {
        p.body=done?clue:join(about(),t(guardians[i-1]));
        if(!(s.returned & mask)) choice("interview",name);
        if((s.interviewed & mask)&&!done)choice("fight",t("battle"));
        choice("lamps",join(t("lamps"),s.lamps[i-1]===7?"✓":""));
        opt("sail");
      }
      if(i!==4)opt("walk","W");
      break;
    case "interview": {
      p.title=name;p.line=join(t(h.name),t(item),s.sold&mask?t("sold"):s.returned&mask?t("allies"):"");
      if(s.returned & mask) p.body=t(i===1?(r.key?"keyAlly":"reefAlly"):i===2?"groveAlly":"kilnAlly");
      else if(s.sold & mask)p.body=t(i===1?"reefSold":i===2?"groveSold":"kilnSold");
      else p.body=i===1?clue:t(i===2?"groveAsk":"kilnAsk");
      if(!done) choice("fight",t("battle"));
      opt("lamps");back();
      break;
    }
    case "lamps":{
      const lamps=s.lamps[i-1];
      p.title=t("lamps");p.line=join(t(h.name),count(lamps)+"/3");
      p.body=lamps===7?join(t("solved"),clue):t("flip");
      if(lamps!==7)for(let j=0;j<3;j++){
        const lit=!!(lamps&(1<<j));
        choice("lamp"+j,(lit?"◆ ":"◇ ")+t(lit?"on":"off"),undefined,false,lit);
      }
      back();
      break;
    }
    case "signal":
      p.title=join("Luma",t(r.mother?"mother":"sister"));p.line=t("lamps")+" "+s.lamps.filter(n=>n===7).length+"/3";
      p.body=s.signal===3?t("found"):rescue(s)?join(wrong?t("wrong"):"",t("riddle"),s.signal+"/3"):join(t("flip"),t("riddle"));
      if(rescue(s)&&s.signal<3)for(let j=1;j<=3;j++)choice(harbours[j].id,t(harbours[j].name));
      back();break;
    case "forge":
      p.title=join("Nao",t("smith"));p.line=stats;p.body=t(s.sold?"naoSold":"nao");
      choice("blade",join(t("blade"),s.blade?t("equipped"):"7 "+t("coins")),undefined,s.blade||s.coins<7);
      choice("cloak",join(t("cloak"),s.cloak?t("equipped"):"6 "+t("coins")),undefined,s.cloak||s.coins<6);
      back();break;
    case "inn":
      p.title=join("Ira",t("inn"));p.line=stats;
      p.body=join(t("ira"),t("points")+" "+s.points);
      opt("rest");
      choice("tea",t("tea")+" "+s.tea+"/6",undefined,s.tea===6||s.coins<2);
      choice("power",t("power")+" "+s.power+"/3",undefined,!s.points||s.power===3);
      choice("life",t("life")+" "+s.life+"/3",undefined,!s.points||s.life===3);
      back();break;
    case "fight":{
      const danger=tell(s,r);
      p.colour=["#ffcf69","#5aecd2","#dca2fa"][danger];
      p.title=join(t(guardians[i-1]),t(tells[danger]));
      p.line=join(t("life")+" "+s.hp+"/"+maxLife(s),i===4?t("phase")+" "+(phase(s,r)+1)+"/3":"",feedback);
      p.health=s.enemyHp/enemyMax(s,r);
      p.body=join(s.enemyHp+" / "+enemyMax(s,r),s.guidance?t(tells[danger])+" → "+t(moves[danger]):"");
      moves.forEach((move,j)=>choice(move,t(move),undefined,false,s.guidance&&danger===j));
      choice("tea",t("tea")+" ×"+s.tea,"4",!s.tea||s.hp===maxLife(s));
      opt("retreat","Esc");break;
    }
    case "lost":p.title=t("loss");p.body=t("rescued");opt("retry");back();break;
    case "offer":
      p.title=t(item);p.line=name;p.body=t("offer");choice("give",join(t("give"),name,"2 "+t("coins")));
      choice("trade",t("trade")+" · 8 "+t("coins"));break;
    case "choice":
      p.title=t("fate");p.line=join(t("allies")+" "+count(s.returned)+"/3",t(r.mother?"mother":"sister"),t(token(1,r)));
      p.body=t("last");choice("raised",t("ring"));opt("quiet");if(canSing(s))opt("choir");
      break;
    case "ending":
      p.title=t(s.ending==="raised"?"ring":s.ending==="choir"?"choir":"quiet");
      p.line=join(t(token(1,r)),t(r.mother?"mother":"sister"),t(r.answer==="bells"?"bells":"strings"));
      p.body=lastWords(t,s,r);choice("sail",join(t("sail"),t("port")));choice("reprise",t("fate"));break;
  }
  return p;
}
