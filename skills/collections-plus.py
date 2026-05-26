#!/usr/bin/env python3
"""
Collections Plus — AI Skill Bridge
===================================
让 Claude Code / OpenClaw / Hmers 读写你的集锦数据。

用法：
  python collections-plus.py export        # 导出所有集锦为 JSON
  python collections-plus.py search <关键词>  # 搜索集锦
  python collections-plus.py add --title ".." --url ".." [--tags ".."] [--note ".."]
  python collections-plus.py stats          # 统计概览
  python collections-plus.py suggest-tags --url ".."  # AI 推荐标签
"""
import json, sys, os, re
from datetime import datetime
from pathlib import Path

DATA_FILE = Path.home() / ".collections-plus" / "data.json"

def ensure_data():
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        DATA_FILE.write_text(json.dumps({"collections": [], "items": []}, ensure_ascii=False))
    return json.loads(DATA_FILE.read_text(encoding='utf-8'))

def save_data(data):
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2))

def cmd_export():
    data = ensure_data()
    print(json.dumps(data, ensure_ascii=False, indent=2))

def cmd_search(query):
    data = ensure_data()
    q = query.lower()
    results = []
    for item in data['items']:
        if (q in item['title'].lower() or
            q in item['url'].lower() or
            any(q in t.lower() for t in item.get('tags', [])) or
            q in item.get('note', '').lower()):
            results.append(item)
    print(json.dumps(results, ensure_ascii=False, indent=2))
    print(f"\n// {len(results)} results for '{query}'")

def cmd_add(title, url, tags="", note=""):
    data = ensure_data()
    item = {
        "id": datetime.now().strftime("%Y%m%d%H%M%S") + str(len(data['items'])),
        "collectionId": data['collections'][0]['id'] if data['collections'] else 'default',
        "url": url,
        "title": title,
        "tags": [t.strip() for t in tags.split(',') if t.strip()],
        "note": note,
        "addedAt": datetime.now().isoformat(),
        "status": "active"
    }
    if not data['collections']:
        data['collections'].append({"id": "default", "name": "默认集锦", "color": "#89b4fa", "createdAt": datetime.now().isoformat()})
    data['items'].append(item)
    save_data(data)
    print(json.dumps(item, ensure_ascii=False, indent=2))
    print(f"\n// Added: {title}")

def cmd_stats():
    data = ensure_data()
    items = data['items']
    tags = {}
    for item in items:
        for t in item.get('tags', []):
            tags[t] = tags.get(t, 0) + 1

    print(f"集锦数: {len(data['collections'])}")
    print(f"总收藏: {len(items)}")
    print(f"失效链接: {sum(1 for i in items if i.get('status') == 'broken')}")
    print(f"有批注: {sum(1 for i in items if i.get('note'))}")
    print(f"常用标签: {sorted(tags.items(), key=lambda x: -x[1])[:10]}")

def cmd_suggest_tags(url):
    """AI-powered tag suggestion based on URL patterns"""
    patterns = {
        r'github\.com': ['开发', '开源', '代码'],
        r'zhihu\.com': ['阅读', '知乎'],
        r'/(paper|arxiv|doi|pdf)': ['论文', '学术'],
        r'(docs|documentation|api)': ['文档', 'API', '参考'],
        r'(blog|article|post)': ['博客', '文章'],
        r'(github\.com|gitlab\.com)': ['代码', '开源', 'Git'],
        r'(youtube\.com|bilibili\.com|video)': ['视频', '教程'],
        r'(shop|amazon|jd\.com|taobao)': ['购物', '比价'],
        r'(news|newsletter)': ['资讯', '新闻'],
        r'(tutorial|learn|course|guide)': ['教程', '学习'],
        r'(kaggle|colab|notebook)': ['数据科学', 'ML'],
    }
    suggestions = []
    for pattern, tags in patterns.items():
        if re.search(pattern, url, re.IGNORECASE):
            suggestions.extend(tags)
    if not suggestions:
        suggestions = ['待分类']
    print(json.dumps(list(set(suggestions)), ensure_ascii=False))

def cmd_import_json(filepath):
    """Import from exported JSON (merge with existing)"""
    existing = ensure_data()
    imported = json.loads(open(filepath, encoding='utf-8').read())

    existing_urls = {i['url'] for i in existing['items']}
    new_count = 0
    for item in imported.get('items', []):
        if item['url'] not in existing_urls:
            existing['items'].append(item)
            new_count += 1

    save_data(existing)
    print(f"// Imported {new_count} new items (skipped {len(imported.get('items',[])) - new_count} duplicates)")

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)

    cmd = sys.argv[1]
    if cmd == 'export': cmd_export()
    elif cmd == 'search' and len(sys.argv) > 2: cmd_search(sys.argv[2])
    elif cmd == 'add': cmd_add(**dict(arg.split('=',1) for arg in sys.argv[2:] if '=' in arg))
    elif cmd == 'stats': cmd_stats()
    elif cmd == 'suggest-tags' and len(sys.argv) > 2: cmd_suggest_tags(sys.argv[2])
    elif cmd == 'import' and len(sys.argv) > 2: cmd_import_json(sys.argv[2])
    else: print(__doc__)
