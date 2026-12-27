function bindGestures(surface, pinch, drag, pan=drag) {
  surface.addEventListener("contextmenu",e=>e.preventDefault());
  const points = new Map();
  let suppressTap = false;
  let start;
  let previousPair=null, frame=0;
  function pair(){
    const [a,b]=points.values();
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)};
  }
  function flushPair(){
    cancelAnimationFrame(frame);frame=0;
    if(points.size!==2 || !previousPair)return;
    const next=pair(),last=previousPair;previousPair=next;
    if(next.span>1 && last.span>1 && next.span!==last.span)pinch(next.span/last.span);
    if(next.x!==last.x || next.y!==last.y)pan(next.x-last.x,next.y-last.y);
  }
  surface.addEventListener("pointerdown", e => {
    if (e.button !== 0 && e.button !== 2) return;
    if (!points.size) { start = {x:e.clientX,y:e.clientY}; suppressTap = false; }
    else suppressTap = true;
    flushPair();
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    previousPair=points.size===2?pair():null;
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener("pointermove", e => {
    const prior = points.get(e.pointerId);
    if (!prior) return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (points.size === 2) {
      if(!frame)frame=requestAnimationFrame(flushPair);
    } else if (points.size === 1) {
      if (Math.hypot(e.clientX-start.x,e.clientY-start.y)>5) suppressTap = true;
      const move=(e.buttons & 2) || e.shiftKey ? pan : drag;
      move(e.clientX-prior.x,e.clientY-prior.y,e);
    }
  });
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) {
    surface.addEventListener(event,e=>{
      if(!points.has(e.pointerId))return;
      flushPair();points.delete(e.pointerId);
      previousPair=points.size===2?pair():null;
    });
  }
  surface.addEventListener("click", e => {
    if (suppressTap && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
  },true);
}
const types = [
  { name: "84A", homes: 622, plan: "plans/84A.png", expansion: "84A1" },
  { name: "84B", homes: 344, plan: "plans/84B.png" },
  { name: "102B", homes: 47, plan: "plans/102B.png" },
];

const catalog = document.querySelector("#catalog");
const detail = document.querySelector("#detail");
const heading = document.querySelector("#type-heading");
const planStage = document.querySelector("#plan-stage");
const note = document.querySelector("#review-note");
const reviewButtons = [...document.querySelectorAll("[data-review]")];
const reviewVersion = "dashboard-v1";
const reviewKey = "ipark-city34-" + reviewVersion;
let selectedType;
let review = {};

try {
  review = JSON.parse(localStorage.getItem(reviewKey)) || {};
} catch {
  // The dashboard also works when browser storage is unavailable.
}

function fillPlan(slot, type) {
  slot.replaceChildren();
  if (!type.plan) {
    
    return;
  }
  const image = document.createElement("img");
  image.className = "plan-media";
  image.alt = type.name + " 설계도면";
  image.src = type.plan;
  slot.append(image);
}

for (const type of types) {
  const card = document.createElement("a");
  card.className = "type-card";
  card.href = "#";
  card.onclick = e => { e.preventDefault(); window.curType = type.name; window.listView = false; render(true); };
  card.setAttribute("aria-label", type.name + " 3D도면 보기");
  card.innerHTML = '<h2 class="card-type"></h2><div class="plan-slot"></div><span>3D도면 보기</span>';
  card.querySelector(".card-type").textContent = type.name;
  fillPlan(card.querySelector(".plan-slot"), {...type,plan:"plans/"+type.name+"-preview.webp"});
  catalog.append(card);


}

const layoutA=document.querySelector("#interior-a84b");
const layoutB=document.querySelector("#layout-b");
const layoutC=document.querySelector("#layout-c");
let editing=false,layoutMode="A";
function chooseLayout(mode){
  // The renderer's B preset holds furniture. Present it as style A for 84A.
  layoutMode=({A:'B',B:'A',C:'C'})[mode];
  editing=mode==="C";
  for(const button of [layoutA,layoutB,layoutC]){
    button.setAttribute("aria-pressed",String(button.textContent.trim()===mode));
  }
}
for(const button of [layoutA,layoutB,layoutC])button.onclick=()=>{chooseLayout(button.textContent.trim());setMode(true)};
const planButton = document.querySelector("#plan84b");
const modelButton = document.querySelector("#model84b");
const rooms = [...document.querySelectorAll("[data-room]")];
let variant = false;
let planZoom=1, panX=0, panY=0;
function drawPlan() {
  const image=planStage.querySelector("img");
  if (!image) return;
  const limitX=planStage.clientWidth*(planZoom-1)/2;
  const limitY=planStage.clientHeight*(planZoom-1)/2;
  panX=Math.max(-limitX,Math.min(limitX,panX));
  panY=Math.max(-limitY,Math.min(limitY,panY));
  image.style.transform="translate("+panX+"px,"+panY+"px) scale("+planZoom+")";
}
bindGestures(planStage,factor=>{
  planZoom=Math.max(1,Math.min(5,planZoom*factor));
  drawPlan();
},(dx,dy)=>{panX+=dx;panY+=dy;drawPlan()});
function selectPlan(useExpansion) {
  variant = useExpansion;
  planZoom=1; panX=0; panY=0;
  fillPlan(planStage, useExpansion ? {name:selectedType.name+" 팬트리 확장형",plan:"plans/"+selectedType.expansion+".png"} : selectedType);
  setMode(false);
}
function advance(){
  if(selectedType.expansion && !variant) selectPlan(true);
  else setMode(true);
}
planStage.tabIndex=0;
planStage.setAttribute("role","button");
planStage.setAttribute("aria-label","다음 도면");
planStage.onclick=advance;
planStage.onkeydown=e=>{if(["Enter"," "].includes(e.key)){e.preventDefault();advance()}};
const viewerScripts=["three.min.js","fittings.js","software-plan.js","furniture-library.js","editor.js","office84.js","study84.js","gym84.js","model.js"];
let readyViewer, nextScript=0, modeRequest=0;
const warming=new Map();
function planFetch(url){
  const pending=warming.get(url);
  warming.delete(url);
  return pending || fetch(url);
}
function warmPlan(name){
  if(typeof modelCache!=="undefined" && modelCache.has(name))return;
  const kinds=['desk','crib','nursery','single','dining'];
  if(name!=='102A1')kinds.push('nursery-storage');
  if(name==='84A1'||name==='116')kinds.push('bear-art');
  if(name.endsWith('A1'))kinds.push('floor-lamp');
  if(name!=='84B')kinds.push('starry-art');
  if(name!=='102B')kinds.push('prince-art');
  for(const url of ['plans/'+name+'.json',...kinds.map(k=>'interior-room/'+k+'.model.gz')]){
    if(warming.has(url)||warmed.has(url))continue;
    const request=fetch(url,{priority:url.startsWith('plans/')?'high':'low'});
    warming.set(url,request);
    request.then(r=>{if(r.ok)warmed.add(url);else warming.delete(url)},()=>warming.delete(url));
  }
}
const warmed=new Set();
function prepareViewer(){
  const plan=selectedType && (selectedType.expansion??selectedType.name);
  if(readyViewer){if(plan)warmPlan(plan);return readyViewer;}
  if(!nextScript)for(const src of viewerScripts){
    const link=document.createElement("link");
    link.rel="preload";link.as="script";link.href=src;document.head.append(link);
  }
  if(plan)warmPlan(plan);
  readyViewer=(async()=>{
    while(nextScript<viewerScripts.length){
      await new Promise((resolve,reject)=>{
        const script=document.createElement("script");
        script.src=viewerScripts[nextScript];
        script.onload=resolve;
        script.onerror=()=>{script.remove();reject(Error("3D engine unavailable"))};
        document.head.append(script);
      });
      nextScript++;
    }
  })().catch(error=>{readyViewer=null;throw error});
  return readyViewer;
}
async function setMode(model) {
  const ticket=++modeRequest;
  if(model){
    try{
      await prepareViewer();
      if(ticket!==modeRequest || !selectedType)return;
      await showModel(selectedType.expansion ?? selectedType.name);
      if(ticket!==modeRequest)return;
    }catch{if(ticket===modeRequest){setMode(false);appNote("3D도면을 불러오지 못했습니다. 다시 눌러 주세요.")}return}
  }else if(typeof hideModel==="function")hideModel();
  planButton.setAttribute("aria-pressed", String(!model));
  modelButton.setAttribute("aria-pressed", String(model));
  planStage.hidden = model;
}
function selectRoom(selected) {
  for (const room of rooms) room.setAttribute("aria-pressed", String(room === selected));
}
planButton.onclick = () => selectPlan(false);
modelButton.onclick = () => setMode(true);
for (const room of rooms) room.onclick = () => selectRoom(room);
document.querySelector("#full").onclick = () => {
  // 전체화면이 막힌 곳에서는 화면을 꽉 채우는 방식으로 대신한다
  if (document.fullscreenElement) { document.exitFullscreen(); return; }
  if (detail.classList.contains("wide")) { detail.classList.remove("wide"); return; }
  try { const r = detail.requestFullscreen(); if (r && r.catch) r.catch(() => detail.classList.add("wide")); }
  catch { detail.classList.add("wide"); }
};
function render(focus = false) { window.resetPantry?.();
  selectedType = window.listView ? undefined : types.find(type => type.name === window.curType);
  chooseLayout("A");
  catalog.hidden = Boolean(selectedType);
  detail.hidden = !selectedType;
  if (!selectedType) {
    setMode(false);
    if (focus) catalog.querySelector("a").focus();
    return;
  }
  heading.textContent = selectedType.name;
  const space=document.querySelector('#space84a');
  space.disabled=!['84A','84B','102B'].includes(selectedType.name);
  space.onclick=space.disabled?null:()=>openWalk(selectedType.name);
  window.onTypeShown?.(selectedType.name);
  selectPlan(false);
  const type=selectedType;
  requestAnimationFrame(()=>requestAnimationFrame(async()=>{
    if(selectedType!==type || document.hidden || navigator.connection?.saveData)return;
    try{
      await prepareViewer();
      if(selectedType!==type)return;
      const name=type.expansion??type.name;
      if(!modelCache.has(name)){
        const pending=makeModel(name);
        modelCache.set(name,pending);
        pending.catch(()=>{if(modelCache.get(name)===pending)modelCache.delete(name)});
      }
    }catch{}
  }));
  selectRoom(null);
  note.value = review[selectedType.name]?.note ?? "";
  for (const button of reviewButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.review === review[selectedType.name]?.status));
  }
  if (focus) heading.focus();
}

function saveReview(status = review[selectedType.name]?.status || "") {
  review[selectedType.name] = { status, note: note.value };
  try {
    localStorage.setItem(reviewKey, JSON.stringify(review));
  } catch {
    // Export still includes changes made in the current tab.
  }
}

for (const button of reviewButtons) {
  button.addEventListener("click", () => {
    saveReview(button.dataset.review);
    for (const option of reviewButtons) option.setAttribute("aria-pressed", String(option === button));
  });
}
note.addEventListener("input", () => saveReview());
document.querySelector("#download").addEventListener("click", async () => {
  // Claude 페이지는 파일 내려받기가 막혀 있어, 같은 내용을 복사해 둔다
  const result = types.map(({ name }) => ({ type: name, ...review[name] }));
  const text = JSON.stringify({ version: reviewVersion, result }, null, 2);
  const status = document.querySelector("#review-status");
  try { await navigator.clipboard.writeText(text); status.textContent = "체크 결과를 복사했습니다. 메모장이나 대화창에 붙여 넣어 전달하세요."; }
  catch { status.textContent = "복사하지 못했습니다. 메모 내용을 직접 선택해 복사해 주세요."; }
});
document.querySelector("#area84b a").onclick = e => { e.preventDefault(); window.listView = true; render(true); };
render();






