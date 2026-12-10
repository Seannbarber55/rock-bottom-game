const MAX_DAYS = 10;
const NAMES = {h:"Hungry", a:"Angry", l:"Lonely", t:"Tired"};
const SKILLS = [
 {id:"surf", name:"Urge surfing", desc:"Notice it, ride the wave, don’t act.", fits:["a"]},
 {id:"delay", name:"Delay and distract", desc:"20-minute timer, one absorbing task.", fits:["h","t"]},
 {id:"call", name:"Call first", desc:"Contact one safe person before anyone else.", fits:["l","a"]},
 {id:"leave", name:"Leave the situation", desc:"Distance beats negotiating with yourself.", fits:["a","l"]},
 {id:"name", name:"Name the need", desc:"What is the urge standing in for?", fits:["h","t","l"]},
 {id:"reach", name:"Reach out", desc:"“I’m having a hard night and I don’t want to be alone.”", fits:["l"]}
];
const SCENES = [
 {place:"The corner by your old apartment", who:"Dre, an old friend", say:"“Rough week? This’ll take the edge off. It’s on me.”", trig:"l"},
 {place:"A gas station, late, end of a double shift", who:"A guy you half recognize", say:"“You look wiped. This gets you through the night.”", trig:"t"},
 {place:"Your phone, right after a fight with family", who:"An old contact", say:"“Heard you’re upset. Come by. No judgment.”", trig:"a"},
 {place:"A porch, and you haven’t eaten all day", who:"A neighbor", say:"“Here, this will settle you down.”", trig:"h"},
 {place:"Break room at work", who:"A coworker", say:"“Stressful day, huh? Everybody does it.”", trig:"a"},
 {place:"Payday night, nobody to celebrate with", who:"Your old crew", say:"“Where have you been? Come celebrate.”", trig:"l"}
];
let S, scene, strength;
const $ = id => document.getElementById(id);
const r = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const cl = v => Math.max(0, Math.min(100, v));

function newGame(){
  S = {day:1, clean:0, stab:25, urge:30, halt:{h:r(30,50),a:r(30,50),l:r(30,50),t:r(30,50)},
       lvl:{surf:1,delay:1,call:1,leave:1,name:1,reach:1}, bond:{sis:1,ray:0,lena:0}, slips:[], today:[], enc:0, slippedToday:false};
  $("log").innerHTML = "";
  morning();
}
const CONTACTS = [
 {id:"sis", name:"Tasha (your sister)"},
 {id:"ray", name:"Ray (peer mentor)"},
 {id:"lena", name:"Lena (support group)"}
];
const unlocked = () => CONTACTS.filter(c => S.bond[c.id] > 0);
const totalBond = () => CONTACTS.reduce((n,c) => n + S.bond[c.id], 0);
const topContact = () => unlocked().sort((a,b) => S.bond[b.id]-S.bond[a.id])[0];
const weakest = () => unlocked().sort((a,b) => S.bond[a.id]-S.bond[b.id])[0];
const bump = id => { S.bond[id] = Math.min(3, S.bond[id]+1); };

function bar(label, v, color){
  return `<div class="m"><small><span>${label}</span><span>${Math.round(v)}</span></small><div class="bar"><i style="width:${v}%;background:${color}"></i></div></div>`;
}
function draw(){
  if(!S){ $("stats").textContent=""; $("meters").innerHTML=""; $("support").textContent=""; return; }
  $("stats").textContent = `Day ${Math.min(S.day,MAX_DAYS)} of ${MAX_DAYS}  •  Clean days: ${S.clean}`;
  $("meters").innerHTML =
    bar("Stability", S.stab, "var(--ok)") + bar("Urge", S.urge, "var(--bad)") +
    Object.keys(NAMES).map(k => bar(NAMES[k], S.halt[k], "var(--gold)")).join("");
  const locked = CONTACTS.length - unlocked().length;
  $("support").textContent = "Support: " + unlocked().map(c => c.name + " " + "●".repeat(S.bond[c.id])).join("  •  ") + (locked ? "  •  " + locked + " more to meet" : "");
}
function log(t, cls){
  const d = document.createElement("div"); d.className = cls||""; d.textContent = `Day ${S.day}: ${t}`;
  $("log").prepend(d);
}
function show(title, html, buttons){
  draw();
  $("stage").innerHTML = `<h2>${title}</h2>${html}<div class="btns" id="btns"></div>`;
  (buttons||[]).forEach(b => {
    const el = document.createElement("button");
    el.className = "btn" + (b.risk ? " risk" : "");
    el.innerHTML = `<b>${b.t}</b>${b.sub ? `<span>${b.sub}</span>` : ""}`;
    el.onclick = b.fn;
    $("btns").appendChild(el);
  });
}

function title(){
  S = null;
  show("Rock Bottom", `<p>You’re starting over. For ten days, you’ll face people, places, and things that pull you backward, and you’ll use skills to get through each moment.</p>
  <p>Your Hungry, Angry, Lonely, and Tired levels (HALT) make hard moments harder. Slips happen, and they teach you something. Stability is the life you’re rebuilding.</p>
  <p class="stats">Content note: this game deals with addiction and relapse. Nothing is shown in detail, and help information is always at the bottom of the page.</p>`,
  [{t:"Start Day 1", fn:newGame}]);
}

function morning(){
  S.today = SCENES.slice().sort(() => Math.random()-.5).slice(0,3);
  S.enc = 0; S.slippedToday = false;
  const opts = [
    {k:"h", t:"Eat a real breakfast", sub:"Lowers Hungry"},
    {k:"l", t:"Check in with someone you trust", sub:"Lowers Lonely"},
    {k:"a", t:"Take a walk", sub:"Lowers Angry"},
    {k:"t", t:"Take it slow and rest first", sub:"Lowers Tired"}
  ];
  show("Morning check-in", `<p>Day ${S.day}. Pick <b>one</b> foundation habit before the day gets going. You can’t do everything, so choose what you need most.</p>`,
    opts.map(o => ({t:o.t, sub:o.sub, fn:() => { S.halt[o.k] = cl(S.halt[o.k]-35); if(o.k==="l") bump(weakest().id); log(o.t+".", "good"); nextEncounter(); }})));
}

function odds(sk){
  let p = 0.30 + 0.07*S.lvl[sk.id] + (sk.fits.includes(scene.trig) ? 0.22 : 0) - strength/220;
  if(sk.id==="leave" && strength>60) p += 0.15;
  if(sk.id==="call" || sk.id==="reach") p += Math.min(0.2, 0.03*totalBond());
  return Math.max(0.08, Math.min(0.92, p));
}
function nextEncounter(){
  if(S.enc >= 3) return evening();
  scene = S.today[S.enc];
  strength = 25 + S.halt[scene.trig]*0.45 + S.urge*0.25 + r(0,15);
  S.urge = cl(S.urge + 8);
  const buttons = SKILLS.map(sk => {
    const p = odds(sk), label = p>=.65 ? "Good odds" : p>=.45 ? "Fair odds" : "Tough odds";
    return {t:sk.name+` <small>(Lv ${S.lvl[sk.id]})</small>`, sub:`${sk.desc} • ${label}`, fn:() => resolve(sk)};
  });
  buttons.push({t:"Take it", sub:"The relief is immediate. Everything else comes after.", risk:true, fn:() => slip()});
  show(`Encounter ${S.enc+1} of 3`, `<p><b>${scene.place}</b><br>${scene.who} approaches.</p><p class="say">${scene.say}</p>
    <p>You feel it: <b>${NAMES[scene.trig]}</b> is at ${Math.round(S.halt[scene.trig])}, and your urge is at ${Math.round(S.urge)}. What do you do?</p>`, buttons);
}

function resolve(sk){
  if(Math.random() < odds(sk)){
    S.urge = cl(S.urge-15); S.stab = cl(S.stab+4); S.halt[scene.trig] = cl(S.halt[scene.trig]-10);
    S.lvl[sk.id] = Math.min(5, S.lvl[sk.id]+1); S.enc++;
    let who = "";
    if(sk.id==="call" || sk.id==="reach"){ const c = topContact(); bump(c.id); who = ` ${c.name} picked up, and your bond grew.`; }
    log(`${sk.name} worked.`, "good");
    show("You got through it", `<p>${sk.name} worked.${who} The moment passed, and so did most of the urge. <span class="good">Stability +4, skill level up.</span></p>`,
      [{t:"Keep going", fn:nextEncounter}]);
  } else {
    log(`${sk.name} wasn’t enough this time.`, "bad");
    show("It didn’t hold", `<p>${sk.name} wasn’t enough in this moment. The urge is still there, and you have one more choice. Do you try another skill, or give in?</p>`,
      SKILLS.filter(s => s.id !== sk.id).map(s => ({t:s.name, sub:s.desc, fn:() => resolve(s)}))
        .concat([{t:"Take it", risk:true, fn:() => slip()}]));
  }
}

function slip(){
  S.slips.push(S.day); S.slippedToday = true; S.clean = 0; S.stab = cl(S.stab-12);
  const recent = S.slips.filter(d => d >= S.day-2).length;
  const bad = recent >= 2 || strength > 78;
  log("You slipped.", "bad");
  const fits = SKILLS.filter(s => s.fits.includes(scene.trig)).map(s => s.name).join(", ");
  const insight = `<p><b>Trigger log:</b> your ${NAMES[scene.trig]} was at ${Math.round(S.halt[scene.trig])} when this happened. Skills that fit that trigger: ${fits}.</p>
    <p>A slip is information, not a verdict. <span class="bad">Clean days reset and Stability −12.</span> Your setback plan starts now: who do you contact first?</p>`;
  if(bad){
    S.stab = cl(S.stab-10);
    show("The hospital", `<p>It went too far. You wake up in a hospital bed, and a nurse is checking your chart. Someone sat with you through the night, and it matters more than you expected.</p>${insight}`,
      [{t:"Continue to rehab", fn:rehab}]);
  } else {
    S.halt[scene.trig] = cl(S.halt[scene.trig]+10); S.enc++;
    show("A slip", `<p>You took it. For a moment it worked, and then it didn’t.</p>${insight}`,
      [{t:"Reach out and keep going", sub:"Lowers Lonely and Urge", fn:() => { S.halt.l = cl(S.halt.l-20); S.urge = cl(S.urge-15); nextEncounter(); }}]);
  }
}

function rehab(){
  show("Rehab: skills practice", `<p>The staff are kinder than you expected. The group is oddly funny, and nobody lectures. They give you time to practice. <b>Pick one skill to train.</b></p>`,
    SKILLS.map(s => ({t:s.name, sub:`Level ${S.lvl[s.id]} → ${Math.min(5,S.lvl[s.id]+2)}`, fn:() => {
      S.lvl[s.id] = Math.min(5, S.lvl[s.id]+2);
      Object.keys(S.halt).forEach(k => S.halt[k] = cl(S.halt[k]-20)); S.urge = cl(S.urge-20);
      if(S.bond.ray < 1){ S.bond.ray = 1; log("Ray, a peer mentor from rehab, gave you his number.", "good"); }
      log(`Rehab: trained ${s.name}.`, "good"); advance();
    }})));
}

function evening(){
  if(!S.slippedToday){ S.clean++; S.stab = cl(S.stab+3); }
  let extra = "";
  if(S.clean >= 3 && S.bond.lena < 1){ S.bond.lena = 1; extra = "<p class='good'>A coworker mentions a Tuesday night support group. You go, and Lena, who runs it, saves you a seat.</p>"; log("You found a support group.", "good"); }
  show("Evening review", `<p>${S.slippedToday ? "Today was hard, and you’re still here. That counts." : "You got through the whole day. <span class='good'>Clean days: "+S.clean+". Stability +3.</span>"}</p>${extra}
    <p>What went well, what was hard, what you did instead of going back, and one thing for tomorrow. That’s the whole review.</p>`,
    [{t:"Sleep", fn:advance}]);
}
function advance(){
  S.day++;
  if(S.day > MAX_DAYS) return ending();
  Object.keys(S.halt).forEach(k => S.halt[k] = cl(S.halt[k] + r(5,15)));
  S.urge = Math.max(10, S.urge-10);
  morning();
}
function ending(){
  S.day = MAX_DAYS;
  const win = S.stab >= 55 && S.clean >= 4;
  show(win ? "Your life back" : "Still here", win
    ? `<p>Ten days ago you had nothing steady. Now there’s a job, a place to sleep, and a few people who answer the phone. Stability: ${Math.round(S.stab)}.</p><p>It’s not a finish line. It’s one day at a time, and you’re good at it now.</p>`
    : `<p>It was a hard ten days. Stability: ${Math.round(S.stab)}. You’re still in the game, and that matters more than the score.</p><p>Hard stretches are part of the process. The skills you built are still yours.</p>`,
    [{t:"Play again", fn:newGame}, {t:"Back to title", fn:title}]);
}
title();
