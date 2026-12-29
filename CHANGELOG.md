# Changelog

All notable changes to Cadence are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.1] - 2026-12-30

### Added
- Custom task times with clock-based selection and integer-only duration inputs.
- A reusable course catalog with course, room, and faculty details for routines and CT logging.
- Configurable first and last hourly slots for the routine timetable.
- Persistent Android class wake-up alarms with a configurable lead time, Stop, and 10-minute Snooze.

### Improved
- Anchored CT logging and course-entry sheets to the screen viewport.
- Simplified Settings by removing the widget preview and Add to Home Screen section.
- Kept class day and time in routine scheduling instead of duplicating them in course records.

## [1.0.0] - 2026-12-29

Initial public release of **Cadence** (Android `versionCode 1`, `versionName "1.0"`).

### Added
- **Weekly Planner & Calendar**: Hybrid, Hourly, Lists, and Routine views with week navigation, day focus, and dedicated Calendar Preview and All Tasks pages.
- **Task Management**: All-day and timed tasks with tags, completion toggling, rescheduling, and an in-app reminder toast.
- **Weekly Class Routine**: Recurring routine grid supporting course, faculty, category, and color-coded session details.
- **CT Tracker**: Course management with configurable class-test slots, scheduled/completed status tracking, and best-three score progress.
- **Analytics & Progress**: Weekly, four-week, and term-level completion summaries, class-load overview, and recent activity feed.
- **Reminders & Time Sync**: Configurable reminder lead time, native Android local notifications (`@capacitor/local-notifications`) with notification and **Alarms & reminders** settings support, and online time sync via `timeapi.io`.
- **Android Home-Screen Widget**: Native widget showing upcoming tasks with quick launch into Cadence and task creation.
- **Local-First Storage & Error Banners**: Client-side persistence for tasks, routines, preferences, activity, and CT records with visible retry/permission alerts when saving or reminder sync fails.
- **PWA & Android App Packaging**: Installable web manifest with app shortcuts (`Add task`, `Today Widget`, `Class Routine`), service worker (`public/sw.js`), splash screen, and Capacitor 9 Android release build configuration (`minifyEnabled true`, `shrinkResources true`).
- **Settings**: Preferences for theme, reminders, and device-level controls.

### Security & Privacy
- No account or backend required; all planner data stays on-device in local storage.
- Android app backup and device-transfer backup disabled.
