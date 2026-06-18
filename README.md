# BigQuery Release Pulse

A premium, modern web application built with Python Flask and plain vanilla HTML, JavaScript, and CSS. The app fetches Google Cloud BigQuery Release Notes from the official feed, separates entries into individual, filterable updates, and lets you easily share them on X (Twitter).

---

## ✨ Features

- **Dynamic Feed Parsing & Atom Separation**: Automatically parses Google's BigQuery RSS feed (`https://docs.cloud.google.com/feeds/bigquery-release-notes.xml`) and extracts individual announcements, features, deprecations, and fixes.
- **Vibrant Dark-themed UI**: Built with ambient background glows, a sleek glassmorphic header, responsive grid layouts, custom category badges, and modern typography (Outfit & Plus Jakarta Sans).
- **Interactive Controls**:
  - **Real-time Search**: Search by keywords, SQL functions, or release date.
  - **Category Filters**: Filter updates by Features, Announcements, Issues & Fixes, and Deprecations.
- **One-click Tweet Sharing**:
  - Automatically formats a tweet with category tags, date, summary, and links.
  - Interactive **Tweet Composer Modal** with a live character count (warns if above 280 characters).
  - Open directly on X via Web Intent or copy the text to your clipboard.
- **Highlight-to-Tweet**: Selecting text inside any release card triggers a floating popover to "Tweet Selection."
- **Sync & Caching**: Cache the feed in-memory for fast page loads and use the **Sync Feed** button (with a live spinner) to force a refresh.

---

## 📂 Project Structure

```text
├── app.py                 # Flask server, RSS fetching, parsing & caching logic
├── templates/
│   └── index.html         # Main dashboard markup & modal definitions
├── static/
│   ├── style.css          # Design system, CSS variables, and keyframe animations
│   └── script.js          # State management, filter logic, and tweet integrations
├── venv/                  # Python virtual environment
└── README.md              # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
Make sure you have Python 3.8+ installed on your system.

### 1. Install Dependencies
Initialize the virtual environment (if not already done) and install the required packages:
```bash
# Create virtual environment
python3 -m venv venv

# Install dependencies
./venv/bin/pip install flask requests feedparser beautifulsoup4
```

### 2. Run the Application
Start the local development server:
```bash
./venv/bin/python app.py
```

### 3. Open in Browser
Open your browser and navigate to:
```text
http://127.0.0.1:5001
```

---

## 🛠️ Tech Stack

- **Backend**: Python 3.11, [Flask](https://flask.palletsprojects.com/), [requests](https://requests.readthedocs.io/), [feedparser](https://github.com/kurtmckee/feedparser), [BeautifulSoup4](https://www.crummy.com/software/BeautifulSoup/)
- **Frontend**: Plain Vanilla HTML5, Vanilla CSS3 (custom variables, blur filters), and Vanilla JavaScript (ES6)
