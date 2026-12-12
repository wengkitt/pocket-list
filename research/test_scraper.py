import unittest
from scraper import conversation, roots, evidence

WINDOW = ("2026-11-01", "2026-11-30")


def post(number, timestamp="2026-10-31T16:00:00Z"):
    return dict(id=str(number), link=f"https://www.threads.com/@example/post/{number}",
                published_at=timestamp, text="Example", is_reply=False)


class ScraperTests(unittest.TestCase):
    def test_malaysia_month(self):
        self.assertEqual(evidence(post(1), *WINDOW)["posted"], WINDOW[0])
        for timestamp in ("2026-10-31T15:59:59Z", "2026-11-30T16:00:00Z",
                          "2026-11-01", None, "unknown"):
            self.assertIsNone(evidence(post(1, timestamp), *WINDOW))

    def test_search(self):
        items = [post(1), post(1), dict(post(2), is_reply=True),
                 dict(post(3), link="https://example.org/"),
                 dict(post(4), reposted_post=post(1))]
        rows = list(roots([dict(posts=[item]) for item in items], *WINDOW))
        self.assertEqual([r["id"] for r in rows], ["1"])

    def test_reply_provenance(self):
        reply = dict(post(2, "2026-11-02T20:00:00Z"), is_reply=True)
        thread = dict(posts=[reply, post(3, "2026-12-01T00:00:00Z")])
        data = dict(post=post(1), replies=[thread], pinned_replies=[thread])
        parent, row = conversation(data, *WINDOW)
        self.assertEqual(row["discussion"], parent["url"])
        self.assertEqual(row["discussionPosted"], WINDOW[0])
        self.assertEqual(row["posted"], "2026-11-03")
        data["post"] = post(1, "2026-10-30T12:00:00Z")
        self.assertEqual(conversation(data, *WINDOW), [])
