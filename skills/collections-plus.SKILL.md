---
name: collections-plus
description: Manage browser collections/bookmarks with AI. Search saved pages, add new items, suggest tags, organize collections, and analyze reading habits. Use when the user asks about their saved pages, wants to organize bookmarks, needs tag suggestions, or wants to search their personal knowledge base.
version: "1.0.0"
metadata:
  homepage: "https://github.com/Eric-huang799/collections-plus"
  tools:
    - python3 skills/collections-plus.py
---

# Collections Plus — AI Skill

Access and manage your browser collections (bookmarks with tags and notes) from any AI assistant.

## Setup

```bash
# The skill uses a local JSON file as the data bridge
# Export from browser extension first, then:
python3 skills/collections-plus.py import ~/Downloads/collections_*.json
```

## Available Commands

### Search collections
```bash
python3 skills/collections-plus.py search "<keyword>"
```
Searches titles, URLs, tags, and notes.

### Add a page
```bash
python3 skills/collections-plus.py add --title="Page Title" --url="https://..." --tags="tag1,tag2" --note="optional note"
```

### Get statistics
```bash
python3 skills/collections-plus.py stats
```
Shows collection counts, broken links, popular tags.

### Suggest tags for a URL
```bash
python3 skills/collections-plus.py suggest-tags "https://arxiv.org/abs/..."
```
AI-powered tag suggestion based on URL patterns.

### Export all data
```bash
python3 skills/collections-plus.py export
```

## What the AI can do with this skill

1. **Search your knowledge base** — find saved pages by topic
2. **Organize and tag** — suggest better tags, merge duplicates
3. **Summarize collections** — analyze what you've been reading
4. **Clean up** — find broken links, stale bookmarks
5. **Cross-reference** — connect related saved pages
6. **Research assistance** — "what papers have I saved about X?"
