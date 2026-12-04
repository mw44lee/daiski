"""Sanity checks for data/*.js: 누락 필드 · 후리가나 · 한국어 활용 + index.html 연결 · 음성 파일 · 업데이트 번호.

Usage: python -I tools/validate.py [--show]
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from datafile import load_data  # noqa: E402
from jp import kata2hira  # noqa: E402

furi = load_data(ROOT / 'data' / 'furigana.js')
problems = []
BROKEN_KO = ['ㄴ/은', '았/었', '아/어', '을/를', '은/는(한)', '하았', '하해']


def check_ruby(where, ja, hira):
    """Mimic renderRubyFromText (longest-first greedy) and make sure each reading occurs in hira."""
    rest = ja
    h = kata2hira(hira).replace(' ', '').replace('　', '')
    for k, r in furi:
        if k in rest:
            if kata2hira(r).replace(" ", "") not in h:
                problems.append(f'[ruby] {where}: {k}→{r} not in hira「{hira}」')
            rest = rest.replace(k, '□')


files = sorted((ROOT / 'data' / 'lessons').glob('*.js')) + sorted((ROOT / 'data' / 'special').glob('*.js'))
for f in files:
    d = load_data(f)
    key = d['id']
    for s in d['sentences']:
        w = f'{key}#{s["id"]}'
        for fld in ('kr', 'ja', 'hira', 'grammar', 'blankWord', 'blankQ'):
            if not s.get(fld):
                problems.append(f'[sentence] {w} missing {fld}')
        if s.get('blankWord') and s['blankWord'] not in s['ja']:
            problems.append(f'[sentence] {w} blankWord not in ja')
        if s.get('part') not in (1, 2):
            problems.append(f'[sentence] {w} part must be 1 or 2')
        check_ruby(w, s['ja'], s['hira'])
    for rp in d['reading_passage']['sentences']:
        check_ruby(f'{key}/reading', rp['ja'], rp['hira'])
    for it in d.get('conjugationItems', []):
        for fm in it['forms']:
            w = f'{key}:{it["dict"]}:{fm.get("label")}'
            for fld in ('label', 'ja', 'hira', 'kr'):
                if not fm.get(fld):
                    problems.append(f'[form] {w} missing {fld}')
            if any(b in fm.get('kr', '') for b in BROKEN_KO):
                problems.append(f'[ko] {w}: {fm["kr"]}')
    for wd in d['words']:
        for fld in ('kr', 'hira', 'kanji', 'category'):
            if not wd.get(fld):
                problems.append(f'[word] {key} {wd} missing {fld}')


# ---------------------------------------------------------------- 연결 검사 (index.html · 음성 · 업데이트 번호)
lessons = {f: load_data(f) for f in files}

# 1) index.html 이 불러오는 파일이 있는지, 단원 목록 요약(lessons_index.js)이 모든 데이터 파일을 가리키고 내용과 맞는지
#    (앱은 처음에 요약만 불러오고, 단원을 열 때 요약의 file 을 불러온다)
html = (ROOT / 'index.html').read_text(encoding='utf-8')
scripts = set(re.findall(r'<script src="(data/[^"]+\.js)"', html))
for rel in sorted(scripts):
    if not (ROOT / rel).is_file():
        problems.append(f'[link] index.html loads missing file {rel}')
if 'data/lessons_index.js' not in scripts:
    problems.append('[link] index.html does not load data/lessons_index.js')
index = load_data(ROOT / 'data' / 'lessons_index.js')
index_files = {v.get('file') for v in index.values()}
for f in files:
    rel = f.relative_to(ROOT).as_posix()
    if rel not in index_files:
        problems.append(f'[link] {rel} is not in data/lessons_index.js — build_content.py 를 다시 실행')
for k, v in index.items():
    f = ROOT / v.get('file', '')
    if not f.is_file():
        problems.append(f'[link] lessons_index "{k}": file {v.get("file")} not found')
        continue
    d = lessons.get(f) or load_data(f)
    if str(d['id']) != k or v.get('sentenceCount') != len(d['sentences']) or v.get('wordCount') != len(d['words'])             or v.get('card') != d.get('card') or v.get('since') != d.get('since') or v.get('updatedIn') != d.get('updatedIn'):
        problems.append(f'[link] lessons_index "{k}" differs from {v.get("file")} — build_content.py 를 다시 실행')

# 앱 코드: js/ 의 모든 파일을 index.html 이 한 번씩 불러오는지, portal.js 가 마지막인지 (불러오자마자 화면을 그리므로)
js_tags = re.findall(r'<script src="(js/[^"]+\.js)"', html)
for f in sorted((ROOT / 'js').glob('*.js')):
    rel = f.relative_to(ROOT).as_posix()
    if js_tags.count(rel) != 1:
        problems.append(f'[script] {rel} is loaded {js_tags.count(rel)} times in index.html (must be once)')
for rel in js_tags:
    if not (ROOT / rel).is_file():
        problems.append(f'[script] index.html loads missing file {rel}')
if js_tags and js_tags[-1] != 'js/portal.js':
    problems.append('[script] js/portal.js must be the last js file in index.html')

# 화면 디자인(CSS): 인터넷 Tailwind 대신 미리 만든 css/site.css 를 쓰는지, 카드 색(accent)이 tools/css/tailwind.config.js 에 있는지
if 'cdn.tailwindcss.com' in html:
    problems.append('[css] index.html still loads Tailwind from cdn.tailwindcss.com')
if '<link rel="stylesheet" href="css/site.css">' not in html or not (ROOT / 'css' / 'site.css').is_file():
    problems.append('[css] index.html must load css/site.css (build_content.py 로 생성)')
_tw = (ROOT / 'tools' / 'css' / 'tailwind.config.js').read_text(encoding='utf-8')
_acc = set(re.findall(r"'([a-z]+)'", re.search(r'const ACCENTS = \[(.*?)\]', _tw).group(1)))
_site = (ROOT / 'css' / 'site.css').read_text(encoding='utf-8') if (ROOT / 'css' / 'site.css').is_file() else ''
for d in lessons.values():
    a = d.get('accent')
    if a and a not in _acc:
        problems.append(f'[css] {d["id"]}: accent "{a}" is not in tools/css/tailwind.config.js ACCENTS')
    elif a and f'.bg-{a}-600{{' not in _site:
        problems.append(f'[css] css/site.css has no .bg-{a}-600 — build_content.py 를 다시 실행')

# 2) 음성: manifest.js 의 파일이 있는지, 단문 음성 구간이 있는 단원은 manifest 에 있는지, 읽어봅시다 음성 파일이 있는지
manifest_text = (ROOT / 'data' / 'manifest.js').read_text(encoding='utf-8')
manifest = dict(re.findall(r'"([^"]+)"\s*:\s*"([^"]+)"', manifest_text))
keys = {str(d['id']) for d in lessons.values()}
for key, rel in manifest.items():
    if not (ROOT / rel).is_file():
        problems.append(f'[audio] manifest "{key}": file {rel} not found')
    if key not in keys:
        problems.append(f'[audio] manifest "{key}": no lesson with this key')
for d in lessons.values():
    key = str(d['id'])
    if any(s.get('audio') for s in d['sentences']) and key not in manifest:
        problems.append(f'[audio] {key}: sentences have audio ranges but manifest.js has no "{key}"')
    for s in d['sentences']:  # 문장마다 다른 음성 파일을 쓰는 경우 (s.audioSrc)
        if s.get('audioSrc') and not (ROOT / s['audioSrc']).is_file():
            problems.append(f'[audio] {key}#{s["id"]}: audioSrc {s["audioSrc"]} not found')
    rp_audio = d['reading_passage'].get('audio')
    if rp_audio and not (ROOT / rp_audio).is_file():
        problems.append(f'[audio] {key}/reading: file {rp_audio} not found')

# audio/ 안에 있지만 어디에서도 쓰지 않는 파일 (공개 사이트 용량만 차지)
used_audio = set(manifest.values())
for d in lessons.values():
    used_audio |= {s['audioSrc'] for s in d['sentences'] if s.get('audioSrc')}
    if d['reading_passage'].get('audio'):
        used_audio.add(d['reading_passage']['audio'])
for f in sorted((ROOT / 'audio').glob('*')):
    rel = f.relative_to(ROOT).as_posix()
    if f.is_file() and rel not in used_audio:
        problems.append(f'[audio] {rel} is not used by any lesson')

# 3) since / updatedIn 번호가 changelog.js 에 있는 업데이트 번호인지
changelog_text = (ROOT / 'data' / 'changelog.js').read_text(encoding='utf-8')
versions = {int(v) for v in re.findall(r'\bid:\s*(\d+)', changelog_text)}


def check_versions(where, node):
    if isinstance(node, dict):
        for fld in ('since', 'updatedIn'):
            v = node.get(fld)
            if v is not None and v not in versions:
                problems.append(f'[version] {where}: {fld}={v} not in changelog.js ids {sorted(versions)}')
        for v in node.values():
            check_versions(where, v)
    elif isinstance(node, list):
        for v in node:
            check_versions(where, v)


for d in lessons.values():
    check_versions(str(d['id']), d)

# 4) 단원 → 연결 특강(practiceLinks): 특강 키가 있고, fam 이 그 특강의 활용형 묶음 이름인지
by_key = {str(d['id']): d for d in lessons.values()}
for d in lessons.values():
    for link in d.get('practiceLinks', []):
        sp = by_key.get(link.get('key'))
        if not sp or not sp.get('isSpecial'):
            problems.append(f'[practice] {d["id"]}: special "{link.get("key")}" not found')
            continue
        if link.get('fam'):
            fams = {f.get('fam') for it in sp.get('conjugationItems', []) for f in it['forms']}
            if link['fam'] not in fams:
                problems.append(f'[practice] {d["id"]}: fam "{link["fam"]}" not in special {link["key"]}')

# 5) 배운 범위(fromLesson): 단원 키가 실제로 있는지
for d in lessons.values():
    for it in d.get('conjugationItems', []):
        for x in [it] + it['forms']:
            if 'fromLesson' in x and x['fromLesson'] not in by_key:
                problems.append(f'[range] {d["id"]}:{it["dict"]}: fromLesson "{x["fromLesson"]}" is not a lesson key')

# 6) 단원·특강 목록(tools/registry.py)이 실제 데이터 파일과 맞는지
import registry  # noqa: E402
reg = [(k, f) for k, f, _ in registry.LESSONS] + list(registry.SPECIALS)
reg_files = {f for _, f in reg}
for k, f in reg:
    if not (ROOT / f).is_file():
        problems.append(f'[registry] {k}: file {f} not found')
    elif str(load_data(ROOT / f)['id']) != k:
        problems.append(f'[registry] {k}: {f} has id "{load_data(ROOT / f)["id"]}"')
for f in files:
    if f.relative_to(ROOT).as_posix() not in reg_files:
        problems.append(f'[registry] {f.relative_to(ROOT).as_posix()} is not listed in tools/registry.py')
for k, _, a in registry.LESSONS:
    if manifest.get(k) != a and not (a is None and k not in manifest):
        problems.append(f'[registry] {k}: audio {a} differs from manifest.js ({manifest.get(k)}) — build_content.py 를 다시 실행')
for k, _ in registry.SPECIALS:
    if not by_key.get(k, {}).get('card'):
        problems.append(f'[registry] special {k} has no card (tools/registry.py SPECIAL_CARDS)')

# 7) 원본(tools/source)을 그대로 복사하는 파일이 data/ 와 같은지 — 다르면 data/ 를 직접 고쳤거나 build_content.py 를 안 돌린 것
import json  # noqa: E402
SRC = ROOT / 'tools' / 'source'
if (SRC / 'changelog.js').read_text(encoding='utf-8') != changelog_text:
    problems.append('[source] data/changelog.js differs from tools/source/changelog.js — build_content.py 를 다시 실행')
for m in ('counter', 'location'):
    if json.loads((SRC / 'special' / f'{m}.json').read_text(encoding='utf-8')) != {k: v for k, v in by_key.get(m, {}).items() if k != 'card'}:
        problems.append(f'[source] data/special/{m}.js differs from tools/source/special/{m}.json — build_content.py 를 다시 실행')

for p in problems:
    print(p)
print(f'{len(problems)} problem(s) in {len(files)} files')

if '--show' in sys.argv:
    for name in sys.argv[2:]:
        d = load_data(ROOT / 'data' / name)
        for it in d['conjugationItems']:
            print(it['dict'], '|', ' ; '.join(f"{f['ja']}={f['kr']}" for f in it['forms']))
