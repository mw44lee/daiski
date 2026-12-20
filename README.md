# 다이스키 일본어 학습기 (상·하 통합)

다이스키 일본어 **(상) 1~15과**, **(하) 1~12과**와 **특강 10개**를 한 곳에서 공부하는 웹앱입니다.
서버 없이 정적 파일만으로 동작하며 GitHub Pages로 공개됩니다: https://mw44lee.github.io/daiski/

- (상) 1·2과: 히라가나 · 가타카나 (오십음도, 글자 퀴즈)
- (상) 3~15과, (하) 1~12과: 단문 · 단어 · 문법 · 활용 · 숙제 · 모의고사
- 특강 10개: 동사 · い형용사 · な형용사 · 명사 · 조수사 · 숫자·시간 · 날짜 · 가족 호칭 · 위치 명사 · こそあど

## 실행

```bash
python -I tools/serve.py
```

브라우저에서 http://localhost:8791 를 엽니다. (`python -m http.server`는 Range 요청을 지원하지 않아 문장별 음성 구간 이동이 안 됩니다. GitHub Pages는 지원합니다.)

## 화면 구성

- **포털(첫 화면)**: 다이스키 (상) · 다이스키 (하) · 단원별 특강 3개 묶음 중 하나를 골라 단원 카드를 봅니다.
  모든 카드는 데이터로 자동 생성됩니다: 상·하권 카드는 단원 데이터의 `card`, 특강 카드 10개는 `tools/registry.py`의 `SPECIAL_CARDS`(こそあど는 `content_sang_special.py`).
- **학습 화면**: 단원마다 같은 6개 탭을 학습 순서로 배치 — 단어 · 문법 · 단문 표현(4단계) · 활용 연습실 · 숙제(읽어봅시다 쓰기·녹음) · 모의고사.
  단원은 단어 탭으로, 특강은 활용 연습실 탭으로 열립니다. 단원의 활용·문법 탭 위에는 관련 특강으로 가는 "특강에서 더 연습하기" 버튼이 있고(활용형 묶음이 미리 선택됨), 특강에서 "단원으로 돌아가기"로 돌아옵니다.
  동사 특강에는 "📚 배운 범위"(예: 7(하)까지 배운 것) 선택이 있어, 그 단원까지 나온 동사·활용형만 연습합니다. 선택은 기기에 저장되고, 단원에서 연결 버튼으로 들어오면 그 단원으로 맞춰집니다. 단문 음성 자동 재생은 단문 탭이 보일 때만 됩니다.
  상단 바로가기 줄(상 / 하 / 특강)은 데이터에서 자동으로 만들어집니다.
- **과별 주소**: 단원을 열면 주소가 `…/daiski/#h8`(단원), `#verb`(특강), `#h8/sentences`(기본이 아닌 탭)처럼 바뀝니다.
  새로고침해도 그 단원·탭에 머물고, 주소를 보내면 그 단원이 바로 열리며, 브라우저 뒤로 가기로 이전 단원·첫 화면으로 돌아갑니다.
  탭 이름: `words` `grammar` `sentences` `conjugation` `homework` `mocktest`. 단원 키는 아래 폴더 구조 표 참고.
- **모의고사**: 단어 10 + 단문 10문항, 하권·특강은 활용 5문항을 더해 25문항. 점수는 맞힌 비율 × 100 (100점 만점). 동사 특강은 "배운 범위" 안에서 출제됩니다.
- **내 진도**: 외운 단문 수, 단어 퀴즈·모의고사 최고 점수, 활용 퀴즈·타이핑 정답률을 학습자(이름)별로 저장하고 포털 단원 카드에 "내 진도" 줄로 보여 줍니다. 모의고사 시작 화면에는 지난 기록이 나옵니다.
- **단원 데이터 불러오기**: 처음 화면(포털)은 `data/lessons_index.js`(목록 요약)만 받습니다. 단원·특강을 열 때 그 단원의 데이터 파일 하나를 불러오고, 한 번 불러온 단원은 다시 받지 않습니다. 불러오기에 실패하면 안내가 뜨고 포털에 머뭅니다 (다시 누르면 재시도).
- **기기 저장(localStorage)**: 외운 단문(`daisuki_learned_*`), 진도·점수(`daisuki_progress_*`), 학습자 이름, 동사 특강 배운 범위, 마지막으로 본 포털 묶음, 확인한 업데이트 번호. 서버로 보내지 않으며 다른 기기와 연결되지 않습니다.

## 폴더 구조

| 경로 | 내용 |
| --- | --- |
| `index.html` | 화면 마크업 (포털, 학습 탭). 데이터 `<script>` 줄(DATA SCRIPTS 표시 사이)은 스크립트가 만듦 |
| `css/site.css` | 화면 디자인 (Tailwind로 미리 만든 파일, 스크립트가 만듦 — 직접 고치지 않음) |
| `js/*.js` | 앱 로직 — 기능별 10개 파일 (아래 "앱 코드 파일") |
| `data/manifest.js` | 단원 키 → 단문 음성 파일 (스크립트가 만듦) |
| `data/lessons_index.js` | 단원·특강 목록 요약 — 제목·카드·문장/단어 개수·데이터 파일 경로 (스크립트가 만듦). 처음 화면은 이것만 불러옴 |
| `data/changelog.js` | 업데이트 기록 (NEW·UPDATE 표시 기준, `tools/source/changelog.js`를 복사) |
| `data/furigana.js` | 후리가나 사전 (긴 단어부터 적용, 스크립트가 생성) |
| `data/lessons/s01.js` ~ `s15.js` | (상) 1~15과 — 단원 키 `"1"` ~ `"15"` |
| `data/lessons/h01.js` ~ `h12.js` | (하) 1~12과 — 단원 키 `"h1"` ~ `"h12"` |
| `data/special/*.js` | 특강 10개 — 키 `verb` `iadj` `naadj` `noun` `counter` `number` `date` `family` `location` `kosoado` |
| `audio/` | 음성 (단원별 MP3/M4A 1개, 문장마다 `[시작초, 끝초]` 구간 재생 · `*_reading.mp3`는 읽어봅시다 음성) |
| `tools/` | 데이터 생성·검증 스크립트, 로컬 서버 |
| `tools/css/` | 화면 디자인 도구(Tailwind 3.4.17) 설정 — `tailwind.config.js`(색·글꼴·카드 색 목록), `input.css`, `package.json`. 설치 폴더 `node_modules/`는 git 제외 |
| `tools/source/` | 스크립트가 아닌 데이터 원본 (상 12~15과, 일부 특강 기본 내용, 후리가나 기본 목록, 업데이트 기록) |
| `materials/` | 원본 PDF·음성 (git 제외) |
| `legacy/` | 분리 전 단일 HTML (git 제외) |

음성: (상) 1·2과와 특강은 기기 음성(TTS), (상) 3~15과·(하) 1~12과는 음성 파일. (상) 5·6·8·9과는 카나우 음성(원어민 아님)이며 카드에 표시됩니다.

## 데이터 수정 방법

`data/`는 전부 **결과물**입니다. `window.LESSONS_DB["키"] = { ...JSON... };` 형태이고 `build_content.py`가 매번 원본에서 처음부터 다시 만들므로, 직접 고치면 다음 생성 때 사라집니다. 아래 원본을 고친 뒤 다시 생성합니다.

```bash
python -I tools/build_content.py   # data/*.js 다시 만들기 (여러 번 실행해도 결과 같음)
python -I tools/validate.py        # 데이터·연결 검사 — 0 problem(s)이어야 함
```

| 무엇을 고칠 때 | 원본 |
| --- | --- |
| (하) 1~12과 | `tools/content_h1.py`·`content_h1_sentences.py`, `content_h2.py` ~ `content_h12.py` |
| (상) 1·2과 (가나) | `tools/content_kana.py` |
| (상) 3~11과 | `tools/content_sang.py` |
| こそあど 특강, 상권용 특강 보강 | `tools/content_sang_special.py` |
| 명사·날짜 특강, 동사 て형 예문 | `tools/content_special.py` |
| 동사·형용사 활용 규칙, 한국어 해석 | `tools/jp.py`, `ko.py`, `te2.py`, `ta.py`, `tari.py`, `kanou.py`, `nai.py` |
| **단원·특강 목록** (키·데이터 파일·음성 파일·순서), 특강 카드 내용 | `tools/registry.py` → `manifest.js`·`lessons_index.js`·`index.html` 스크립트 줄·특강 `card` 생성 |
| 특강에 새 동사·형용사·활용형 추가, 후리가나 추가 | `tools/build_content.py` |
| (상) 12~15과 | `tools/source/lessons/s12.json` ~ `s15.json` |
| 동사·い형용사·な형용사·숫자·가족·조수사·위치 명사 특강의 기본 내용 | `tools/source/special/*.json` |
| 후리가나 기본 목록 | `tools/source/furigana.json` |
| 업데이트 기록 | `tools/source/changelog.js` |

> `tools/source/*.json`은 예전에 데이터 파일 자체가 원본이던 부분을 옮겨 둔 것입니다. `build_content.py`가 이것을 읽어 활용형·해석·어휘·연결 버튼·특강 카드를 더한 뒤 `data/`에 저장합니다 (조수사·위치 명사 특강과 업데이트 기록은 그대로 복사).
> 그래서 `tools/source/`에는 스크립트가 붙이는 항목(`practiceLinks`, `card`, `fromLesson`, 상권 `label`·`book`·`lessonNo`)이 없습니다.

`validate.py`가 검사하는 것:

| 표시 | 검사 내용 |
| --- | --- |
| `[sentence]` `[word]` `[form]` | 단문·단어·활용의 빠진 항목, 빈칸 단어가 문장에 있는지 |
| `[ruby]` | 후리가나 사전의 읽기가 문장 히라가나와 맞는지 |
| `[ko]` | 깨진 한국어 활용 (예: 하았, 았/었) |
| `[link]` | `index.html`이 불러오는 파일이 있는지, 모든 `data/lessons`·`data/special` 파일이 `lessons_index.js`에 있고 요약(개수·카드·업데이트 번호)이 실제 데이터와 맞는지 |
| `[audio]` | `manifest.js`·문장별 `audioSrc`·읽어봅시다 음성 파일이 있는지, 음성 구간이 있는 단원이 `manifest.js`에 있는지, `audio/`에 안 쓰는 파일이 있는지 |
| `[practice]` | 단원의 "특강에서 더 연습하기" 연결(`practiceLinks`)이 있는 특강과 활용형 묶음을 가리키는지 |
| `[range]` | 동사 특강의 배운 단원 표시(`fromLesson`)가 실제 단원 키인지 |
| `[registry]` | `tools/registry.py` 목록과 실제 데이터 파일·키·음성 목록·특강 카드가 맞는지 |
| `[css]` | `index.html`이 인터넷 Tailwind 대신 `css/site.css`를 쓰는지, 단원·특강 카드 색(`accent`)이 `tools/css/tailwind.config.js`의 `ACCENTS`에 있고 CSS에 들어갔는지 |
| `[script]` | `js/`의 모든 파일을 `index.html`이 한 번씩 불러오는지, `portal.js`가 마지막인지 |
| `[version]` | 데이터의 `since`·`updatedIn` 번호가 `changelog.js`에 있는 업데이트 번호인지 |
| `[source]` | `data/`의 업데이트 기록·조수사·위치 명사 특강이 `tools/source/`와 같은지 (다르면 `data/`를 직접 고쳤거나 생성을 안 한 것) |

### 기타 도구

| 스크립트 | 용도 |
| --- | --- |
| `tools/serve.py` | 로컬 미리보기 서버 (음성 구간 이동 지원) |
| `tools/split_silence.py` | WAV에서 무음 구간을 찾아 문장별 `시작 끝` 초 출력 |
| `tools/wav2mp3.js` | WAV → MP3 변환 (Node + `lamejs@1.2.1`, 사용법은 파일 첫 줄) |
| `tools/extract.py` | 예전 단일 HTML을 지금 구조로 나눌 때 한 번 쓴 스크립트 (보관용) |

## 화면 디자인(CSS)

화면 모양은 Tailwind 클래스(`bg-white`, `p-4` 등)로 적고, 실제 CSS는 **미리 만든 `css/site.css`** 하나를 씁니다 (예전에는 열 때마다 인터넷 cdn.tailwindcss.com에서 받아 브라우저가 즉석에서 만들었음).

- `index.html`·`js/*.js`·`data/` 안에 적힌 클래스 이름만 CSS로 만들어집니다. 그래서 **`build_content.py`가 마지막에 `css/site.css`를 다시 만듭니다** — 화면 코드나 데이터를 바꾸면 평소처럼 `build_content.py`만 실행하면 됩니다.
- 처음 한 번(또는 새 컴퓨터) 도구 설치: Node.js가 있으면
  ```powershell
  cd tools/css; npm install
  ```
  설치하지 않으면 `build_content.py`가 "[css] … 다시 만들지 않았습니다" 안내를 띄우고 CSS만 그대로 둡니다.
- **클래스 이름을 조각내 만들지 않습니다** (`'bg-' + 색 + '-600'` 처럼). 파일에 온전한 이름이 없으면 CSS에 빠집니다. 예외: 카드 색(`accent`)은 `tools/css/tailwind.config.js`의 `ACCENTS`에 적어 두었고, 새 색을 쓰면 거기에 추가합니다 (`validate.py [css]`가 확인).
- 바꾼 뒤에는 `serve.py`로 화면을 한 번 확인합니다.

## 앱 코드 파일

`index.html`이 아래 순서대로 불러옵니다. 파일은 나뉘어 있지만 **하나의 프로그램**이라 서로의 함수·변수를 그대로 씁니다 (import 없음).

| 순서 | 파일 | 내용 |
| --- | --- | --- |
| 1 | `js/core.js` | 단원 데이터 불러오기(`ensureLesson`), 공통 상태, 학습자(이름), 진도·점수 기록 |
| 2 | `js/audio.js` | 단문 음성 파일 재생, 일본어 TTS, 후리가나 표시 |
| 3 | `js/lesson.js` | 단원 열기(`openLesson`), 과별 주소(`#h8`), 포털로 돌아가기 |
| 4 | `js/sentences.js` | 단문 탭 1~4단계 |
| 5 | `js/homework.js` | 숙제 탭 (쓰기 프린트, 10문장 녹음·합치기) |
| 6 | `js/conjugation.js` | 활용 탭 (활용표·퀴즈·타이핑, 배운 범위, 단원↔특강 연결) |
| 7 | `js/words.js` | 단어 탭 (단어장·퀴즈) |
| 8 | `js/mock.js` | 모의고사 탭 |
| 9 | `js/events.js` | 버튼·입력 연결 (페이지를 다 읽은 뒤 실행) |
| 10 | `js/portal.js` | 포털 카드·카테고리·바로가기 줄·업데이트 표시 — **반드시 마지막** (불러오자마자 화면을 그리므로 앞 파일의 함수가 모두 있어야 함) |

> 규칙: `portal.js` 말고는 파일을 불러올 때 바로 실행되는 코드를 두지 않습니다 (함수·변수 선언만). 다른 파일의 함수를 즉시 부르면 그 파일이 아직 안 읽혔을 수 있습니다. 새 파일을 만들면 `index.html`에 `portal.js`보다 앞에 넣고 `validate.py`로 확인합니다.

## 업데이트 기록과 NEW 표시

1. `tools/source/changelog.js` 맨 위에 새 항목을 넣습니다. `id`는 직전 번호 + 1. (`build_content.py`가 `data/changelog.js`로 복사)
2. 새 단원 스크립트의 `VERSION`(→ 데이터의 `since`)을 같은 번호로 맞춥니다. 기존 단원·특강을 보강했다면 그 데이터의 `updatedIn`을 같은 번호로 둡니다.
3. 학습자가 포털에서 "확인했어요"를 누르면 그 번호까지는 표시가 사라집니다. 처음 방문한 기기는 가장 최근 업데이트만 NEW로 보입니다.

## 새 단원 추가 (예: 하 9과)

1. **음성 구간 찾기**: 단문 음성 WAV를 `materials/`에 넣고 문장 구간을 찾습니다.
   ```bash
   python -I tools/split_silence.py "materials/하9과.wav"
   ```
2. **음성 파일**: MP3로 변환해 `audio/h09.mp3`로 저장합니다 (읽어봅시다 음성이 따로 있으면 `audio/h09_reading.mp3`).
3. **목록에 한 줄**: `tools/registry.py`의 `LESSONS`에 `('h9', 'data/lessons/h09.js', 'audio/h09.mp3'),`를 h8 다음에 추가합니다.
   음성 목록(`manifest.js`)과 단원 목록 요약(`lessons_index.js`)은 `build_content.py`가 자동으로 만듭니다.
4. **내용 스크립트**: `tools/content_h8.py`를 복사해 `tools/content_h9.py`를 만들고 단문·단어·문법·활용·읽어봅시다·`FURIGANA`를 채웁니다.
   `build_h9()`가 `id: 'h9'`, `label: '9(하)'`, `book: '하'`, `lessonNo: 9`, `since: VERSION`, `card`를 돌려주면 포털 카드와 바로가기 버튼이 자동으로 생깁니다.
5. **생성 스크립트 연결** (`tools/build_content.py`):
   - `from content_h9 import build_h9, FURIGANA as H9_FURIGANA` 추가
   - `save_data(D / 'lessons' / 'h09.js', 'LESSONS_DB', 'h9', build_h9())` 추가 (h08 줄 다음)
   - 후리가나를 합치는 줄(`... + H8_FURIGANA + ...`)에 `H9_FURIGANA` 추가
   - 특강에 새 동사·활용형을 넣는다면 같은 파일의 동사·형용사 부분에 추가
   - 동사 특강의 배운 단원 표시(`fromLesson`)는 단원 단어장·활용 연습을 보고 자동으로 붙습니다. 새 동사가 단어장에 없으면 상 12과로 잡히니 단어장에 넣어 둡니다
   - 맨 아래 `PRACTICE_LINKS`에 `'h9': [('verb', '활용형 묶음 이름'), ...]` 한 줄 추가 (단원 활용·문법 탭의 "특강에서 더 연습하기" 버튼)
6. **업데이트 기록**: 위 "업데이트 기록과 NEW 표시" 순서대로 `tools/source/changelog.js`와 `VERSION`을 맞춥니다.
7. **확인**: `build_content.py` → `validate.py`(0 problem) → `serve.py`로 화면에서 카드·단문 음성·탭을 확인합니다.

## GitHub Pages 배포

- 저장소 `mw44lee/daiski`(공개), Settings → Pages → Branch: `main` / root.
- **main에 push하면 바로 공개 사이트에 반영됩니다.** push는 대표가 화면을 확인하고 요청할 때만 합니다.
- 무료 계정의 GitHub Pages는 공개 저장소에서만 동작합니다.

> 교재 음성(`audio/`)과 본문은 교재·학원 저작물입니다. 대표 결정(2026-12-05): 이용 허락을 확인한 뒤 지금처럼 공개를 유지합니다.
> 원본 PDF·원본 음성(`materials/`)은 저장소에 넣지 않습니다.
