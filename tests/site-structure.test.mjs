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
