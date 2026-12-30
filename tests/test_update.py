import unittest
from unittest.mock import patch
from scripts.update import YouTube, CHANNEL, duration, era, classify, translate
class UpdateTest(unittest.TestCase):
    def test_duration(self):
        self.assertEqual(duration("PT1H2M3S"),3723)
        self.assertEqual(duration("PT3M"),180)
        self.assertIsNone(duration("invalid"))
    def test_classification(self):
        self.assertEqual(era("2023-05-15"),"I feel / Queencard期")
        self.assertEqual(classify("Teaser","",24,"2024-10-15"),("ティザー",True))
        self.assertEqual(classify("Music Video","",200,"2024-10-15"),("MV",False))
        self.assertEqual(classify("clip","#shorts",12,"2022-01-01"),("Shorts候補",True))
    def test_shorts_cutoff_is_always_60_seconds(self):
        for published in ("2022-01-01","2024-10-14","2024-10-15","2026-12-30"):
            with self.subTest(published=published):
                self.assertEqual(classify("clip","",60,published),("Shorts候補",True))
                self.assertEqual(classify("clip","",61,published),("その他",False))
                self.assertEqual(classify("Music Video","",150,published),("MV",False))
                self.assertEqual(classify("Music Video","",180,published),("MV",False))
        self.assertEqual(classify("clip","#shorts",150,"2026-01-01"),("Shorts候補",True))
    def test_fetch_multiple_pages(self):
        yt=YouTube("not-real")
        a,b="aaaaaaaaaaa","bbbbbbbbbbb"
        def video(id,privacy):
            return {"id":id,"status":{"privacyStatus":privacy},"snippet":{"channelId":CHANNEL,"title":"test","publishedAt":"2023-05-15T00:00:00Z","localized":{"title":"テスト"}},"contentDetails":{"duration":"PT4M"},"statistics":{"viewCount":"25"}}
        responses=[{"items":[{"contentDetails":{"relatedPlaylists":{"uploads":"UU-test"}}}]},{"items":[{"contentDetails":{"videoId":a}}],"nextPageToken":"next"},{"items":[{"contentDetails":{"videoId":b}}]},{"items":[video(a,"public"),video(b,"unlisted")]}]
        with patch.object(yt,"get",side_effect=responses) as get:
            rows=yt.collect()
            self.assertEqual(len(rows),1);self.assertEqual(rows[0]["views"],25);self.assertEqual(rows[0]["ja"],"テスト")
            self.assertEqual(get.call_args_list[2].kwargs["pageToken"],"next")
    def test_cached_translation(self):
        videos=[{"id":"a","title":"hello","ja":""}]
        translate(videos,{"a":{"title":"hello","ja":"こんにちは"}},None,None,0)
        self.assertEqual(videos[0]["ja"],"こんにちは")
if __name__=="__main__":unittest.main()
