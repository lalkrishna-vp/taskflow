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

## Install on a phone

TaskFlow is a progressive web app. It has a web app manifest, icons, and a service worker, so it can be installed from the browser menu ("Add to Home screen" / "Install app") and opens offline. This is also the base for a later Android build.

## Tech

Plain HTML, CSS, and JavaScript. No build step, no backend.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 3000
```

Then open <http://localhost:3000>.

## Data

Tasks, steps, and the theme choice stay on the device in `localStorage`. The first visit starts with sample tasks from the design.

## Roadmap ideas

Backend sync and login (PHP or Python + SQLite), calendar view, voice input, drag to reorder, and swipe actions on touch screens.
