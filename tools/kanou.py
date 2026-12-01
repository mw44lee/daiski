"""동사의 가능형 (하 6과) — 1그룹 u단→e단+る / 2그룹 る→られる / 来る→来られる / する→できる"""
import ko
from jp import I_ROW

E_ROW = {'う': 'え', 'つ': 'て', 'る': 'れ', 'ぬ': 'ね', 'む': 'め', 'ぶ': 'べ', 'く': 'け', 'ぐ': 'げ', 'す': 'せ'}


def potential(word, group):
    if word.endswith('する'):
        return word[:-2] + 'できる'
    if word == '来る':
        return '来られる'
    if word == 'くる':
        return 'こられる'
    if group == 2:
        return word[:-1] + 'られる'
    return word[:-1] + E_ROW[word[-1]] + 'る'


KANOU = [  # key, label, 일본어 만들기(가능형 기본, 기본형), 한국어
    ('pot', '가능형 (~할 수 있다)', lambda p, d: p, lambda k: f'{ko.fut_adn(k)} 수 있다'),
    ('pot_masu', '가능 정중 (~られます / ~えます)', lambda p, d: p[:-1] + 'ます', lambda k: f'{ko.fut_adn(k)} 수 있습니다'),
    ('pot_neg', '가능 부정 (~られません / ~えません)', lambda p, d: p[:-1] + 'ません', lambda k: f'{ko.fut_adn(k)} 수 없습니다'),
    ('koto', '~ことが できます (= 가능형)', lambda p, d: d + 'ことが できます', lambda k: f'{ko.fut_adn(k)} 수 있습니다'),
]
KANOU_LABELS = {lab for _, lab, _, _ in KANOU}
# 가능형을 쓰지 않거나 부자연스러운 동사
KANOU_SKIP = {'降る', '吹く', '晴れる', '曇る', '知る', 'できる', '死ぬ', '終わる'}


def kanou_forms(dict_, hira, kbase, group, since=None):
    if dict_ in KANOU_SKIP:
        return []
    p, ph = potential(dict_, group), potential(hira, group)
    out = []
    for key, label, jaf, krf in KANOU:
        f = {'label': label, 'ja': jaf(p, dict_), 'hira': jaf(ph, hira), 'kr': krf(kbase), 'fam': '가능형'}
        if since:
            f['since'] = since
        out.append(f)
    return out
