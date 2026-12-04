// js/core.js — 기본: 단원 데이터 불러오기(ensureLesson) · 공통 상태 · 학습자(이름) · 진도·점수 기록
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- Master Data Injected from Server ---
    const LESSONS_DB = window.LESSONS_DB;
    const FURIGANA_MAP = window.FURIGANA_MAP;
    const AUDIO_SOURCES = window.AUDIO_SOURCES;

    // --- 단원 데이터는 열 때 불러온다 ---
    // 처음에는 data/lessons_index.js 의 요약(stub: true — 제목·카드·개수만)만 있다.
    // 단원을 열면 그 단원의 data 파일(<script>)을 불러와 LESSONS_DB[키]가 전체 데이터로 바뀐다.
    const lessonLoading = {};
    function lessonLoaded(key) { const d = LESSONS_DB[key]; return !!d && !d.stub; }
    function ensureLesson(key) {
      if (lessonLoaded(key)) return Promise.resolve(LESSONS_DB[key]);
      if (!LESSONS_DB[key]) return Promise.reject(new Error('no lesson ' + key));
      if (!lessonLoading[key]) {
        const file = LESSONS_DB[key].file;
        lessonLoading[key] = new Promise((resolve, reject) => {
          const el = document.createElement('script');
          el.src = file;
          el.onload = () => lessonLoaded(key) ? resolve(LESSONS_DB[key]) : reject(new Error('bad data ' + file));
          el.onerror = () => reject(new Error('load failed ' + file));
          document.head.appendChild(el);
        }).then(d => { ttsReadingMap = null; return d; }, e => {
          delete lessonLoading[key];
          showToast('단원 데이터를 불러오지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.', '⚠️');
          throw e;
        });
      }
      return lessonLoading[key];
    }
    // 요약·전체 데이터 어느 쪽이든 개수를 알려 준다 (포털 카드·진도 표시용)
    function sentenceCountOf(d) { return d.sentences ? d.sentences.length : (d.sentenceCount || 0); }
    function wordCountOf(d) { return d.words ? d.words.length : (d.wordCount || 0); }
    function hasAudioOf(d) { return d.sentences ? d.sentences.some(s => s.audio) : !!d.hasAudio; }

    // --- State Variables ---
    let currentLesson = null; // 아직 연 단원 없음 (포털)
    let APP_DATA = null;
    let sentences = [];
    let words = [];
    let readingPassage = null;

    let currentStep = 1;
    let currentCardIndex = 0;
    let learnedSentenceIds = new Set();
    let audioPlaybackRate = 1.0;
    let autoPlayEnabled = true;
    let currentFilterPart = 'all'; // all, 1, 2, unlearned
    let filteredIndices = [];
    let audioTimer = null;

    // --- 학습자 구분 (이 기기 안에서만) ---
    // 이름만으로 학습자를 나눠 암기 기록을 따로 저장한다. 비밀번호·서버 없음, 다른 기기와 연결되지 않음.
    // 저장: daisuki_users_list = { 이름: { name, createdAt } }, daisuki_active_user = 현재 이름
    let currentUserName = '';
    let currentUserId = '';

    function loadUsers() {
      try { return JSON.parse(localStorage.getItem('daisuki_users_list') || '{}') || {}; } catch (e) { return {}; }
    }
    function saveUsers(users) {
      try { localStorage.setItem('daisuki_users_list', JSON.stringify(users)); } catch (e) {}
    }

    function initUserSystem() {
      const users = loadUsers();
      // 예전 버전에서 저장한 비밀번호 값은 더 이상 쓰지 않으므로 지운다 (이름·기록은 그대로)
      if (Object.values(users).some(u => u && 'passHash' in u)) {
        Object.values(users).forEach(u => { if (u) delete u.passHash; });
        saveUsers(users);
      }
      try {
        const activeUser = localStorage.getItem('daisuki_active_user');
        if (activeUser && users[activeUser]) {
          currentUserName = users[activeUser].name;
          currentUserId = activeUser;
        }
      } catch (e) {}
      updateUserUI();
    }

    function updateUserUI() {
      const portalUserNameText = document.getElementById('portalUserNameText');
      const workspaceUserNameText = document.getElementById('workspaceUserNameText');
      const modalCurrentUserName = document.getElementById('modalCurrentUserName');
      const modalLogoutBtn = document.getElementById('modalLogoutBtn');
      const sheetNameInput = document.getElementById('studentNameInput');

      if (currentUserName) {
        if (portalUserNameText) portalUserNameText.textContent = `${currentUserName} 님 (학습자 변경)`;
        if (workspaceUserNameText) workspaceUserNameText.textContent = `👤 ${currentUserName} 님`;
        if (modalCurrentUserName) modalCurrentUserName.textContent = currentUserName;
        if (modalLogoutBtn) modalLogoutBtn.classList.remove('hidden');
        if (sheetNameInput) sheetNameInput.value = currentUserName;
      } else {
        if (portalUserNameText) portalUserNameText.textContent = `학습자 선택 (이름)`;
        if (workspaceUserNameText) workspaceUserNameText.textContent = `👤 학습자 선택`;
        if (modalCurrentUserName) modalCurrentUserName.textContent = `게스트 (이름 없음)`;
        if (modalLogoutBtn) modalLogoutBtn.classList.add('hidden');
      }
      renderQuickUserList();
      renderProgressMarks();
    }

    function renderQuickUserList() {
      const listDiv = document.getElementById('quickUserList');
      if (!listDiv) return;
      listDiv.innerHTML = '';
      const userKeys = Object.keys(loadUsers());
      if (userKeys.length === 0) {
        listDiv.innerHTML = '<span class="text-xs text-slate-400">아직 저장된 이름이 없습니다. 아래에 이름을 입력하세요.</span>';
        return;
      }
      userKeys.forEach(name => {
        const btn = document.createElement('button');
        btn.className = `px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
          name === currentUserName ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 border-slate-200'
        }`;
        btn.textContent = name;
        btn.onclick = () => selectUser(name);
        listDiv.appendChild(btn);
      });
    }

    // 이름으로 학습자 전환 (없는 이름이면 새로 추가)
    function selectUser(rawName) {
      const name = (rawName || '').trim();
      if (!name) {
        showToast('이름을 입력해 주세요.', '⚠️');
        return;
      }
      const users = loadUsers();
      const isNew = !users[name];
      if (isNew) {
        users[name] = { name, createdAt: new Date().toISOString() };
        saveUsers(users);
      }
      try { localStorage.setItem('daisuki_active_user', name); } catch (e) {}
      currentUserName = name;
      currentUserId = name;
      const nameInput = document.getElementById('modalInputName');
      if (nameInput) nameInput.value = '';
      updateUserUI();
      loadSavedLearned(currentLesson);
      closeUserModal();
      showToast(isNew ? `[${name}] 님 기록을 새로 시작합니다.` : `${name} 님으로 전환했습니다.`, isNew ? '🎉' : '✅');
    }

    function logoutUser() {
      try {
        localStorage.removeItem('daisuki_active_user');
      } catch (e) {}
      currentUserName = '';
      currentUserId = '';
      updateUserUI();
      loadSavedLearned(currentLesson);
      closeUserModal();
      showToast('게스트로 전환했습니다. (이름별 기록은 그대로 남아 있습니다)', 'ℹ️');
    }

    function openUserModal() {
      const modal = document.getElementById('userLoginModal');
      if (modal) modal.classList.remove('hidden');
      renderQuickUserList();
    }

    function closeUserModal() {
      const modal = document.getElementById('userLoginModal');
      if (modal) modal.classList.add('hidden');
    }

    // Load saved learned sentences (separated by User ID)
    function loadSavedLearned(lessonId) {
      try {
        const storageKey = learnedKey(lessonId);
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          learnedSentenceIds = new Set(JSON.parse(saved));
        } else {
          learnedSentenceIds = new Set();
        }
      } catch (e) {
        learnedSentenceIds = new Set();
      }
      updateLearnedCounter();
    }

    function saveLearned() {
      try {
        const storageKey = learnedKey(currentLesson);
        localStorage.setItem(storageKey, JSON.stringify(Array.from(learnedSentenceIds)));
      } catch (e) {}
      updateLearnedCounter();
    }

    function updateLearnedCounter() {
      const el = document.getElementById('learnedCount');
      if (el) el.textContent = learnedSentenceIds.size;
      const totalEl = document.getElementById('totalSentenceCount');
      if (totalEl) totalEl.textContent = sentences.length;
      const gridText = document.getElementById('gridProgressText');
      if (gridText) gridText.textContent = `${learnedSentenceIds.size}/${sentences.length}`;
      renderJumpGrid();
    }

    // --- 진도·점수 기록 (학습자별, 이 기기에만 저장) ---
    // daisuki_progress_<단원>[_u_<이름>] = { word: {last,best,count,at}, mock: {...}, conj: {right,total} }
    function progressKey(lessonId) {
      return currentUserId ? `daisuki_progress_${lessonId}_u_${currentUserId}` : `daisuki_progress_${lessonId}`;
    }
    function learnedKey(lessonId) {
      return currentUserId ? `daisuki_learned_${lessonId}_u_${currentUserId}` : `daisuki_learned_${lessonId}`;
    }
    function loadProgress(lessonId) {
      try { return JSON.parse(localStorage.getItem(progressKey(lessonId)) || '{}') || {}; } catch (e) { return {}; }
    }
    function saveProgress(lessonId, p) {
      try { localStorage.setItem(progressKey(lessonId), JSON.stringify(p)); } catch (e) {}
    }
    // 단어 퀴즈·모의고사 점수 (100점 만점)
    function recordScore(kind, score) {
      const p = loadProgress(currentLesson);
      const r = p[kind] || { best: 0, count: 0 };
      r.last = score;
      r.best = Math.max(r.best || 0, score);
      r.count = (r.count || 0) + 1;
      const now = new Date();
      r.at = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`; // 기기 시간 기준 날짜
      p[kind] = r;
      saveProgress(currentLesson, p);
      renderProgressMarks();
    }
    // 활용 퀴즈·타이핑: 문제마다 정답 여부 누적
    function recordConjAnswer(ok) {
      const p = loadProgress(currentLesson);
      const c = p.conj || { right: 0, total: 0 };
      c.total++;
      if (ok) c.right++;
      p.conj = c;
      saveProgress(currentLesson, p);
    }
    function learnedCountOf(lessonId) {
      try { return (JSON.parse(localStorage.getItem(learnedKey(lessonId)) || '[]') || []).length; } catch (e) { return 0; }
    }
    // 진도 요약 (포털 카드용). 기록이 하나도 없으면 빈 문자열
    function progressChips(lessonId) {
      const d = LESSONS_DB[lessonId];
      if (!d) return '';
      const p = loadProgress(lessonId);
      const chips = [];
      const learned = learnedCountOf(lessonId);
      if (learned) chips.push(`✅ 단문 ${learned}/${sentenceCountOf(d)}`);
      if (p.word) chips.push(`📝 단어 퀴즈 최고 ${p.word.best}점`);
      if (p.conj && p.conj.total) chips.push(`🔄 활용 정답률 ${Math.round(p.conj.right * 100 / p.conj.total)}% (${p.conj.total}문제)`);
      if (p.mock) chips.push(`🎯 모의고사 최고 ${p.mock.best}점`);
      return chips.map(c => `<span class="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg">${c}</span>`).join('');
    }
    // 포털 카드마다 "내 진도" 줄을 붙인다 (상·하권 카드와 특강 카드)
    function renderProgressMarks() {
      document.querySelectorAll('.progress-line').forEach(el => el.remove());
      Object.keys(LESSONS_DB).forEach(key => {
        let card = document.querySelector(`#lessonPortal [data-lesson-card="${key}"]`);
        if (!card) {
          const btn = document.querySelector(`#lessonPortal button[onclick^="openLesson('${key}'"]`);
          card = btn && btn.closest('.group');
        }
        const html = progressChips(key);
        if (!card || !card.firstElementChild || !html) return;
        const div = document.createElement('div');
        div.className = 'progress-line flex flex-wrap gap-1.5 text-[11px] font-bold';
        div.innerHTML = `<span class="text-slate-500 py-0.5">내 진도</span>${html}`;
        card.firstElementChild.appendChild(div);
      });
      renderLessonHistory();
    }
    // 학습 화면: 모의고사 시작 화면에 지난 기록
    function renderLessonHistory() {
      const el = document.getElementById('mockHistoryText');
      if (!el || !APP_DATA) return;
      const m = loadProgress(currentLesson).mock;
      el.textContent = m ? `지난 기록: 최근 ${m.last}점 · 최고 ${m.best}점 · ${m.count}회 응시 (${m.at})` : '아직 응시 기록이 없습니다.';
    }

    function showToast(msg, icon) {
      icon = icon || 'ℹ️';
      const toast = document.getElementById('toastNotification');
      const msgEl = document.getElementById('toastMessage');
      const iconEl = document.getElementById('toastIcon');
      if (!toast || !msgEl) return;
      msgEl.textContent = msg;
      if (iconEl) iconEl.textContent = icon;
      toast.classList.remove('translate-y-20', 'opacity-0');
      setTimeout(() => {
        toast.classList.add('translate-y-20', 'opacity-0');
      }, 3500);
    }

