# Student Report Tool

A simple internship project combining **Java**, **Python**, and **HTML/CSS** —
no servers, no frameworks, just a clean 3-step pipeline.

## How it works

1. **Java** (`StudentApp.java`) — a console app to view students and add new
   ones. Saves everything to `students.csv`.
2. **Python** (`generate_report.py`) — reads `students.csv`, calculates the
   class average, the topper, and grade distribution (A–F), and writes a
   styled `report.html`.
3. **HTML/CSS** (`report.html`, auto-generated) — open it in your browser to
   see the final report.

```
students.csv → [Java: manage data] → students.csv → [Python: analyze] → report.html
```

## Requirements

- Java JDK (17+ recommended)
- Python 3.8+

No external libraries or installs needed — everything uses each language's
standard library.

## How to run

### 1. Manage student data (Java)

```bash
javac StudentApp.java
java StudentApp
```

Menu options:
1. View all students
2. Add a student
3. Save and exit

### 2. Generate the report (Python)

```bash
python3 generate_report.py
```

This creates `report.html`.

### 3. View the report

Open `report.html` in any browser (double-click it, or right-click →
"Open with Live Server" in VS Code).

## Project structure

```
student-report-tool/
├── StudentApp.java       # Java console app (manage students)
├── generate_report.py    # Python script (analyze + generate report)
├── students.csv          # Shared data file
└── README.md
```

## Possible extensions

- Add more fields (attendance, subject-wise marks)
- Let Python export a CSV/PDF summary alongside the HTML
- Add sorting/filtering in the Java menu
- Style `report.html` further, or add a chart with Chart.js
