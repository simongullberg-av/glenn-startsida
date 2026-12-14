import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");

test("glass dashboard keeps the four existing portal destinations",()=>{
  for (const url of [
    "https://skolon.se",
    "https://www.google.se",
    "https://classroom.google.com",
    "https://dashboard.blooket.com/my-sets"
  ]) assert.ok(html.includes('href="'+url+'"'),"Missing portal: "+url);
});

test("page uses CSS-only warm background with no photo dependency",()=>{
  assert.ok(html.includes("--bg-image:none"));
  assert.ok(html.includes("radial-gradient"));
  assert.ok(!html.includes("skridsko.jpg"));
  assert.ok(!html.includes('class="photo"'));
});

test("forest, sage and cerise colors replace the previous accent",()=>{
  for (const token of [
    "--color-forest:#12302A","--color-sage:#DDE6DA","--color-cerise:#FF2E8A",
    "--color-accent:var(--color-cerise)","h1:after","stroke:var(--color-cerise)"
  ]) assert.ok(html.includes(token),"Missing palette rule: "+token);
  for (const oldColor of ["#B7E33A","#19D3C5","#2B1710"]) {
    assert.ok(!html.includes(oldColor),"Old palette remains: "+oldColor);
  }
});

test("glass material and panel geometry are preserved",()=>{
  for (const token of [
    "--glass-blur:blur(18px) saturate(1.2)","--radius-large:34px",
    "--radius-small:21px","--shadow-panel:0 21px 55px rgba(0,0,0,.18)"
  ]) assert.ok(html.includes(token),"Missing glass rule: "+token);
});

test("golden ratio spacing and type tokens are present",()=>{
  for (const token of [
    "--space-1:8px","--space-2:13px","--space-3:21px",
    "--space-4:34px","--space-5:55px","--space-6:89px",
    "--text-body:16px","--text-subheading:26px",
    "--text-heading:42px","--text-display:68px",
    "--line-body:1.618","--line-heading:1.2","--golden-ratio:1.618"
  ]) assert.ok(html.includes(token),"Missing design token: "+token);
});

test("desktop layout keeps sidebar, tabs and golden ratio dashboard columns",()=>{
  assert.ok(html.includes('class="sidebar"'));
  assert.ok(html.includes('class="top-tabs"'));
  assert.ok(html.includes("grid-template-columns:61.8fr 38.2fr"));
  assert.ok(html.includes("grid-template-columns:89px minmax(0,1fr)"));
});

test("weather card retains Open-Meteo location and request parameters",()=>{
  for(const token of [
    "❄ Väder kommande dagar","Upplands Väsby",
    "api.open-meteo.com/v1/forecast?latitude=59.51839&longitude=17.91128",
    "forecast_days=5",'id="weatherMainTemp"','id="weatherChartLine"','id="forecast"'
  ]) assert.ok(html.includes(token),"Missing weather element: "+token);
});

test("rewards and login preserve every Firebase-bound element id",()=>{
  for (const id of [
    "gamePanel","pointsValue","pointsRingValue","pointsRingProgress","levelValue",
    "levelProgress","levelProgressText","weekTasks","streakValue","weekActiveDays",
    "weekBar","weekDays","badgeList","riddleText","missionText","riddleAnswer",
    "riddleForm","riddleButton","riddleStatus","quizForm","quizQuestions",
    "quizButton","quizStatus","missionButton","missionStatus","gameMessage",
    "authPanel","loginForm","loginEmail","loginPassword","loginButton","resetPasswordButton",
    "signOutButton"
  ]) assert.ok(html.includes('id="'+id+'"'),"Missing element id: "+id);
});

test("Firebase auth, live sync and scoring transactions remain enabled",()=>{
  for(const token of [
    'src="./app.js"',"browserLocalPersistence","signInWithEmailAndPassword",
    "sendPasswordResetEmail","onSnapshot","runTransaction","pointsRingProgress",
    "ringCircumference * (1 - level.progressPercent / 100)"
  ]) assert.ok((html+app).includes(token),"Missing integration: "+token);
});

test("login labels, keyboard focus, glass pills and tap targets remain accessible",()=>{
  for(const token of [
    '<label for="loginEmail">E-post</label>',
    '<label for="loginPassword">Lösenord</label>',
    "button:focus-visible,a:focus-visible,input:focus-visible",
    "--tap-target:55px","border-radius:var(--radius-pill)"
  ]) assert.ok(html.includes(token),"Missing accessibility rule: "+token);
});

test("no private Glenn account credentials are embedded in public files",()=>{
  assert.ok(!html.includes("limpanproductions+glenn@gmail.com"));
  assert.ok(!app.includes("limpanproductions+glenn@gmail.com"));
  assert.ok(!app.includes("glennRewardsPassword"));
});

function relativeLuminance(hex){
  const rgb=hex.match(/[0-9a-f]{2}/gi).map(value=>parseInt(value,16)/255);
  const linear=rgb.map(value=>value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4);
  return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}
function contrastRatio(foreground,background){
  const values=[relativeLuminance(foreground),relativeLuminance(background)].sort((a,b)=>b-a);
  return (values[0]+.05)/(values[1]+.05);
}

test("text contrast meets WCAG AA on sage and cream surfaces",()=>{
  assert.ok(contrastRatio("#12302A","#DDE6DA")>=4.5);
  assert.ok(contrastRatio("#12302A","#F4EDE3")>=4.5);
  assert.ok(contrastRatio("#3E5A52","#DDE6DA")>=4.5);
  assert.ok(contrastRatio("#3E5A52","#F4EDE3")>=4.5);
});

test("glass cards use readable light surfaces and forest-green text",()=>{
  for(const token of [
    "--glass-panel:rgba(221,230,218,.94)",
    "--glass-card:rgba(244,237,227,.90)",
    "--color-secondary:#3E5A52",
    ".glass-card{",
    "color:var(--color-forest)"
  ]) assert.ok(html.includes(token),"Missing contrast rule: "+token);
  assert.ok(!html.includes("background:rgba(30,24,20"));
});

test("dashboard navigation updates active state and aria-current",()=>{
  for(const token of [
    'id="dashboardTabs"',
    'aria-current="page"',
    "function updateActiveDashboardTab(",
    'window.addEventListener("hashchange"',
    'tab.classList.toggle("active",active)',
    'tab.setAttribute("aria-current","page")',
    'rewardAnchors.includes(hash)?"#rewards":hash'
  ]) assert.ok(html.includes(token),"Missing navigation behaviour: "+token);
});

test("weather headline identifies daily maximum rather than current temperature",()=>{
  for(const token of [
    'id="weatherMainLabel">DAGENS HÖGSTA TEMPERATUR',
    'id="weatherMainTemp" aria-label="Dagens prognostiserade högsta temperatur"',
    "Prognostiserad högsta temperatur de kommande fem dagarna",
    "temperature_2m_max"
  ]) assert.ok(html.includes(token),"Missing weather clarification: "+token);
});

test("project metadata and documentation use the same release version",()=>{
  const pkg=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
  const readme=readFileSync(new URL("../README.md",import.meta.url),"utf8");
  assert.equal(pkg.version,"3.1.0");
  assert.ok(readme.includes("Version 3.1.0"));
});

test("the stylesheet contains one consolidated theme without old lime or duplicate overrides",()=>{
  assert.equal((html.match(/<style>/g)||[]).length,1);
  for(const oldColor of ["#B7E33A","#19D3C5","#2B1710"]) assert.ok(!html.includes(oldColor));
  assert.ok(!html.includes("Forest / sage / cerise palette override"));
  assert.ok(!html.includes("background:rgba(30,24,20"));
});
