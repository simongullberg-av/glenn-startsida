# Glenns Startsida

Version 2.0.0

A child-friendly winter dashboard hosted on GitHub Pages.

## Features

- Links to Skolon, Google, Google Classroom and Blooket.
- Five-day weather view for Upplands Väsby.
- Firebase email/password sign-in with local browser persistence.
- Daily riddle, five-question quiz and daily mission.
- Synced points, levels, badges and a rolling seven-day activity summary.
- Password reset by email.

## Firebase configuration

The browser app uses the Firebase web configuration in `app.js`. It contains a public web API key, not a server credential. Restrict the key to the required Firebase APIs and the GitHub Pages website origin in Google Cloud.

Authentication provider: Email/Password.

Add `simongullberg-av.github.io` to Firebase Authentication's authorized domains.

Firestore document path: `players/{uid}`.

The client uses a transaction to create a player profile only when it does not exist. Daily awards are also transactional and can only be claimed once per activity per local calendar day through the app UI.

Important: client-side scoring is suitable for a family reward tracker, not a tamper-proof points system. A user who deliberately edits browser code or makes direct authenticated Firestore writes may manipulate their own score. Server-authoritative scoring would require a trusted backend endpoint.

## Local checks

Requires Node.js 22 or later.

```bash
npm test
```

GitHub Actions runs the unit test suite on pushes and pull requests to `main`.

## Data model

`players/{uid}` stores the points, level, badges, activity counters, current daily state and a rolling 90-day history. The seven-day summary and activity streak are derived from this history.
