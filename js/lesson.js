// js/lesson.js — 단원 열기(openLesson) · 과별 주소(#h8) · 포털로 돌아가기
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- Filter Indices ---
    function updateFilteredIndices() {
      filteredIndices = [];
      sentences.forEach((s, idx) => {
        if (currentFilterPart === 'all') {
          filteredIndices.push(idx);
        } else if (currentFilterPart === '1' && s.part === 1) {
          filteredIndices.push(idx);
        } else if (currentFilterPart === '2' && s.part === 2) {
          filteredIndices.push(idx);
        } else if (currentFilterPart === 'unlearned' && !learnedSentenceIds.has(s.id)) {
          filteredIndices.push(idx);
        }
      });
      if (filteredIndices.length === 0) {
        filteredIndices = sentences.map((_, i) => i);
      }
      currentCardIndex = 0;
    }

    // --- Switch Lesson Function (Called from Portal or Quick Switcher) ---
    // 단원 ↔ 특강 연결: 단원에서 특강으로 갈 때 돌아올 단원을 기억한다
    let practiceReturnLesson = null;
    let practiceReturnTab = 'tab-conjugation';

    function openLesson(num, initialTab, initialFam) {
      if (!LESSONS_DB[num]) return;
      if (!lessonLoaded(num)) { // 데이터를 불러온 뒤 다시 연다 (주소 처리 중이었는지도 그대로 넘긴다)
        const wasRouting = routing;
        ensureLesson(num).then(() => {
          const prev = routing;
          routing = wasRouting;
          try { openLesson(num, initialTab, initialFam); } finally { routing = prev; }
        }, () => {});
        return;
      }
      // 연결 버튼으로 특강에 들어온 경우가 아니면 "돌아가기"를 지운다
      if (!(LESSONS_DB[num].isSpecial && initialFam !== undefined)) practiceReturnLesson = null;
      currentLesson = num;
      APP_DATA = LESSONS_DB[num];
      sentences = APP_DATA.sentences;
      words = APP_DATA.words;
      readingPassage = APP_DATA.reading_passage;
      const isSpecial = !!APP_DATA.isSpecial;
      const labelText = lessonLabel();

      // Update Native Audio Source
      if (AUDIO_SOURCES[num]) {
        nativeAudio.src = AUDIO_SOURCES[num];
        if (nativeAudio.load) nativeAudio.load();
      }

      // Switch View: Hide Portal, Show Workspace
      document.getElementById('lessonPortal').classList.add('hidden');
      document.getElementById('lessonWorkspace').classList.remove('hidden');

      // Update Workspace Header UI
      document.getElementById('activeLessonBadge').textContent = isSpecial ? APP_DATA.icon : (APP_DATA.lessonNo || num);
      document.getElementById('activeLessonHeaderTitle').textContent = isSpecial ? APP_DATA.title : `다이스키 (${lessonBook()}) ${APP_DATA.lessonNo || num}과 단문 • 단어 • 숙제 완벽 마스터`;
      const wsTag = document.getElementById('worksheetBookTag');
      if (wsTag) wsTag.textContent = `다이스키(${lessonBook()})`;
      const mockTitle = document.getElementById('mockTestMainTitle');
      if (mockTitle) mockTitle.textContent = `다이스키 ${labelText} 실전 모의고사`;
      document.getElementById('activeLessonHeaderSubtitle').textContent = APP_DATA.subtitle;
      document.getElementById('navSentenceCount').textContent = sentences.length;
      document.getElementById('navWordCount').textContent = words.length;
      const conjCountEl = document.getElementById('navConjCount');
      if (conjCountEl) conjCountEl.textContent = (APP_DATA.conjugationItems || []).length;
      document.getElementById('navGrammarLessonText').textContent = labelText;
      document.getElementById('navMockLessonText').textContent = labelText;

      // Update Lesson Switch Buttons
      document.querySelectorAll('.lesson-switch-btn').forEach(btn => {
        const isThis = String(btn.dataset.lesson) === String(num);
        btn.classList.toggle('bg-white', isThis);
        btn.classList.toggle('shadow-xs', isThis);
        btn.classList.toggle('text-indigo-600', isThis);
        btn.classList.toggle('font-bold', isThis);
      });

      // Update Grammar HTML
      document.getElementById('grammarContentBox').innerHTML = APP_DATA.grammarHtml;

      // 처음 열 탭: 지정이 없으면 단원은 단어 탭(학습 순서의 첫 탭), 특강은 활용 연습실
      const targetTabId = initialTab || (isSpecial ? 'tab-conjugation' : 'tab-words');
      document.querySelectorAll('.nav-tab').forEach(t => {
        t.classList.remove('active', 'border-indigo-600', 'text-indigo-600');
        t.classList.add('border-transparent', 'text-slate-500');
      });
      const activeTabBtn = document.querySelector(`.nav-tab[data-tab="${targetTabId}"]`) || document.querySelector('.nav-tab[data-tab="tab-words"]');
      if (activeTabBtn) {
        activeTabBtn.classList.add('active', 'border-indigo-600', 'text-indigo-600');
        activeTabBtn.classList.remove('border-transparent', 'text-slate-500');
      }
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
      const targetPane = document.getElementById(targetTabId) || document.getElementById('tab-words');
      if (targetPane) targetPane.classList.remove('hidden');

      // Reset Flow Step to 1
      currentStep = 1;
      document.querySelectorAll('.flow-step-btn').forEach(b => {
        const isS1 = parseInt(b.dataset.step) === 1;
        b.classList.toggle('active', isS1);
        b.classList.toggle('border-indigo-600', isS1);
        b.classList.toggle('bg-indigo-50/30', isS1);
        b.classList.toggle('border-slate-200', !isS1);
      });
      document.getElementById('step1-container').classList.remove('hidden');
      document.getElementById('step2-container').classList.add('hidden');
      document.getElementById('step3-container').classList.add('hidden');
      document.getElementById('step4-container').classList.add('hidden');

      // Reset Filter Part to All
      currentFilterPart = 'all';
      document.querySelectorAll('.filter-part-btn').forEach(b => {
        const isAll = b.dataset.part === 'all';
        b.classList.toggle('active', isAll);
        b.classList.toggle('bg-white', isAll);
        b.classList.toggle('shadow-xs', isAll);
        b.classList.toggle('text-slate-800', isAll);
        b.classList.toggle('text-slate-600', !isAll);
      });

      // Load Saved Learned for this lesson
      loadSavedLearned(num);

      // Re-render UI components
      updateFilteredIndices();
      renderCurrentCard();
      currentWordCat = 'all';
      renderWordsGrid();
      renderConjugationLab();
      if (initialFam) setConjFam(initialFam);
      renderPracticeLinks();
      renderLessonHistory();
      renderMockIntro();
      renderReadingHomework();
      renderSentencePicker(false);

      // Reset Homework recordings
      recordedBlobs = {};
      updateCompletedCounter();
      document.getElementById('mergedPlayerBox').classList.add('hidden');

      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (!routing) syncHash(true);
      showToast(`${labelText} 학습 데이터가 성공적으로 로드되었습니다!`, '🚀');
    }

    // --- 과별 주소: …/daiski/#h8 (단원), #verb (특강), #h8/sentences (탭까지) ---
    // 단원을 열면 주소가 바뀌어 새로고침해도 그 단원에 머물고, 링크로 바로 열 수 있다. 브라우저 뒤로 가기로 이전 단원·포털로 돌아간다.
    function defaultTabOf(key) { return LESSONS_DB[key] && LESSONS_DB[key].isSpecial ? 'tab-conjugation' : 'tab-words'; }
    function activeTabId() { const p = document.querySelector('.tab-pane:not(.hidden)'); return p ? p.id : null; }
    function workspaceOpen() { return !document.getElementById('lessonWorkspace').classList.contains('hidden'); }
    function lessonHash(key, tabId) {
      const tab = tabId && tabId !== defaultTabOf(key) ? '/' + tabId.replace(/^tab-/, '') : '';
      return `#${encodeURIComponent(key)}${tab}`;
    }
    // push: 새 기록(단원 이동) / replace: 같은 기록 고치기(탭 전환)
    function syncHash(push) {
      const target = workspaceOpen() ? lessonHash(currentLesson, activeTabId()) : '';
      if ((location.hash || '') === target) return;
      const url = target || (location.pathname + location.search);
      try { history[push ? 'pushState' : 'replaceState'](null, '', url); } catch (e) {}
    }
    function parseHash() {
      const raw = decodeURIComponent((location.hash || '').replace(/^#/, ''));
      if (!raw) return null;
      const [key, tab] = raw.split('/');
      if (!LESSONS_DB[key]) return null;
      const tabId = tab && document.getElementById('tab-' + tab) ? 'tab-' + tab : defaultTabOf(key);
      return { key, tabId };
    }
    function selectTab(tabId) {
      const btn = document.querySelector(`.nav-tab[data-tab="${tabId}"]`);
      if (btn) btn.click();
    }
    // 주소 → 화면 (처음 열 때, 뒤로/앞으로 가기, 주소 직접 입력)
    let routing = false;
    function routeFromHash() {
      const r = parseHash();
      if (r && !lessonLoaded(r.key)) { ensureLesson(r.key).then(routeFromHash, () => {}); return; }
      routing = true;
      try {
        if (!r) { if (workspaceOpen()) returnToPortal(); }
        else if (!workspaceOpen() || String(currentLesson) !== String(r.key)) openLesson(r.key, r.tabId);
        else if (activeTabId() !== r.tabId) selectTab(r.tabId);
      } finally { routing = false; }
      syncHash(false); // 잘못된 탭 이름 등은 실제 화면에 맞게 주소를 고친다
    }
    window.addEventListener('popstate', routeFromHash);
    window.addEventListener('hashchange', routeFromHash);

    // Return to Portal Hub
    function returnToPortal() {
      if (audioTimer) clearTimeout(audioTimer);
      if (nativeAudio) nativeAudio.pause();
      document.getElementById('lessonWorkspace').classList.add('hidden');
      document.getElementById('lessonPortal').classList.remove('hidden');
      renderProgressMarks();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (!routing) syncHash(true);
    }

