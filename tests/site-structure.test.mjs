import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");

test("startsidan behåller vinterbilden och de fyra portallänkarna",()=>{
  assert.match(html,/src="skridsko\.jpg"/);
  assert.match(html,/href="https:\/\/skolon\.se"/);
  assert.match(html,/href="https:\/\/www\.google\.se"/);
  assert.match(html,/href="https:\/\/classroom\.google\.com"/);
  assert.match(html,/href="https:\/\/dashboard\.blooket\.com\/my-sets"/);
});

test("väderpanelen och Glenns belöningsdel finns på sidan",()=>{
  assert.match(html,/id="forecast"/);
  assert.match(html,/Upplands Väsby/);
  assert.match(html,/id="rewards"/);
  assert.match(html,/id="weekDays"/);
  assert.match(html,/id="resetPasswordButton"/);
});

test("Firebase-logik laddas separat och använder lokal auth-persistens",()=>{
  assert.match(html,/src="\.\/app\.js"/);
  assert.match(app,/browserLocalPersistence/);
  assert.match(app,/signInWithEmailAndPassword/);
  assert.match(app,/sendPasswordResetEmail/);
  assert.match(app,/onSnapshot/);
  assert.match(app,/runTransaction/);
});

test("publik kod innehåller inte Glenns e-postadress eller ett lösenord",()=>{
  assert.doesNotMatch(html,/limpanproductions\+glenn@gmail\.com/i);
  assert.doesNotMatch(app,/limpanproductions\+glenn@gmail\.com/i);
  assert.doesNotMatch(app,/glennRewardsPassword/i);
});

test("startsidan använder den valda Wildhouse-paletten",()=>{
  assert.match(html,/#2B1710/i);
  assert.match(html,/#EADBC8/i);
  assert.match(html,/#19D3C5/i);
});

test("CSS exposes the exact golden-ratio spacing and type tokens",()=>{
  for (const token of [
    "--space-1:8px","--space-2:13px","--space-3:21px",
    "--space-4:34px","--space-5:55px","--space-6:89px",
    "--text-body:16px","--text-subheading:26px",
    "--text-heading:42px","--text-display:68px"
  ]) assert.ok(html.includes(token),`Missing design token: ${token}`);
});

test("hero and weather/rewards use the requested desktop proportions",()=>{
  assert.match(html,/\.hero\{[\s\S]*?grid-template-columns:61\.8fr 38\.2fr/);
  assert.match(html,/\.dashboard-grid\{[\s\S]*?grid-template-columns:61\.8fr 38\.2fr/);
  assert.match(html,/\.auth-panel\{[\s\S]*?max-width:calc\(100% \/ var\(--golden-ratio\)\)/);
  assert.match(html,/--golden-ratio:1\.618/);
});

test("hero, weather, rewards and login have semantic accessible names",()=>{
  assert.match(html,/<header class="hero">/);
  assert.match(html,/<h1 id="page-title">Glenns Startsida<\/h1>/);
  assert.match(html,/<section class="weather" aria-labelledby="weather-title">/);
  assert.match(html,/<section class="rewards-summary" id="rewards" aria-labelledby="rewards-title">/);
  assert.match(html,/<section class="login-area" aria-label="Inloggning till Glenns belöningskonto">/);
  assert.match(html,/<label for="loginEmail">E-post<\/label>/);
  assert.match(html,/<label for="loginPassword">Lösenord<\/label>/);
});

test("all controls retain the 55px minimum tap target",()=>{
  assert.match(html,/\.btn\{[\s\S]*?min-height:var\(--space-5\)/);
  assert.match(html,/\.field input,[\s\S]*?min-height:var\(--space-5\)/);
  assert.match(html,/--radius-control:13px/);
});

test("reward activities are outside the narrow weather/rewards summary grid",()=>{
  const dashboardStart=html.indexOf('<div class="dashboard-grid">');
  const dashboardEnd=html.indexOf('</div>\n\n  <section class="rewards game-area"',dashboardStart);
  const gameAreaStart=html.indexOf('<section class="game-area"');
  const gamePanelStart=html.indexOf('id="gamePanel"');
  assert.ok(dashboardStart>=0 && dashboardEnd>dashboardStart);
  assert.ok(gameAreaStart>dashboardEnd);
  assert.ok(gamePanelStart>gameAreaStart);
  assert.ok(gamePanelStart>html.indexOf('</div>',dashboardStart));
});

test("desktop activities use separate cards and responsive columns",()=>{
  assert.match(html,/\.activity-grid\{[\s\S]*?grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(html,/@media\(max-width:1100px\)[\s\S]*?\.activity-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(html,/@media\(max-width:760px\)[\s\S]*?\.activity-grid\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(html,/#quizQuestions\{[\s\S]*?grid-template-columns:minmax\(0,1fr\)/);
});

test("dashboard header and activity cards use a clean non-image layout",()=>{
  assert.match(html,/<header class="hero">[\\s\\S]*?<h1 id="page-title">Glenns Startsida<\\/h1>/);
  assert.match(html,/\.apps\{[\\s\\S]*?grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(html,/\.activity-grid\{[\\s\\S]*?grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(html,/\.game-area\{[\\s\\S]*?width:100%/);
  assert.doesNotMatch(html,/background:[^;]*url\(['"]?skridsko/);
});
