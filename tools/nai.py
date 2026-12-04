"""하 7과 ない형 (부정형) · 하 8과 의지형 (~(よ)う) · そうだ (전문/추측)

ない형 : 1그룹 u단➔a단+ない (う➔わ) / 2그룹 る➔ない / 来る➔来(こ)ない / する➔しない
의지형 : 1그룹 u단➔o단+う / 2그룹 る➔よう / 来る➔来(こ)よう / する➔しよう
"""
import ko
from jp import masu_stem

A_ROW = {'う': 'わ', 'つ': 'た', 'る': 'ら', 'ぬ': 'な', 'む': 'ま', 'ぶ': 'ば', 'く': 'か', 'ぐ': 'が', 'す': 'さ'}
O_ROW = {'う': 'お', 'つ': 'と', 'る': 'ろ', 'ぬ': 'の', 'む': 'も', 'ぶ': 'ぼ', 'く': 'こ', 'ぐ': 'ご', 'す': 'そ'}


def nai(word, group):
    """기본형 ➔ ~ない"""
    if word.endswith('する'):
        return word[:-2] + 'しない'
    if word == '来る':
        return '来ない'
    if word == 'くる':
        return 'こない'
    if group == 2:
        return word[:-1] + 'ない'
    return word[:-1] + A_ROW[word[-1]] + 'ない'


def ikou(word, group):
    """기본형 ➔ 의지형 ~(よ)う"""
    if word.endswith('する'):
        return word[:-2] + 'しよう'
    if word == '来る':
        return '来よう'
    if word == 'くる':
        return 'こよう'
    if group == 2:
        return word[:-1] + 'よう'
    return word[:-1] + O_ROW[word[-1]] + 'う'


KO_EU = {'걷다': '걸으', '듣다': '들으', '묻다': '물으'}


def ko_ryeogo(d):
    """~하려고 (먹으려고 / 가려고 / 놀려고 / 걸으려고)"""
    if d in KO_EU:
        return KO_EU[d] + '려고'
    s = ko.stem_of(d)
    f = ko.final_of(s)
    return s + ('려고' if f in (0, ko.F['ㄹ']) else '으려고')


def ko_plain_pres(d):
    """한다체 현재 (먹는다 / 간다 / 논다)"""
    s = ko.stem_of(d)
    f = ko.final_of(s)
    if f == 0:
        return s[:-1] + ko.set_final(s[-1], 'ㄴ') + '다'
    if f == ko.F['ㄹ']:
        return s[:-1] + ko.set_final(ko.set_final(s[-1], ''), 'ㄴ') + '다'
    return s + '는다'


def ko_let(d):
    """~하자 (먹자 / 가자)"""
    return ko.stem_of(d) + '자'


NAI = [  # key, label, ja(n=ない형) → 문장, 한국어
    ('nai', 'ない형 (~ない: ~하지 않다)', lambda n: n, lambda k: f'{ko.stem_of(k)}지 않다'),
    ('naide_kudasai', '~ないで ください (~하지 마세요)', lambda n: n + 'で ください', lambda k: f'{ko.stem_of(k)}지 마세요'),
    ('nai_hou', '~ない 方が いいです (~하지 않는 편이 좋습니다)', lambda n: n + ' 方が いいです', lambda k: f'{ko.stem_of(k)}지 않는 편이 좋습니다'),
    ('nakereba', '~なければ なりません (~해야 합니다)', lambda n: n[:-1] + 'ければ なりません', lambda k: f'{ko.a_form(k)}야 합니다'),
    ('nakutemo', '~なくても いいです (~하지 않아도 됩니다)', lambda n: n[:-1] + 'くても いいです', lambda k: f'{ko.stem_of(k)}지 않아도 됩니다'),
    ('naide', '~ないで (~하지 않고)', lambda n: n + 'で', lambda k: f'{ko.stem_of(k)}지 않고'),
]
IKOU = [  # key, label, ja(v=의지형, d=기본형), 한국어
    ('ikou', '의지형 (~(よ)う: ~하자)', lambda v, d: v, ko_let),
    ('omou', '~(よ)うと 思います (~하려고 합니다)', lambda v, d: v + 'と 思います', lambda k: f'{ko_ryeogo(k)} 합니다'),
    ('tsumori', '~つもりです (~할 생각입니다)', lambda v, d: d + ' つもりです', lambda k: f'{ko.fut_adn(k)} 생각입니다'),
    ('yotei', '~予定です (~할 예정입니다)', lambda v, d: d + ' 予定です', lambda k: f'{ko.fut_adn(k)} 예정입니다'),
]
SOU = [  # key, label, ja(d=기본형, st=ます형 어간), 한국어
    ('sou_den', '전문 ~そうです (~한다고 합니다)', lambda d, st: d + 'そうです', lambda k: f'{ko_plain_pres(k)}고 합니다'),
    ('sou_suiryo', '추측 ~そうです (~할 것 같습니다)', lambda d, st: st + 'そうです', lambda k: f'{ko.fut_adn(k)} 것 같습니다'),
]
NAI_LABELS = {x[1] for x in NAI}
IKOU_LABELS = {x[1] for x in IKOU}
SOU_LABELS = {x[1] for x in SOU}

NATURE = {'降る', '吹く', '晴れる', '曇る'}
NAI_SKIP = {**{v: {'naide_kudasai', 'nai_hou', 'nakereba', 'nakutemo', 'naide'} for v in NATURE},
            '死ぬ': {'nakereba', 'naide'}, '知る': {'naide_kudasai'}, 'できる': {'naide_kudasai', 'nakereba'}}
IKOU_SKIP = {**{v: {'ikou', 'omou', 'tsumori', 'yotei'} for v in NATURE}, '死ぬ': {'ikou', 'omou', 'tsumori', 'yotei'},
             '知る': {'ikou', 'omou', 'tsumori', 'yotei'}, 'できる': {'ikou', 'omou', 'tsumori', 'yotei'},
             '終わる': {'ikou', 'omou', 'tsumori'}}
SOU_SKIP = {'知る': {'sou_suiryo'}}


def _fix_hira(s):
    return s.replace('方が', 'ほうが').replace('思います', 'おもいます').replace('予定', 'よてい')


def nai_forms(dict_, hira, kbase, group, since=None):
    n, nh = nai(dict_, group), nai(hira, group)
    out = []
    for key, label, jaf, krf in NAI:
        if key in NAI_SKIP.get(dict_, ()):
            continue
        f = {'label': label, 'ja': jaf(n), 'hira': _fix_hira(jaf(nh)), 'kr': krf(kbase), 'fam': 'ない형'}
        if since:
            f['since'] = since
        out.append(f)
    return out


def ikou_sou_forms(dict_, hira, kbase, group, since=None):
    v, vh = ikou(dict_, group), ikou(hira, group)
    st, sth = masu_stem(dict_, group), masu_stem(hira, group)
    out = []
    for key, label, jaf, krf in IKOU:
        if key in IKOU_SKIP.get(dict_, ()):
            continue
        out.append({'label': label, 'ja': jaf(v, dict_), 'hira': _fix_hira(jaf(vh, hira)), 'kr': krf(kbase), 'fam': '의지형'})
    for key, label, jaf, krf in SOU:
        if key in SOU_SKIP.get(dict_, ()):
            continue
        out.append({'label': label, 'ja': jaf(dict_, st), 'hira': jaf(hira, sth), 'kr': krf(kbase), 'fam': 'そうだ'})
    if since:
        for f in out:
            f['since'] = since
    return out


if __name__ == '__main__':
    for d, h, k, g in [('会う', 'あう', '만나다', 1), ('帰る', 'かえる', '돌아가다', 1), ('食べる', 'たべる', '먹다', 2),
                       ('来る', 'くる', '오다', 3), ('勉強する', 'べんきょうする', '공부하다', 3), ('遊ぶ', 'あそぶ', '놀다', 1),
                       ('歩く', 'あるく', '걷다', 1), ('降る', 'ふる', '내리다', 1), ('待つ', 'まつ', '기다리다', 1)]:
        print(d, ' | '.join(f"{f['ja']}({f['hira']})={f['kr']}" for f in nai_forms(d, h, k, g) + ikou_sou_forms(d, h, k, g)))
