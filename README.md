# TaskFlow

A simple to-do list web app: add tasks, set due times and priorities, and keep your day organized.

**Live app:** <https://lalkrishna-vp.github.io/taskflow/>

The design comes from a Figma prototype: a Welcome screen, a Home task list, a Create Task form, and an End screen. The app keeps the same look (cream paper, beige blob, white brush strokes, typewriter tagline) and the same flow, with a soft fade between screens.

## Features (first version)

- **Add tasks** with a title and description.
- **Edit tasks** from the pencil button.
- **Delete tasks** with undo.
- **Mark tasks complete or pending** with the checkbox.
- **Due date and time** for each task, with an overdue marker.
- **Priority levels:** Low, Medium, High. High tasks sit higher in the list.
- **Categories:** Study, Personal, Work, Projects.
- **Search** by title, description, or category.
- **Filters:** All, Completed, Pending, plus a category filter.
- **Sorting:** by priority, due time, or newest.
- **Progress bar:** shows done tasks out of all tasks.
- **Persistent storage:** tasks are saved in the browser with `localStorage`.
- **Dark and light theme:** use the moon/sun button.

## Tech

Plain HTML, CSS, and JavaScript. No build step, no backend.

## Run it locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 3000
```

Then open <http://localhost:3000>.

## Data

Tasks and the theme choice stay on the device in `localStorage`. The first visit starts with sample tasks from the design.

## Roadmap ideas

Backend sync and login (PHP or Python + SQLite), reminders, calendar view, recurring tasks, voice input, subtasks, and an Android build.
