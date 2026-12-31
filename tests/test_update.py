import unittest
from unittest.mock import patch
from scripts.update import YouTube, CHANNEL, CUBE_CHANNEL, cube_match, duration, era, classify, translate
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
    def test_cube_title_filter(self):
        id="abcdefghijk"
        for title in ["(여자)아이들((G)I-DLE) - 'LATATA' (Choreography Practice Video)","(G) I-DLE - I-TALK #1", "(G)-I-DLE - I-TALK #21", "여자 아이들 - teaser", "i-dle - Behind", "GIDLE - teaser"]:
            with self.subTest(title=title):self.assertTrue(cube_match(id,title))
        for title in ["PENTAGON - MV", "CLC - new video", "CUBE 추석 인사 (여자)아이들 LIGHTSUM", "PENTAGON x (G)I-DLE", "아이들 놀이", "idle game", "우기 (여자)아이들 - solo", "미연 (MIYEON) - MV", "I-TALK #1"]:
            with self.subTest(title=title):self.assertFalse(cube_match(id,title,"#GIDLE"))
        self.assertTrue(cube_match(id,"I-TALK #1","(G)-I-DLE Official YouTube: / gidleofficial"))
        self.assertFalse(cube_match(id,"Other title","https://youtube.com/channel/"+CHANNEL))
        with patch("scripts.update.CUBE_INCLUDE",{id}):
            self.assertTrue(cube_match(id,"unclear title"))
            with patch("scripts.update.CUBE_EXCLUDE",{id}):self.assertFalse(cube_match(id,"(G)I-DLE"))
    def test_cube_fetch_public_and_integrated(self):
        yt=YouTube("test")
        a,b,c,d,e="aaaaaaaaaaa","bbbbbbbbbbb","ccccccccccc","ddddddddddd","eeeeeeeeeee"
        def video(id,title,channel=CUBE_CHANNEL,privacy="public"):
            return {"id":id,"status":{"privacyStatus":privacy},"snippet":{"channelId":channel,"title":title,"publishedAt":"2018-05-10T00:00:00Z"},"contentDetails":{"duration":"PT4M"},"statistics":{"viewCount":"25"}}
        responses=[{"items":[{"contentDetails":{"relatedPlaylists":{"uploads":"UU-cube"}}}]},{"items":[{"contentDetails":{"videoId":i}} for i in [a,b,c,d,e]]},{"items":[video(a,"(G)I-DLE dance"),video(b,"CLC - MV"),video(c,"(G)I-DLE - MV",privacy="unlisted"),video(d,"(G)I-DLE",channel="other"),video(e,"(G) I-DLE I-TALK")]}]
        with patch.object(yt,"get",side_effect=responses) as get:
            rows=yt.collect(CUBE_CHANNEL)
            self.assertEqual({r["id"] for r in rows},{a,e})
            self.assertTrue(all(r["source"]=="cube" and r["channelId"]==CUBE_CHANNEL for r in rows))
            self.assertEqual(get.call_args_list[0].kwargs["id"],CUBE_CHANNEL)
        official={"id":a,"date":"2018-05-10","source":"idle"}
        with patch.object(yt,"collect",side_effect=[[official],rows]) as collect:
            both=yt.collect_all()
            self.assertEqual(len(both),2)
            self.assertEqual(next(v for v in both if v["id"]==a)["source"],"idle")
            self.assertEqual([c.args[0] for c in collect.call_args_list],[CHANNEL,CUBE_CHANNEL])
    def test_cached_translation(self):
        videos=[{"id":"a","title":"hello","ja":""}]
        translate(videos,{"a":{"title":"hello","ja":"こんにちは"}},None,None,0)
        self.assertEqual(videos[0]["ja"],"こんにちは")
if __name__=="__main__":unittest.main()
