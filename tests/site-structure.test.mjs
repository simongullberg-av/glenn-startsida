import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");

test("glass dashboard keeps the four existing portal destinations",()=>{
  assert.match(html,/href="https:\/\/skolon\.se"/);
  assert.match(html,/href="https:\/\/www\.google\.se"/);
  assert.match(html,/href="https:\/\/classroom\.google\.com"/);
  assert.match(html,/href="https:\/\/dashboard\.blooket\.com\/my-sets"/);
});

test("page uses CSS-only warm background with no photo dependency",()=>{
  assert.match(html,/--bg-image:none/);
  assert.match(html,/radial-gradient/);
  assert.doesNotMatch(html,/skridsko\.jpg|class="photo"/);
  assert.doesNotMatch(html,/background:[^;]*url\(['"]?skridsko/);
});

test("forest, sage and cerise colors replace the previous accent",()=>{
  for (const token of [
    "--color-forest:#12302A","--color-sage:#DDE6DA","--color-cerise:#FF2E8A",
    "--color-accent:var(--color-cerise)","background:rgba(221,230,218,.91)",
    "h1:after","stroke:var(--color-cerise)"
  ]) assert.ok(html.includes(token),"Missing palette rule: "+token);
  assert.doesNotMatch(html,/#B7E33A|#19D3C5|#2B1710/);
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
  assert.match(html,/class="sidebar"/);
  assert.match(html,/class="top-tabs"/);
  assert.match(html,/grid-template-columns:61\.8fr 38\.2fr/);
  assert.match(html,/grid-template-columns:89px minmax\(0,1fr\)/);
});

test("weather card retains Open-Meteo location and request parameters",()=>{
  assert.match(html,/❄ Väder kommande dagar/);
  assert.match(html,/Upplands Väsby/);
  assert.match(html,/api\.open-meteo\.com\/v1\/forecast\?latitude=59\.51839&longitude=17\.91128/);
  assert.match(html,/forecast_days=5/);
  assert.match(html,/id="weatherMainTemp"/);
  assert.match(html,/id="weatherChartLine"/);
  assert.match(html,/id="forecast"/);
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
  assert.match(html,/src="\.\/app\.js"/);
  assert.match(app,/browserLocalPersistence/);
  assert.match(app,/signInWithEmailAndPassword/);
  assert.match(app,/sendPasswordResetEmail/);
  assert.match(app,/onSnapshot/);
  assert.match(app,/runTransaction/);
  assert.match(app,/pointsRingProgress/);
  assert.match(app,/ringCircumference \* \(1 - level\.progressPercent \/ 100\)/);
});

test("login labels, keyboard focus, glass pills and tap targets remain accessible",()=>{
  assert.match(html,/<label for="loginEmail">E-post<\/label>/);
  assert.match(html,/<label for="loginPassword">Lösenord<\/label>/);
  assert.match(html,/button:focus-visible,a:focus-visible,input:focus-visible/);
  assert.match(html,/--tap-target:55px/);
  assert.match(html,/border-radius:var\(--radius-pill\)/);
});

test("no private Glenn account credentials are embedded in public files",()=>{
  assert.doesNotMatch(html,/limpanproductions\+glenn@gmail\.com/i);
  assert.doesNotMatch(app,/limpanproductions\+glenn@gmail\.com/i);
  assert.doesNotMatch(app,/glennRewardsPassword/i);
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
  assert.match(html,/--glass-panel:rgba\\(221,230,218,\\.94\\)/);
  assert.match(html,/--glass-card:rgba\\(244,237,227,\\.90\\)/);
  assert.match(html,/--color-secondary:#3E5A52/);
  assert.match(html,/\\.glass-card\\{[\\s\\S]*?color:var\\(--color-forest\\)/);
  assert.doesNotMatch(html,/\\.glass-card\\{[^}]*background:rgba\\(30,24,20/);
});

test("dashboard navigation updates active state and aria-current",()=>{
  assert.match(html,/function updateActiveDashboardTab\\(/);
  assert.match(html,/window\\.addEventListener\\("hashchange"/);
  assert.match(html,/tab\\.classList\\.toggle\\("active",active\\)/);
  assert.match(html,/tab\\.setAttribute\\("aria-current","page"\\)/);
  assert.match(html,/rewardAnchors\\.includes\\(hash\\).*?#rewards/s);
});

test("weather headline identifies daily maximum rather than current temperature",()=>{
  assert.match(html,/id="weatherMainLabel">DAGENS HÖGSTA TEMPERATUR/);
  assert.match(html,/id="weatherMainTemp" aria-label="Dagens prognostiserade högsta temperatur"/);
  assert.match(html,/Prognostiserad högsta temperatur de kommande fem dagarna/);
  assert.match(html,/temperature_2m_max/);
});

test("project metadata and documentation use the same release version",()=>{
  const pkg=JSON.parse(readFileSync(new URL("../package.json",import.meta.url),"utf8"));
  const readme=readFileSync(new URL("../README.md",import.meta.url),"utf8");
  assert.equal(pkg.version,"3.1.0");
  assert.match(readme,/Version 3\\.1\\.0/);
});

test("the stylesheet contains one consolidated theme without old lime or duplicate overrides",()=>{
  assert.equal((html.match(/<style>/g)||[]).length,1);
  assert.doesNotMatch(html,/#B7E33A|#19D3C5|#2B1710/);
  assert.doesNotMatch(html,/Forest \\/ sage \\/ cerise palette override/);
  assert.doesNotMatch(html,/background:[^;]*rgba\\(30,24,20/);
});
