# BigQuery Release Notes Dashboard & Share Tool

A modern, high-performance web dashboard built with **Python Flask** and **Vanilla HTML5/CSS3/JavaScript (ES6)**. It aggregates Google BigQuery Release Notes from the official Atom feed, segments daily updates into distinct searchable cards, and provides a custom composer to edit and share updates on X (Twitter) via character-safe Web Intents.

---

## 🏗️ Architecture & Flow

```mermaid
graph TD
    A[Browser Client] -- 1. Request Page --> B[Flask Server]
    B -- 2. Serve static SPA --> A
    
    A -- 3. Fetch Updates /api/notes --> B
    B -- 4a. Read Cache / Valid? --> C(In-Memory Cache)
    C -- Yes: Return Data --> B
    
    B -- 4b. Cache Expired / Force Refresh? --> D[Google Cloud Atom Feed]
    D -- 5. Fetch Atom XML --> B
    B -- 6. Parse XML + BS4 Segmenter --> E[Clean Structured JSON]
    E -- 7. Update Cache & Return --> B
    
    A -- 8. Click Share on X --> F[Native Dialog Modal]
    F -- 9. Calc Character Safe Draft --> G[X Web Intent Page]
```

---

## 🌟 Key Features

### 🔄 Intelligent Cache & Parser
* **Granular Extraction**: Parses the daily feed items and splits entries using BeautifulSoup to isolate separate update cards (e.g. distinguishing Features, Issues, Changes, and Deprecations published on the same day).
* **Caching Layer**: Implements an in-memory cache on the Flask server with a 5-minute timeout window.
* **Resilience Fallback**: If connection to the Google Cloud feed fails, the server serves the warm cache instead of presenting a server error page.

### 🎨 Premium Glassmorphic Design System
* **Fluid Layout**: Grid-based responsive design that shifts layouts for desktop, tablet, and mobile displays.
* **Modern Aesthetic**: Deep space colors (`#080a0f`), glassmorphic overlays (`backdrop-filter`), tailored color badges, custom animated scrollbars, and staggered fade-in animations.
* **Skeleton Loaders**: Provides shimer-effect CSS skeleton cards while data is fetched from the server.

### 🐦 Smart X (Twitter) Integration
* **Character Safety**: Uses a dynamic tweet template generator that calculates exact lengths of static texts (titles, dates, links, hashtags) and truncates *only* the content body text to guarantee the post is strictly under the 280-character limit.
* **Visual Progress Ring**: An interactive SVG circular progress indicator that turns orange as the user approaches the limit, and red when the limit is exceeded.
* **No APIs Required**: Utilizes X Web Intent links to dispatch drafts securely using the user's active browser session.

---

## 📂 Project Directory Structure

```text
bq-release-notes/
├── app.py              # Flask server, XML parser, cache manager, & REST API
├── .gitignore          # Exclusion patterns for virtualenvs, cache, & OS files
├── README.md           # Documentation
├── templates/
│   └── index.html      # HTML5 Single Page Application & Modal Composer
└── static/
    ├── css/
    │   └── style.css   # Custom CSS Variables, Animations, Badges, & Skeleton layouts
    └── js/
        └── app.js      # SPA state, searching, filter logic, & Dialog controller
```

---

## 🚀 Getting Started

### Prerequisites

* Python 3.7+
* Flask
* BeautifulSoup4

Ensure dependencies are installed:
```bash
pip install Flask beautifulsoup4
```

### Running Locally

1. Clone or navigate to the project repository:
   ```bash
   cd /Users/arnavsingh/bq-release-notes
   ```
2. Start the Flask application:
   ```bash
   python3 app.py
   ```
3. Open your browser and navigate to:
   **[http://localhost:5001](http://localhost:5001)**
   *(We run on port `5001` to prevent conflicts with macOS AirPlay, which occupies port `5000`)*

---

## 🔌 API Reference

### Get Release Notes
Fetches cached or fresh release notes parsed from the Google Cloud feed.

* **URL**: `/api/notes`
* **Method**: `GET`
* **Query Parameters**:
  * `refresh` (optional): Set to `true` to force bypass the server cache and reload notes directly from the Google Cloud feed.
* **Success Response (200 OK)**:
  ```json
  {
    "success": true,
    "last_updated": 1781602931.294,
    "notes": [
      {
        "id": "item_1",
        "date": "June 15, 2026",
        "date_iso": "2026-06-15",
        "updated": "2026-06-15T00:00:00-07:00",
        "type": "Feature",
        "html": "<p>Use Gemini Cloud Assist to analyze SQL queries...</p>",
        "text": "Use Gemini Cloud Assist to analyze SQL queries and receive recommendations to optimize query performance in BigQuery. This feature is in Preview.",
        "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_15_2026"
      }
    ]
  }
  ```

---

## 🛠️ Standards & Compatibility

### HTML5 Native Overlays & Dialogs
The sharing composer uses the native HTML5 `<dialog>` element.
* **Native Dismissal**: Configured with `closedby="any"` to automatically support closing via backdrop click or pressing `Esc` natively.
* **Safari & Legacy Support**: Includes a JavaScript fallback listener checking coordinates inside the dialog's bounding rect (`getBoundingClientRect()`) to enable click-outside dismissal in Safari and older browser releases.

### Design System Tokens (CSS Variables)
Colors and timings are standardized as CSS variables in [style.css](file:///Users/arnavsingh/bq-release-notes/static/css/style.css):
* `--bg-page`: `#080a0f` (Base background)
* `--bg-sidebar`: `#0f121a` (Control panel background)
* `--bg-card`: `#151821` (Card elements background)
* `--primary`: `#3b82f6` (Google/Brand blue accent)
* `--success`: `#10b981` (Feature badges)
* `--danger`: `#ef4444` (Issue badges)
