"""다이스키 학습기 — 단원·특강 목록 (한 곳에서 관리)

새 단원·특강을 추가하면 이 파일에 한 줄 넣는다. tools/build_content.py 가 이 목록으로
  - data/manifest.js (단원 → 단문 음성 파일)
  - index.html 의 데이터 <script> 줄 (DATA SCRIPTS 표시 사이)
  - 특강 데이터의 card (포털 특강 카드 내용)
을 만든다. validate.py 가 목록과 실제 파일이 맞는지 검사한다.

키 규칙: 상권은 "1"~"15", 하권은 "h1"~"h8", 특강은 영문 이름. 키는 학습자 기록(localStorage)과 주소(#h8)에 쓰이므로 바꾸지 않는다.
"""

# (키, 데이터 파일, 단문 음성 파일 또는 None) — 이 순서가 화면 순서(바로가기 줄·특강 카드)다
LESSONS = [
    ('1', 'data/lessons/s01.js', None),
    ('2', 'data/lessons/s02.js', None),
    ('3', 'data/lessons/s03.js', 'audio/s03_1.m4a'),
    ('4', 'data/lessons/s04.js', 'audio/s04.m4a'),
    ('5', 'data/lessons/s05.js', 'audio/s05.m4a'),
    ('6', 'data/lessons/s06.js', 'audio/s06.mp3'),
    ('7', 'data/lessons/s07.js', 'audio/s07.m4a'),
    ('8', 'data/lessons/s08.js', 'audio/s08.m4a'),
    ('9', 'data/lessons/s09.js', 'audio/s09.mp3'),
    ('10', 'data/lessons/s10.js', 'audio/s10.m4a'),
    ('11', 'data/lessons/s11.js', 'audio/s11.m4a'),
    ('12', 'data/lessons/s12.js', 'audio/s12.mp3'),
    ('13', 'data/lessons/s13.js', 'audio/s13.mp3'),
    ('14', 'data/lessons/s14.js', 'audio/s14.mp3'),
    ('15', 'data/lessons/s15.js', 'audio/s15.mp3'),
    ('h1', 'data/lessons/h01.js', 'audio/h01.mp3'),
    ('h2', 'data/lessons/h02.js', 'audio/h02.mp3'),
    ('h3', 'data/lessons/h03.js', 'audio/h03.mp3'),
    ('h4', 'data/lessons/h04.js', 'audio/h04.mp3'),
    ('h5', 'data/lessons/h05.js', 'audio/h05.mp3'),
    ('h6', 'data/lessons/h06.js', 'audio/h06.mp3'),
    ('h7', 'data/lessons/h07.js', 'audio/h07.mp3'),
    ('h8', 'data/lessons/h08.js', 'audio/h08.mp3'),
    ('h9', 'data/lessons/h09.js', 'audio/h09.mp3'),
    ('h10', 'data/lessons/h10.js', 'audio/h10.mp3'),
    ('h11', 'data/lessons/h11.js', 'audio/h11.mp3'),
    ('h12', 'data/lessons/h12.js', 'audio/h12.mp3'),
]

SPECIALS = [
    ('verb', 'data/special/verb.js'),
    ('iadj', 'data/special/iadj.js'),
    ('naadj', 'data/special/naadj.js'),
    ('noun', 'data/special/noun.js'),
    ('counter', 'data/special/counter.js'),
    ('number', 'data/special/number.js'),
    ('date', 'data/special/date.js'),
    ('family', 'data/special/family.js'),
    ('kosoado', 'data/special/kosoado.js'),
    ('location', 'data/special/location.js'),
]

# 포털 특강 카드 (title·desc·badge·points 는 HTML 허용, 버튼 글자 생략 시 기본값). こそあど는 content_sang_special.py 의 card 를 그대로 쓴다
SPECIAL_CARDS = {
    'verb': {
        'badge': 'ます형 8대 + て형 4대 응용',
        'title': '일본어 동사 활용 익히기',
        'desc': '3그룹(불규칙) • 2그룹(1단) • 1그룹(5단/예외1그룹) 구분 및 시제·희망·목적·청유·권유 변환',
        'points': [
            '<b>3그룹:</b> する➔します / 来(く)る➔来(き)ます',
            '<b>2그룹:</b> 食べる➔食べます / 見る➔見ます',
            '<b>1그룹:</b> 買う➔買います / ⚠️帰る➔帰ります',
            '<b>응용:</b> ~ます/ません/ました/たい/に行く/ましょう',
            '<b>て형:</b> 待って・飲んで・書いて・泳いで・⚠️行って / ~ています・~てください・~てから',
        ],
    },
    'iadj': {
        'badge': '이형용사 43선 & 6대 활용',
        'title': 'い형용사 (이형용사) 익히기',
        'desc': '반의어 14쌍 • 계절·날씨 • 감정 어휘 및 명사수식·부정·과거·상태변화 완벽 훈련',
        'points': [
            '<b>반의어:</b> 高い↔安い/低い, 大きい↔小さい, 広い↔狭い',
            '<b>활용:</b> ~いです / ~くないです / ~かったです',
            '<b>변화:</b> ~くなります (⚠️ いい ➔ よくない・よかった)',
            '<b>て형:</b> おいしい ➔ おいし<b>くて</b> (⚠️ いい ➔ よくて)',
        ],
    },
    'naadj': {
        'badge': '나형용사 24선 & 명사수식',
        'title': 'な형용사 (나형용사) 익히기',
        'desc': '상태·성품 • 취향·능력(好き/上手/得意) 어휘 및 ~な 명사수식·부정·과거·변화 훈련',
        'points': [
            '<b>명사수식:</b> 静かだ ➔ <b>静かな</b> 町 / ⚠️<b>綺麗な</b> 花',
            '<b>시제·부정:</b> ~です / ~ではありません / ~でした',
            '<b>취향·능력:</b> 日本語<b>が</b> 好きです・上手です・得意です',
            '<b>て형:</b> 便利だ ➔ 便利<b>で</b> / まじめで 親切です',
        ],
    },
    'noun': {
        'badge': '명사 です형 & て형(で)',
        'title': '명사 활용 익히기',
        'desc': '명사 + です / ではありません / でした / ではありませんでした / で(연결·나열)',
        'points': [
            '<b>정중:</b> 学生です / 学生ではありません',
            '<b>과거:</b> 学生でした / 学生ではありませんでした',
            '<b>て형:</b> 私は 会社員<b>で</b>、木村さんは 医者です',
        ],
    },
    'counter': {
        'badge': '7대 조수사 1~10 완벽 정리',
        'title': '조수사 (수량·개수) 익히기',
        'desc': '사람(人) • 물건(つ) • 동물(匹) • 잔(杯) • 긴물건(本) • 층(階) • 차/기계(台) 발음 및 활용',
        'points': [
            '<b>사람·개수:</b> ひとり・ふたり・よにん / ひとつ～とお',
            '<b>음운변화:</b> 1·6·8·10 반탁음(っぴ/っぱ/っぽ) & 3 탁음',
            '<b>문장활용:</b> りんごを 三つ 買います / ペンを 三本',
        ],
    },
    'number': {
        'badge': '큰 숫자 예외 & 시·분 읽기',
        'title': '숫자 및 시간 읽기 익히기',
        'desc': '1~10,000 주의할 발음(300·600·800·3000·8000) 및 시간(時·分) 예외 발음 완벽 훈련',
        'points': [
            '<b>큰 숫자:</b> 300(さんびゃく)・600(ろっぴゃく)・800(はっぴゃく)',
            '<b>천·만:</b> 3000(さんぜん)・8000(はっせん)・10000(いちまん)',
            '<b>시·분:</b> 4時(よじ)・7時(しちじ)・9時(くじ) / ふん・ぷん',
        ],
    },
    'date': {
        'badge': '월 • 일 • 요일 특수 독음',
        'title': '날짜 읽기 익히기',
        'desc': '4월(しがつ)·7월(しちがつ)·9월(くがつ) • 1~10일·14·20·24일 특수 독음 • 요일',
        'points': [
            '<b>월:</b> 4月(しがつ)・7月(しちがつ)・9月(くがつ)',
            '<b>일:</b> ついたち・ふつか・みっか … とおか',
            '<b>예외:</b> 14日(じゅうよっか)・20日(はつか)・24日',
        ],
        'btnConj': '🔄 날짜 읽기 연습',
    },
    'family': {
        'badge': '내 가족 vs 남의 가족 비교',
        'title': '가족 호칭 익히기',
        'desc': '내 가족을 남에게 말할 때(겸양) vs 남의 가족·직접 호칭(존경) 및 가족 어휘 활용',
        'points': [
            '<b>부모·조부모:</b> 父/母 ↔ お父さん/お母さん, 祖父/祖母',
            '<b>형제·자매:</b> 兄/姉/弟/妹 ↔ お兄さん/お姉さん/弟さん',
            '<b>자녀·기타:</b> 息子/娘, 両親, 兄弟, 姉妹, 一人っ子',
        ],
    },
    'location': {
        'badge': '위치 명사 13선 & 존재 구문(あります/います)',
        'title': '위치 명사 익히기 & 존재문 실전 활용',
        'desc': '<b>上(うえ)・下(した)・前(まえ)・後ろ(うしろ)・中(なか)・外(そと)・左(ひだり)・右(みぎ)・間(あいだ)・横(よこ: 나란한 옆) vs 隣(となり: 이웃한 옆)・そば・近く(ちかく)</b> 완벽 구분 및 사물(あります)·생물(います) 위치 표현 연습',
        'points': [
        ],
        'btnConj': '🔄 위치·존재문 활용 연습',
        'btnSent': '📖 문장·단어 학습 입장',
    },
}
