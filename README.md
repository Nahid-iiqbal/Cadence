# Cadence

<div align="center">
  <img src="public/cadence_logo.jpg" alt="Cadence logo" width="72" />
  <p><strong>A calmer way to plan the week, keep up with coursework, and protect focus.</strong></p>
  <p>
    <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=111827" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white" />
    <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
    <img alt="Capacitor" src="https://img.shields.io/badge/Capacitor-9-119EFF?logo=capacitor&logoColor=white" />
  </p>
</div>

Cadence is a local-first weekly planner for students. It brings scheduled tasks, recurring routines, class-test tracking, and progress insights into one responsive workspace, with a native Android home-screen widget and reminders.

![Cadence weekly planner on a phone-sized viewport](docs/screenshots/home.png)

## What you can do

- **Plan the week your way.** Switch between Hybrid, Hourly, Lists, and Routine views; move between weeks and focus a particular day.
- **Keep tasks actionable.** Add all-day or timed tasks, organize them with tags, and mark work complete from the planner.
- **Map recurring classes.** Build a weekly routine grid with course, faculty, category, and color-coded session details.
- **Track class tests.** Organize courses, add as many CT slots as needed, record scheduled or completed tests, and follow progress toward the best-three score.
- **Review progress.** See weekly, four-week, and term-level completion and class-load summaries, plus recent activity.
- **Stay on time.** Configure task reminders and lead time. Android can request notification access and the **Alarms & reminders** setting for precise scheduled alerts.
- **Use the Android widget.** Check upcoming tasks, open Cadence, or jump straight to adding a task from the home screen.
- **Install where you work.** Use Cadence in a browser/PWA or build the Capacitor Android app.

## Screenshots

The captures below are on-device screenshots from a temporary Cadence Demo build with fictional tasks, routines, and class-test records. The temporary seed code has been removed from the normal app source; production builds do not add sample records to a user's workspace.

| Weekly planner | Calendar preview |
| --- | --- |
| ![Weekly planner with sample tasks](docs/screenshots/home.png) | ![Calendar preview with sample tasks](docs/screenshots/calendar-preview.png) |

| All tasks | Progress overview |
| --- | --- |
| ![All tasks with sample tasks](docs/screenshots/tasks.png) | ![Weekly activity and analytics](docs/screenshots/analytics.png) |

| Class-test tracking | Preferences |
| --- | --- |
| ![CT tracker sample courses](docs/screenshots/ct-tracker.png) | ![Cadence settings](docs/screenshots/settings.png) |

![Home-screen widget preview with sample tasks](docs/screenshots/widget.png)

## Run locally

### Requirements

- Node.js and npm
- Android Studio and an Android SDK for Android builds

### Web app

```bash
npm install
npm run dev
```

Vite prints the local URL when the development server is ready.

### Production web build

```bash
npm run build
```

The optimized web output is written to `dist/`.

### Android debug build

```bash
npx cap sync android
```

On Windows PowerShell:

```powershell
Push-Location .\android
.\gradlew.bat :app:assembleDebug
Pop-Location
```

On macOS or Linux:

```bash
cd android
./gradlew :app:assembleDebug
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`.

## Data and permissions

Tasks, routines, preferences, activity, and CT records are stored in local app/browser storage; Cadence does not require an account or app backend. Online time synchronization may contact `timeapi.io`. Android reminders use local notifications. On Android versions that require it, Cadence asks for notification permission and can direct the user to the system **Alarms & reminders** access screen; reminders can still use inexact scheduling if exact-alarm access is not granted.

Android app backup and device-transfer backup are disabled. App data remains on the device and is not restored automatically after reinstalling Cadence or moving to another device.

## Project layout

```text
src/
  components/   Reusable planner, task, routine, and feedback UI
  context/      App state, persistence, routing, and native bridges
  pages/        Calendar, tasks, analytics, CT tracker, and settings
  utils/        Date, time-sync, and notification helpers
android/
  app/          Capacitor Android app, widget, and native resources
docs/
  screenshots/  README product screenshots
```
