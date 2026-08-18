# BankPrep: Project Overview & Progress Report

> [!NOTE]
> **What are we really building?**
> BankPrep is a highly specialized, private study platform designed for two students to prepare for Indian banking exams over a structured 2-year period. Rather than overwhelming the user with a generic test prep app, BankPrep serves as an end-to-end companion that intelligently tracks progress, builds a custom mistake book, enforces spaced-repetition revisions, simulates Computer-Based Tests (CBT), and acts as a daily planner to guide their long-term roadmap.

## Development Strategy
- **Frontend-First Architecture:** Built purely in Vanilla JavaScript, HTML, and CSS.
- **No Backend Distractions:** Authentication, cloud databases, and payments have been strictly excluded during these phases to focus entirely on the core learning loop.
- **Local Persistence:** A custom `storageService` utilizes LocalStorage to persist thousands of attempts, mistakes, tests, and study sessions safely in the browser.

---

## Phases Completed (1 to 7)

### Phase 1: Dashboard & Foundation
Established the frontend architecture, hash-based routing system, and the primary dashboard. This laid the groundwork for a responsive, modular Vanilla JS application without needing complex external frameworks.

### Phase 2: Subjects, Syllabus & 2-Year Roadmap
Built the core curriculum structure. The system categorizes the massive banking syllabus into Subjects (Quant, Reasoning, English, etc.), Topics, and Subtopics, wrapping it all into a structured 2-Year Preparation Roadmap milestone system.

### Phase 3: Question Bank & Practice System
Implemented a highly scalable Question Model and the Practice Mode engine. Allows the user to select specific topics, practice them without time pressure, and view detailed explanations.

### Phase 4: CBT Examination Engine
Built a realistic Computer-Based Test (CBT) simulator. Features a global timer, free section navigation, strict timestamp-based expiration to prevent cheating via refresh, and dynamic configuration-driven mock tests.

### Phase 5: Mistake Book & Revision System
Introduced a custom Spaced-Repetition system. Whenever a mistake is made in Practice or CBT, it is logged into the Mistake Book. The system automatically schedules revisions (1 day, 3 days, 7 days) and only pushes the schedule forward upon a successful, correct revision.

### Phase 6: Progress Analytics & Intelligence
Built a read-only analytics engine that aggregates thousands of data points across all modules. It tracks active study streaks, week-over-week accuracy trends, subject/topic mastery levels, and powers a recommendation engine to identify weaknesses.

### Phase 7: Study Planner & Daily Preparation
Turned analytics into an actionable daily/weekly planner. Features a background-resilient Study Timer, dynamic automatic goals that read directly from attempt logs, and intelligent task linking (e.g., clicking a generated "Practice Percentage" task automatically opens the practice engine).

---

## What's Next? (Phase 8 & Beyond)
The foundation for individual self-study is completely operational. The next major milestone (Phase 8) focuses on the **Friend/Study Partner System**, allowing the two students to track each other's progress, maintain shared goals, and stay motivated together throughout the 2-year journey.
