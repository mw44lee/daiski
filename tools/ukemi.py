"""하 11과 수수표현 (~て あげる · ~て くれる · ~て もらう · ~て くださる)
하 12과 수동형 (~れる · ~られる · 来られる · される)

수동형 (受身形):
  1그룹 u단 ➔ a단 + れる (う➔わ: 買う➔買われる, 叱る➔叱られる, 踏む➔踏まれる, ★ 帰る➔帰られる)
  2그룹 る ➔ られる (見る➔見られる, 食べる➔食べられる, 褒める➔褒められる — 가능형과 동일)
  3그룹 来る ➔ 来(こ)られる / する ➔ される
"""
import ko
from jp import te
from nai import A_ROW


def passive(word, group):
    """기본형 ➔ 수동형 (~れる / ~られる / 来られる / される)"""
    if word.endswith('する'):
        return word[:-2] + 'される'
    if word == '来る':
        return '来られる'
    if word == 'くる':
        return 'こられる'
    if group == 2:
        return word[:-1] + 'られる'
    return word[:-1] + A_ROW[word[-1]] + 'れる'


# 수수표현 (~て あげる/くれる/もらう/くださる)이 부자연스러운 동사
JUJU_SKIP = {
    '降る', '吹く', '晴れる', '曇る', '死ぬ', '終わる', 'できる', '見える',
    'やせる', '太る', '混む', '落ちる', 'かかる', '開く', '閉まる', '止まる',
    '困る', '並ぶ', '濡れる', 'あげる', 'くれる', 'もらう',
}

# 수동형이 거의 쓰이지 않거나 부자연스러운 동사
UKEMI_SKIP = {
    'できる', '見える', '晴れる', '曇る', '吹く', '終わる', 'かかる',
    '開く', '閉まる', '止まる', '並ぶ', '濡れる', 'くれる', 'もらう', '困る',
}

# 자연스러운 한국어 수동 기본형 사전 (verb dict -> (수동 기본형, 피해수동여부))
# 피해수동(True)일 때는 "(피해 수동)" 안내를 덧붙인다.
KO_PASSIVE = {
    '踏む': ('밟히다', False),
    '褒める': ('칭찬받다', False),
    'ほめる': ('칭찬받다', False),
    '叱る': ('혼나다', False),
    '建てる': ('지어지다', False),
    '盗む': ('도둑맞다', False),
    '噛む': ('물리다', False),
    '頼む': ('부탁받다', False),
    '押す': ('밀리다', False),
    '誘う': ('권유받다', False),
    '行う': ('행해지다', False),
    '発表する': ('발표되다', False),
    '提出する': ('제출되다', False),
    '招待する': ('초대받다', False),
    '予約する': ('예약되다', False),
    '運転する': ('운전되다', False),
    '連絡する': ('연락받다', False),
    '勉強する': ('공부되다', False),
    'する': ('되다', False),
    '読む': ('읽히다', False),
    '書く': ('쓰이다', False),
    '見る': ('보이다', False),
    '食べる': ('먹히다', False),
    '飲む': ('마셔지다', False),
    '言う': ('말을 듣다', False),
    '聞く': ('들리다', False),
    '話す': ('이야기되다', False),
    '使う': ('사용되다', False),
    '作る': ('만들어지다', False),
    '開ける': ('열리다', False),
    'つける': ('켜지다', False),
    'かける': ('걸리다', False),
    'しめる': ('매어지다', False),
    '着る': ('입혀지다', False),
    '止める': ('멈춰지다', False),
    'つれる': ('데려가다 (수동)', True),
    '忘れる': ('잊히다', False),
    '探す': ('찾아지다', False),
    '撮る': ('찍히다', False),
    '洗う': ('씻기다', False),
    '歌う': ('불리다', False),
    '待つ': ('기다려지다', False),
    '教える': ('가르침받다', False),
    '笑う': ('비웃음당하다', False),
    '払う': ('지불되다', False),
    '触る': ('만져지다', False),
    '受ける': ('받아들여지다', False),
    '覚える': ('기억되다', False),
    '貸す': ('빌려지다', False),
    '借りる': ('빌려지다', False),
    '返す': ('반납되다', False),
    '見せる': ('보여지다', False),
    '手伝う': ('도움받다', False),
    '入れる': ('넣어지다', False),
    '替える': ('바뀌다', False),
    '足す': ('더해지다', False),
    '始める': ('시작되다', False),
    '続ける': ('계속되다', False),
    '弾く': ('연주되다', False),
    '持つ': ('들리다', False),
    '買う': ('사지다', False),
    '会う': ('만나지다', False),
    '知る': ('알려지다', False),
    '習う': ('배워지다', False),
    '引く': ('끌리다', False),
    'やる': ('당하다', False),
    'あげる': ('주어지다', False),
    'かぶる': ('씌워지다', False),
    'はく': ('신겨지다', False),
    # 대표 피해 수동 (자동사·행위 동사)
    '降る': ('(비를) 맞다', True),
    '泣く': ('(상대가) 울다', True),
    '来る': ('(누가) 오다', True),
    '死ぬ': ('(누가) 죽다', True),
    '吸う': ('(옆에서) 담배를 피우다', True),
    '座る': ('(내 자리에) 앉다', True),
    '帰る': ('(상대가) 돌아가다', True),
    '行く': ('(상대가) 가다', True),
    '休む': ('(상대가) 쉬다', True),
    '寝る': ('(상대가) 자다', True),
    '起きる': ('(상대가) 일어나다', True),
    '出る': ('(상대가) 나가다', True),
    'やめる': ('(상대가) 그만두다', True),
    '遊ぶ': ('(상대가) 놀다', True),
    '歩く': ('(상대가) 걷다', True),
    '走る': ('(상대가) 달리다', True),
    '泳ぐ': ('(상대가) 수영하다', True),
    '踊る': ('(상대가) 춤추다', True),
    '働く': ('(상대가) 일하다', True),
    '通う': ('(상대가) 다니다', True),
    '住む': ('(상대가) 살다', True),
    '乗る': ('(상대가) 타다', True),
    '入る': ('(누가) 들어오다', True),
    '着く': ('(상대가) 도착하다', True),
    '登る': ('(상대가) 오르다', True),
    '曲がる': ('(상대가) 돌다', True),
    '急ぐ': ('(상대가) 서두르다', True),
    '頑張る': ('(상대가) 힘내다', True),
    '過ぎる': ('지나가다', True),
    '落ちる': ('떨어지다', True),
    '混む': ('붐비다', True),
    'やせる': ('마르다', True),
    '太る': ('살찌다', True),
    '結婚する': ('(상대가) 결혼하다', True),
    '出発する': ('(상대가) 출발하다', True),
    '卒業する': ('(상대가) 졸업하다', True),
    '留学する': ('(상대가) 유학하다', True),
}


def _ko_passive_base(dict_, kbase):
    if dict_ in KO_PASSIVE:
        return KO_PASSIVE[dict_]
    if kbase.endswith('하다'):
        return (kbase[:-2] + '되다', False)
    return (f'{ko.a_form(kbase)}지다', False)


def _fmt_ko_passive(base, adv, mode):
    tag = ' (피해 수동)' if adv else ''
    if base.endswith('(수동)'):
        return base
    if mode == 'dict':
        return f'{base}{tag}'
    if mode == 'past':
        return f'{ko.past(base)}{tag}'
    if mode == 'te':
        return f'{ko.seo(base)}{tag}'
    return base


def juju_forms(dict_, hira, kbase, group, since=None):
    """하 11과 수수표현 (~て あげる · ~て くれる · ~て もらう · ~て くださる)"""
    if dict_ in JUJU_SKIP:
        return []
    t, th = te(dict_, group), te(hira, group)
    a = ko.a_form(kbase)
    rows = [
        ('~て あげます (내가 ~해 주다)', f'{t} あげます', f'{th} あげます', f'{a} 줍니다 (내가 상대에게)'),
        ('~て くれます (상대가 ~해 주다)', f'{t} くれます', f'{th} くれます', f'{a} 줍니다 (상대가 나에게)'),
        ('~て もらいます (~해 받다)', f'{t} もらいます', f'{th} もらいます', f'{a} 받습니다'),
        ('~て くださいます (윗사람이 ~해 주시다)', f'{t} くださいます', f'{th} くださいます', f'{a} 주십니다 (윗사람이 나에게)'),
    ]
    out = []
    for label, ja, hi, kr in rows:
        f = {'label': label, 'ja': ja, 'hira': hi, 'kr': kr, 'fam': '수수표현'}
        if since:
            f['since'] = since
        out.append(f)
    return out


def ukemi_forms(dict_, hira, kbase, group, since=None):
    """하 12과 수동형 (~れる / ~られる / 来られる / される)"""
    if dict_ in UKEMI_SKIP:
        return []
    p, ph = passive(dict_, group), passive(hira, group)
    base, adv = _ko_passive_base(dict_, kbase)
    rows = [
        ('수동형 (~れる / ~られる)', p, ph, _fmt_ko_passive(base, adv, 'dict')),
        ('수동 과거 (~れました / ~られました)', p[:-1] + 'ました', ph[:-1] + 'ました', _fmt_ko_passive(base, adv, 'past')),
        ('수동 て형 (~れて / ~られて: 피해 수동)', p[:-1] + 'て', ph[:-1] + 'て', _fmt_ko_passive(base, adv, 'te')),
    ]
    out = []
    for label, ja, hi, kr in rows:
        f = {'label': label, 'ja': ja, 'hira': hi, 'kr': kr, 'fam': '수동형'}
        if since:
            f['since'] = since
        out.append(f)
    return out


JUJU_LABELS = {
    '~て あげます (내가 ~해 주다)',
    '~て くれます (상대가 ~해 주다)',
    '~て もらいます (~해 받다)',
    '~て くださいます (윗사람이 ~해 주시다)',
}
UKEMI_LABELS = {
    '수동형 (~れる / ~られる)',
    '수동 과거 (~れました / ~られました)',
    '수동 て형 (~れて / ~られて: 피해 수동)',
}


if __name__ == '__main__':
    for d, h, k, g in [('叱る', 'しかる', '혼내다', 1), ('盗む', 'ぬすむ', '훔치다', 1), ('踏む', 'ふむ', '밟다', 1),
                       ('誘う', 'さそう', '권유하다', 1), ('帰る', 'かえる', '돌아가다', 1), ('褒める', 'ほめる', '칭찬하다', 2),
                       ('建てる', 'たてる', '세우다', 2), ('来る', 'くる', '오다', 3), ('招待する', 'しょうたいする', '초대하다', 3),
                       ('降る', 'ふる', '내리다', 1), ('泣く', 'なく', '울다', 1)]:
        print(d, ' | '.join(f"{f['ja']}({f['hira']})={f['kr']}" for f in ukemi_forms(d, h, k, g)))
