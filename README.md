# TaskFlow

A simple to-do list web app: add tasks, set due times and priorities, and keep your day organized.

**Live app:** <https://lalkrishna-vp.github.io/taskflow/>

The design comes from a Figma prototype: a Welcome screen, a Home task list, a Create Task form, and an End screen. The app keeps the same look (cream paper, beige blob, white brush strokes, typewriter tagline) and the same flow.

## What it does

- **Add tasks** with a title and description.
- **Edit tasks** from the pencil button.
- **Delete tasks** with undo.
- **Mark tasks complete or pending** with the checkbox.
- **Due date and time** for each task, with an overdue marker.
- **Due reminders:** a small in-app note appears when a pending task becomes due, with a Done button.
- **Repeat tasks:** daily, weekly, or monthly. When you finish one, the next one is added for the next date.
- **Steps:** a simple checklist inside a task. Open it from "0 of 2 steps" on the task row.
- **Priority levels:** Low, Medium, High. High tasks sit higher in the list.
- **Categories:** Study, Personal, Work, Projects.
- **Search** by title, description, category, or step text.
- **Filters:** All, Completed, Pending, plus a category filter.
- **Sorting:** by priority, due time, or newest.
- **Progress bar:** shows done tasks out of all tasks.
- **Persistent storage:** tasks are saved in the browser with `localStorage`.
- **Dark and light theme:** use the moon/sun button.

## Motion

- On **Get started**, the Welcome pin logo shrinks and moves up to the exact spot of the Home header logo. The header then appears around it.
- All other motion uses one short, soft easing set: screen changes, task add/delete, checkbox, filter tabs, progress bar, theme switch, hover and press states.
- With "reduce motion" turned on, the logo jumps to its place and fades are removed.

## Android app

Download the APK: <https://github.com/lalkrishna-vp/taskflow/releases/download/android-latest/taskflow-debug.apk>

1. Open the link on your Android phone.
2. Open the downloaded `taskflow-debug.apk`.
3. If Android asks, allow installs from this source, then tap **Install**.
4. Open **TaskFlow**. It works without internet and keeps tasks on the phone.

The APK is built by GitHub Actions on every push to `main` (`.github/workflows/android-apk.yml`) and attached to the `android-latest` release, so no GitHub login is needed to download it. It uses Capacitor to run the same HTML, CSS and JavaScript inside an Android app. The package id is `com.lalkrishna.taskflow`, and it supports Android 8 and newer.

The APK is a debug build: it is signed with a debug key and is not a Play Store release. The app icon and splash screen come from the SVG files in `assets/`, and `scripts/prepare-android.js` sets the splash and background colors. The build downloads the Archivo and Courier Prime fonts into the APK (`scripts/offline-fonts.js`), so the Android app looks the same without internet. The Android build tools are not needed on your computer.

## Tech

Plain HTML, CSS, and JavaScript, plus a Capacitor Android wrapper. No build step for the web app and no backend. The website loads its fonts from Google Fonts; the Android build bundles them inside the APK.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 3000
```

Then open <http://localhost:3000>.

## Data

Tasks, steps, and the theme choice stay on the device in `localStorage`. A fresh start is empty; sample tasks from older builds are removed on load.

## Roadmap ideas

Backend sync and login (PHP or Python + SQLite), calendar view, voice input, drag to reorder, and swipe actions on touch screens.
