import type { WalkTarget } from "./footpath";
import { bearing, count, distance, harbours, nearest, turn } from "./chart";
import { type Journey, type Rules, settled } from "./voyage";
import { type Overlay, describe } from "./story";
import type { language } from "./words";
import type { WorldContext } from "../../src/lib/game-studio/worlds/contract";

const css=`
.below{position:absolute;inset:0;container-type:size;font:500 15px/1.42 system-ui,sans-serif;color:#fff6dd;--gold:#ffd48c;--ink:#091a28;--glass:linear-gradient(135deg,#0c202df7,#0a1b28e8);--border:#dfc29367;--fs:1em;--text:#fff5dd;pointer-events:none;user-select:none;background:linear-gradient(to bottom,#05182567,transparent 16%,transparent 75%,#0617226e)}
.below[data-large=true]{--fs:1.18em}
.below[data-contrast=true]{--ink:black;--border:white;--glass:black;--text:white}
.below *{box-sizing:border-box}
.below [hidden]{display:none!important}
.below button,.below .plate{background:var(--glass);color:var(--text);border:1px solid var(--border);box-shadow:0 5px 18px #02142142;border-radius:14px}
.below button{font:inherit;font-weight:620;cursor:pointer;display:inline-flex;justify-content:center;align-items:center;gap:8px;padding:9px 15px;min-height:44px;pointer-events:auto;touch-action:manipulation;line-height:1.24;overflow-wrap:anywhere}
.below button:hover,.below button:focus-visible{border-color:#fff1c7;outline:2px solid #e5ce93;outline-offset:2px}
.below button:active{transform:translateY(1px)}
.below button:disabled{opacity:.68;cursor:default}
.below button.lead{color:var(--ink);background:linear-gradient(125deg,#fff0ba,#f5bc6a);border-color:#ffdf9e;text-shadow:none}
.below button.active{border-color:var(--gold);color:var(--gold);box-shadow:inset 0 0 0 1px var(--gold)}
.below .tools{position:absolute;left:12px;top:12px;display:flex;gap:7px}
.below .tools button,.below .helm button{width:46px;padding:8px;}
.below svg{width:23px;height:23px;flex:none;stroke:currentColor;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.55}
.below .bearing{position:absolute;top:12px;left:50%;transform:translateX(-50%);max-width:min(53%,390px);gap:13px;padding:6px 14px;min-height:49px;text-align:start}
.below .needle{width:29px;height:29px;color:var(--course);flex:none}
.below .distance{color:var(--course);font:600 .87em/1.2 system-ui;white-space:nowrap;font-variant-numeric:tabular-nums}
.below .small{font-size:.79em;letter-spacing:.055em;color:var(--gold);font-weight:660}
.below .helm{position:absolute;bottom:20px;left:18px;display:flex;gap:8px;align-items:center;direction:ltr}
.below .helm button{touch-action:none;min-height:49px}
.below[data-page=walk] .helm{display:grid;grid-template-areas:". up ." "left down right";gap:4px;bottom:13px}
.below[data-page=walk] .helm button{min-height:44px}
.below[data-page=walk] .panel.isHud{left:auto;right:16px;transform:none;width:min(48%,400px);bottom:11px;text-align:end}
.below[data-page=walk] .panel.isHud .actions{justify-content:flex-end}
.below .gauge{position:absolute;right:18px;bottom:24px;direction:ltr;display:grid;gap:5px;place-items:end;text-shadow:1px 2px 4px #00121d,0 0 8px #000;line-height:1;font-size:.94em;font-weight:700;font-variant-numeric:tabular-nums}
.below .panel{width:min(calc(100% - 32px),765px);max-height:46%;bottom:19px;position:absolute;left:50%;transform:translateX(-50%);font-size:var(--fs);pointer-events:auto;overflow:auto;overscroll-behavior:contain;padding:17px 20px 16px;text-align:center;scrollbar-width:thin}
.below .panel.isHud{width:calc(100% - 276px);padding:4px;pointer-events:none;overflow:visible}
.below .panel.isHud .prose{padding:6px 15px;border-radius:10px;background:#071822cc;display:inline-block}
.below .panel.reading{max-height:calc(100% - 93px);bottom:50%;transform:translate(-50%,50%);width:min(94%,620px)}
.below .panel.reading .prose{white-space:pre-line;line-height:1.72}
.below .heading{font:500 clamp(1.24em,3.1cqw,2.08em)/1.17 Georgia,serif;text-wrap:balance;margin:3px 0;color:var(--text)}
.below .prose{margin:6px auto 11px;text-wrap:pretty;max-width:66ch;color:var(--text)}
.below .actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:center}
.below .panel:not(.isHud) .actions button{min-width:91px}
.below kbd{display:inline-flex;align-items:center;justify-content:center;font:600 .77em/1.3 system-ui;min-width:21px;height:21px;padding:0 4px;border:1px solid currentColor;border-radius:5px;opacity:.84}
.below .bar{height:5px;border-radius:3px;width:min(95%,380px);margin:7px auto 4px;background:#738a94aa;overflow:hidden}
.below .bar span{display:block;height:100%;background:var(--gold)}
.below .helper{position:absolute;left:50%;top:75px;transform:translateX(-50%);width:max-content;max-width:85%;text-align:center;font:normal clamp(19px,3.1cqw,38px)/1.1 Georgia,serif;letter-spacing:.02em;text-shadow:0 2px 6px #04121e,0 3px 14px #04121e}
@media (pointer:coarse){.below kbd{display:none}}
@container (min-width:960px) and (min-height:481px){
  .below .panel.isHud{width:min(48%,640px);left:14px;transform:none;text-align:start;bottom:77px}
  .below .panel.isHud .actions{justify-content:flex-start}
  .below .helper{top:78px;left:19px;transform:none;font-size:clamp(25px,2.3cqw,36px)}
}
@container (max-width:865px){
  .below .panel.isHud{width:91%;bottom:78px}
  .below .helm{bottom:13px;left:12px}
  .below .gauge{right:14px;bottom:20px}
  .below .bearing{max-width:calc(100% - 201px);top:12px;gap:8px;left:55%;padding:6px 10px}
  .below .actions{gap:6px}
  .below button{padding:8px 11px}
}
@container (max-width:560px){
  .below .panel{width:calc(100% - 18px);padding:11px 10px;bottom:10px;font-size:calc(.94 * var(--fs));max-height:48%}
  .below .tools{gap:5px}
  .below .bearing{max-width:calc(100% - 30px);top:68px;left:50%}
  .below .helper{top:132px}
  .below .panel.reading{bottom:12px;transform:translateX(-50%)}
  .below kbd{display:none}
}
@container (max-height:480px){
  .below .helper{display:none}
  .below .panel{font-size:calc(.9 * var(--fs));bottom:8px;max-height:48%;padding:7px 10px}
  .below .panel.isHud{bottom:13px;width:calc(100% - 225px)}
  .below .panel.reading{bottom:10px;transform:translateX(-50%);max-height:calc(100% - 80px)}
  .below .prose{margin:3px auto 6px}
  .below .heading{font-size:1.24em}
  .below .actions{gap:5px}
  .below kbd{display:none}
  .below button{padding:5px 9px}
}
`;

const icons={
  book:'M3 4Q7 2 12 5Q17 2 21 4V20Q17 18 12 21Q7 18 3 20ZM12 5V21',
  pause:'M8 4V20M16 4V20',
  compass:'M12 1L19 21L12 17L5 21Z M12 1V17',
  left:'M16 4L8 12L16 20',
  right:'M8 4L16 12L8 20',
  up:'M4 16L12 8L20 16',
  down:'M4 8L12 16L20 8',
};
export function createHud(ctx:WorldContext,s:Journey,r:Rules,t:ReturnType<typeof language>,input:(id:string)=>void,clearView:(fraction:number)=>void,target:()=>WalkTarget) {
  const doc=ctx.hud.ownerDocument, signal=ctx.signal;
  function el<K extends keyof HTMLElementTagNameMap>(kind:K,parent:HTMLElement,style=""){
    const node=doc.createElement(kind);node.className=style;parent.appendChild(node);return node;
  }
  const style=el("style",ctx.hud);style.textContent=css;
  const root=el("div",ctx.hud,"below");
  const tools=el("div",root,"tools");
  const panel=el("section",root,"panel");
  const measure=()=>{
    if(root.dataset.page==="interview"&&root.offsetHeight)clearView(panel.offsetTop/root.offsetHeight);
  };
  const margins=new ResizeObserver(measure);
  margins.observe(panel);margins.observe(root);
  const line=el("div",panel,"small");
  const heading=el("h2",panel,"heading");heading.setAttribute("aria-live","polite");
  const bar=el("div",panel,"bar"),fill=el("span",bar);
  const prose=el("p",panel,"prose");prose.setAttribute("role","status");
  const actions=el("div",panel,"actions");
  const helm=el("div",root,"helm"),speed=el("div",root,"gauge");
  const gauge=el("span",speed), progress=el("span",speed,"small");
  const helper=el("div",root,"helper");helper.textContent=t("title");
  let ids: {id:string;key?:string;disabled?:boolean}[]=[];
  let held=0, destination=-1, shown=-1;
  function button(parent:HTMLElement,id:string,label:string){
    const control=el("button",parent);
    control.type="button";control.dataset.action=id;control.textContent=label;
    return control;
  }
  function icon(parent:HTMLElement,id:keyof typeof icons,label:string){
    const svg=doc.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
    const path=doc.createElementNS(svg.namespaceURI,"path");
    path.setAttribute("d",icons[id]);svg.appendChild(path);parent.appendChild(svg);
    parent.setAttribute("aria-label",label);parent.title=label;
    return svg;
  }
  for(const id of ["book","pause"] as const)icon(button(tools,id,""),id,t(id)+(id==="book"?" · J":" · P"));
  const compass=button(root,"chart","");compass.className="bearing";
  const needle=icon(compass,"compass",t("destination"));needle.classList.add("needle");
  const destinationName=el("span",compass),metres=el("span",compass,"distance");metres.dir="ltr";
  const steps:HTMLButtonElement[]=[];
  for(const side of ["left","right","up","down"] as const){
    const control=button(helm,side,"");
    control.style.gridArea=side;
    const vertical=side==="up"||side==="down";
    if(vertical)steps.push(control);
    icon(control,side,t(vertical?"walk":"steer")+" · "+({up:"W",down:"S",left:"A",right:"D"})[side]);
    control.addEventListener("pointerdown",ev=>{
      if(ctx.canvas.dataset.worldPaused==="true")return;
      held=({up:2,down:-2,left:-1,right:1})[side];
      control.setPointerCapture(ev.pointerId);
    },{signal});
    for(const event of ["pointerup","lostpointercapture","pointercancel"])control.addEventListener(event,()=>held=0,{signal});
  }
  root.addEventListener("click",e=>{
    const id=(e.target as Element).closest("button")?.dataset.action;
    if(!id||ctx.canvas.dataset.worldPaused==="true")return;
    ctx.canvas.focus({preventScroll:true});input(id);
  },{signal});
  function build(overlay:Overlay,wrong:boolean,feedback:string,lock=false){
    const p=describe(s,r,t,overlay,wrong,feedback,s.page==="walk"?target():"");
    const sailing=s.page==="sea"&&!overlay;
    ids=p.actions;
    root.dataset.page=overlay||s.page;
    root.dataset.port=harbours[s.port].id;
    root.dataset.large=String(s.larger);root.dataset.contrast=String(s.contrast);
    root.style.setProperty("--gold",p.colour??"#ffd48c");
    const walking=s.page==="walk"&&!overlay;
    compass.hidden=speed.hidden=!sailing;
    helm.hidden=!sailing&&!walking;
    for(const step of steps)step.hidden=!walking;
    helper.hidden=!sailing||s.started;
    panel.className="panel "+(sailing||walking?"isHud":"plate")+(overlay?" reading":"");
    line.textContent=p.line;line.hidden=!p.line;
    heading.textContent=p.title;heading.hidden=!p.title;
    prose.textContent=p.body;prose.hidden=!p.body;
    bar.hidden=p.health===undefined;fill.style.width=(p.health??0)*100+"%";
    actions.replaceChildren();
    for(const action of p.actions){
      const control=button(actions,action.id,"");
      control.disabled=lock||!!action.disabled;
      control.className=action.active?"active":!p.actions.some(a=>a.active)&&action===p.actions[0]?"lead":"";
      if(action.key)el("kbd",control).textContent=action.key;
      el("span",control).textContent=action.name;
    }
    panel.scrollTop=0;measure();
    shown=nearest(s);destination=s.course;
    destinationName.textContent=t(harbours[s.course].name);
    compass.setAttribute("aria-label",t("destination")+" · "+destinationName.textContent);
    compass.style.setProperty("--course",harbours[s.course].colour);
    progress.textContent=t("keepsakes")+" "+count(settled(s))+"/3";
  }
  return {
    build,
    update(overlay:Overlay){
      if(s.page!=="sea"||overlay)return;
      if(shown!==nearest(s)||destination!==s.course)build(overlay,false,"");
      const target=harbours[s.course],d=distance(s,target);
      const delta=turn(bearing(s,target)-s.heading);
      needle.style.transform="rotate("+delta+"rad)";
      const readout=Math.round(d)+" m";
      if(metres.textContent!==readout)metres.textContent=readout;
      const speedNow=s.speed.toFixed(1)+" m/s";
      if(gauge.textContent!==speedNow)gauge.textContent=speedNow;
    },
    steer:()=>held, clear(){held=0;},
    option(key:string){return ids.find(action=>!action.disabled&&action.key===key)?.id;},
    allowed(id:string){return ids.some(a=>!a.disabled&&a.id===id);},
    dispose(){margins.disconnect();style.remove();root.remove();},
  };
}
