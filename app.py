import time
import requests
import feedparser
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
}

# In-memory cache for the parsed feed
cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_DURATION = 300  # 5 minutes

def parse_release_notes(entry):
    summary_html = entry.get("summary", "")
    soup = BeautifulSoup(summary_html, "html.parser")
    updates = []
    
    headers = soup.find_all(['h1', 'h2', 'h3', 'h4'])
    if not headers:
        text = soup.get_text(separator=" ", strip=True)
        updates.append({
            "type": "Update",
            "content_html": str(soup),
            "content_text": text
        })
        return updates
        
    for header in headers:
        header_text = header.get_text(strip=True)
        content_parts = []
        sibling = header.next_sibling
        while sibling and sibling not in headers:
            content_parts.append(str(sibling))
            sibling = sibling.next_sibling
            
        content_html = "".join(content_parts).strip()
        # Clean text for Twitter sharing
        content_text = BeautifulSoup(content_html, "html.parser").get_text(separator=" ", strip=True)
        
        updates.append({
            "type": header_text,
            "content_html": content_html,
            "content_text": content_text
        })
        
    return updates

def fetch_and_parse_feed(force=False):
    now = time.time()
    if not force and cache["data"] and (now - cache["last_fetched"] < CACHE_DURATION):
        return cache["data"], "cache"
    
    try:
        response = requests.get(FEED_URL, headers=HEADERS, timeout=10)
        if response.status_code != 200:
            # Fallback to cache if request fails
            if cache["data"]:
                return cache["data"], "fallback"
            raise Exception(f"Failed to fetch feed, status code: {response.status_code}")
            
        feed = feedparser.parse(response.content)
        parsed_entries = []
        
        for entry in feed.entries:
            date = entry.get("title", "Unknown Date")
            updated = entry.get("updated") or entry.get("published", "")
            entry_id = entry.get("id", "")
            link = entry.get("link", "")
            
            updates = parse_release_notes(entry)
            for j, update in enumerate(updates):
                # Unique ID for each individual update block
                unique_id = f"{entry_id}#update-{j}"
                parsed_entries.append({
                    "id": unique_id,
                    "date": date,
                    "updated": updated,
                    "link": link,
                    "type": update["type"],
                    "content_html": update["content_html"],
                    "content_text": update["content_text"]
                })
                
        cache["data"] = parsed_entries
        cache["last_fetched"] = now
        return parsed_entries, "fresh"
        
    except Exception as e:
        print(f"Error fetching feed: {e}")
        if cache["data"]:
            return cache["data"], "error-fallback"
        raise e

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/release-notes")
def get_release_notes():
    force = request.args.get("refresh", "false").lower() == "true"
    try:
        entries, source = fetch_and_parse_feed(force=force)
        return jsonify({
            "success": True,
            "source": source,
            "count": len(entries),
            "data": entries
        })
    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e)
        }), 500

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5001)
