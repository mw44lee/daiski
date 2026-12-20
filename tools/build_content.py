"""Apply 하권 1과 content updates to data/*.js (idempotent: safe to re-run).

  - 12~15과 → label "12(상)" 등, book/lessonNo 필드
  - verb  : て형 4형태 추가 + 하 1과 신규 동사 11개
  - iadj  : 한국어 해석 재생성 + ～くて 추가
  - naadj : 한국어 해석 재생성 + ～で 추가
  - noun  : 신설 (명사 です형 + で)
  - date  : 신설 (월·일·요일)
  - h1    : 하권 1과 (data/lessons/h01.js)

Usage: python -I tools/build_content.py
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from datafile import load_data, save_data  # noqa: E402
import ko  # noqa: E402
from jp import group_of, masu_stem, te, te_rule  # noqa: E402
from content_h1 import build_h1, H1_FURIGANA  # noqa: E402
from content_h2 import build_h2, FURIGANA as H2_FURIGANA  # noqa: E402
from content_h3 import build_h3, FURIGANA as H3_FURIGANA, PART1 as H3_P1, PART2 as H3_P2, GRAMMAR_HTML as H3_GRAMMAR  # noqa: E402
from te2 import te2_forms, TE2_LABELS  # noqa: E402
from ta import ta_forms, TA_LABELS  # noqa: E402
from tari import tari_forms, TARI_LABELS  # noqa: E402
from content_kana import build_kana, FURIGANA as KANA_FURIGANA  # noqa: E402
from content_sang import build_sang, FURIGANA as SANG_FURIGANA  # noqa: E402
import content_sang_special as SS  # noqa: E402
import copy  # noqa: E402

V7 = 7  # 상권 1~11과 + 문자 + 특강 보강
V8 = 8  # 하 6과: 가능형
V9 = 9  # 하 7·8과: ない형 · 의지형 · そうだ + 상 5·8과 음성
V10 = 10  # 하 9·10과: ようだ·みたいだ·らしい · 가정형 (と·ば·たら·なら)
V11 = 11  # 하 11·12과: 수수표현 · 자/타동사 · 수동형
from content_h7 import build_h7, FURIGANA as H7_FURIGANA, PART1 as H7_P1, PART2 as H7_P2, GRAMMAR_HTML as H7_GRAMMAR  # noqa: E402
from content_h8 import build_h8, FURIGANA as H8_FURIGANA, PART1 as H8_P1, PART2 as H8_P2, GRAMMAR_HTML as H8_GRAMMAR  # noqa: E402
from content_h9 import build_h9, FURIGANA as H9_FURIGANA, PART1 as H9_P1, PART2 as H9_P2, GRAMMAR_HTML as H9_GRAMMAR  # noqa: E402
from content_h10 import build_h10, FURIGANA as H10_FURIGANA, PART1 as H10_P1, PART2 as H10_P2, GRAMMAR_HTML as H10_GRAMMAR  # noqa: E402
from content_h11 import build_h11, FURIGANA as H11_FURIGANA, PART1 as H11_P1, PART2 as H11_P2, GRAMMAR_HTML as H11_GRAMMAR  # noqa: E402
from content_h12 import build_h12, FURIGANA as H12_FURIGANA, PART1 as H12_P1, PART2 as H12_P2, GRAMMAR_HTML as H12_GRAMMAR  # noqa: E402
from nai import nai_forms, ikou_sou_forms, NAI_LABELS, IKOU_LABELS, SOU_LABELS  # noqa: E402
from ba import you_rashii_forms, katei_forms, YOU_RASHII_LABELS, KATEI_LABELS, ko_myeon  # noqa: E402
from ukemi import juju_forms, ukemi_forms, JUJU_LABELS, UKEMI_LABELS  # noqa: E402
from content_h6 import build_h6, FURIGANA as H6_FURIGANA, PART1 as H6_P1, PART2 as H6_P2, GRAMMAR_HTML as H6_GRAMMAR  # noqa: E402
from kanou import kanou_forms, KANOU_LABELS  # noqa: E402
from content_h5 import build_h5, FURIGANA as H5_FURIGANA, PART1 as H5_P1, PART2 as H5_P2, GRAMMAR_HTML as H5_GRAMMAR  # noqa: E402
from content_h4 import build_h4, FURIGANA as H4_FURIGANA, PART1 as H4_P1, PART2 as H4_P2, GRAMMAR_HTML as H4_GRAMMAR  # noqa: E402

V4 = 4  # 하 3과 업데이트 번호
V5 = 5  # 하 4과 업데이트 번호
VERSION = 6  # 이번 업데이트 번호 (하 5과, data/changelog.js 와 맞춤). since: VERSION 이 붙은 것은 화면에 NEW 표시
from content_special import build_noun, build_date, VERB_TE_SENTENCES, VERB_TE_GRAMMAR_HTML, SPECIAL_FURIGANA  # noqa: E402

D = ROOT / 'data'
# 원본: tools/source/ (JSON). data/ 는 이 스크립트가 처음부터 다시 만드는 결과물이다.
#   tools/source/lessons/s12~s15.json  상 12~15과 (예전 단일 HTML에서 옮긴 단원)
#   tools/source/special/*.json        동사·い형용사·な형용사·숫자·가족·조수사·위치 명사 특강의 기본 내용
#   tools/source/furigana.json         후리가나 사전 기본 목록 (아래 *_FURIGANA 가 더해짐)
#   tools/source/changelog.js          업데이트 기록 (그대로 data/changelog.js 로 복사)
SRC = ROOT / 'tools' / 'source'


def load_src(rel):
    return json.loads((SRC / rel).read_text(encoding='utf-8'))


(D / 'lessons').mkdir(parents=True, exist_ok=True)
(D / 'special').mkdir(parents=True, exist_ok=True)

# 원본 그대로 쓰는 파일
for _m in ('counter', 'location'):
    save_data(D / 'special' / f'{_m}.js', 'LESSONS_DB', _m, load_src(f'special/{_m}.json'))
(D / 'changelog.js').write_text((SRC / 'changelog.js').read_text(encoding='utf-8'), encoding='utf-8')

# ------------------------------------------------------------------ 상권 labels
for n in (12, 13, 14, 15):
    p = D / 'lessons' / f's{n}.js'
    d = load_src(f'lessons/s{n}.json')
    d['label'] = f'{n}(상)'
    d['book'] = '상'
    d['lessonNo'] = n
    save_data(p, 'LESSONS_DB', str(n), d)

# ------------------------------------------------------------------ verb
KO_EU_OVERRIDE = {'걷다': '걸으', '듣다': '들으'}  # 으-stem for 으러/읍시다


def ko_primary(kr):
    return kr.split(' / ')[0].split(' (')[0].strip()


def ko_a(d):
    return ko.a_form(d)


def ko_verb_forms(d):
    s = ko.stem_of(d)
    a = ko_a(d)
    f = ko.final_of(s)
    if d in KO_EU_OVERRIDE:
        purpose = KO_EU_OVERRIDE[d] + '러 갑니다'      # 걸으러 갑니다
        lets = KO_EU_OVERRIDE[d][:-1] + '읍시다'       # 걸읍시다
    elif f == 0 or f == ko.F['ㄹ']:
        purpose = s + '러 갑니다'
        lets = ko.set_final(s, 'ㅂ') + '시다'
    else:
        purpose = s + '으러 갑니다'
        lets = s + '읍시다'
    return {
        'masu': ko.polite(d), 'masen': s + '지 않습니다', 'mashita': ko.set_final(a, 'ㅆ') + '습니다',
        'masendeshita': s + '지 않았습니다', 'tai': s + '고 싶습니다', 'ni_iku': purpose,
        'mashou': lets, 'masenka': s + '지 않을래요?',
    }


def ko_te_forms(d):
    s = ko.stem_of(d)
    a = ko_a(d)
    return {'te': f'{s}고 / {a}서', 'teiru': f'{s}고 있습니다', 'kudasai': f'{a} 주세요', 'tekara': f'{s}고 나서'}


NATURE = {'降る', '吹く', '晴れる', '曇る'}  # 자연현상 동사: 희망·목적·청유·권유·요청형은 부자연스러워 제외
NO_KUDASAI = {'終わる', '知る', '死ぬ', 'やせる', '太る', '開く', '閉まる', '止まる', '困る', '濡れる'} | NATURE  # 부자연스러운 요청형은 제외
TEIRU_RESULT = {'終わる': '끝나 있습니다 (결과 상태)', '入る': '들어가 있습니다 (결과 상태)', '死ぬ': '죽어 있습니다 (결과 상태)',
                '太る': '살쪘습니다 (살찐 상태)', 'やせる': '말랐습니다 (마른 상태)'}

TE_LABELS = [('te', 'て형 (~て: ~하고/~해서)', '', ''),
             ('teiru', '진행 (~ています)', 'います', 'います'),
             ('kudasai', '요청 (~てください)', 'ください', 'ください'),
             ('tekara', '순서 (~てから)', 'から', 'から')]


def add_te_forms(item):
    g = group_of(item['cat'])
    ja_te = te(item['dict'], g)
    hira_te = te(item['dictHira'], g)
    k = ko_te_forms(item.get('kr_base') or ko_primary(item['kr']))
    te_labels = {lab for _, lab, _, _ in TE_LABELS}
    item['forms'] = [f for f in item['forms'] if f['label'] not in te_labels]  # regenerate every run
    for key, label, ja_suf, hi_suf in TE_LABELS:
        if key == 'kudasai' and item['dict'] in NO_KUDASAI:
            continue
        kr = TEIRU_RESULT.get(item['dict'], k[key]) if key == 'teiru' else k[key]
        item['forms'].append({'label': label, 'ja': ja_te + ja_suf, 'hira': hira_te + hi_suf, 'kr': kr})
    rule = te_rule(item['dict'], g, item['cat'])
    if 'て형:' not in item['rule']:
        item['rule'] = f"{item['rule']} | {rule}"


NEW_VERBS = [  # dict, hira, kr(표시), 한국어 기본형(활용용), cat
    ('待つ', 'まつ', '기다리다', '기다리다', '1그룹 (5단 동사)'),
    ('終わる', 'おわる', '끝나다', '끝나다', '1그룹 (5단 동사)'),
    ('遊ぶ', 'あそぶ', '놀다', '놀다', '1그룹 (5단 동사)'),
    ('歩く', 'あるく', '걷다', '걷다', '1그룹 (5단 동사)'),
    ('弾く', 'ひく', '(악기를) 치다·연주하다', '치다', '1그룹 (5단 동사)'),
    ('洗う', 'あらう', '씻다', '씻다', '1그룹 (5단 동사)'),
    ('習う', 'ならう', '배우다', '배우다', '1그룹 (5단 동사)'),
    ('撮る', 'とる', '(사진을) 찍다', '찍다', '1그룹 (5단 동사)'),
    ('泳ぐ', 'およぐ', '헤엄치다 / 수영하다', '수영하다', '1그룹 (5단 동사)'),
    ('開ける', 'あける', '열다', '열다', '2그룹 (1단 동사)'),
    ('つける', 'つける', '(불을) 켜다', '켜다', '2그룹 (1단 동사)'),
    # 하 2과
    ('降る', 'ふる', '(비·눈이) 내리다', '내리다', '1그룹 (5단 동사)'),
    ('吹く', 'ふく', '(바람이) 불다', '불다', '1그룹 (5단 동사)'),
    ('住む', 'すむ', '살다 (~に 住む)', '살다', '1그룹 (5단 동사)'),
    ('持つ', 'もつ', '가지다, 들다', '가지다', '1그룹 (5단 동사)'),
    ('かぶる', 'かぶる', '(모자를) 쓰다', '쓰다', '1그룹 (5단 동사)'),
    ('はく', 'はく', '(하의·신발을) 입다/신다', '신다', '1그룹 (5단 동사)'),
    ('かける', 'かける', '(안경을) 쓰다', '쓰다', '2그룹 (1단 동사)'),
    ('しめる', 'しめる', '(넥타이를) 매다', '매다', '2그룹 (1단 동사)'),
    ('着る', 'きる', '(상의를) 입다', '입다', '2그룹 (1단 동사)'),
    ('予約する', 'よやくする', '예약하다', '예약하다', '3그룹 (불규칙)'),
    # 하 3과
    ('忘れる', 'わすれる', '잊다', '잊다', '2그룹 (1단 동사)'),
    ('止める', 'とめる', '세우다, 멈추다', '세우다', '2그룹 (1단 동사)'),
    ('つれる', 'つれる', '데리고 가다 (つれて 行く)', '데려가다', '2그룹 (1단 동사)'),
    ('やせる', 'やせる', '살이 빠지다, 마르다', '살이 빠지다', '2그룹 (1단 동사)'),
    ('座る', 'すわる', '앉다', '앉다', '1그룹 (5단 동사)'),
    ('探す', 'さがす', '찾다', '찾다', '1그룹 (5단 동사)'),
    ('泣く', 'なく', '울다', '울다', '1그룹 (5단 동사)'),
    ('働く', 'はたらく', '일하다', '일하다', '1그룹 (5단 동사)'),
    ('通う', 'かよう', '다니다 (~に 通う)', '다니다', '1그룹 (5단 동사)'),
    ('死ぬ', 'しぬ', '죽다 (유일한 ぬ 동사)', '죽다', '1그룹 (5단 동사)'),
    ('頑張る', 'がんばる', '열심히 하다, 힘내다', '힘내다', '1그룹 (5단 동사)'),
    ('太る', 'ふとる', '살찌다', '살찌다', '1그룹 (5단 동사)'),
    # 하 4과
    ('始める', 'はじめる', '시작하다', '시작하다', '2그룹 (1단 동사)'),
    ('出る', 'でる', '나가다, 나서다 (うちを 出る)', '나서다', '2그룹 (1단 동사)'),
    ('やめる', 'やめる', '그만두다 (会社を やめる)', '그만두다', '2그룹 (1단 동사)'),
    ('できる', 'できる', '생기다, 완성되다 / 할 수 있다', '생기다', '2그룹 (1단 동사)'),
    ('休む', 'やすむ', '쉬다', '쉬다', '1그룹 (5단 동사)'),
    ('着く', 'つく', '도착하다 (~に 着く)', '도착하다', '1그룹 (5단 동사)'),
    # 하 5과
    ('晴れる', 'はれる', '(날씨가) 개다, 맑다', '개다', '2그룹 (1단 동사)'),
    ('笑う', 'わらう', '웃다', '웃다', '1그룹 (5단 동사)'),
    ('曇る', 'くもる', '흐리다', '흐리다', '1그룹 (5단 동사)'),
    ('踊る', 'おどる', '춤추다', '춤추다', '1그룹 (5단 동사)'),
    ('やる', 'やる', '하다 (회화체)', '하다', '1그룹 (5단 동사)'),
    # 하 6과
    ('使う', 'つかう', '사용하다', '사용하다', '1그룹 (5단 동사)'),
    ('言う', 'いう', '말하다', '말하다', '1그룹 (5단 동사)'),
    ('歌う', 'うたう', '(노래를) 부르다', '부르다', '1그룹 (5단 동사)'),
    ('運転する', 'うんてんする', '운전하다', '운전하다', '3그룹 (불규칙)'),
    # 하 7과
    ('吸う', 'すう', '(담배를) 피우다', '피우다', '1그룹 (5단 동사)'),
    ('払う', 'はらう', '지불하다, (돈을) 내다', '내다', '1그룹 (5단 동사)'),
    ('触る', 'さわる', '손대다, 만지다 (~に 触る)', '손대다', '1그룹 (5단 동사)'),
    ('急ぐ', 'いそぐ', '서두르다', '서두르다', '1그룹 (5단 동사)'),
    ('走る', 'はしる', '달리다 (★ 예외 1그룹)', '달리다', '예외 1그룹 (필수 암기)'),
    ('受ける', 'うける', '받다, (시험을) 치다, (수업을) 듣다', '받다', '2그룹 (1단 동사)'),
    # 하 8과
    ('登る', 'のぼる', '(산에) 오르다 (~に 登る)', '오르다', '1그룹 (5단 동사)'),
    ('混む', 'こむ', '(길이) 막히다, 붐비다', '붐비다', '1그룹 (5단 동사)'),
    ('覚える', 'おぼえる', '외우다, 기억하다', '외우다', '2그룹 (1단 동사)'),
    ('落ちる', 'おちる', '떨어지다', '떨어지다', '2그룹 (1단 동사)'),
    ('結婚する', 'けっこんする', '결혼하다', '결혼하다', '3그룹 (불규칙)'),
    ('出発する', 'しゅっぱつする', '출발하다', '출발하다', '3그룹 (불규칙)'),
    # 하 9과
    ('引く', 'ひく', '(감기에) 걸리다, 끌다', '걸리다', '1그룹 (5단 동사)'),
    ('続ける', 'つづける', '계속하다', '계속하다', '2그룹 (1단 동사)'),
    ('卒業する', 'そつぎょうする', '졸업하다', '졸업하다', '3그룹 (불규칙)'),
    ('留学する', 'りゅうがくする', '유학하다', '유학하다', '3그룹 (불규칙)'),
    # 하 10과
    ('曲がる', 'まがる', '돌다, 꺾다', '돌다', '1그룹 (5단 동사)'),
    ('足す', 'たす', '더하다', '더하다', '1그룹 (5단 동사)'),
    ('押す', 'おす', '(버튼을) 누르다', '누르다', '1그룹 (5단 동사)'),
    ('かかる', 'かかる', '(시간·돈이) 걸리다', '걸리다', '1그룹 (5단 동사)'),
    ('借りる', 'かりる', '빌리다', '빌리다', '2그룹 (1단 동사)'),
    ('過ぎる', 'すぎる', '지나다, 지나치다', '지나다', '2그룹 (1단 동사)'),
    ('替える', 'かえる', '바꾸다, 교환하다', '바꾸다', '2그룹 (1단 동사)'),
    ('見える', 'みえる', '보이다', '보이다', '2그룹 (1단 동사)'),
    ('連絡する', 'れんらくする', '연락하다', '연락하다', '3그룹 (불규칙)'),
    # 하 11과
    ('開く', 'あく', '열리다 (자동사)', '열리다', '1그룹 (5단 동사)'),
    ('閉まる', 'しまる', '닫히다 (자동사)', '닫히다', '1그룹 (5단 동사)'),
    ('止まる', 'とまる', '서다, 멈추다 (자동사)', '멈추다', '1그룹 (5단 동사)'),
    ('返す', 'かえす', '반납하다, 돌려주다', '돌려주다', '1그룹 (5단 동사)'),
    ('困る', 'こまる', '곤란하다', '곤란하다', '1그룹 (5단 동사)'),
    ('並ぶ', 'ならぶ', '늘어서다, 진열되다', '늘어서다', '1그룹 (5단 동사)'),
    ('手伝う', 'てつだう', '돕다', '돕다', '1그룹 (5단 동사)'),
    ('貸す', 'かす', '빌려주다', '빌려주다', '1그룹 (5단 동사)'),
    ('もらう', 'もらう', '받다', '받다', '1그룹 (5단 동사)'),
    ('入れる', 'いれる', '넣다 (타동사)', '넣다', '2그룹 (1단 동사)'),
    ('見せる', 'みせる', '(남에게) 보이다', '보여주다', '2그룹 (1단 동사)'),
    ('あげる', 'あげる', '주다 (나→상대)', '주다', '2그룹 (1단 동사)'),
    ('くれる', 'くれる', '주다 (상대→나)', '주다', '2그룹 (1단 동사)'),
    ('提出する', 'ていしゅつする', '제출하다', '제출하다', '3그룹 (불규칙)'),
    # 하 12과
    ('踏む', 'ふむ', '밟다', '밟다', '1그룹 (5단 동사)'),
    ('叱る', 'しかる', '혼내다, 꾸짖다', '혼내다', '1그룹 (5단 동사)'),
    ('行う', 'おこなう', '행하다, 실시하다', '실시하다', '1그룹 (5단 동사)'),
    ('盗む', 'ぬすむ', '훔치다', '훔치다', '1그룹 (5단 동사)'),
    ('噛む', 'かむ', '물다', '물다', '1그룹 (5단 동사)'),
    ('頼む', 'たのむ', '부탁하다', '부탁하다', '1그룹 (5단 동사)'),
    ('誘う', 'さそう', '권유하다, 초대하다', '권유하다', '1그룹 (5단 동사)'),
    ('褒める', 'ほめる', '칭찬하다', '칭찬하다', '2그룹 (1단 동사)'),
    ('建てる', 'たてる', '세우다, 짓다', '세우다', '2그룹 (1단 동사)'),
    ('濡れる', 'ぬれる', '젖다', '젖다', '2그룹 (1단 동사)'),
    ('発表する', 'はっぴょうする', '발표하다', '발표하다', '3그룹 (불규칙)'),
]
H1112_NEW = {
    '開く', '閉まる', '止まる', '返す', '困る', '並ぶ', '手伝う', '貸す', 'もらう', '入れる', '見せる', 'あげる', 'くれる', '提出する',
    '踏む', '叱る', '行う', '盗む', '噛む', '頼む', '誘う', '褒める', '建てる', '濡れる', '発表する',
}
H910_NEW = {'引く', '続ける', '卒業する', '留学する', '曲がる', '足す', '押す', 'かかる', '借りる', '過ぎる', '替える', '見える', '連絡する'}
H78_NEW = {'吸う', '払う', '触る', '急ぐ', '走る', '受ける', '登る', '混む', '覚える', '落ちる', '結婚する', '出発する'}
H6_NEW = {'使う', '言う', '歌う', '運転する'}
H5_NEW = {'晴れる', '笑う', '曇る', '踊る', 'やる'}
H4_NEW = {'始める', '出る', 'やめる', 'できる', '休む', '着く'}
H3_NEW = {'忘れる', '止める', 'つれる', 'やせる', '座る', '探す', '泣く', '働く', '通う', '死ぬ', '頑張る', '太る'}
MASU_LABELS = [('masu', '현재 긍정 (~ます)', 'ます'), ('masen', '현재 부정 (~ません)', 'ません'),
               ('mashita', '과거 긍정 (~ました)', 'ました'), ('masendeshita', '과거 부정 (~ませんでした)', 'ませんでした'),
               ('tai', '희망 (~たいです)', 'たいです'), ('ni_iku', '목적 (~に行きます)', ('に行きます', 'にいきます')),
               ('mashou', '청유 (~ましょう)', 'ましょう'), ('masenka', '권유 (~ませんか)', 'ませんか')]


def make_verb(dict_, hira, kr, kbase, cat):
    g = group_of(cat)
    st, sth = masu_stem(dict_, g), masu_stem(hira, g)
    kf = ko_verb_forms(kbase)
    forms = []
    for key, label, suf in MASU_LABELS:
        if (dict_ in NATURE and key in ('tai', 'ni_iku', 'mashou', 'masenka')) or (dict_ in ('死ぬ', 'やせる', '太る') and key in ('ni_iku', 'mashou', 'masenka')):
            continue
        js, hs = (suf, suf) if isinstance(suf, str) else suf
        forms.append({'label': label, 'ja': st + js, 'hira': sth + hs, 'kr': kf[key]})
    if g == 3:
        rule = 'する ➔ します (3그룹 불규칙: 명사 + する)'
    elif g == 2:
        rule = f'어미 る 앞이 {"い" if sth[-1] in "いきしちにひみりぎじびぴ" else "え"}단({sth[-1]}): 어미 る를 떼고 ます 결합'
    else:
        rule = f'어미 「{dict_[-1]}」를 い단 「{st[-1]}」로 바꾸고 ます 결합'
    return {'cat': cat, 'dict': dict_, 'dictHira': hira, 'kr': kr, 'kr_base': kbase, 'rule': rule,
            'stem': st, 'stemHira': sth, 'forms': forms}


verb_p = D / 'special' / 'verb.js'
verb = load_src('special/verb.json')
existing = {i['dict'] for i in verb['conjugationItems']}
for v in NEW_VERBS:
    if v[0] not in existing:
        verb['conjugationItems'].append(make_verb(*v))
for item in verb['conjugationItems']:
    add_te_forms(item)
    # 하 3과: て형 활용 Ⅱ (매 실행마다 다시 만듦)
    item['forms'] = [f for f in item['forms'] if f['label'] not in TE2_LABELS]
    item['forms'] += te2_forms(item['dict'], item['dictHira'], item.get('kr_base') or ko_primary(item['kr']),
                               group_of(item['cat']), since=V4)
    if item['dict'] in H3_NEW:
        item['since'] = V4
    # 하 4과: た형 + ~たことがある / ~た方がいい / ~たばかり
    item['forms'] = [f for f in item['forms'] if f['label'] not in TA_LABELS]
    item['forms'] += ta_forms(item['dict'], item['dictHira'], item.get('kr_base') or ko_primary(item['kr']),
                              group_of(item['cat']), since=V5)
    if item['dict'] in H4_NEW:
        item['since'] = V5
    # 하 5과: たり형 + 기본형 かもしれない / 前に
    item['forms'] = [f for f in item['forms'] if f['label'] not in TARI_LABELS]
    item['forms'] += tari_forms(item['dict'], item['dictHira'], item.get('kr_base') or ko_primary(item['kr']),
                                group_of(item['cat']), since=VERSION)
    if item['dict'] in H5_NEW:
        item['since'] = VERSION
    # 하 6과: 가능형 (~える / ~られる / 来られる / できる) + ~ことが できる
    item['forms'] = [f for f in item['forms'] if f['label'] not in KANOU_LABELS]
    item['forms'] += kanou_forms(item['dict'], item['dictHira'], item.get('kr_base') or ko_primary(item['kr']),
                                 group_of(item['cat']), since=V8)
    if item['dict'] in H6_NEW:
        item['since'] = V8
    # 하 7과 ない형 · 하 8과 의지형 / そうだ
    item['forms'] = [f for f in item['forms'] if f['label'] not in NAI_LABELS | IKOU_LABELS | SOU_LABELS]
    _kb = item.get('kr_base') or ko_primary(item['kr'])
    item['forms'] += nai_forms(item['dict'], item['dictHira'], _kb, group_of(item['cat']), since=V9)
    item['forms'] += ikou_sou_forms(item['dict'], item['dictHira'], _kb, group_of(item['cat']), since=V9)
    if item['dict'] in H78_NEW:
        item['since'] = V9
    # 하 9과 ようだ·らしい · 하 10과 가정형 (ば · と · たら · なら)
    item['forms'] = [f for f in item['forms'] if f['label'] not in YOU_RASHII_LABELS | KATEI_LABELS]
    item['forms'] += you_rashii_forms(item['dict'], item['dictHira'], _kb, group_of(item['cat']), since=V10)
    item['forms'] += katei_forms(item['dict'], item['dictHira'], _kb, group_of(item['cat']), since=V10)
    if item['dict'] in H910_NEW:
        item['since'] = V10
    # 하 11과 수수표현 (~て あげる/くれる/もらう/くださる) · 하 12과 수동형 (~れる/~られる)
    item['forms'] = [f for f in item['forms'] if f['label'] not in JUJU_LABELS | UKEMI_LABELS]
    item['forms'] += juju_forms(item['dict'], item['dictHira'], _kb, group_of(item['cat']), since=V11)
    item['forms'] += ukemi_forms(item['dict'], item['dictHira'], _kb, group_of(item['cat']), since=V11)
    if item['dict'] in H1112_NEW:
        item['since'] = V11
    if '수동형:' not in item['rule']:
        item['rule'] += ' | 수동형: 1그룹 u단➔a단+れる(う➔わ) · 2그룹 る➔られる · 来られる · される'
    if '수수표현:' not in item['rule']:
        item['rule'] += ' | 수수표현: て형 + あげる/くれる/もらう/くださる'
    if '가정형:' not in item['rule']:
        item['rule'] += ' | 가정형: 1그룹 u단➔e단+ば · 2그룹 る➔れば · 来れば · すれば'
    if 'ない형:' not in item['rule']:
        item['rule'] += ' | ない형: 1그룹 u단➔a단+ない(う➔わ) · 2그룹 る➔ない · 来ない · しない | 의지형: o단+う · よう · 来よう · しよう'
    if '가능형:' not in item['rule']:
        item['rule'] += ' | 가능형: 1그룹 u단➔e단+る · 2그룹 る➔られる · 来る➔来られる · する➔できる'
    if 'たり형:' not in item['rule']:
        item['rule'] += ' | たり형: た형 + り / 기본형 + かもしれない・前に'
    if 'た형:' not in item['rule']:
        item['rule'] += ' | た형: て형과 같은 규칙 (て➔た, で➔だ)'
    # 활용형 묶음 표시 (연습실의 "활용형별 집중 연습" 필터용)
    masu_labels = {lab for _, lab, _ in MASU_LABELS}
    te_labels = {lab for _, lab, _, _ in TE_LABELS}
    for f in item['forms']:
        if f['label'] in TA_LABELS:
            f['fam'] = 'た형'
        elif f['label'] in TE2_LABELS:
            f['fam'] = 'て형Ⅱ'
        elif f['label'] in te_labels:
            f['fam'] = 'て형'
        elif f['label'] in masu_labels or f['label'].startswith(('현재', '과거', '희망', '목적', '청유', '권유')):
            f['fam'] = 'ます형'
    if 'て형Ⅱ' not in item['rule']:
        item['rule'] += ' | て형Ⅱ: ~てみる・~ておく・~てしまう・~てもいい・~てはいけない・~てばかりいる / ~たがる'
# keep groups together: 3 → 2 → 1 → 예외
order = {'3그룹 (불규칙)': 0, '2그룹 (1단 동사)': 1, '1그룹 (5단 동사)': 2, '예외 1그룹 (필수 암기)': 3}
verb['conjugationItems'].sort(key=lambda i: order.get(i['cat'], 9))

word_keys = {w['hira'] for w in verb['words']}
for dict_, hira, kr, kbase, cat in NEW_VERBS:
    if hira in word_keys:
        continue
    g = group_of(cat)
    verb['words'].append({'kr': f'{kr} (→ {masu_stem(dict_, g)}ます / {te(dict_, g)})', 'hira': hira,
                          'kanji': dict_ if dict_ != hira else '-', 'category': cat})
for kr, hira in [('て형 (~하고 / ~해서)', '～て・～で'), ('진행 (~하고 있습니다)', '～ています'),
                 ('요청 (~해 주세요)', '～てください'), ('순서 (~하고 나서)', '～てから')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': 'て형 응용'})

have_ja = {s['ja'] for s in verb['sentences']}
next_id = max(s['id'] for s in verb['sentences']) + 1
for s in VERB_TE_SENTENCES:
    if s['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s})
    next_id += 1
if 'data-te-section' not in verb['grammarHtml']:
    verb['grammarHtml'] = verb['grammarHtml'].rstrip() + '\n' + VERB_TE_GRAMMAR_HTML
# 하 3과 문법 카드(て형 활용 Ⅱ ~ ~たがる)를 동사 특강에도 추가 (표식으로 한 번만)
if 'data-te2-section' not in verb['grammarHtml']:
    verb['grammarHtml'] = verb['grammarHtml'].rstrip() + '\n<div data-te2-section class="mt-6">' + H3_GRAMMAR + '</div>'
for s3, _ in [H3_P1[4], H3_P1[8], H3_P1[13], H3_P1[15], H3_P2[3], H3_P2[7]]:
    if s3['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s3, 'since': V4})
    next_id += 1
for kr, hira in [('~해 보다', '～てみる'), ('~해 두다', '～ておく'), ('~해 버리다', '～てしまう'), ('~해도 됩니다', '～てもいいです'),
                 ('~해서는 안 됩니다', '～てはいけません'), ('~하고만 있다', '～てばかりいる'), ('(3인칭) ~하고 싶어 하다', '～たがる')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': 'て형 활용 Ⅱ (하 3과)'})
# 하 4과 문법 카드 + 예문
if 'data-ta-section' not in verb['grammarHtml']:
    verb['grammarHtml'] = verb['grammarHtml'].rstrip() + '\n<div data-ta-section class="mt-6">' + H4_GRAMMAR + '</div>'
have_ja = {x['ja'] for x in verb['sentences']}
for s4, _ in [H4_P1[0], H4_P1[5], H4_P1[8], H4_P1[13], H4_P2[7], H4_P2[13]]:
    if s4['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s4, 'since': V5})
    next_id += 1
for kr, hira in [('た형 (~했다: 보통형 과거)', '～た・～だ'), ('~한 적이 있습니다', '～たことがあります'),
                 ('~하는 편이 좋습니다', '～たほうがいいです'), ('막 ~했습니다', '～たばかりです')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': 'た형 (하 4과)'})
if 'data-tari-section' not in verb['grammarHtml']:
    verb['grammarHtml'] = verb['grammarHtml'].rstrip() + '\n<div data-tari-section class="mt-6">' + H5_GRAMMAR + '</div>'
have_ja = {x['ja'] for x in verb['sentences']}
for s5, _ in [H5_P1[3], H5_P1[6], H5_P1[11], H5_P1[12], H5_P2[6], H5_P2[9]]:
    if s5['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s5, 'since': VERSION})
    next_id += 1
for kr, hira in [('~하기도 하고 ~하기도 하다', '～たり ～たり する'), ('~할지도 모릅니다', '～かもしれません'), ('~하기 전에', '기본형 + まえに')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': 'たり형·기본형 (하 5과)'})
if 'data-kanou-section' not in verb['grammarHtml']:
    verb['grammarHtml'] = verb['grammarHtml'].rstrip() + '\n<div data-kanou-section class="mt-6">' + H6_GRAMMAR + '</div>'
have_ja = {x['ja'] for x in verb['sentences']}
for s6, _ in [H6_P1[0], H6_P1[3], H6_P1[10], H6_P1[15], H6_P1[16], H6_P2[5], H6_P2[12]]:
    if s6['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s6, 'since': V8})
    next_id += 1
for kr, hira in [('~할 수 있다 (1그룹)', 'u단 ➔ e단 + る'), ('~할 수 있다 (2그룹)', '～られる'),
                 ('올 수 있다', 'こられる'), ('할 수 있다', 'できる (する의 가능형)'), ('~할 수가 있다', '기본형 + ことが できる')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': '가능형 (하 6과)'})
for _tag, _html in (('data-nai-section', H7_GRAMMAR), ('data-ikou-section', H8_GRAMMAR)):
    if _tag not in verb['grammarHtml']:
        verb['grammarHtml'] = verb['grammarHtml'].rstrip() + f'\n<div {_tag} class="mt-6">' + _html + '</div>'
have_ja = {x['ja'] for x in verb['sentences']}
for s9, _ in [H7_P1[1], H7_P1[8], H7_P1[14], H7_P2[0], H7_P2[6], H7_P2[12], H8_P1[0], H8_P1[8], H8_P1[15], H8_P1[17], H8_P2[0], H8_P2[11]]:
    if s9['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s9, 'since': V9})
    next_id += 1
for kr, hira, cat in [('~하지 않다 (ない형)', '～ない', 'ない형 (하 7과)'), ('~하지 마세요', '～ないで ください', 'ない형 (하 7과)'),
                      ('~하지 않는 편이 좋습니다', '～ない ほうが いいです', 'ない형 (하 7과)'), ('~해야 합니다', '～なければ なりません', 'ない형 (하 7과)'),
                      ('~하지 않아도 됩니다', '～なくても いいです', 'ない형 (하 7과)'), ('~하려고 합니다', '～(よ)うと おもいます', '의지형 (하 8과)'),
                      ('~할 생각입니다', '～つもりです', '의지형 (하 8과)'), ('~할 예정입니다', '～よていです', '의지형 (하 8과)'),
                      ('~한다고 합니다 (전문)', '기본형 + そうです', 'そうだ (하 8과)'), ('~할 것 같습니다 (추측)', 'ます형 + そうです', 'そうだ (하 8과)')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': cat})
for _tag, _html in (('data-you-section', H9_GRAMMAR), ('data-ba-section', H10_GRAMMAR)):
    if _tag not in verb['grammarHtml']:
        verb['grammarHtml'] = verb['grammarHtml'].rstrip() + f'\n<div {_tag} class="mt-6">' + _html + '</div>'
have_ja = {x['ja'] for x in verb['sentences']}
for s10, _ in [H9_P1[5], H9_P1[6], H9_P1[12], H9_P1[17], H9_P2[5], H9_P2[17], H10_P1[0], H10_P1[1], H10_P1[8], H10_P1[12], H10_P2[6], H10_P2[7]]:
    if s10['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s10, 'since': V10})
    next_id += 1
for kr, hira, cat in [('~하는 것 같습니다 (주관 추측)', '기본체 + ようです', 'ようだ·らしい (하 9과)'),
                      ('~하는 것 같습니다 (회화)', '기본체 + みたいです', 'ようだ·らしい (하 9과)'),
                      ('~한다고 합니다 (전문·추측)', '기본체 + らしいです', 'ようだ·らしい (하 9과)'),
                      ('가정형 (~하면)', 'u단➔e단+ば / る➔れば', '가정형 (하 10과)'),
                      ('~하면 (당연한 결과·길 안내)', '기본형 + と', '가정형 (하 10과)'),
                      ('~한다면 (가정·조건)', 'た형 + ら', '가정형 (하 10과)'),
                      ('~하면 ~할수록', '～ば ～ほど', '가정형 (하 10과)')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': cat})
verb['updatedIn'] = V11
for _tag, _html in (('data-juju-section', H11_GRAMMAR), ('data-ukemi-section', H12_GRAMMAR)):
    if _tag not in verb['grammarHtml']:
        verb['grammarHtml'] = verb['grammarHtml'].rstrip() + f'\n<div {_tag} class="mt-6">' + _html + '</div>'
have_ja = {x['ja'] for x in verb['sentences']}
for s11, _ in [H11_P1[9], H11_P1[11], H11_P1[12], H11_P1[13], H11_P1[16], H11_P2[15],
               H12_P1[0], H12_P1[3], H12_P1[4], H12_P1[5], H12_P1[6], H12_P1[7]]:
    if s11['ja'] in have_ja:
        continue
    verb['sentences'].append({'id': next_id, 'part': 2, **s11, 'since': V11})
    next_id += 1
for kr, hira, cat in [('내가 ~해 주다', '～て あげる', '수수표현 (하 11과)'),
                      ('상대가 나에게 ~해 주다', '～て くれる', '수수표현 (하 11과)'),
                      ('~해 받다', '～て もらう', '수수표현 (하 11과)'),
                      ('윗사람이 ~해 주시다', '～て くださる', '수수표현 (하 11과)'),
                      ('상태 1 (자동사)', 'が + 자동사 + ている', '자·타동사 (하 11과)'),
                      ('상태 2 (타동사·의도)', 'が + 타동사 + てある', '자·타동사 (하 11과)'),
                      ('수동형 (1그룹)', 'u단 ➔ a단 + れる', '수동형 (하 12과)'),
                      ('수동형 (2그룹)', 'る ➔ られる', '수동형 (하 12과)'),
                      ('수동형 (3그룹)', 'こられる / される', '수동형 (하 12과)'),
                      ('~하기로 하다 / ~하게 되다', 'ことに する / なる', '수동형·문형 (하 12과)')]:
    if hira not in word_keys:
        verb['words'].append({'kr': kr, 'hira': hira, 'kanji': hira, 'category': cat})
verb['title'] = '일본어 동사 활용 (1·2·3그룹 & ます·て·た·가능·ない·의지·가정·수수·수동형) 마스터'
verb['badge'] = '동사 그룹 & 전 활용형 마스터'
verb['subtitle'] = '3그룹 • 2그룹 • 1그룹 구분 · ます형 + て형/て형Ⅱ + た형/たり형 + 가능형 + ない형 + 의지형 + そうだ/ようだ + 가정형 + 수수표현 + 수동형'
verb['sample'] = '待つ ➔ 待ちます / 待って / 待った / 待てる / 待たない / 待とう / 待てば / 待たれる'
save_data(verb_p, 'LESSONS_DB', 'verb', verb)

# ------------------------------------------------------------------ adjectives
IADJ_PRIMARY = {'古い': '낡다', '暑い': '덥다', '寒い': '춥다', '熱い': '뜨겁다', '冷たい': '차갑다', 'いい': '좋다'}
NAADJ_PRIMARY = {'素敵だ': '멋지다', '大事だ': '소중하다', '上手だ': '능숙하다', '苦手だ': '자신없다',
                 '得意だ': '자신있다', '下手だ': '서투르다', '元気だ': '건강하다', '綺麗だ': '예쁘다'}
VERBISH = {'좋아하다', '싫어하다'}  # 관형형 ~는, 변화 ~게 됩니다
TASTE_PRED = {'好きだ': '좋아합니다', '嫌いだ': '싫어합니다', '上手だ': '잘합니다', '下手だ': '못합니다',
              '得意だ': '잘합니다 (자신 있습니다)', '苦手だ': '못합니다 (자신 없습니다)'}


def regen_adj(item, primary, kind):
    d = primary
    s = ko.stem_of(d)
    if d in VERBISH:
        adn, become = s + '는', s + '게 됩니다'
    else:
        adn, become = ko.adnominal_adj(d), ko.become(d)
    for f in item['forms']:
        lab = f['label']
        if lab.startswith('명사 수식'):
            marker = '은/는(한) ' if kind == 'i' else 'ㄴ/은/한 '
            if marker in f['kr']:
                f['kr'] = f"{adn} {f['kr'].split(marker)[-1]}"
        elif lab.startswith('현재 긍정'):
            f['kr'] = ko.polite(d)
        elif lab.startswith('현재 부정 2'):
            f['kr'] = ko.neg(d) + ' (정중)'
        elif lab.startswith('현재 부정'):
            f['kr'] = ko.neg(d)
        elif lab.startswith('과거 긍정'):
            f['kr'] = ko.past(d)
        elif lab.startswith('과거 부정'):
            f['kr'] = ko.neg_past(d)
        elif lab.startswith('상태 변화'):
            f['kr'] = become
        elif lab.startswith('대상 조사'):
            noun = f['kr'].split('을/를')[0] if '을/를' in f['kr'] else None
            if noun:
                f['kr'] = f"{ko.eul(noun)} {TASTE_PRED[item['dict']]}"
    return d


iadj_p = D / 'special' / 'iadj.js'
iadj = load_src('special/iadj.json')
COLOR_ADJ = [('青い', 'あおい', '파랗다', ('ブラウス', '블라우스')), ('赤い', 'あかい', '빨갛다', ('靴', '구두'))]
have_adj = {i['dict'] for i in iadj['conjugationItems']}
for dict_, hira, kr, (noun, noun_kr) in COLOR_ADJ:
    if dict_ in have_adj:
        continue
    st, sth = dict_[:-1], hira[:-1]
    noun_hira = {'靴': 'くつ'}.get(noun, noun)
    forms = [('명사 수식 (~い + 명사)', f'{dict_} {noun}', f'{hira} {noun_hira}', f'{ko.adnominal_adj(kr)} {noun_kr}')]
    forms += [(lab, st + suf, sth + suf, '') for lab, suf in [
        ('현재 긍정 (~いです)', 'いです'), ('현재 부정 1 (~くないです)', 'くないです'), ('현재 부정 2 (~くありません)', 'くありません'),
        ('과거 긍정 (~かったです)', 'かったです'), ('과거 부정 (~くなかったです)', 'くなかったです'), ('상태 변화 (~くなります)', 'くなります')]]
    iadj['conjugationItems'].append({'cat': '④ 색깔 어휘 (하 2과)', 'dict': dict_, 'dictHira': hira, 'kr': kr,
        'rule': '어미 い를 활용: 명사 수식은 그대로 ~い + 명사', 'forms': [{'label': a, 'ja': b, 'hira': c, 'kr': d} for a, b, c, d in forms]})
    iadj['words'].append({'kr': kr, 'hira': hira, 'kanji': dict_, 'category': '④ 색깔 어휘 (하 2과)'})
NEW_IADJ_H3 = [('うらやましい', 'うらやましい', '부럽다', ('生活', 'せいかつ', '생활')),
               ('こわい', 'こわい', '무섭다', ('映画', 'えいが', '영화')),
               ('ほしい', 'ほしい', '갖고 싶다', ('物', 'もの', '것'))]
have_adj = {i['dict'] for i in iadj['conjugationItems']}
for dict_, hira, kr, (noun, noun_h, noun_kr) in NEW_IADJ_H3:
    if dict_ in have_adj:
        continue
    st, sth = dict_[:-1], hira[:-1]
    forms = [('명사 수식 (~い + 명사)', f'{dict_} {noun}', f'{hira} {noun_h}', f'{ko.adnominal_adj(kr)} {noun_kr}')]
    forms += [(lab, st + suf, sth + suf, '') for lab, suf in [
        ('현재 긍정 (~いです)', 'いです'), ('현재 부정 1 (~くないです)', 'くないです'), ('현재 부정 2 (~くありません)', 'くありません'),
        ('과거 긍정 (~かったです)', 'かったです'), ('과거 부정 (~くなかったです)', 'くなかったです'), ('상태 변화 (~くなります)', 'くなります')]]
    iadj['conjugationItems'].append({'cat': '③ 감정·성상 어휘', 'dict': dict_, 'dictHira': hira, 'kr': kr, 'since': V4,
        'rule': '어미 い를 활용 / 3인칭 감정은 어간 + がる', 'forms': [{'label': a, 'ja': b, 'hira': c, 'kr': d} for a, b, c, d in forms]})
    iadj['words'].append({'kr': kr, 'hira': hira, 'kanji': '-', 'category': '③ 감정·성상 어휘 (하 3과)'})
IADJ_PRIMARY['ほしい'] = '갖고 싶다'
have_adj = {i['dict'] for i in iadj['conjugationItems']}
for dict_, hira, kr, (noun, noun_h, noun_kr) in SS.IADJ_NEW:
    if dict_ in have_adj:
        continue
    st, sth = dict_[:-1], hira[:-1]
    forms = [('명사 수식 (~い + 명사)', f'{dict_} {noun}', f'{hira} {noun_h}', f'{ko.adnominal_adj(kr)} {noun_kr}')]
    forms += [(lab, st + suf, sth + suf, '') for lab, suf in [
        ('현재 긍정 (~いです)', 'いです'), ('현재 부정 1 (~くないです)', 'くないです'), ('현재 부정 2 (~くありません)', 'くありません'),
        ('과거 긍정 (~かったです)', 'かったです'), ('과거 부정 (~くなかったです)', 'くなかったです'), ('상태 변화 (~くなります)', 'くなります')]]
    iadj['conjugationItems'].append({'cat': '④ 색깔·맛 어휘 (상 8과)', 'dict': dict_, 'dictHira': hira, 'kr': kr, 'since': V7,
        'rule': '어미 い를 활용: 명사 수식은 그대로 ~い + 명사', 'forms': [{'label': a, 'ja': b, 'hira': c, 'kr': d} for a, b, c, d in forms]})
    iadj['words'].append({'kr': kr, 'hira': hira, 'kanji': dict_, 'category': '④ 색깔·맛 어휘 (상 8과)'})
NEW_IADJ_H910 = [('偉い', 'えらい', '훌륭하다', ('人', 'ひと', '사람')),
                 ('若い', 'わかい', '젊다', ('人', 'ひと', '사람'))]
have_adj = {i['dict'] for i in iadj['conjugationItems']}
for dict_, hira, kr, (noun, noun_h, noun_kr) in NEW_IADJ_H910:
    if dict_ in have_adj:
        continue
    st, sth = dict_[:-1], hira[:-1]
    forms = [('명사 수식 (~い + 명사)', f'{dict_} {noun}', f'{hira} {noun_h}', f'{ko.adnominal_adj(kr)} {noun_kr}')]
    forms += [(lab, st + suf, sth + suf, '') for lab, suf in [
        ('현재 긍정 (~いです)', 'いです'), ('현재 부정 1 (~くないです)', 'くないです'), ('현재 부정 2 (~くありません)', 'くありません'),
        ('과거 긍정 (~かったです)', 'かったです'), ('과거 부정 (~くなかったです)', 'くなかったです'), ('상태 변화 (~くなります)', 'くなります')]]
    iadj['conjugationItems'].append({'cat': '③ 감정·성상 어휘', 'dict': dict_, 'dictHira': hira, 'kr': kr, 'since': V10,
        'rule': '어미 い를 활용: 명사 수식은 그대로 ~い + 명사', 'forms': [{'label': a, 'ja': b, 'hira': c, 'kr': d} for a, b, c, d in forms]})
    iadj['words'].append({'kr': kr, 'hira': hira, 'kanji': dict_, 'category': '③ 감정·성상 어휘 (하 9·10과)'})
if 'data-compare-section' not in iadj['grammarHtml']:
    iadj['grammarHtml'] = iadj['grammarHtml'].rstrip() + SS.COMPARE_HTML
EMOTION = {'ほしい', 'こわい', '難しい', 'うらやましい', 'うれしい', 'かなしい', '痛い'}
for item in iadj['conjugationItems']:
    d = regen_adj(item, IADJ_PRIMARY.get(item['dict'], ko_primary(item['kr'])), 'i')
    st, sth = ('よ', 'よ') if item['dict'] == 'いい' else (item['dict'][:-1], item['dictHira'][:-1])
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('~くても', '3인칭 감정'))]
    item['forms'].append({'label': '~くても (~해도 / ~하더라도)', 'ja': st + 'くても', 'hira': sth + 'くても',
                          'kr': f'{ko.a_form(d)}도', 'since': V4})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith('보통형 과거')]
    item['forms'].append({'label': '보통형 과거 (~かった: 일기체)', 'ja': st + 'かった', 'hira': sth + 'かった',
                          'kr': ko.past_plain(d), 'since': V5})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('たり형', '~かもしれません'))]
    item['forms'].append({'label': 'たり형 (~かったり: ~하기도 하고)', 'ja': st + 'かったり', 'hira': sth + 'かったり',
                          'kr': ko.stem_of(d) + '기도 하고', 'since': VERSION})
    item['forms'].append({'label': '~かもしれません (~할지도 모릅니다)', 'ja': item['dict'] + 'かも しれません',
                          'hira': item['dictHira'] + 'かも しれません', 'kr': ko.fut_adn(d) + '지도 모릅니다', 'since': VERSION})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('전문 ~そうです', '추측·양태 ~そうです'))]
    _sst = {'いい': 'よさ', 'ない': 'なさ'}.get(item['dict'])
    item['forms'].append({'label': '전문 ~そうです (~라고 합니다)', 'ja': item['dict'] + 'そうです', 'hira': item['dictHira'] + 'そうです',
                          'kr': d + '고 합니다', 'since': V9})
    item['forms'].append({'label': '추측·양태 ~そうです (~할 것 같습니다)', 'ja': (_sst or st) + 'そうです', 'hira': (_sst or sth) + 'そうです',
                          'kr': ko.fut_adn(d) + ' 것 같습니다', 'since': V9})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('추측 ~ようです', '추측·전문 ~らしいです', '가정 ~ければ', '가정 ~かったら'))]
    item['forms'].append({'label': '추측 ~ようです (~한 것 같습니다)', 'ja': item['dict'] + 'ようです', 'hira': item['dictHira'] + 'ようです',
                          'kr': ko.adnominal_adj(d) + ' 것 같습니다', 'since': V10})
    item['forms'].append({'label': '추측·전문 ~らしいです (~하다고 합니다)', 'ja': item['dict'] + 'らしいです', 'hira': item['dictHira'] + 'らしいです',
                          'kr': d + '고 합니다', 'since': V10})
    item['forms'].append({'label': '가정 ~ければ (~하면)', 'ja': st + 'ければ', 'hira': sth + 'ければ',
                          'kr': ko_myeon(d), 'since': V10})
    item['forms'].append({'label': '가정 ~かったら (~한다면)', 'ja': st + 'かったら', 'hira': sth + 'かったら',
                          'kr': ko_myeon(d) + ' (가정·조건)', 'since': V10})
    if item['dict'] in EMOTION:
        gst, gsth = item['dict'][:-1], item['dictHira'][:-1]
        item['forms'].append({'label': '3인칭 감정 (~がって います)', 'ja': gst + 'がって います', 'hira': gsth + 'がって います',
                              'kr': f'{ko.a_form(d)}합니다', 'since': V4})
    lab = 'て형 연결 (~くて: 나열·이유)'
    if not any(f['label'] == lab for f in item['forms']):
        if item['dict'] == 'いい':
            ja, hi = 'よくて', 'よくて'
        else:
            ja, hi = item['dict'][:-1] + 'くて', item['dictHira'][:-1] + 'くて'
        item['forms'].append({'label': lab, 'ja': ja, 'hira': hi, 'kr': f'{ko.go(d)} / {ko.seo(d)}'})
    if 'くて' not in item['rule']:
        item['rule'] += ' | て형: 어미 い ➔ くて' + (' (⚠️ いい ➔ よくて)' if item['dict'] == 'いい' else '')
iadj['subtitle'] = '반의어 • 계절·날씨 • 감정·색깔 어휘 및 명사수식・부정・과거・변화・て형(~くて)・そうだ・ようだ/らしい・가정형(~ければ/~かったら)'
iadj['updatedIn'] = V10
save_data(iadj_p, 'LESSONS_DB', 'iadj', iadj)

naadj_p = D / 'special' / 'naadj.js'
naadj = load_src('special/naadj.json')
have_na = {i['dict'] for i in naadj['conjugationItems']}
for dict_, hira, kr, (noun, noun_h, noun_kr) in SS.NAADJ_NEW:
    if dict_ in have_na:
        continue
    st, sth = dict_[:-1], hira[:-1]
    adn = ko.stem_of(kr)[:-1] + ko.set_final(ko.stem_of(kr)[-1], 'ㄴ')[-1] if kr.endswith('하다') else ko.adnominal_adj(kr)
    forms = [('명사 수식 (~な + 명사)', f'{st}な {noun}', f'{sth}な {noun_h}', f'{adn} {noun_kr}')]
    forms += [(lab, st + suf, sth + suf, '') for lab, suf in [
        ('현재 긍정 (~です)', 'です'), ('현재 부정 (~ではありません)', 'ではありません'), ('과거 긍정 (~でした)', 'でした'),
        ('과거 부정 (~ではありませんでした)', 'ではありませんでした'), ('상태 변화 (~になります)', 'になります')]]
    naadj['conjugationItems'].append({'cat': '③ 상 9과 추가 어휘', 'dict': dict_, 'dictHira': hira, 'kr': kr, 'since': V7,
        'rule': '기본형 「~だ」를 떼고 명사 앞에서는 「~な + 명사」', 'forms': [{'label': a, 'ja': b, 'hira': c, 'kr': d} for a, b, c, d in forms]})
    naadj['words'].append({'kr': kr, 'hira': hira, 'kanji': dict_, 'category': '③ 상 9과 추가 어휘'})
if 'data-compare-section' not in naadj['grammarHtml']:
    naadj['grammarHtml'] = naadj['grammarHtml'].rstrip() + SS.COMPARE_HTML
for item in naadj['conjugationItems']:
    d = regen_adj(item, NAADJ_PRIMARY.get(item['dict'], ko_primary(item['kr'])), 'na')
    lab = 'て형 연결 (~で: 나열·이유)'
    item['forms'] = [f for f in item['forms'] if f['label'] != lab]
    ja, hi = item['dict'][:-1] + 'で', item['dictHira'][:-1] + 'で'
    item['forms'].insert(6, {'label': lab, 'ja': ja, 'hira': hi, 'kr': f'{ko.go(d)} / {ko.seo(d)}'})
    if '~で' not in item['rule'] and 'て형' not in item['rule']:
        item['rule'] += ' | て형: 어미 だ ➔ で'
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith('~でも')]
    item['forms'].append({'label': '~でも (~해도)', 'ja': item['dict'][:-1] + 'でも', 'hira': item['dictHira'][:-1] + 'でも',
                          'kr': f'{ko.a_form(d)}도', 'since': V4})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith('보통형 과거')]
    item['forms'].append({'label': '보통형 과거 (~だった: 일기체)', 'ja': item['dict'][:-1] + 'だった',
                          'hira': item['dictHira'][:-1] + 'だった', 'kr': ko.past_plain(d), 'since': V5})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('たり형', '~かもしれません'))]
    item['forms'].append({'label': 'たり형 (~だったり: ~하기도 하고)', 'ja': item['dict'][:-1] + 'だったり',
                          'hira': item['dictHira'][:-1] + 'だったり', 'kr': ko.stem_of(d) + '기도 하고', 'since': VERSION})
    item['forms'].append({'label': '~かもしれません (~할지도 모릅니다)', 'ja': item['dict'][:-1] + 'かも しれません',
                          'hira': item['dictHira'][:-1] + 'かも しれません', 'kr': ko.fut_adn(d) + '지도 모릅니다', 'since': VERSION})
naadj['subtitle'] = '상태·성품 • 취향·능력(好き/上手/得意) 어휘 및 ~な 명사수식 • ~ではありません • ~になります • て형(~で) • ~でも'
for item in naadj['conjugationItems']:
    d = NAADJ_PRIMARY.get(item['dict'], ko_primary(item['kr']))
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('전문 ~だそうです', '추측·양태 ~そうです'))]
    item['forms'].append({'label': '전문 ~だそうです (~라고 합니다)', 'ja': item['dict'] + 'そうです', 'hira': item['dictHira'] + 'そうです',
                          'kr': d + '고 합니다', 'since': V9})
    item['forms'].append({'label': '추측·양태 ~そうです (~할 것 같습니다)', 'ja': item['dict'][:-1] + 'そうです',
                          'hira': item['dictHira'][:-1] + 'そうです', 'kr': ko.fut_adn(d) + ' 것 같습니다', 'since': V9})
    item['forms'] = [f for f in item['forms'] if not f['label'].startswith(('추측 ~なようです', '추측·전문 ~らしいです', '가정 ~ならば', '가정 ~だったら'))]
    _adn = ko.stem_of(d) + '는' if d in VERBISH else ko.adnominal_adj(d)
    item['forms'].append({'label': '추측 ~なようです (~한 것 같습니다)', 'ja': item['dict'][:-1] + 'なようです',
                          'hira': item['dictHira'][:-1] + 'なようです', 'kr': _adn + ' 것 같습니다', 'since': V10})
    item['forms'].append({'label': '추측·전문 ~らしいです (~하다고 합니다)', 'ja': item['dict'][:-1] + 'らしいです',
                          'hira': item['dictHira'][:-1] + 'らしいです', 'kr': d + '고 합니다', 'since': V10})
    item['forms'].append({'label': '가정 ~ならば (~하면)', 'ja': item['dict'][:-1] + 'ならば',
                          'hira': item['dictHira'][:-1] + 'ならば', 'kr': ko_myeon(d), 'since': V10})
    item['forms'].append({'label': '가정 ~だったら (~한다면)', 'ja': item['dict'][:-1] + 'だったら',
                          'hira': item['dictHira'][:-1] + 'だったら', 'kr': ko_myeon(d) + ' (가정·조건)', 'since': V10})
naadj['updatedIn'] = V10
save_data(naadj_p, 'LESSONS_DB', 'naadj', naadj)

# ------------------------------------------------------------------ 상권 단원 안의 형용사 해석도 같은 방식으로 재생성 (13과)
for n in (12, 13, 14, 15):
    p = D / 'lessons' / f's{n}.js'
    d = load_data(p)
    for item in d['conjugationItems']:
        labels = [f['label'] for f in item['forms']]
        if not any(lab.startswith('명사 수식') for lab in labels):
            continue
        if item['dict'].endswith('だ'):
            regen_adj(item, NAADJ_PRIMARY.get(item['dict'], ko_primary(item['kr'])), 'na')
        else:
            regen_adj(item, IADJ_PRIMARY.get(item['dict'], ko_primary(item['kr'])), 'i')
    for s in d['sentences']:  # 원본 오타 수정
        s['hira'] = s['hira'].replace('はなしまさんでした', 'はなしませんでした')
    save_data(p, 'LESSONS_DB', str(n), d)

# ------------------------------------------------------------------ new modules & 하 1과
_noun = build_noun()
for item in _noun['conjugationItems']:
    _k = ko_primary(item['kr'])
    _b = '이' if ko.has_batchim(_k) else ''
    item['forms'].append({'label': '전문 ~だそうです (~라고 합니다)', 'ja': item['dict'] + 'だそうです', 'hira': item['dictHira'] + 'だそうです',
                          'kr': f'{_k}{_b}라고 합니다', 'since': V9})
    item['forms'].append({'label': '비유·추측 ~のようです (~와 같습니다)', 'ja': item['dict'] + 'のようです', 'hira': item['dictHira'] + 'のようです',
                          'kr': f'{_k} 같습니다', 'since': V10})
    item['forms'].append({'label': '~らしいです (~답습니다 / ~라고 합니다)', 'ja': item['dict'] + 'らしいです', 'hira': item['dictHira'] + 'らしいです',
                          'kr': f'{_k}답습니다 / {_k}{_b}라고 합니다', 'since': V10})
    item['forms'].append({'label': '가정 ~なら (~라면)', 'ja': item['dict'] + 'なら', 'hira': item['dictHira'] + 'なら',
                          'kr': f'{_k}{_b}라면', 'since': V10})
    item['forms'].append({'label': '가정 ~だったら (~라면)', 'ja': item['dict'] + 'だったら', 'hira': item['dictHira'] + 'だったら',
                          'kr': f'{_k}{_b}라면 (조건)', 'since': V10})
_noun['updatedIn'] = V10
save_data(D / 'special' / 'noun.js', 'LESSONS_DB', 'noun', _noun)
_date = build_date()
_date['conjugationItems'] += copy.deepcopy(SS.DATE_EXTRA)
_date['words'] += [{'kr': f['kr'], 'hira': f['hira'], 'kanji': f['ja'], 'category': it['cat'][2:]}
                   for it in SS.DATE_EXTRA for f in it['forms']]
_date['updatedIn'] = V7
save_data(D / 'special' / 'date.js', 'LESSONS_DB', 'date', _date)
save_data(D / 'special' / 'kosoado.js', 'LESSONS_DB', 'kosoado', SS.build_kosoado())
# 숫자 특강: 가격·시각 표현
_num = load_src('special/number.json')
_num['conjugationItems'] = [i for i in _num['conjugationItems'] if i['cat'] not in {x['cat'] for x in SS.NUMBER_EXTRA}]
_num['conjugationItems'] += copy.deepcopy(SS.NUMBER_EXTRA)
_wk = {w['kanji'] for w in _num['words']}
_num['words'] += [{'kr': f['kr'], 'hira': f['hira'], 'kanji': f['ja'], 'category': it['cat'][2:]}
                  for it in SS.NUMBER_EXTRA for f in it['forms'] if f['ja'] not in _wk]
_num['updatedIn'] = V7
save_data(D / 'special' / 'number.js', 'LESSONS_DB', 'number', _num)
# 가족 특강: 11과 어휘
_fam = load_src('special/family.json')
_fk = {w['hira'] for w in _fam['words']}
_fam['words'] += [{'kr': kr, 'hira': h, 'kanji': k, 'category': '가족 관련 (상 11과)'} for kr, h, k in SS.FAMILY_WORDS if h not in _fk]
_fam['updatedIn'] = V7
save_data(D / 'special' / 'family.js', 'LESSONS_DB', 'family', _fam)
save_data(D / 'lessons' / 'h01.js', 'LESSONS_DB', 'h1', build_h1())
save_data(D / 'lessons' / 'h02.js', 'LESSONS_DB', 'h2', build_h2())
save_data(D / 'lessons' / 'h03.js', 'LESSONS_DB', 'h3', build_h3())
save_data(D / 'lessons' / 'h04.js', 'LESSONS_DB', 'h4', build_h4())
save_data(D / 'lessons' / 'h05.js', 'LESSONS_DB', 'h5', build_h5())
save_data(D / 'lessons' / 'h06.js', 'LESSONS_DB', 'h6', build_h6())
save_data(D / 'lessons' / 'h07.js', 'LESSONS_DB', 'h7', build_h7())
save_data(D / 'lessons' / 'h08.js', 'LESSONS_DB', 'h8', build_h8())
save_data(D / 'lessons' / 'h09.js', 'LESSONS_DB', 'h9', build_h9())
save_data(D / 'lessons' / 'h10.js', 'LESSONS_DB', 'h10', build_h10())
save_data(D / 'lessons' / 'h11.js', 'LESSONS_DB', 'h11', build_h11())
save_data(D / 'lessons' / 'h12.js', 'LESSONS_DB', 'h12', build_h12())

# ------------------------------------------------------------------ 다이스키 (상) 1~11과
SPEC = {m: load_data(D / 'special' / f'{m}.js') for m in ('noun', 'kosoado', 'number', 'date', 'iadj', 'naadj', 'location', 'family', 'counter')}


def pick(mod, dicts=None, cats=None, prefixes=None):
    out = []
    for it in SPEC[mod]['conjugationItems']:
        if dicts is not None and it['dict'] not in dicts:
            continue
        if cats is not None and not any(it['cat'].startswith(c) for c in cats):
            continue
        it = copy.deepcopy(it)
        it.pop('since', None)
        for f in it['forms']:
            f.pop('since', None)
        if prefixes:
            it['forms'] = [f for f in it['forms'] if f['label'].startswith(prefixes)]
        out.append(it)
    return out


BASIC_ADJ = ('명사 수식', '현재 긍정', '현재 부정', '과거 긍정', '과거 부정', 'て형')
EXIST = {'cat': '존재문 あります / います', 'dict': 'ある / いる', 'dictHira': 'ある いる', 'kr': '있다 (사물 / 사람·동물)',
         'rule': '사물·식물 ➔ あります / 사람·동물 ➔ います',
         'forms': [{'label': l, 'ja': j, 'hira': j, 'kr': k} for l, j, k in [
             ('사물 · 있습니다', 'あります', '있습니다 (사물)'), ('사물 · 없습니다', 'ありません', '없습니다 (사물)'),
             ('사물 · 있었습니다', 'ありました', '있었습니다 (사물)'), ('사람 · 있습니다', 'います', '있습니다 (사람·동물)'),
             ('사람 · 없습니다', 'いません', '없습니다 (사람·동물)'), ('사람 · 있었습니다', 'いました', '있었습니다 (사람·동물)')]]}
SANG_ITEMS = {
    3: pick('noun', prefixes=('현재 긍정', '현재 부정', '과거 긍정', '과거 부정', 'て형')),
    4: pick('kosoado'),
    5: pick('number', cats=['①', '③', '④']) + pick('number', cats=['⑥']),
    6: pick('date'),
    7: pick('number', cats=['②', '⑤']) + pick('counter', cats=['물건 개수']),
    8: pick('iadj', dicts={'高い', '安い', '大きい', '小さい', '広い', '長い', '新しい', '古い', '難しい', '易しい', 'おいしい', 'まずい',
                           'おもしろい', '楽しい', 'いい', '暑い', '寒い', '涼しい', '温かい', 'かわいい', '優しい', '赤い', '白い', '黒い',
                           '甘い', '辛い'}, prefixes=BASIC_ADJ),
    9: pick('naadj', dicts={'静かだ', '賑やかだ', '真面目だ', '親切だ', '便利だ', '不便だ', '簡単だ', '有名だ', '綺麗だ', '元気だ', '立派だ',
                            '好きだ', '嫌いだ', '上手だ', '下手だ', '得意だ', '苦手だ', '新鮮だ', '楽だ'}, prefixes=BASIC_ADJ + ('대상 조사',)),
    10: [copy.deepcopy(EXIST)] + pick('location'),
    11: pick('family') + pick('counter', cats=['사람', '물건 개수', '차·기계']),
}
save_data(D / 'lessons' / 's01.js', 'LESSONS_DB', '1', build_kana(False))
save_data(D / 'lessons' / 's02.js', 'LESSONS_DB', '2', build_kana(True))
for n in range(3, 12):
    _sd = build_sang(n, SANG_ITEMS[n])
    if n in (5, 8):
        _sd['updatedIn'] = V9  # 카나우 음성 연결
    save_data(D / 'lessons' / f's{n:02d}.js', 'LESSONS_DB', str(n), _sd)

# 12~15과 포털 카드 (예전 HTML에 있던 내용을 데이터로)
CARDS_12_15 = {
    12: ('오늘은 여동생의 생일이기 때문에 가족과 파티를 합니다...', ['동사 1·2·3그룹 ます형 변환 공식', 'ます형 4대 시제 & 긍정/부정 표현', '단골 함정 조사 (へ, で, を, に, と)']),
    13: ('이 가게는 지난달에 잡지에 실렸습니다. 그래서 전보다 유명해졌습니다...', ['〜くなる(い형용사) / 〜になる(명사·な형용사)', '동작성 명사 + に 行く/来る', '의문사 함정 (何か/誰か vs 何が/誰が)']),
    14: ('주말에 나는 야마다 씨와 바다에 놀러 갈 생각입니다. 온천에도 가고 싶습니다...', ['〜たい · 〜ませんか · 〜ましょう', '〜ながら (동시동작)', '선택·결정: 명사 + に する']),
    15: ('형과 저는 건물 안을 걸으면서 디지털 카메라를 찾아보았습니다...', ['ます형 6문형 (~方/ながら/すぎる/やすい/にくい/なさい)', '수단 〜で & 이유 〜くて', '〜も 〜し · 〜から/だから']),
}
for n, (summary, points) in CARDS_12_15.items():
    p = D / 'lessons' / f's{n}.js'
    d = load_data(p)
    d['card'] = {'summary': summary, 'points': points}
    save_data(p, 'LESSONS_DB', str(n), d)

# ------------------------------------------------------------------ furigana map
fp = D / 'furigana.js'
furi = load_src('furigana.json')
keys = {k for k, _ in furi}
FURIGANA_FIXES = [  # 기존 맵이 잘못 읽던 경우를 더 긴 키로 바로잡음 (긴 키가 먼저 적용됨)
    ('中国', 'ちゅうごく'), ('電話します', 'でんわします'), ('主人公', 'しゅじんこう'), ('何ですか', 'なんですか'),
    ('何歳', 'なんさい'), ('後は', 'あとは'), ('後に', 'あとに'), ('一日です', 'ついたちです'), ('一日、', 'ついたち、'),
    ('日本', 'にほん'), ('今度', 'こんど'), ('場所', 'ばしょ'),
]
for k, r in FURIGANA_FIXES + KANA_FURIGANA + SANG_FURIGANA + H1_FURIGANA + H2_FURIGANA + H3_FURIGANA + H4_FURIGANA + H5_FURIGANA + H6_FURIGANA + H7_FURIGANA + H8_FURIGANA + H9_FURIGANA + H10_FURIGANA + H11_FURIGANA + H12_FURIGANA + SPECIAL_FURIGANA:
    if k not in keys:
        furi.append([k, r])
        keys.add(k)
FURIGANA_REMOVE = {('家へ', 'うちへ')}  # 다른 단원은 いえへ로 읽음 → h1은 더 긴 키 사용
furi = [kr for kr in furi if tuple(kr) not in FURIGANA_REMOVE]
furi.sort(key=lambda kr: -len(kr[0]))
save_data(fp, 'FURIGANA_MAP', None, furi)

# ------------------------------------------------------------------ 단원 → 연결 특강 (practiceLinks)
# 단원의 활용·문법 탭에 "특강에서 더 연습하기" 버튼으로 나온다. fam 이 있으면 그 활용형 묶음이 미리 선택된 채로 열린다.
# 새 단원을 추가하면 여기에 한 줄 추가. validate.py 가 특강 키와 fam 이름이 맞는지 검사한다.
V, I, N, NO = 'verb', 'iadj', 'naadj', 'noun'
PRACTICE_LINKS = {
    '3': [(NO, None)], '4': [('kosoado', None)], '5': [('number', None)], '6': [('date', None)],
    '7': [('number', None), ('counter', None)], '8': [(I, None)], '9': [(N, None)], '10': [('location', None)],
    '11': [('family', None), ('counter', None)],
    '12': [(V, 'ます형')], '13': [(I, None), (N, None)], '14': [(V, 'ます형')], '15': [(V, 'ます형'), (I, None), (N, None)],
    'h1': [(V, 'て형'), (I, None), (N, None), (NO, None)], 'h2': [(V, 'て형')], 'h3': [(V, 'て형Ⅱ'), (I, None)],
    'h4': [(V, 'た형'), (I, None), (N, None), (NO, None)], 'h5': [(V, 'た형'), (V, '기본형')], 'h6': [(V, '가능형')],
    'h7': [(V, 'ない형')], 'h8': [(V, '의지형'), (V, 'そうだ'), (I, None), (N, None), (NO, None)],
    'h9': [(V, 'ようだ·らしい'), (I, None), (N, None), (NO, None)],
    'h10': [(V, '가정형'), (I, None), (N, None), (NO, None)],
    'h11': [(V, '수수표현')],
    'h12': [(V, '수동형')],
}
for _p in sorted((D / 'lessons').glob('*.js')):
    _d = load_data(_p)
    _links = [{'key': k, **({'fam': f} if f else {})} for k, f in PRACTICE_LINKS.get(str(_d['id']), [])]
    if _links:
        _d['practiceLinks'] = _links
    else:
        _d.pop('practiceLinks', None)
    save_data(_p, 'LESSONS_DB', str(_d['id']), _d)

# ------------------------------------------------------------------ 동사 특강: 배운 단원 표시 (fromLesson)
# 동사 특강의 "배운 범위" 선택에 쓴다. 동사·활용형마다 처음 배우는 단원 키를 자동으로 붙인다.
#   동사: 단원 단어장·활용 항목에 처음 나오는 단원과, 특강에 추가된 버전(since)의 단원 중 빠른 쪽. 동사 학습이 시작되는 상 12과보다 앞이면 12과.
#   활용형: 단원 활용 연습에 같은 이름의 활용형이 처음 나오는 단원 (최소 상 12과).
LESSON_ORDER = [str(n) for n in range(1, 16)] + [f'h{n}' for n in range(1, 13)]
SINCE_LESSON = {4: 'h3', 5: 'h4', 6: 'h5', 8: 'h6'}  # 9 는 하 7·8과를 함께 올려 단원 구분 불가 → 단어장 기준
VERB_START = '12'
_ls = {str(load_data(p)['id']): load_data(p) for p in (D / 'lessons').glob('*.js')}
_rank = {k: i for i, k in enumerate(LESSON_ORDER)}


def _first(test):
    return next((k for k in LESSON_ORDER if k in _ls and test(_ls[k])), None)


def _verb_from(it):
    cands = [_first(lambda d: any(i.get('dict') == it['dict'] for i in d.get('conjugationItems', []))
                    or any(w.get('kanji') == it['dict'] or w.get('hira') == it['dictHira'] for w in d.get('words', [])))]
    cands.append(SINCE_LESSON.get(it.get('since')))
    cands = [c for c in cands if c]
    k = min(cands, key=_rank.get) if cands else VERB_START
    return max(k, VERB_START, key=_rank.get)


def _label_key(label):
    return label.split(' (')[0]


_verb = load_data(verb_p)
_label_from = {}
for _it in _verb['conjugationItems']:
    _it['fromLesson'] = _verb_from(_it)
    for _f in _it['forms']:
        lk = _label_key(_f['label'])
        if lk not in _label_from:
            k = _first(lambda d: any(_label_key(g['label']) == lk for i in d.get('conjugationItems', []) for g in i['forms']))
            _label_from[lk] = max(k or VERB_START, VERB_START, key=_rank.get)
        _f['fromLesson'] = _label_from[lk]
save_data(verb_p, 'LESSONS_DB', 'verb', _verb)

# ------------------------------------------------------------------ 단원·특강 목록(tools/registry.py) → 음성 목록 · index.html 스크립트 줄 · 특강 카드
import json  # noqa: E402
import re  # noqa: E402
import registry  # noqa: E402

_manifest = ['// 음성 파일 경로 (단원 key → 오디오 파일). 단문 sentences[].audio = [시작초, 끝초] 구간을 이 파일에서 재생한다.',
             '// tools/registry.py 에서 tools/build_content.py 가 만든다 — 직접 고치지 말 것.',
             'window.AUDIO_SOURCES = {']
_entries = [(k, a) for k, _, a in registry.LESSONS if a]
_manifest += [f'  {json.dumps(k)}: {json.dumps(a)}' + (',' if i < len(_entries) - 1 else '') for i, (k, a) in enumerate(_entries)]
_manifest += ['};', '']
(D / 'manifest.js').write_text('\n'.join(_manifest), encoding='utf-8')

_html_p = ROOT / 'index.html'
_html = _html_p.read_text(encoding='utf-8')
# 처음에는 목록(lessons_index.js)만 불러오고, 단원 데이터 파일은 그 단원을 열 때 js/core.js 의 ensureLesson 이 불러온다
_files = ['data/manifest.js', 'data/changelog.js', 'data/furigana.js', 'data/lessons_index.js']
_block = ('  <!-- DATA SCRIPTS: tools/registry.py 에서 tools/build_content.py 가 만든다 — 직접 고치지 말 것 -->\n'
          + ''.join(f'  <script src="{f}"></script>\n' for f in _files)
          + '  <!-- /DATA SCRIPTS -->\n')
if '<!-- DATA SCRIPTS' in _html:
    _html = re.sub(r'  <!-- DATA SCRIPTS.*?<!-- /DATA SCRIPTS -->\n', lambda m: _block, _html, flags=re.S)
else:  # 처음 한 번: 손으로 적던 데이터 <script> 줄들을 표시 사이로 옮긴다
    _html = re.sub(r'(  <script src="data/[^"]+"></script>\n)+', lambda m: _block, _html, count=1)
_html_p.write_text(_html, encoding='utf-8')

for _k, _f in registry.SPECIALS:
    if _k in registry.SPECIAL_CARDS:
        _sp = load_data(ROOT / _f)
        _sp['card'] = registry.SPECIAL_CARDS[_k]
        save_data(ROOT / _f, 'LESSONS_DB', _k, _sp)

# 단원 목록 요약 (포털 카드·바로가기·NEW 표시용). 큰 내용(문장·단어·활용·문법·읽어봅시다)은 빼고 개수만 남긴다.
# 앱(js/*.js)은 이 요약(stub: true)을 먼저 쓰고, 단원을 열 때 file 을 불러와 같은 키를 전체 데이터로 바꾼다.
FULL_ONLY = ('sentences', 'words', 'conjugationItems', 'grammarHtml', 'reading_passage')
_index = {}
for _k, _f in [(k, f) for k, f, _ in registry.LESSONS] + list(registry.SPECIALS):
    _d = load_data(ROOT / _f)
    _s = {a: v for a, v in _d.items() if a not in FULL_ONLY}
    _s.update(stub=True, file=_f, sentenceCount=len(_d['sentences']), wordCount=len(_d['words']),
              hasAudio=any(x.get('audio') for x in _d['sentences']))
    _index[_k] = _s
save_data(D / 'lessons_index.js', 'LESSONS_DB', None, _index)

# 화면 디자인(CSS): index.html · js · data 에 쓰인 Tailwind 클래스로 css/site.css 를 다시 만든다 (README "화면 디자인(CSS)")
import shutil  # noqa: E402
import subprocess  # noqa: E402
_css = ROOT / 'tools' / 'css'
_cli = _css / 'node_modules' / 'tailwindcss' / 'lib' / 'cli.js'
_node = shutil.which('node')
if _cli.is_file() and _node:
    subprocess.run([_node, str(_cli), '-c', 'tailwind.config.js', '-i', 'input.css', '-o', '../../css/site.css', '--minify'],
                   cwd=_css, check=True, capture_output=True)
else:
    print('[css] 화면 디자인 도구가 없어 css/site.css 를 다시 만들지 않았습니다. tools/css 에서 npm install 후 다시 실행하세요.')
print('done')
