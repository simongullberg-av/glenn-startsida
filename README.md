# Glenns Startsida

Version 3.1.0

A child-friendly dashboard hosted on GitHub Pages, with a warm glassmorphism visual design.

## Features

- Links to Skolon, Google, Google Classroom and Blooket.
- Five-day weather view for Upplands Väsby using Open-Meteo.
- Daily maximum temperature shown with a clear label and five-day trend.
- Firebase email/password sign-in with local browser persistence.
- Daily riddle, five-question quiz and daily mission.
- Synced points, levels, badges and a rolling seven-day activity summary.
- Password reset by email.
- Responsive layout with a persistent active state in the dashboard navigation.

## Firebase configuration

The browser app uses the Firebase web configuration in \`app.js\`. It contains a public web API key, not a server credential. Restrict the key to the required Firebase APIs and the GitHub Pages website origin in Google Cloud.

Authentication provider: Email/Password.

Add \`simongullberg-av.github.io\` to Firebase Authentication's authorized domains.

Firestore document path: \`players/{uid}\`.

The client uses a transaction to create a player profile only when it does not exist. Daily awards are also transactional and can only be claimed once per activity per local calendar day through the app UI.

Important: client-side scoring is suitable for a family reward tracker, not a tamper-proof points system. A user who deliberately edits browser code or makes direct authenticated Firestore writes may manipulate their own score. Server-authoritative scoring would require a trusted backend endpoint.

## Design and accessibility

- Forest green text on sage and cream surfaces.
- Cerise is used for the title underline, focus indicators, graph and progress elements.
- Glass panels use a light translucent surface so text stays readable.
- Keyboard focus states and minimum 55px controls are retained.
- Dashboard navigation updates its active state when a section link is selected.
- The weather headline is labelled as the forecast daily maximum, not the current temperature.

## Local checks

Requires Node.js 22 or later.

\`\`\`bash
npm test
\`\`\`

GitHub Actions runs the unit test suite on pushes and pull requests to \`main\`.

## Data model

\`players/{uid}\` stores the points, level, badges, activity counters, current daily state and a rolling 90-day history. The seven-day summary and activity streak are derived from this history.
