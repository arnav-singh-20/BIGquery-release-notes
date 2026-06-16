# BigQuery Release Notes Dashboard & Share Tool

A modern, high-performance web application built with **Python Flask** and **Vanilla HTML/CSS/JavaScript** that aggregates Google BigQuery Release Notes from the official Atom feed, organizes them, and allows you to share any update directly to X (Twitter) via a custom composer and character-safe Twitter Web Intent.

## Key Features

- **Automated RSS/Atom Parsing**: Fetches release notes from the official GCF feeds and splits each day's entry into granular, readable update cards (e.g. distinguishing Features, Issues, Changes, and Deprecations).
- **Intelligent Caching**: Caches feed responses in-memory for 5 minutes to prevent redundant network requests and maximize performance. Supports forced bypass via the UI Refresh button.
- **Modern Search & Filter System**:
  - Full-text search across all notes, categories, and dates.
  - Category-based filter tabs (Features, Changes, Issues, Deprecations, General) showing real-time counts.
  - Reset control in empty results views.
- **Premium Glassmorphic Design**: A responsive, high-contrast dark dashboard inspired by developer tools, utilizing Outfit and Inter fonts, hover effects, staggered fade-in animations, custom scrollbars, and animated skeleton loading states.
- **X/Twitter Composer Modal**:
  - Leverages native, accessible HTML5 `<dialog>` elements with safe click-outside dismissal (including custom fallback logic for Safari).
  - Dynamic tweet template constructor that automatically keeps character length under the 280-character limit by smart-truncating only the description while preserving headers, hashtags, and links.
  - Visual character counter with an SVG circular progress ring that warns you when approaching or exceeding the character limit.
  - Dispatches to X via Web Intent (secure client-side redirect), allowing you to review the draft in your active Twitter session without requiring API credentials or OAuth setups.

---

## File Structure

```text
bq-release-notes/
├── app.py              # Flask server, Atom XML parser, cache manager, & JSON API
├── README.md           # Documentation
├── templates/
│   └── index.html      # HTML5 dashboard layout & native dialog tweet composer
└── static/
    ├── css/
    │   └── style.css   # Vanilla CSS custom variables, layout, animations & loaders
    └── js/
        └── app.js      # Client-side state manager, search, filtering & composer logic
```

---

## Getting Started

### Prerequisites

- Python 3.7+
- Flask (`pip install Flask`)
- BeautifulSoup4 (`pip install beautifulsoup4`)

*Note: The environment is already pre-configured with these packages, so you can run the server directly!*

### Running the Server

Start the application by running the following command in the project directory:

```bash
python3 app.py
```

The server will start on port `5001` (to prevent conflicts with macOS AirPlay, which uses port `5000`):

```text
 * Serving Flask app 'app'
 * Debug mode: on
 * Running on http://127.0.0.1:5001
```

Open your browser and navigate to **[http://localhost:5001](http://localhost:5001)** to use the dashboard!

---

## Technical Details

### Feed Parsing & Itemization
Google Cloud publish daily feeds grouped by date. Within a single day, there might be multiple updates (e.g., one Feature and one Known Issue).
The backend parser:
1. Loads the Atom feed.
2. Loops through the `<entry>` items (dates).
3. Parses the inner CDATA HTML with `BeautifulSoup` to find `<h3>` elements (types of updates like "Feature", "Issue").
4. Collects sibling nodes (paragraphs, lists, code blocks) between consecutive `<h3>` elements and saves them as distinct release note items.
5. Emits items as clean structured JSON.

### Tweet Length Truncation
To prevent truncated links or invalid long tweets on X, the JavaScript code calculates the exact length of the static prefix (`📢 BigQuery Update (Date): [TYPE]`), the link, and hashtags (`#BigQuery #GoogleCloud`). It subtracts this length from the 280-character maximum and trims the main description text with an ellipsis (`...`) only if it exceeds this remainder.
This ensures your posts are always valid and fully formatted!
