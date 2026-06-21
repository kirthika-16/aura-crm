# AuraCRM - Next-Gen CRM Platform

AuraCRM is a modern, high-performance, single-page application (SPA) customer relationship management client. It features a stunning dark-mode design system with glassmorphism aesthetics, responsive layouts, live interactive visualizations, and mock API simulation.

## 🚀 Key Features

- **Dashboard Panel**: Summary counters tracking total contacts, active sales pipeline value, and won opportunities. Includes dynamic pipeline status charts.
- **Contacts Management**: Full CRUD support for adding, filtering, and checking client contact profiles.
- **Interactive Deals Kanban**: Live drag-and-drop board allowing status transitions across sales opportunity columns (Leads, Proposals, Negotiation, Closed Won, Closed Lost).
- **Premium Intelligence Gating**: Revenue forecasting analytical engine with mock trial bypass configuration updating state in localized database storage.

## 🛠️ Architecture

- **Frontend**: HTML5, Vanilla CSS3 (custom HSL color palette, CSS transitions), Vanilla ES6 JavaScript (reactive routing, modal/toast subsystems, drag-and-drop API).
- **Mock REST API Layer**: JavaScript-driven controller with artificial network latency to showcase spinners and status notifications.
- **Mock Database Engine**: Session and `localStorage` syncing for state persistence across page refreshes.

## 💻 Running Locally

To launch the project locally, run a static web server from the project directory:

```bash
# Using Python
python -m http.server 8080

# Using Node.js (http-server)
npx http-server -p 8080
```

Then open `http://localhost:8080/index.html` in your web browser.
