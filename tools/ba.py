"""하 9과 ようだ · みたいだ · らしい / 하 10과 가정형 (ば · と · たら · なら)

ば형 (가정형):
  1그룹 u단 ➔ e단 + ば (会う➔会えば, 読む➔読めば, 帰る➔帰れば)
  2그룹 る ➔ れば (見る➔見れば, 食べる➔食べれば)
  3그룹 来る ➔ 来(く)れば / する ➔ すれば
"""
import ko
from ta import ta
from nai import ko_plain_pres

E_ROW = {'う': 'え', 'つ': 'て', 'る': 'れ', 'ぬ': 'ね', 'む': 'め', 'ぶ': 'べ', 'く': 'け', 'ぐ': 'げ', 'す': 'せ'}


def ba(word, group):
    """기본형 ➔ 가정형 ~ば"""
    if word.endswith('する'):
        return word[:-2] + 'すれば'
    if word == '来る':
        return '来れば'
    if word == 'くる':
        return 'くれば'
    if group == 2:
        return word[:-1] + 'れば'
    return word[:-1] + E_ROW[word[-1]] + 'ば'


KO_MYEON_IRREG = {'걷다': '걸으면', '듣다': '들으면', '묻다': '물으면'}


def ko_myeon(d):
    """~면 / ~으면 (가면, 먹으면, 놀면, 걸으면, 더우면, 빠르면, 파라면)"""
    if d in KO_MYEON_IRREG:
        return KO_MYEON_IRREG[d]
    s = ko.stem_of(d)
    cho, jung, jong = ko.split(s[-1])
    if jong == 0 or jong == ko.F['ㄹ']:
        return s + '면'
    if jong == ko.F['ㅂ'] and s not in ko.B_REGULAR:
        return s[:-1] + ko.join(cho, jung, 0) + '우면'
    if jong == ko.F_HIEUT and s not in ko.H_REGULAR:
        return s[:-1] + ko.join(cho, jung, 0) + '면'
    return s + '으면'


def ko_damyeon(d):
    """~한다면 / ~ㄴ다면 (간다면, 먹는다면, 논다면)"""
    return ko_plain_pres(d) + '면'


YOU_RASHII = [  # key, label, ja(d=기본형), 한국어
    ('youda', '추측 ~ようです (~하는 것 같습니다)', lambda d: d + 'ようです', lambda k: f'{ko.adn_pres_verb(k)} 것 같습니다'),
    ('mitaida', '추측 ~みたいです (~하는 것 같습니다 · 회화)', lambda d: d + 'みたいです', lambda k: f'{ko.adn_pres_verb(k)} 것 같습니다 (회화)'),
    ('rashii', '추측·전문 ~らしいです (~한다고 합니다)', lambda d: d + 'らしいです', lambda k: f'{ko_plain_pres(k)}고 합니다'),
]

KATEI = [  # key, label, ja(b=ば형, d=기본형, t=た형), 한국어
    ('ba', '가정 ~ば (~하면)', lambda b, d, t: b, ko_myeon),
    ('to', '가정 ~と (~하면: 법칙·결과)', lambda b, d, t: d + 'と', lambda k: f'{ko_myeon(k)} (당연한 결과)'),
    ('tara', '가정 ~たら (~한다면)', lambda b, d, t: t + 'ら', lambda k: f'{ko_myeon(k)} (가정·조건)'),
    ('nara', '가정 ~なら (~한다면: 화제)', lambda b, d, t: d + 'なら', ko_damyeon),
]

YOU_RASHII_LABELS = {x[1] for x in YOU_RASHII}
KATEI_LABELS = {x[1] for x in KATEI}


def you_rashii_forms(dict_, hira, kbase, group, since=None):
    out = []
    for _, label, jaf, krf in YOU_RASHII:
        f = {'label': label, 'ja': jaf(dict_), 'hira': jaf(hira), 'kr': krf(kbase), 'fam': 'ようだ·らしい'}
        if since:
            f['since'] = since
        out.append(f)
    return out


def katei_forms(dict_, hira, kbase, group, since=None):
    b, bh = ba(dict_, group), ba(hira, group)
    t, th = ta(dict_, group), ta(hira, group)
    out = []
    for _, label, jaf, krf in KATEI:
        f = {'label': label, 'ja': jaf(b, dict_, t), 'hira': jaf(bh, hira, th), 'kr': krf(kbase), 'fam': '가정형'}
        if since:
            f['since'] = since
        out.append(f)
    return out


if __name__ == '__main__':
    for d, h, k, g in [('会う', 'あう', '만나다', 1), ('帰る', 'かえる', '돌아가다', 1), ('食べる', 'たべる', '먹다', 2),
                       ('来る', 'くる', '오다', 3), ('勉強する', 'べんきょうする', '공부하다', 3), ('歩く', 'あるく', '걷다', 1),
                       ('曲がる', 'まがる', '돌다', 1), ('読む', 'よむ', '읽다', 1)]:
        print(d, ' | '.join(f"{f['ja']}({f['hira']})={f['kr']}" for f in you_rashii_forms(d, h, k, g) + katei_forms(d, h, k, g)))
