// js/conjugation.js — 활용 탭: 활용표 · 활용 퀴즈 · 타이핑 · 배운 범위 · 단원↔특강 연결
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // ==========================================
    // NEW TAB 0: 어휘·문형 활용 연습실 엔진 (Conjugation & Application Lab)
    // ==========================================
    let conjMode = 'table'; // 'table', 'quiz', 'write'
    let currentConjCat = 'all';
    // 활용형 묶음 필터 (ます형 / て형 / て형Ⅱ / た형 …): 표·4지선다·타이핑 모두 이 묶음만 출제
    let currentConjFam = 'all';

    // --- 배운 범위 (동사 특강): 항목·활용형의 fromLesson 이 고른 단원 이하인 것만 보여 준다 ---
    const LESSON_ORDER = [...Array.from({ length: 15 }, (_, i) => String(i + 1)), ...Array.from({ length: 12 }, (_, i) => `h${i + 1}`)];
    const lessonRank = k => { const i = LESSON_ORDER.indexOf(String(k)); return i < 0 ? 999 : i; };
    let currentConjRange = 'all';
    let pendingConjRange = null; // 단원 → 특강 연결로 들어올 때 그 단원으로 범위를 맞춘다
    function hasRange(d = APP_DATA) { return (d.conjugationItems || []).some(it => it.fromLesson); }
    function storedConjRange() {
      try { const v = localStorage.getItem('daisuki_verb_range'); if (v === 'all' || LESSON_ORDER.includes(v)) return v; } catch (e) {}
      return 'all';
    }
    function inRange(x) { return currentConjRange === 'all' || !x.fromLesson || lessonRank(x.fromLesson) <= lessonRank(currentConjRange); }
    // 활용 연습에서 쓰는 항목 목록 (범위 밖 항목·활용형 제외)
    function conjItems() {
      const items = APP_DATA.conjugationItems || [];
      if (currentConjRange === 'all' || !hasRange()) return items;
      return items.filter(inRange).map(it => ({ ...it, forms: (it.forms || []).filter(inRange) })).filter(it => it.forms.length);
    }
    function renderConjRange() {
      const box = document.getElementById('conjRangeBox');
      if (!box) return;
      if (!hasRange()) { box.className = 'hidden'; box.innerHTML = ''; return; }
      const items = APP_DATA.conjugationItems || [];
      const steps = LESSON_ORDER.filter(k => lessonRank(k) >= lessonRank('12') && LESSONS_DB[k]);
      box.className = 'flex flex-wrap items-center gap-2 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200';
      box.innerHTML = '<span class="text-xs font-extrabold text-emerald-800">📚 배운 범위:</span>';
      const sel = document.createElement('select');
      sel.id = 'conjRangeSelect';
      sel.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-emerald-300 text-emerald-900';
      const count = k => items.filter(it => !it.fromLesson || lessonRank(it.fromLesson) <= lessonRank(k)).length;
      sel.innerHTML = `<option value="all">전체 (동사 ${items.length}개 · 모든 활용형)</option>` +
        steps.map(k => `<option value="${k}">${lessonLabel(LESSONS_DB[k], k)}까지 배운 것 (동사 ${count(k)}개)</option>`).join('');
      sel.value = currentConjRange;
      sel.onchange = () => setConjRange(sel.value);
      box.appendChild(sel);
      const hint = document.createElement('span');
      hint.className = 'text-[11px] text-emerald-700';
      hint.textContent = '고른 단원까지 나온 동사와 활용형만 표·퀴즈·타이핑에 나옵니다.';
      box.appendChild(hint);
    }
    function setConjRange(k) {
      currentConjRange = k;
      try { localStorage.setItem('daisuki_verb_range', k); } catch (e) {}
      renderConjRange();
      setConjFam(currentConjFam);
    }
    const FAM_ORDER = ['ます형', 'て형', 'て형Ⅱ', 'た형', '기본형', '가능형', 'ない형', '의지형', 'そうだ', 'ようだ·らしい', '가정형', '수수표현', '수동형'];
    function famOf(f) { return f.fam || '기본'; }
    function formsInFam(item) {
      return (item.forms || []).filter(f => currentConjFam === 'all' || famOf(f) === currentConjFam);
    }
    function renderConjFamFilters() {
      const box = document.getElementById('conjFamFilters');
      if (!box) return;
      const counts = {};
      conjItems().forEach(it => (it.forms || []).forEach(f => { counts[famOf(f)] = (counts[famOf(f)] || 0) + 1; }));
      if (currentConjFam !== 'all' && !counts[currentConjFam]) currentConjFam = 'all'; // 범위를 줄여 그 활용형이 없어지면 전체로
      const fams = Object.keys(counts).filter(k => k !== '기본')
        .sort((a, b) => (FAM_ORDER.indexOf(a) + 1 || 99) - (FAM_ORDER.indexOf(b) + 1 || 99));
      if (fams.length < 2) { box.classList.add('hidden'); box.innerHTML = ''; currentConjFam = 'all'; return; }
      box.classList.remove('hidden');
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      box.innerHTML = '<span class="text-xs font-extrabold text-slate-600 mr-1">🎯 활용형별 집중 연습:</span>';
      [['all', `전체 활용형 (${total})`], ...fams.map(f => [f, `${f} (${counts[f]})`]), ...(counts['기본'] ? [['기본', `기타 (${counts['기본']})`]] : [])]
        .forEach(([key, text]) => {
          const btn = document.createElement('button');
          const on = currentConjFam === key;
          btn.className = `px-3 py-1.5 rounded-xl text-xs transition border ${on ? 'bg-amber-500 border-amber-500 text-white font-extrabold shadow-xs' : 'bg-white border-amber-200 text-amber-800 font-bold hover:bg-amber-50'}`;
          btn.textContent = text;
          btn.onclick = () => setConjFam(key);
          box.appendChild(btn);
        });
    }
    // 활용형 묶음 선택 (필터 버튼 · 단원→특강 연결 버튼에서 사용)
    function setConjFam(key) {
      currentConjFam = key;
      renderConjFamFilters();
      renderConjugationTable();
      conjQuizPool = buildConjugationPool().sort(() => Math.random() - 0.5);
      conjQuizIdx = 0;
      conjWriteIdx = 0;
      conjWriteRecordedIdx = -1;
      if (conjMode === 'quiz') renderConjugationQuizQuestion();
      if (conjMode === 'write') renderConjugationWriteQuestion();
    }

    // 단원 ↔ 특강 연결 상자 (활용 탭 · 문법 탭 위). 단원: data 의 practiceLinks, 특강: 연결로 들어왔으면 돌아가기
    function goPractice(key, fam) {
      if (!lessonLoaded(key)) { ensureLesson(key).then(() => goPractice(key, fam), () => {}); return; }
      const from = currentLesson;
      if (lessonRank(from) >= lessonRank('12') && lessonRank(from) < 999) pendingConjRange = String(from);
      const pane = document.querySelector('.tab-pane:not(.hidden)');
      practiceReturnTab = pane ? pane.id : 'tab-conjugation';
      openLesson(key, 'tab-conjugation', fam || null);
      practiceReturnLesson = from;
      renderPracticeLinks();
    }
    function renderPracticeLinks() {
      const links = (APP_DATA.practiceLinks || []).filter(l => LESSONS_DB[l.key]);
      const back = APP_DATA.isSpecial && practiceReturnLesson != null && LESSONS_DB[practiceReturnLesson] ? practiceReturnLesson : null;
      document.querySelectorAll('.practice-links').forEach(box => {
        box.innerHTML = '';
        if (!links.length && back == null) { box.classList.add('hidden'); return; }
        box.className = 'practice-links flex flex-wrap items-center gap-1.5 p-3 rounded-2xl bg-sky-50/70 border border-sky-200';
        const title = document.createElement('span');
        title.className = 'text-xs font-extrabold text-sky-800 mr-1';
        title.textContent = links.length ? `🔗 ${lessonLabel()} 특강에서 더 연습하기:` : '🔗 특강 연습 중';
        box.appendChild(title);
        links.forEach(l => {
          const sp = LESSONS_DB[l.key];
          const btn = document.createElement('button');
          btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-sky-300 text-sky-800 hover:bg-sky-600 hover:text-white transition active:scale-95';
          btn.textContent = `${sp.icon || ''} ${sp.shortLabel}${l.fam ? ' · ' + l.fam : ''} →`;
          btn.onclick = () => goPractice(l.key, l.fam);
          box.appendChild(btn);
        });
        if (back != null) {
          const btn = document.createElement('button');
          btn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 border border-sky-600 text-white hover:bg-sky-700 transition active:scale-95';
          btn.textContent = `↩ ${lessonLabel(LESSONS_DB[back], back)} 단원으로 돌아가기`;
          btn.onclick = () => { practiceReturnLesson = null; openLesson(back, practiceReturnTab); };
          box.appendChild(btn);
        }
      });
    }

    let conjQuizPool = [];
    let conjQuizIdx = 0;
    let conjQuizStreak = 0;
    let conjQuizScore = 0;
    let conjWriteIdx = 0;
    let conjWriteRecordedIdx = -1; // 타이핑: 한 문제는 처음 확인할 때만 진도에 기록

    function buildConjugationPool() {
      const items = conjItems();
      const pool = [];
      items.forEach(item => {
        formsInFam(item).forEach(f => {
          pool.push({
            cat: item.cat,
            baseDict: item.dict,
            baseHira: item.dictHira,
            baseKr: item.kr,
            rule: item.rule,
            targetLabel: f.label,
            ja: f.ja,
            hira: f.hira,
            kr: f.kr
          });
        });
      });
      return pool;
    }

    function renderConjugationLab() {
      const items = APP_DATA.conjugationItems || [];
      const heading = document.getElementById('conjSectionHeading');
      const countEl = document.getElementById('navConjCount');
      if (countEl) countEl.textContent = items.length;
      if (heading) {
        const label = lessonLabel();
        heading.textContent = `[${label}] 어휘 및 문형 활용 집중 연습실 (${items.length}개 핵심 항목)`;
      }
      currentConjCat = 'all';
      currentConjFam = 'all';
      currentConjRange = hasRange() ? (pendingConjRange || storedConjRange()) : 'all';
      if (pendingConjRange && hasRange()) { try { localStorage.setItem('daisuki_verb_range', pendingConjRange); } catch (e) {} }
      pendingConjRange = null;
      renderConjRange();
      renderConjFamFilters();
      renderConjugationTable();
      conjQuizPool = buildConjugationPool().sort(() => Math.random() - 0.5);
      conjQuizIdx = 0;
      conjWriteIdx = 0;
      conjWriteRecordedIdx = -1;
      if (conjMode === 'quiz') renderConjugationQuizQuestion();
      if (conjMode === 'write') renderConjugationWriteQuestion();
    }

    function renderConjugationTable() {
      const items = conjItems();
      const filterBox = document.getElementById('conjCatFilters');
      const grid = document.getElementById('conjItemsGrid');
      if (!filterBox || !grid) return;

      const hasNewIn = x => isNewSince(x.since) || (x.forms || []).some(f => isNewSince(f.since));
      const newCount = items.filter(hasNewIn).length;
      const cats = ['all', ...(newCount ? ['__new__'] : []), ...Array.from(new Set(items.map(x => x.cat)))];
      if (currentConjCat === '__new__' && !newCount) currentConjCat = 'all';
      filterBox.innerHTML = '';
      cats.forEach(c => {
        const btn = document.createElement('button');
        const count = c === 'all' ? items.length : c === '__new__' ? newCount : items.filter(x => x.cat === c).length;
        const isActive = currentConjCat === c;
        btn.className = `px-3 py-1.5 rounded-full text-xs transition ${
          isActive ? 'bg-indigo-600 text-white font-bold shadow-xs' : 'bg-slate-200 text-slate-700 font-medium hover:bg-slate-300'
        }`;
        btn.textContent = `${c === 'all' ? '전체 보기' : c === '__new__' ? '🆕 새로 추가된 것' : c} (${count})`;
        if (c === '__new__' && !isActive) btn.className = 'px-3 py-1.5 rounded-full text-xs transition bg-rose-100 text-rose-700 font-bold hover:bg-rose-200';
        btn.onclick = () => {
          currentConjCat = c;
          renderConjugationTable();
        };
        filterBox.appendChild(btn);
      });

      grid.innerHTML = '';
      const filtered = items.filter(x => currentConjCat === 'all' || (currentConjCat === '__new__' ? hasNewIn(x) : x.cat === currentConjCat))
        .filter(x => formsInFam(x).length > 0);

      filtered.forEach(item => {
        const card = document.createElement('div');
        const itemNew = isNewSince(item.since);
        card.className = `p-5 rounded-3xl bg-white border ${itemNew ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-200'} shadow-xs hover:shadow-md transition space-y-3 flex flex-col justify-between`;

        const formsHtml = formsInFam(item).map((f, fIdx) => `
          <div class="p-2.5 rounded-xl ${isNewSince(f.since) ? 'bg-rose-50/60 border-rose-300' : 'bg-slate-50 border-slate-200/80'} hover:bg-indigo-50/50 border flex items-center justify-between gap-2 transition">
            <div class="space-y-0.5 min-w-0 flex-1">
              <div class="text-[11px] font-bold text-indigo-600">${isNewSince(f.since) ? newBadgeHtml('NEW') + ' ' : ''}${f.label}</div>
              <div class="text-sm md:text-base font-extrabold font-jp text-slate-900 truncate">${renderRubyFromText(f.ja, f.hira)}</div>
              <div class="text-[11px] text-slate-500 font-jp">${f.hira} <span class="font-sans text-slate-600 font-semibold">• ${f.kr}</span></div>
            </div>
            <button data-speak="${f.ja.replace(/"/g, '&quot;')}" class="conj-form-speak-btn shrink-0 w-8 h-8 rounded-lg bg-white border border-slate-200 hover:border-indigo-400 text-indigo-600 flex items-center justify-center text-xs shadow-2xs transition active:scale-95" title="이 활용형 발음 듣기">
              🔊
            </button>
          </div>
        `).join('');

        card.innerHTML = `
          <div class="space-y-2.5">
            <div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
              <div>
                <span class="text-[11px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">${item.cat}</span>${itemNew ? ' ' + newBadgeHtml('NEW') : ''}
                <h3 class="text-xl font-extrabold font-jp text-slate-900 mt-1">${renderRubyFromText(item.dict, item.dictHira)} <span class="text-sm font-normal text-indigo-600">(${item.dictHira})</span></h3>
                <div class="text-sm font-bold text-slate-700">${item.kr}</div>
              </div>
              <button data-speak="${item.dict.replace(/"/g, '&quot;')}" class="conj-base-speak-btn px-2.5 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center space-x-1 shrink-0">
                <span>🔊</span><span>기본형</span>
              </button>
            </div>

            <div class="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950">
              <span class="font-bold">💡 활용 핵심:</span> ${item.rule}
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              ${formsHtml}
            </div>
          </div>
        `;

        const baseBtn = card.querySelector('.conj-base-speak-btn');
        if (baseBtn) {
          baseBtn.onclick = () => speakTTS(baseBtn.dataset.speak);
        }
        card.querySelectorAll('.conj-form-speak-btn').forEach(btn => {
          btn.onclick = () => speakTTS(btn.dataset.speak);
        });

        grid.appendChild(card);
      });
    }

    function generateConjugationDistractors(target, pool) {
      const distractors = [];
      const sameBaseForms = pool.filter(x => x.baseDict === target.baseDict && x.ja !== target.ja && x.hira !== target.hira);
      sameBaseForms.sort(() => Math.random() - 0.5).forEach(x => {
        if (distractors.length < 2 && !distractors.some(d => d.ja === x.ja)) {
          distractors.push({ ja: x.ja, hira: x.hira, kr: x.kr, label: x.targetLabel });
        }
      });

      // Add smart trap distractors
      if (target.ja.endsWith('くないです')) {
        distractors.push({ ja: target.baseDict + 'ないです', hira: target.baseHira + 'ないです', kr: '함정 오답 (어미 い를 그대로 둔 형태)', label: '오답 함정' });
      } else if (target.ja.endsWith('ではありません')) {
        const stem = target.baseDict.replace(/だ$/, '');
        const stemH = target.baseHira.replace(/だ$/, '');
        distractors.push({ ja: stem + 'くないです', hira: stemH + 'くないです', kr: '함정 오답 (な형용사에 い형용사 부정을 붙인 형태)', label: '오답 함정' });
      } else if (target.ja.includes('な ')) {
        distractors.push({ ja: target.ja.replace('な ', 'い '), hira: target.hira.replace('な ', 'い '), kr: '함정 오답 (な 대신 い를 붙인 형태)', label: '오답 함정' });
      }

      const otherForms = pool.filter(x => x.ja !== target.ja && x.hira !== target.hira);
      otherForms.sort(() => Math.random() - 0.5).forEach(x => {
        if (distractors.length < 3 && !distractors.some(d => d.ja === x.ja)) {
          distractors.push({ ja: x.ja, hira: x.hira, kr: x.kr, label: x.targetLabel });
        }
      });
      return distractors.slice(0, 3);
    }

    function renderConjugationQuizQuestion() {
      if (conjQuizPool.length === 0) {
        conjQuizPool = buildConjugationPool().sort(() => Math.random() - 0.5);
      }
      if (conjQuizPool.length === 0) return;
      const q = conjQuizPool[conjQuizIdx % conjQuizPool.length];

      document.getElementById('cquizBadge').textContent = `활용 변환 퀴즈 #${(conjQuizIdx % conjQuizPool.length) + 1} / ${conjQuizPool.length}`;
      document.getElementById('cquizScoreBadge').textContent = `연속 정답: ${conjQuizStreak}회 (총 ${conjQuizScore}점)`;
      document.getElementById('cquizCatTag').textContent = q.cat;
      document.getElementById('cquizBaseWord').innerHTML = `${renderRubyFromText(q.baseDict, q.baseHira)} <span class="text-base font-sans font-bold text-slate-500">(${q.baseKr})</span>`;
      document.getElementById('cquizTargetLabel').textContent = `목표 활용: [ ${q.targetLabel} ] ➔ "${q.kr}"`;

      const distractors = generateConjugationDistractors(q, conjQuizPool);
      const options = [
        { ja: q.ja, hira: q.hira, kr: q.kr, isCorrect: true },
        ...distractors.map(d => ({ ...d, isCorrect: false }))
      ].sort(() => Math.random() - 0.5);

      const optsBox = document.getElementById('cquizOptions');
      optsBox.innerHTML = '';
      document.getElementById('cquizFeedback').classList.add('hidden');

      options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'cquiz-opt-btn p-4 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/30 text-left transition flex items-start space-x-3';
        btn.innerHTML = `
          <span class="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">${idx + 1}</span>
          <div class="min-w-0 flex-1">
            <div class="font-jp font-extrabold text-base text-slate-900">${renderRubyFromText(opt.ja, opt.hira)}</div>
            <div class="font-jp text-xs text-indigo-600 mt-0.5">${opt.hira}</div>
          </div>
        `;
        btn.onclick = () => {
          document.querySelectorAll('.cquiz-opt-btn').forEach(b => b.disabled = true);
          speakTTS(q.ja);
          const fb = document.getElementById('cquizFeedback');
          fb.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'bg-rose-50', 'border-rose-200');
          const title = document.getElementById('cquizFeedbackTitle');
          const detail = document.getElementById('cquizFeedbackDetail');
          const rule = document.getElementById('cquizFeedbackRule');

          if (opt.isCorrect) {
            btn.classList.add('border-emerald-500', 'bg-emerald-50');
            conjQuizStreak++;
            conjQuizScore += 10;
            recordConjAnswer(true);
            fb.classList.add('bg-emerald-50', 'border-emerald-200');
            title.innerHTML = '<span class="text-emerald-700 font-bold">⭕ 정답입니다! 완벽한 활용입니다.</span>';
          } else {
            btn.classList.add('border-rose-500', 'bg-rose-50');
            conjQuizStreak = 0;
            recordConjAnswer(false);
            fb.classList.add('bg-rose-50', 'border-rose-200');
            title.innerHTML = '<span class="text-rose-700 font-bold">❌ 아쉽습니다! 올바른 활용형을 확인하세요.</span>';
          }
          document.getElementById('cquizScoreBadge').textContent = `연속 정답: ${conjQuizStreak}회 (총 ${conjQuizScore}점)`;
          detail.textContent = `정답: ${q.ja} (${q.hira}) — 뜻: ${q.kr}`;
          rule.textContent = `💡 규칙: ${q.rule}`;
        };
        optsBox.appendChild(btn);
      });
    }

    function renderConjugationWriteQuestion() {
      if (conjQuizPool.length === 0) {
        conjQuizPool = buildConjugationPool().sort(() => Math.random() - 0.5);
      }
      if (conjQuizPool.length === 0) return;
      const q = conjQuizPool[conjWriteIdx % conjQuizPool.length];

      document.getElementById('cwriteBadge').textContent = `직접 활용 변환 #${(conjWriteIdx % conjQuizPool.length) + 1} / ${conjQuizPool.length}`;
      document.getElementById('cwriteCatTag').textContent = q.cat;
      document.getElementById('cwriteBaseWord').innerHTML = `${renderRubyFromText(q.baseDict, q.baseHira)} <span class="text-base font-sans font-bold text-slate-500">(${q.baseKr})</span>`;
      document.getElementById('cwriteTargetPrompt').textContent = `변환 목표: [ ${q.targetLabel} ] ➔ "${q.kr}"`;
      document.getElementById('cwriteInput').value = '';
      document.getElementById('cwriteHintBox').classList.add('hidden');
      document.getElementById('cwriteFeedback').classList.add('hidden');
    }

    function checkConjugationWriteAnswer(gaveUp) {
      if (conjQuizPool.length === 0) return;
      const q = conjQuizPool[conjWriteIdx % conjQuizPool.length];
      const val = (document.getElementById('cwriteInput').value || '').trim().replace(/\s+/g, '').replace(/[。、]/g, '');
      const targetJa = q.ja.replace(/\s+/g, '').replace(/[。、]/g, '');
      const targetHira = q.hira.replace(/\s+/g, '').replace(/[。、]/g, '');

      const isMatch = val.length > 0 && (val === targetJa || val === targetHira);
      if (conjWriteRecordedIdx !== conjWriteIdx) {
        conjWriteRecordedIdx = conjWriteIdx;
        recordConjAnswer(isMatch && !gaveUp);
      }
      speakTTS(q.ja);

      const fb = document.getElementById('cwriteFeedback');
      fb.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'bg-rose-50', 'border-rose-200');
      const title = document.getElementById('cwriteFeedbackTitle');
      const corr = document.getElementById('cwriteFeedbackCorrect');
      const rule = document.getElementById('cwriteFeedbackRule');

      if (isMatch) {
        fb.classList.add('bg-emerald-50', 'border-emerald-200');
        title.innerHTML = '<span class="text-emerald-700 font-bold">🎉 정답입니다! 직접 변환까지 완벽하게 마스터하셨습니다!</span>';
      } else {
        fb.classList.add('bg-rose-50', 'border-rose-200');
        title.innerHTML = '<span class="text-rose-700 font-bold">📝 아래 올바른 활용형과 철자를 비교해 보세요.</span>';
      }
      corr.textContent = `정답: ${q.ja} (히라가나: ${q.hira}) — ${q.kr}`;
      rule.textContent = `💡 규칙: ${q.rule}`;
    }

