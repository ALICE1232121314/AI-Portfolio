"""
Daily Intel Fetcher (Zero-API-Key Mode)

Architecture:
  1. Reads sources.json (config separated from code)
  2. Async concurrent fetch via aiohttp (supports system proxy via trust_env=True)
  3. Normalizes RSS 2.0 / Atom / GitHub Trending HTML into unified schema
  4. Deduplicates via SQLite PRIMARY KEY (url) in state.db
  5. Exports clean per-category raw markdown slices into ./raw/ for subagent summarization
"""

import os
import re
import html
import json
import sqlite3
import asyncio
import datetime
import xml.etree.ElementTree as ET
from urllib.parse import urljoin
import aiohttp

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(BASE_DIR, "sources.json")
DB_PATH = os.path.join(BASE_DIR, "state.db")
RAW_DIR = os.path.join(BASE_DIR, "raw")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36"
    ),
    "Accept": "application/rss+xml, application/atom+xml, application/xml, text/html;q=0.9, */*;q=0.8",
}

CATEGORY_LABELS = {
    "ai_tech": "AI 前沿、Agent 与开源产品",
    "finance_biz": "商业、财务与美股宏观",
    "youtube_ref": "YouTube 标杆频道选题参考",
}


def init_db(conn: sqlite3.Connection):
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS items (
            url TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            source TEXT NOT NULL,
            title TEXT NOT NULL,
            published_at TEXT,
            summary TEXT,
            fetched_date TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    conn.execute("CREATE INDEX IF NOT EXISTS idx_fetched_date ON items(fetched_date)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_category ON items(category)")
    conn.commit()


def clean_text(raw: str | None, max_len: int = 280) -> str:
    if not raw:
        return ""
    txt = html.unescape(raw)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = re.sub(r"\s+", " ", txt).strip()
    if len(txt) > max_len:
        txt = txt[: max_len - 1].rstrip() + "…"
    return txt


def strip_ns(tag: str) -> str:
    return tag.split("}", 1)[-1] if "}" in tag else tag


def parse_rss_or_atom(xml_text: str, source_name: str, category: str, limit: int) -> list[dict]:
    items = []
    # Strip invalid control chars and fix bare '&' common in Chinese RSS feeds
    xml_text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", xml_text)
    xml_text = re.sub(r"&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)", "&amp;", xml_text)
    root = ET.fromstring(xml_text)
    root_tag = strip_ns(root.tag).lower()

    if root_tag == "feed":
        # Atom feed (e.g. YouTube, Simon Willison, Product Hunt)
        for entry in root.findall("./*"):
            if strip_ns(entry.tag) != "entry":
                continue
            title, link, pub, summary = "", "", "", ""
            for child in entry:
                t = strip_ns(child.tag)
                if t == "title" and child.text:
                    title = clean_text(child.text, 160)
                elif t == "link":
                    href = child.attrib.get("href", "")
                    rel = child.attrib.get("rel", "alternate")
                    if href and (not link or rel == "alternate"):
                        link = href.strip()
                elif t in ("published", "updated") and child.text and not pub:
                    pub = child.text.strip()[:19]
                elif t in ("summary", "content") and child.text and not summary:
                    summary = clean_text(child.text, 280)
                elif t == "group":  # YouTube media:group -> media:description
                    for sub in child:
                        if strip_ns(sub.tag) == "description" and sub.text and not summary:
                            summary = clean_text(sub.text, 280)
            if title and link:
                items.append({
                    "category": category,
                    "source": source_name,
                    "title": title,
                    "url": link,
                    "published_at": pub,
                    "summary": summary,
                })
                if len(items) >= limit:
                    break
    else:
        # RSS 2.0 / RDF
        channel = None
        for child in root:
            if strip_ns(child.tag) == "channel":
                channel = child
                break
        container = channel if channel is not None else root
        for node in container:
            if strip_ns(node.tag) != "item":
                continue
            title, link, pub, summary = "", "", "", ""
            for child in node:
                t = strip_ns(child.tag)
                if t == "title" and child.text:
                    title = clean_text(child.text, 160)
                elif t == "link" and child.text:
                    link = child.text.strip()
                elif t in ("pubDate", "date") and child.text and not pub:
                    pub = child.text.strip()[:25]
                elif t in ("description", "encoded") and child.text and not summary:
                    summary = clean_text(child.text, 280)
            if title and link:
                items.append({
                    "category": category,
                    "source": source_name,
                    "title": title,
                    "url": link,
                    "published_at": pub,
                    "summary": summary,
                })
                if len(items) >= limit:
                    break
    return items


def parse_github_trending(html_text: str, source_name: str, category: str, limit: int) -> list[dict]:
    items = []
    articles = re.findall(r"<article[^>]*class=\"Box-row\"[^>]*>(.*?)</article>", html_text, flags=re.S)
    for art in articles:
        m_repo = re.search(r"<h2[^>]*>.*?<a[^>]*href=\"(/[^\"#?]+)\"[^>]*>", art, flags=re.S)
        if not m_repo:
            continue
        repo_path = m_repo.group(1).strip()
        repo_name = repo_path.lstrip("/")
        url = urljoin("https://github.com", repo_path)

        m_desc = re.search(r"<p[^>]*class=\"[^\"]*col-9[^\"]*\"[^>]*>(.*?)</p>", art, flags=re.S)
        desc = clean_text(m_desc.group(1), 240) if m_desc else ""

        m_lang = re.search(r"itemprop=\"programmingLanguage\"[^>]*>(.*?)</span>", art, flags=re.S)
        lang = clean_text(m_lang.group(1), 40) if m_lang else "Unknown"

        m_stars = re.search(r"([0-9,]+)\s+stars\s+today", art, flags=re.I)
        stars_today = m_stars.group(1) if m_stars else "?"

        summary = f"[{lang} | +{stars_today} stars today] {desc}".strip()
        items.append({
            "category": category,
            "source": source_name,
            "title": repo_name,
            "url": url,
            "published_at": datetime.date.today().isoformat(),
            "summary": summary,
        })
        if len(items) >= limit:
            break
    return items


async def fetch_one(session: aiohttp.ClientSession, src: dict, timeout_s: int) -> tuple[str, list[dict], str | None]:
    name = src["name"]
    url = src["url"]
    cat = src["category"]
    stype = src.get("type", "rss")
    limit = int(src.get("limit", 8))
    try:
        timeout = aiohttp.ClientTimeout(total=timeout_s)
        async with session.get(url, headers=HEADERS, timeout=timeout) as resp:
            if resp.status != 200:
                return name, [], f"HTTP {resp.status}"
            text = await resp.text(errors="replace")
        if stype == "github_trending":
            parsed = parse_github_trending(text, name, cat, limit)
        else:
            parsed = parse_rss_or_atom(text, name, cat, limit)
        return name, parsed, None
    except Exception as e:
        return name, [], f"{type(e).__name__}: {e}"


async def main():
    with open(CONFIG_PATH, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    timeout_s = int(cfg.get("timeout_seconds", 18))
    sources = cfg.get("sources", [])
    today = datetime.date.today().isoformat()

    os.makedirs(RAW_DIR, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    init_db(conn)

    # trust_env=True lets aiohttp automatically use system proxy if configured
    connector = aiohttp.TCPConnector(limit=12)
    async with aiohttp.ClientSession(connector=connector, trust_env=True) as session:
        tasks = [fetch_one(session, s, timeout_s) for s in sources]
        results = await asyncio.gather(*tasks)

    new_items = []
    stats = []
    cur = conn.cursor()

    for name, items, err in results:
        if err:
            stats.append((name, 0, 0, err))
            continue
        added = 0
        for it in items:
            cur.execute(
                """
                INSERT OR IGNORE INTO items (url, category, source, title, published_at, summary, fetched_date)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (it["url"], it["category"], it["source"], it["title"], it["published_at"], it["summary"], today),
            )
            if cur.rowcount == 1:
                added += 1
                new_items.append(it)
        stats.append((name, len(items), added, "OK"))

    conn.commit()
    total_in_db = cur.execute("SELECT COUNT(*) FROM items").fetchone()[0]

    # Export ALL items fetched today from SQLite (idempotent if re-run same day!)
    rows_today = cur.execute(
        """
        SELECT category, source, title, url, published_at, summary
        FROM items WHERE fetched_date = ? ORDER BY rowid ASC
        """,
        (today,),
    ).fetchall()
    conn.close()

    grouped: dict[str, list[dict]] = {}
    for cat, src, title, url, pub, summ in rows_today:
        grouped.setdefault(cat, []).append({
            "category": cat, "source": src, "title": title,
            "url": url, "published_at": pub, "summary": summ,
        })

    all_md_path = os.path.join(RAW_DIR, f"raw_{today}.md")
    lines = [
        f"# 原始情报素材包 ({today})",
        f"> 今日去重有效条目：**{len(rows_today)}** 条（本次新增：{len(new_items)} 条 ｜ 历史库累计：{total_in_db} 条）\n",
    ]
    for cat_key, cat_label in CATEGORY_LABELS.items():
        cat_items = grouped.get(cat_key, [])
        if not cat_items:
            continue
        lines.append(f"## {cat_label} (`{cat_key}` · {len(cat_items)} 条)\n")
        slice_lines = [f"# {cat_label} 原始素材 ({today} · {len(cat_items)} 条)\n"]
        for idx, it in enumerate(cat_items, 1):
            block = (
                f"{idx}. **[{it['source']}] {it['title']}**\n"
                f"   - URL: {it['url']}\n"
                f"   - Time: {it['published_at'] or 'N/A'}\n"
                f"   - Summary: {it['summary'] or '(无摘要)'}\n"
            )
            lines.append(block)
            slice_lines.append(block)

        slice_path = os.path.join(RAW_DIR, f"raw_{today}_{cat_key}.md")
        with open(slice_path, "w", encoding="utf-8") as sf:
            sf.write("\n".join(slice_lines))

    with open(all_md_path, "w", encoding="utf-8") as af:
        af.write("\n".join(lines))

    # Print crisp diagnostic table
    print(f"\n=== Daily Intel Fetch Report ({today}) ===")
    for name, fetched, added, status in stats:
        print(f"  - {name:<32} | fetched={fetched:<2} | new={added:<2} | {status}")
    print(f"\nTotal NEW items saved: {len(new_items)} | SQLite DB total: {total_in_db}")
    print(f"Combined raw file: {all_md_path}")
    for cat_key in grouped:
        print(f"  Category slice : {os.path.join(RAW_DIR, f'raw_{today}_{cat_key}.md')}")


if __name__ == "__main__":
    asyncio.run(main())
