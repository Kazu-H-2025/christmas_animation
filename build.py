"""src/ の部品から、1作ずつ独立した HTML を stories/ に作る。  使い方: python3 build.py
フォント（Kiwi Maru, SIL Open Font License 1.1）は使う文字だけを埋め込む。作るときだけネット接続が必要。"""
import re,base64,urllib.request,urllib.parse
STORIES=[('story1','1-fusen-no-tree','付箋のツリー','#101a3c','残業つづきの28歳の女性と、向かいのビルの窓に現れた付箋のクリスマスツリーをめぐる、約2分のSVGアニメーション。字幕と音楽つき。A two-minute animated Christmas story about sticky notes in office windows.'),
('story2','2-hontou-no-oinori','ほんとうのお祈り','#3b2438','ゼミと就活とアルバイトに走る21歳の大学生が、クリスマスイブに本物のお祈りをもらう、約2分のSVGアニメーション。字幕と音楽つき。A two-minute animated Christmas story about a busy student.'),
('story3','3-mugi-no-takaramono','むぎのたからもの','#2b2430','仕事が大好きな38歳の女性と、留守番をする柴犬のクリスマスイブを描く、約2分のSVGアニメーション。字幕と音楽つき。A two-minute animated Christmas story about a woman and her dog.'),
('story4','4-juninme-no-senshu','十人目の選手','#1c2a4a','野球部のマネージャーをつとめる高校二年生の女の子が、忘れもののスコアブックに思いがけないページを見つける、約2分のSVGアニメーション。字幕と音楽つき。A two-minute animated Christmas story about a baseball team manager.')]
read=lambda p:open(p,encoding='utf-8').read()
UA={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=40).read()
def font(text):
    chars=''.join(sorted(set(re.findall(r'[^\x00-\x7f]',text))|set(map(chr,range(32,127))))); out='/* Kiwi Maru (SIL Open Font License 1.1, https://fonts.google.com/specimen/Kiwi+Maru) 使う文字だけ */\n'
    for w in (400,500):
        css=get(f'https://fonts.googleapis.com/css2?family=Kiwi+Maru:wght@{w}&text='+urllib.parse.quote(chars)).decode(); urls=re.findall(r'url\((https://[^)]+)\)',css); assert len(urls)==1,css
        f=get(urls[0]); assert f[:4]==b'wOF2'; out+=f'@font-face{{font-family:"Kiwi Maru";font-weight:{w};src:url(data:font/woff2;base64,{base64.b64encode(f).decode()}) format("woff2")}}'+'\n'
    return out
for src,name,title,bg,desc in STORIES:
    html=read('src/page.html')
    for k,v in dict(title=title,bg=bg,desc=desc,script='\n'.join(read(f'src/{f}.js') for f in ('lib',src,'player'))).items(): html=html.replace('{{'+k+'}}',v)
    html=html.replace('/*FONT*/',font(html)); open(f'stories/{name}.html','w',encoding='utf-8').write(html); print(name,len(html)//1024,'KB')
