# Simon Development Suite · Glenns Startsida 2.0

Datum: 14 december 2026  
Version: 2.0.0  
Repository: https://github.com/simongullberg-av/glenn-startsida  
Publicerad sida: https://simongullberg-av.github.io/glenn-startsida/

## Beslut

**Status: Godkänd för kontrollerad familjetestning.**

Koden passerar automatiska syntax- och enhetstester. GitHub Pages-byggningen har slutförts utan fel. Riktig Firebase-inloggning, e-poståterställning och synkning mellan en fysisk Mac och Windows-dator är inte verifierade från byggmiljön och ska testas på enheterna.

## Vad som ingår i version 2

- Vintersidans utseende, skridskobilden och väderrutan är bevarade.
- Skolon, Google, Google Classroom och Blooket finns kvar. Blooket går till `https://dashboard.blooket.com/my-sets`.
- Belöningslogiken ligger i `rewards-core.mjs`, separat från gränssnittet i `app.js`.
- 14 kluringar, 14 uppdrag och 7 quizomgångar roterar efter datum i tidszonen Europe/Stockholm.
- Nivåprogress visas med en separat förloppsindikator.
- Sjudagarsöversikt visar avklarade aktiviteter, aktiva dagar och aktuell streak.
- Historiken sparas i spelarprofilen och trimmas till de senaste 90 dagarna.
- Lösenordsåterställning kan begäras från inloggningsrutan.
- Spelarprofilen skapas transaktionssäkert. Två samtidiga första inloggningar skriver inte över en befintlig profil.
- Poäng delas ut i Firestore-transaktioner. Samma aktivitet kan inte delas ut två gånger via normal appfunktion samma dag.
- Firebase-inloggningen använder lokal webbläsarpersistens. Inloggning måste göras en gång på varje dator.

## Automatiskt testprotokoll

**16 kontroller godkända.**

### Belöningslogik, 12 tester

1. Lokal datumväxling i Stockholm över UTC-midnatt.
2. Datumräkning över månads- och årsskifte.
3. Daglig rotation av kluring, uppdrag och quiz.
4. Normalisering av svenska tecken och skiljetecken.
5. Rätt och fel svar på kluring.
6. Återställning av dagliga aktiviteter vid datumbyte.
7. Poängregler och ogiltiga quizresultat.
8. Nivågränser vid 0, 49, 50 och 75 poäng.
9. Sjudagarsräkning av aktiviteter.
10. Streak över flera dagar och efter en aktivitetsfri dag.
11. Medaljer vid definierade gränser.
12. Rensning av historik äldre än 90 dagar och av framtida datum.

### Webbplatsintegration, 4 tester

1. Skridskobild och samtliga fyra portallänkar finns.
2. Väderpanel och belöningsdel finns.
3. Firebase-modulen använder e-postinloggning, lokal persistens, lösenordsåterställning, realtidssynk och transaktioner.
4. Glenns e-postadress och lösenord finns inte hårdkodade i den publika koden.

### Byggkontroller

- `node --check app.js`: godkänd.
- `node --check rewards-core.mjs`: godkänd.
- `npm test`: godkänd.
- GitHub Pages build/deploy: godkänd.

## Säkerhets- och driftsbedömning

- Firebase-webbnyckeln är en publik web app-nyckel, inte en servernyckel. Den ska begränsas till nödvändiga API:er och den egna webbplatsen.
- Firebase Authentication använder Email/Password. Google-inloggning används inte av appen.
- Firestore-reglerna från den manuella Firebase-konfigurationen begränsar dokumentåtkomst till inloggad användares eget `/players/{uid})-dokument och förbjuder radering.
- Poängberäkningen ligger fortfarande i klientkoden. En tekniskt kunnig användare som medvetet ändrar JavaScript eller gör direkta, autentiserade Firestore-skrivningar kan manipulera sin egen poängprofil. Det här är därför ett familjebaserat belöningssystem, inte ett manipulationssäkert tävlings- eller betalningssystem.
- Serverauktoritativ poängsättning kräver ett betrott backendsteg, exempelvis en callable Cloud Function, och separat driftsättning.

## Manuella godkännandetester

Dessa behöver köras med riktiga konton och enheter:

1. Logga in på Windows med Glenns belöningskonto. Stäng och öppna Chrome igen. Kontrollera att inloggningen finns kvar.
2. Logga in på Mac med samma konto. Kontrollera att poäng, nivå, medaljer och veckoprogress visas likadant.
3. Klara en kluring på den ena datorn. Kontrollera att den andra datorn uppdateras utan manuell omladdning.
4. Försök klara samma aktivitet igen samma dag. Den ska inte ge nya poäng.
5. Testa lösenordsåterställning och kontrollera att e-postmeddelandet kommer fram.
6. Kontrollera att `simongullberg-av.github.io` finns bland Firebase Authentication Authorized domains.
7. Kontrollera att Google-providern fortsatt är avstängd om avsikten är att enbart använda e-post och lösenord.

## Kända avgränsningar

- Automatiska tester använder Node och testar ren logik samt statiska webbplatskopplingar. De simulerar inte en riktig Firebase-server eller webbläsare.
- Synkning över två enheter är implementerad via Firestore `onSnapshot`, men behöver bekräftas med de manuella testen ovan.
- Väderanrop, inloggning, lösenordsåterställning och bildladdning har inte genomgått ett live-end-to-end-test i den här byggmiljön.
