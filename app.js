import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth, setPersistence, browserLocalPersistence,
  signInWithEmailAndPassword, sendPasswordResetEmail, signOut, onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getFirestore, doc, runTransaction, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import {
  BADGES, activeDaily, emptyDaily, getDailyContent, getEarnedBadges,
  getAwardPoints, getLocalDateKey, getLevelDetails, getWeeklyProgress,
  isRiddleCorrect, trimHistory
} from "./rewards-core.mjs";

const firebaseConfig = {
  apiKey: "AIzaSyB32h92LsaoAmAXmdEy2sZ5vZKgJBa5ulA",
  authDomain: "glenns-beloningar.firebaseapp.com",
  projectId: "glenns-beloningar",
  storageBucket: "glenns-beloningar.firebasestorage.app",
  messagingSenderId: "864445294512",
  appId: "1:864445294512:web:5d8e91bfe835ef5ace1875",
  measurementId: "G-L6JMMBTNCV"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const $ = id => document.getElementById(id);

const authPanel = $("authPanel");
const gamePanel = $("gamePanel");
const authMessage = $("authMessage");
const gameMessage = $("gameMessage");
const loginForm = $("loginForm");
const loginButton = $("loginButton");
const savedEmail = localStorage.getItem("glennRewardsEmail");
if (savedEmail) $("loginEmail").value = savedEmail;

let activeUser = null;
let playerRef = null;
let stopProfileListener = null;
let authGeneration = 0;
let awardInProgress = false;

function todayKey() {
  return getLocalDateKey(new Date(),"Europe/Stockholm");
}

function showAuthError(error) {
  const messages = {
    "auth/invalid-credential":"E-postadressen eller lösenordet stämmer inte.",
    "auth/user-not-found":"Kontot hittades inte. Kontrollera e-postadressen.",
    "auth/wrong-password":"Lösenordet verkar inte stämma.",
    "auth/invalid-email":"Kontrollera att e-postadressen är rätt skriven.",
    "auth/missing-password":"Skriv in lösenordet.",
    "auth/too-many-requests":"För många försök. Vänta en stund och försök igen.",
    "auth/network-request-failed":"Ingen kontakt med nätet. Kontrollera anslutningen.",
    "auth/unauthorized-domain":"Webbplatsens domän behöver läggas till i Firebase Authentication.",
    "auth/operation-not-allowed":"E-postinloggning är inte aktiverad i Firebase Authentication."
  };
  authMessage.textContent = messages[error.code] || "Inloggningen misslyckades. Kontrollera uppgifterna och försök igen.";
}

async function ensurePlayer(user) {
  const ref = doc(db,"players",user.uid);
  await runTransaction(db,async transaction => {
    const snapshot = await transaction.get(ref);
    if (!snapshot.exists()) {
      transaction.set(ref,{
        name:"Glenn",
        email:user.email || "",
        points:0,
        level:1,
        badges:[],
        stats:{riddles:0,quizzes:0,perfectQuizzes:0,missions:0},
        daily:emptyDaily(todayKey()),
        history:{},
        createdAt:serverTimestamp(),
        updatedAt:serverTimestamp()
      });
    }
  });
  return ref;
}

function renderQuiz(daily,quiz) {
  const questionsEl = $("quizQuestions");
  questionsEl.innerHTML = quiz.map((item,index) => `
    <fieldset class="quiz-question">
      <legend>${index+1}. ${item.q}</legend>
      ${item.o.map((option,optionIndex) => `
        <label class="quiz-option">
          <input type="radio" name="q${index}" value="${optionIndex}" ${daily.quizDone?"disabled":""} required>
          <span>${option}</span>
        </label>
      `).join("")}
    </fieldset>
  `).join("");
  $("quizButton").disabled = !!daily.quizDone;
  if (daily.quizDone) {
    $("quizStatus").textContent = "Klart idag! Du fick " + (daily.quizScore ?? 0) + " av 5 rätt.";
  } else {
    $("quizStatus").textContent = "Välj ett svar per fråga. Varje rätt svar ger 5 poäng.";
  }
}

function renderWeeklyProgress(data,dateKey) {
  const progress = getWeeklyProgress(data.history || {},dateKey);
  const percent = Math.round(progress.tasksDone / progress.tasksTotal * 100);
  $("weekTasks").textContent = progress.tasksDone + " av " + progress.tasksTotal;
  $("weekActiveDays").textContent = progress.activeDays + " av 7 dagar";
  $("weekBar").style.width = percent + "%";
  $("weekBar").parentElement.setAttribute("aria-valuenow",progress.tasksDone);
  $("streakValue").textContent = progress.streak;
  $("weekDays").innerHTML = progress.dayActivity.map(item => {
    const dayLabel = new Intl.DateTimeFormat("sv-SE",{weekday:"short",day:"numeric"})
      .format(new Date(item.date+"T12:00:00"));
    return `
      <div class="week-day ${item.active?"is-active":""}" title="${item.date}: ${item.done} av 3 aktiviteter">
        <span class="week-day-name">${dayLabel}</span>
        <span class="week-day-mark">${item.active?"✓":"·"}</span>
        <span class="week-day-count">${item.done}/3</span>
      </div>
    `;
  }).join("");
}

function renderProfile(data) {
  const dateKey = todayKey();
  const daily = activeDaily(data,dateKey);
  const content = getDailyContent(dateKey);
  const points = Number(data.points || 0);
  const level = getLevelDetails(points);
  const stats = data.stats || {};
  const history = data.history || {};
  const storedBadges = Array.isArray(data.badges)?data.badges:[];
  const earned = new Set([
    ...storedBadges,
    ...getEarnedBadges(points,stats,history,dateKey)
  ]);

  $("pointsValue").textContent = points;
  $("pointsRingValue").textContent = points;
  const ring = $("pointsRingProgress");
  const ringCircumference = 2 * Math.PI * 52;
  ring.style.strokeDashoffset = ringCircumference * (1 - level.progressPercent / 100);
  ring.parentElement.setAttribute("aria-valuenow",level.pointsInLevel);
  $("levelValue").textContent = level.level;
  $("levelProgress").style.width = level.progressPercent + "%";
  $("levelProgress").parentElement.setAttribute("aria-valuenow",level.pointsInLevel);
  $("levelProgressText").textContent = level.pointsInLevel + " av 50 poäng till nästa nivå";
  $("riddleText").textContent = content.riddle.q;
  $("missionText").textContent = content.mission;

  $("badgeList").innerHTML = BADGES.map(badge =>
    `<span class="badge-chip ${earned.has(badge.id)?"":"locked"}">${badge.label}${earned.has(badge.id)?"":" · låst"}</span>`
  ).join("");

  $("riddleAnswer").disabled = !!daily.riddleDone;
  $("riddleButton").disabled = !!daily.riddleDone;
  $("riddleStatus").textContent = daily.riddleDone
    ? "Kluringen är redan klarad idag! +10 poäng."
    : "Svara rätt för att få 10 poäng.";

  $("missionButton").disabled = !!daily.missionDone;
  $("missionStatus").textContent = daily.missionDone
    ? "Uppdraget är klart idag! +15 poäng."
    : "När du har gjort uppdraget kan du hämta dina poäng.";

  renderQuiz(daily,content.quiz);
  renderWeeklyProgress(data,dateKey);
}

function updateLoginView(user) {
  authPanel.hidden = !!user;
  gamePanel.hidden = !user;
}

async function ensureAward(kind,quizScore = null) {
  if (!playerRef || !activeUser) throw new Error("Du måste vara inloggad.");
  const awardPoints = getAwardPoints(kind,quizScore);
  const dateKey = todayKey();

  return runTransaction(db,async transaction => {
    const snapshot = await transaction.get(playerRef);
    if (!snapshot.exists()) throw new Error("Spelarprofilen kunde inte hittas.");

    const data = snapshot.data();
    const daily = activeDaily(data,dateKey);
    const flag = kind + "Done";
    if (daily[flag]) {
      return {awarded:false,points:Number(data.points||0)};
    }

    daily[flag] = true;
    if (kind === "quiz") daily.quizScore = quizScore;

    const stats = {
      riddles:0,quizzes:0,perfectQuizzes:0,missions:0,
      ...(data.stats || {})
    };
    if (kind === "riddle") stats.riddles += 1;
    if (kind === "quiz") {
      stats.quizzes += 1;
      if (quizScore === 5) stats.perfectQuizzes += 1;
    }
    if (kind === "mission") stats.missions += 1;

    const points = Number(data.points||0) + awardPoints;
    const history = {...(data.history || {})};
    history[dateKey] = {
      ...(history[dateKey] || {}),
      [kind]:true
    };
    const trimmedHistory = trimHistory(history,dateKey,90);
    const badges = getEarnedBadges(points,stats,trimmedHistory,dateKey);

    transaction.set(playerRef,{
      name:"Glenn",
      email:activeUser.email || "",
      points,
      level:Math.floor(points/50)+1,
      badges,
      stats,
      daily,
      history:trimmedHistory,
      updatedAt:serverTimestamp()
    },{merge:true});

    return {awarded:true,points,awardPoints};
  });
}

async function showAward(kind,quizScore = null) {
  if (awardInProgress) return;
  awardInProgress = true;
  gameMessage.textContent = "Sparar dina poäng…";
  try {
    const result = await ensureAward(kind,quizScore);
    gameMessage.textContent = result.awarded
      ? "Snyggt jobbat! Du fick " + result.awardPoints + " poäng. Dina framsteg är synkade."
      : "Den här utmaningen är redan avklarad idag.";
    return result;
  } finally {
    awardInProgress = false;
  }
}

loginForm.addEventListener("submit",async event => {
  event.preventDefault();
  authMessage.textContent = "";
  loginButton.disabled = true;
  loginButton.textContent = "Loggar in…";
  try {
    const email = $("loginEmail").value.trim();
    localStorage.setItem("glennRewardsEmail",email);
    await signInWithEmailAndPassword(auth,email,$("loginPassword").value);
    $("loginPassword").value = "";
  } catch(error) {
    showAuthError(error);
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Logga in";
  }
});

$("resetPasswordButton").addEventListener("click",async () => {
  const email = $("loginEmail").value.trim();
  if (!email) {
    authMessage.textContent = "Skriv e-postadressen först, så skickar vi en återställningslänk.";
    $("loginEmail").focus();
    return;
  }
  const button = $("resetPasswordButton");
  button.disabled = true;
  try {
    await sendPasswordResetEmail(auth,email);
    authMessage.textContent = "Om adressen har ett konto har en återställningslänk skickats via e-post.";
  } catch(error) {
    if (error.code === "auth/unauthorized-domain") {
      showAuthError(error);
    } else {
      authMessage.textContent = "Det gick inte att skicka länken. Kontrollera e-postadressen och försök igen.";
    }
  } finally {
    button.disabled = false;
  }
});

$("signOutButton").addEventListener("click",async () => {
  try {
    await signOut(auth);
    authMessage.textContent = "Du är utloggad på den här datorn.";
  } catch {
    gameMessage.textContent = "Det gick inte att logga ut. Försök igen.";
  }
});

$("riddleForm").addEventListener("submit",async event => {
  event.preventDefault();
  const content = getDailyContent(todayKey());
  if (!isRiddleCorrect($("riddleAnswer").value,content.riddle)) {
    $("riddleStatus").textContent = "Inte riktigt. Försök igen!";
    return;
  }
  $("riddleButton").disabled = true;
  try {
    await showAward("riddle");
    $("riddleAnswer").value = "";
  } catch {
    $("riddleButton").disabled = false;
    $("riddleStatus").textContent = "Kunde inte spara poängen. Kontrollera internet och försök igen.";
  }
});

$("quizForm").addEventListener("submit",async event => {
  event.preventDefault();
  const quiz = getDailyContent(todayKey()).quiz;
  const answers = new FormData(event.currentTarget);
  const selected = quiz.map((_,index)=>answers.get("q"+index));
  if (selected.some(value=>value===null)) {
    $("quizStatus").textContent = "Svara på alla fem frågor först.";
    return;
  }
  const score = quiz.reduce((total,item,index)=>total+(Number(selected[index])===item.a?1:0),0);
  $("quizButton").disabled = true;
  try {
    await showAward("quiz",score);
    $("quizStatus").textContent = "Du fick "+score+" av 5 rätt och "+(score*5)+" poäng!";
    for (const input of event.currentTarget.querySelectorAll("input")) input.disabled = true;
  } catch {
    $("quizButton").disabled = false;
    $("quizStatus").textContent = "Kunde inte spara resultatet. Kontrollera internet och försök igen.";
  }
});

$("missionButton").addEventListener("click",async () => {
  $("missionButton").disabled = true;
  try {
    await showAward("mission");
  } catch {
    $("missionButton").disabled = false;
    $("missionStatus").textContent = "Kunde inte spara. Försök igen när internet fungerar.";
  }
});

try {
  await setPersistence(auth,browserLocalPersistence);
  onAuthStateChanged(auth,async user => {
    const generation = ++authGeneration;
    activeUser = user;
    if (stopProfileListener) {
      stopProfileListener();
      stopProfileListener = null;
    }
    playerRef = null;
    updateLoginView(user);
    if (!user) {
      gameMessage.textContent = "";
      return;
    }
    authMessage.textContent = "";
    gameMessage.textContent = "Hämtar Glenns sparade framsteg…";
    try {
      const ref = await ensurePlayer(user);
      if (generation !== authGeneration || auth.currentUser?.uid !== user.uid) return;
      playerRef = ref;
      stopProfileListener = onSnapshot(playerRef,snapshot => {
        if (generation !== authGeneration || auth.currentUser?.uid !== user.uid) return;
        if (snapshot.exists()) {
          renderProfile(snapshot.data());
          gameMessage.textContent = "✅ Synkat med Glenns konto.";
        }
      },() => {
        gameMessage.textContent = "Kunde inte läsa sparade framsteg. Kontrollera Firestore-reglerna.";
      });
    } catch(error) {
      if (generation !== authGeneration) return;
      gameMessage.textContent = error.code === "permission-denied"
        ? "Åtkomst nekad. Kontrollera Firestore-reglerna för /players/{userId}."
        : "Kunde inte ansluta till spelarprofilen. Kontrollera internetanslutningen.";
    }
  });
} catch(error) {
  authMessage.textContent = "Kunde inte starta säker inloggning. Kontrollera Firebase-inställningarna.";
}
