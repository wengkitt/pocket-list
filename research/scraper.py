"""Run OmkarCloud locally. Only write in-window evidence to stdout."""
import json
import os
import re
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

MYT = timezone(timedelta(hours=8))
LINK = re.compile(r"https://(?:www\.)?threads\.(?:com|net)/@[\w.]+/post/[\w-]+/?", re.ASCII)


def evidence(post, first, last):
    if not post or post.get("is_unavailable") or post.get("reposted_post"):
        return None
    url = post.get("link") or ""
    if not LINK.fullmatch(url) or not str(post.get("id", "")).isdigit():
        return None
    try:
        stamp = datetime.fromisoformat(post["published_at"].replace("Z", "+00:00"))
    except (KeyError, AttributeError, ValueError):
        return None
    if stamp.tzinfo is None:
        return None
    day = stamp.astimezone(MYT).date().isoformat()
    if first <= day <= last:
        return dict(id=str(post["id"]), url=url, posted=day, text=post.get("text") or "",
                    replyCount=(post.get("stats") or {}).get("reply_count"))
    return None


def roots(threads, first, last):
    seen = set()
    for thread in threads:
        if thread.get("parent_post_unavailable_reason"):
            continue
        for post in thread["posts"][:1]:
            row = evidence(post, first, last)
            if row and post.get("is_reply") is False and row["id"] not in seen:
                seen.add(row["id"])
                yield row


def conversation(data, first, last):
    parent = data["post"]
    root = evidence(parent, first, last)
    if not root or parent.get("is_reply") is not False:
        return []
    seen = {root["id"]}
    rows = [root]
    for thread in data["replies"] + data["pinned_replies"]:
        for post in thread["posts"]:
            row = evidence(post, first, last)
            if row and row["id"] not in seen:
                seen.add(row["id"])
                rows.append(dict(row, discussion=root["url"], discussionPosted=root["posted"]))
    return rows


def run(mode, first, last, arg, sort="top"):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "work/threads-scraper"))
    os.environ.pop("THREADS_PROXY", None)
    import config
    config.MAX_RETRIES = 1
    from threads import discovery, posts
    if mode == "collect" and 0 < len(arg.strip()) <= 200 and sort in ("top", "recent"):
        data = discovery.search_posts(arg, sort)
        return dict(query=arg, returned=data["thread_count"], results=list(roots(data["threads"], first, last)))
    if mode == "replies" and re.fullmatch(r"[0-9]{1,25}", arg):
        data = posts.get_replies(arg)
        if str(data["post"]["id"]) != arg:
            raise ValueError("Unexpected post")
        return dict(hasMore=data["has_more"], results=conversation(data, first, last))
    raise ValueError("Expected a keyword or numeric post ID")


if __name__ == "__main__":
    try:
        print(json.dumps(run(*sys.argv[1:]), ensure_ascii=False))
    except Exception as error:
        sys.exit("Threads scraper stopped: " + type(error).__name__)
