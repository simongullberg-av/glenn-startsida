import test from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  activeDaily,
  emptyDaily,
  getDailyContent,
  getDayIndex,
  getEarnedBadges,
  getAwardPoints,
  getCurrentStreak,
  getLevelDetails,
  getLocalDateKey,
  getWeeklyProgress,
  isRiddleCorrect,
  normalizeAnswer,
  trimHistory,
  RIDDLES
} from "../rewards-core.mjs";

test("Stockholmsdatum följer lokal tid över UTC-midnatt", () => {
  assert.equal(getLocalDateKey(new Date("2026-12-13T23:30:00Z")),"2026-12-14");
});

test("datumräkning hanterar månads- och årsskifte", () => {
  assert.equal(addDays("2026-12-31",1),"2027-01-01");
  assert.equal(addDays("2027-01-01",-1),"2026-12-31");
});

test("dagligt innehåll roterar och håller sig inom listornas gränser", () => {
  const first=getDailyContent("2026-01-01");
  const next=getDailyContent("2026-01-02");
  assert.ok(first.riddle && first.mission && first.quiz);
  assert.notEqual(first.riddle.q,next.riddle.q);
  assert.equal(getDayIndex("2026-01-08")%7,0);
});

test("normalisering accepterar svenska tecken och skiljetecken", () => {
  assert.equal(normalizeAnswer("  FRIMÄRKE! "),"frimarke");
  assert.equal(normalizeAnswer("  Ett hål. "),"etthal");
});

test("kluring validerar rätt svar efter normalisering", () => {
  const riddle=RIDDLES.find(item=>item.q.includes("hörn"));
  assert.ok(riddle);
  assert.equal(isRiddleCorrect("ett FRIMÄRKE",RIDDLES.find(item=>item.q.includes("hela världen"))),true);
  assert.equal(isRiddleCorrect("fel svar",riddle),false);
  assert.equal(isRiddleCorrect("  ",riddle),false);
});

test("dagens aktivitet återställs först när datumet ändras", () => {
  const daily=emptyDaily("2026-12-14");
  daily.riddleDone=true;
  assert.equal(activeDaily({daily},"2026-12-14").riddleDone,true);
  assert.equal(activeDaily({daily},"2026-12-15").riddleDone,false);
});

test("poängregler är konsekventa och avvisar ogiltiga quizresultat", () => {
  assert.equal(getAwardPoints("riddle"),10);
  assert.equal(getAwardPoints("mission"),15);
  assert.equal(getAwardPoints("quiz",0),0);
  assert.equal(getAwardPoints("quiz",5),25);
  assert.throws(()=>getAwardPoints("quiz",6),TypeError);
  assert.throws(()=>getAwardPoints("unknown"),TypeError);
});

test("nivågränser beräknas korrekt", () => {
  assert.deepEqual(getLevelDetails(0),{level:1,pointsInLevel:0,pointsToNext:50,progressPercent:0});
  assert.equal(getLevelDetails(49).level,1);
  assert.equal(getLevelDetails(50).level,2);
  assert.equal(getLevelDetails(50).progressPercent,0);
  assert.equal(getLevelDetails(75).progressPercent,50);
});

test("veckosammanställning räknar högst 21 aktiviteter och sju dagar", () => {
  const history={
    "2026-12-08":{riddle:true,quiz:true,mission:true},
    "2026-12-09":{riddle:true,quiz:false,mission:true},
    "2026-12-14":{quiz:true}
  };
  const result=getWeeklyProgress(history,"2026-12-14");
  assert.equal(result.tasksDone,6);
  assert.equal(result.tasksTotal,21);
  assert.equal(result.activeDays,3);
  assert.equal(result.days.length,7);
});

test("aktivitetsstreak räknar från idag eller föregående dag", () => {
  const history={
    "2026-12-11":{riddle:true},
    "2026-12-12":{quiz:true},
    "2026-12-13":{mission:true}
  };
  assert.equal(getCurrentStreak(history,"2026-12-13"),3);
  assert.equal(getCurrentStreak(history,"2026-12-14"),3);
  assert.equal(getCurrentStreak(history,"2026-12-16"),0);
});

test("medaljer låses upp vid definierade gränser", () => {
  const history={
    "2026-12-12":{riddle:true},
    "2026-12-13":{quiz:true},
    "2026-12-14":{mission:true}
  };
  const badges=getEarnedBadges(100,{riddles:1,perfectQuizzes:1,missions:5},history,"2026-12-14");
  assert.ok(badges.includes("first-riddle"));
  assert.ok(badges.includes("perfect-quiz"));
  assert.ok(badges.includes("five-missions"));
  assert.ok(badges.includes("hundred-points"));
  assert.ok(badges.includes("three-day-streak"));
  assert.ok(!badges.includes("seven-day-streak"));
});

test("historik rensas till vald tidsperiod och framtida datum tas bort", () => {
  const history={
    "2026-09-01":{riddle:true},
    "2026-12-01":{quiz:true},
    "2026-12-14":{mission:true},
    "2026-12-15":{riddle:true}
  };
  const trimmed=trimHistory(history,"2026-12-14",14);
  assert.deepEqual(Object.keys(trimmed),["2026-12-01","2026-12-14"]);
});
