// js/portal.js — 포털: 단원·특강 카드 · 카테고리 · 바로가기 줄 · 업데이트 표시 · 삼성 인터넷 안내 (맨 마지막에 불러와 바로 화면을 그림)
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- 상/하 단원 표기 helpers ---
    function lessonBook(d = APP_DATA) { return d.book || '상'; }
    function lessonLabel(d = APP_DATA, key = currentLesson) {
      if (d.isSpecial) return d.shortLabel;
      return d.label || `${key}과`;
    }

    // --- 단원 카드 (상·하): data/lessons/*.js 의 book / card 정보로 자동 생성 ---
    function bookLessons(book) {
      return Object.entries(LESSONS_DB).filter(([, d]) => d.book === book)
        .sort((a, b) => (a[1].lessonNo || 0) - (b[1].lessonNo || 0));
    }
    function renderBookCards() {
      [['상', 'bookSangCards'], ['하', 'bookHaCards']].forEach(([book, boxId]) => {
        const box = document.getElementById(boxId);
        if (!box) return;
        box.innerHTML = '';
        bookLessons(book).forEach(([key, d]) => {
          const c = d.card || {};
          const accent = d.accent || 'orange';
          const el = document.createElement('div');
          el.className = `bg-white rounded-3xl p-6 border-2 ${isNewSince(d.since) ? 'border-rose-300 ring-4 ring-rose-100' : 'border-slate-200'} hover:border-${accent}-500 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group`;
          const points = (c.points || []).map(p => `<li>• ${p}</li>`).join('');
          const audioTag = hasAudioOf(d) ? `🔊 ${d.audioLabel || '원어민 음성'}` : '🔈 TTS 음성';
          el.innerHTML = `
            <div class="space-y-4">
              <div class="flex items-center justify-between">
                <span class="w-12 h-12 rounded-2xl bg-gradient-to-tr ${d.theme} text-white font-extrabold text-xl flex items-center justify-center shadow-md group-hover:scale-105 transition">${d.lessonNo}</span>
                <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-${accent}-50 text-${accent}-700 border border-${accent}-200">${d.badge}</span>
              </div>
              <div>
                <h3 class="text-xl font-bold text-slate-900 group-hover:text-${accent}-600 transition">제 ${d.lessonNo} 과 <span class="text-sm font-bold text-slate-400">(${book})</span>${isNewSince(d.since) ? ' ' + newBadgeHtml('NEW') : ''}</h3>
                <p class="text-xs text-slate-500 mt-1 line-clamp-2 font-jp">${c.summary || d.sample || ''}</p>
              </div>
              <div class="p-3 bg-${accent}-50/50 rounded-2xl border border-${accent}-100 text-xs text-slate-700 space-y-1.5">
                <div class="font-bold text-${accent}-900">💡 핵심 문법 족집게:</div>
                <ul class="space-y-1 text-slate-600 font-jp">${points}</ul>
              </div>
              <div class="flex flex-wrap gap-1.5 text-xs text-slate-500 font-medium">
                <span class="bg-slate-100 px-2.5 py-1 rounded-lg">📖 단문 ${sentenceCountOf(d)}문장</span>
                <span class="bg-slate-100 px-2.5 py-1 rounded-lg">📝 단어 ${wordCountOf(d)}개</span>
                <span class="bg-slate-100 px-2.5 py-1 rounded-lg">${audioTag}</span>
              </div>
            </div>
            <button class="w-full mt-6 py-3 px-4 rounded-2xl bg-${accent}-600 hover:bg-${accent}-700 text-white font-bold text-sm shadow-md transition-all active:scale-95 flex items-center justify-center space-x-1.5">
              <span>${d.label} 마스터하기 입장</span><span>→</span>
            </button>`;
          el.dataset.lessonCard = key;
          el.querySelector('button').onclick = () => openLesson(key);
          box.appendChild(el);
        });
      });
      renderSpecialCards();
      renderProgressMarks();
    }

    // 특강 카드: 모든 특강을 데이터(card: tools/registry.py · content_sang_special.py)로 만든다. 순서는 tools/registry.py 순서
    function renderSpecialCards() {
      const grid = document.getElementById('specialCardsGrid');
      if (!grid) return;
      grid.innerHTML = '';
      Object.entries(LESSONS_DB).filter(([, d]) => d.isSpecial && d.card).forEach(([key, d]) => {
        const c = d.card, accent = d.accent || 'indigo';
        const points = (c.points || []).map(p => `<div>• ${p}</div>`).join('');
        const el = document.createElement('div');
        el.dataset.lessonCard = key;
        el.className = `bg-white rounded-3xl p-5 border-2 border-${accent}-200 hover:border-${accent}-500 shadow-sm hover:shadow-xl transition-all flex flex-col justify-between group`;
        el.innerHTML = `
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="w-11 h-11 shrink-0 rounded-2xl bg-gradient-to-tr ${d.theme} text-white font-extrabold text-xl flex items-center justify-center shadow-md">${d.icon}</span>
              <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-${accent}-50 text-${accent}-800 border border-${accent}-200 text-right">${c.badge || d.badge}</span>
            </div>
            <div><h3 class="text-lg font-extrabold text-slate-900 group-hover:text-${accent}-600 transition">${c.title || d.shortLabel + ' 익히기'}</h3>
              <p class="text-xs text-slate-500 mt-0.5">${c.desc || d.subtitle}</p></div>
            ${points ? `<div class="p-3 bg-${accent}-50/60 rounded-2xl border border-${accent}-100 text-xs text-slate-700 space-y-1 font-jp">${points}</div>` : ''}
          </div>
          <div class="grid grid-cols-2 gap-2 mt-4">
            <button onclick="openLesson('${key}', 'tab-conjugation')" class="py-2.5 px-3 rounded-xl bg-${accent}-600 hover:bg-${accent}-700 text-white font-bold text-xs shadow-sm transition active:scale-95">${c.btnConj || '🔄 활용 집중 연습'}</button>
            <button onclick="openLesson('${key}', 'tab-sentences')" class="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition active:scale-95">${c.btnSent || '📖 문장·단어 학습'}</button>
          </div>`;
        grid.appendChild(el);
      });
    }

    // --- 포털 최상단 3개 카테고리: 다이스키(상) · 다이스키(하) · 단원별 특강 ---
    const PORTAL_CATS = [
      { id: 'sang', icon: '📗', title: '다이스키 (상)', test: d => d.book === '상', grad: 'from-sky-500 to-indigo-600' },
      { id: 'ha', icon: '📙', title: '다이스키 (하)', test: d => d.book === '하', grad: 'from-orange-500 to-rose-600' },
      { id: 'special', icon: '🌟', title: '단원별 특강', test: d => !!d.isSpecial, grad: 'from-amber-500 to-emerald-600' },
    ];
    function currentPortalCat() {
      try { const v = localStorage.getItem('daisuki_portal_cat'); if (PORTAL_CATS.some(c => c.id === v)) return v; } catch (e) {}
      return 'sang';
    }
    function renderPortalCategories() {
      const box = document.getElementById('categoryTiles');
      if (!box) return;
      const cur = currentPortalCat();
      box.innerHTML = '';
      PORTAL_CATS.forEach(cat => {
        const list = Object.values(LESSONS_DB).filter(cat.test);
        const nums = list.filter(d => d.lessonNo).map(d => d.lessonNo).sort((a, b) => a - b);
        const sub = cat.id === 'special' ? `${list.length}개 특강` : `${nums[0]}~${nums[nums.length - 1]}과 · ${list.length}개 단원`;
        const upd = list.some(lessonIsUpdated);
        const on = cur === cat.id;
        const btn = document.createElement('button');
        btn.className = `relative text-left rounded-3xl p-5 border-2 transition-all active:scale-[0.98] ${on ? 'border-transparent text-white shadow-lg bg-gradient-to-br ' + cat.grad : 'bg-white border-slate-200 hover:border-slate-400 text-slate-900 shadow-sm'}`;
        btn.innerHTML = `
          <div class="text-3xl">${cat.icon}</div>
          <div class="text-lg font-extrabold mt-1">${cat.title}</div>
          <div class="text-xs ${on ? 'text-white/85' : 'text-slate-500'} font-semibold">${sub}</div>
          ${upd ? `<span class="absolute top-3 right-3">${newBadgeHtml(list.some(d => isNewSince(d.since)) ? 'NEW' : 'UPDATE')}</span>` : ''}`;
        btn.onclick = () => {
          try { localStorage.setItem('daisuki_portal_cat', cat.id); } catch (e) {}
          renderPortalCategories();
        };
        box.appendChild(btn);
      });
      document.querySelectorAll('#lessonPortal [data-cat]').forEach(sec => sec.classList.toggle('hidden', sec.dataset.cat !== cur));
    }

    // --- 학습 화면 바로가기 줄: 상 / 하 / 특강 (데이터 기반) ---
    function renderQuickSwitcher() {
      const box = document.getElementById('quickSwitcher');
      if (!box) return;
      const btn = (key, text, special) =>
        `<button onclick="openLesson('${key}'${special ? ", 'tab-conjugation'" : ''})" class="lesson-switch-btn px-2.5 py-1 rounded-lg transition whitespace-nowrap text-slate-600 hover:text-indigo-700" data-lesson="${key}">${text}</button>`;
      const group = (label, html) => `<span class="text-slate-400 font-bold shrink-0 pl-1">${label}</span>${html}`;
      box.innerHTML =
        group('상', bookLessons('상').map(([k, d]) => btn(k, d.lessonNo)).join('')) +
        '<span class="text-slate-300 px-1">|</span>' +
        group('하', bookLessons('하').map(([k, d]) => btn(k, d.lessonNo)).join('')) +
        '<span class="text-slate-300 px-1">|</span>' +
        group('특강', Object.entries(LESSONS_DB).filter(([, d]) => d.isSpecial).map(([k, d]) => btn(k, d.icon + d.shortLabel, true)).join(''));
    }
    renderQuickSwitcher();

    // --- 업데이트 표시 (data/changelog.js) ---
    // since / updatedIn 이 "마지막으로 확인한 버전"보다 크면 NEW·UPDATE 표시. 처음 방문이면 직전 버전 기준(최신 업데이트만 표시).
    function latestVersion() {
      return (window.CHANGELOG || []).reduce((m, c) => Math.max(m, c.id), 0);
    }
    function seenVersion() {
      try {
        const v = parseInt(localStorage.getItem('daisuki_seen_version'), 10);
        if (!isNaN(v)) return v;
      } catch (e) {}
      return latestVersion() - 1;
    }
    function isNewSince(v) { return !!v && v > seenVersion(); }
    function newBadgeHtml(text) {
      return `<span class="upd-mark inline-block align-middle px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[10px] font-extrabold tracking-wide">${text}</span>`;
    }
    function lessonIsUpdated(d) { return !!d && (isNewSince(d.since) || isNewSince(d.updatedIn)); }

    function renderUpdateBanner() {
      const box = document.getElementById('updateBanner');
      if (!box) return;
      const seen = seenVersion();
      const fresh = (window.CHANGELOG || []).filter(c => c.id > seen).sort((a, b) => b.id - a.id);
      if (!fresh.length) { box.classList.add('hidden'); box.innerHTML = ''; return; }
      box.className = 'rounded-3xl border-2 border-rose-200 bg-gradient-to-r from-rose-50 to-amber-50 p-5 space-y-3 shadow-sm';
      box.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="font-extrabold text-rose-700 flex items-center gap-2">🆕 새로 업데이트되었어요 <span class="text-xs font-bold text-rose-500">${fresh[0].date}</span></div>
          <button id="updateSeenBtn" class="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition active:scale-95">확인했어요 (표시 끄기)</button>
        </div>
        ${fresh.map(c => `
          <div class="space-y-1">
            <div class="text-sm font-bold text-slate-900">${c.title}</div>
            <ul class="text-xs text-slate-700 space-y-0.5">${c.items.map(i => `<li>• ${i}</li>`).join('')}</ul>
          </div>`).join('')}
        <div class="text-[11px] text-slate-500">빨간 <b>NEW</b> · <b>UPDATE</b> 표시와 활용 연습실의 "🆕 새로 추가된 것" 필터로 바뀐 내용만 골라 볼 수 있습니다.</div>`;
      document.getElementById('updateSeenBtn').onclick = () => {
        try { localStorage.setItem('daisuki_seen_version', String(latestVersion())); } catch (e) {}
        refreshUpdateMarks();
        showToast('업데이트 표시를 껐습니다.', '✅');
      };
    }

    // 특강 카드(정적 HTML)·단원 전환 버튼에 UPDATE / 빨간 점 붙이기
    function markUpdatedButtons() {
      document.querySelectorAll('.upd-dynamic').forEach(el => el.remove());
      Object.entries(LESSONS_DB).forEach(([key, d]) => {
        if (!lessonIsUpdated(d)) return;
        document.querySelectorAll(`.lesson-switch-btn[data-lesson="${key}"]`).forEach(btn => {
          btn.classList.add('relative');
          btn.insertAdjacentHTML('beforeend', '<span class="upd-dynamic absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-rose-500"></span>');
        });
        if (d.isSpecial) {
          const btn = document.querySelector(`#lessonPortal button[onclick^="openLesson('${key}'"]`);
          const title = btn && btn.closest('.group') && btn.closest('.group').querySelector('h3');
          if (title) title.insertAdjacentHTML('beforeend', ` <span class="upd-dynamic">${newBadgeHtml(isNewSince(d.since) ? 'NEW' : 'UPDATE')}</span>`);
        }
      });
    }

    function refreshUpdateMarks() {
      renderUpdateBanner();
      renderBookCards();
      renderPortalCategories();
      markUpdatedButtons();
      if (document.getElementById('conjItemsGrid') && APP_DATA && APP_DATA.conjugationItems) renderConjugationTable();
    }

    refreshUpdateMarks();

    // --- 삼성 인터넷 안내 ---
    // 삼성 인터넷은 웹 TTS를 기기 기본(삼성 한국어) 엔진으로 읽어서 일본어가 한국어 발음으로 섞여 나온다.
    // 웹페이지에서는 엔진을 바꿀 수 없으므로 크롬으로 여는 버튼(안드로이드 intent 링크)을 보여준다.
    function renderBrowserNotice() {
      const box = document.getElementById('browserNotice');
      if (!box || !IS_SAMSUNG_BROWSER) return;
      try { if (localStorage.getItem('daisuki_hide_samsung_notice') === '1') return; } catch (e) {}
      const chromeUrl = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end`;
      box.className = 'rounded-3xl border-2 border-amber-300 bg-amber-50 p-4 space-y-2 shadow-sm';
      box.innerHTML = `
        <div class="font-extrabold text-amber-800 text-sm">📱 삼성 인터넷으로 보고 계세요</div>
        <div class="text-xs text-slate-700 leading-relaxed">삼성 인터넷은 단어·활용형 발음(🔊)을 한국어 음성으로 섞어 읽습니다. 원어민 음성이 없는 발음 듣기는 <b>크롬</b>에서 정확하게 나옵니다.</div>
        <div class="flex flex-wrap gap-2">
          <a href="${chromeUrl}" class="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm">크롬으로 열기</a>
          <button id="hideSamsungNotice" class="px-4 py-2 rounded-xl bg-white border border-amber-300 text-amber-800 text-xs font-bold">다시 보지 않기</button>
        </div>`;
      document.getElementById('hideSamsungNotice').onclick = () => {
        try { localStorage.setItem('daisuki_hide_samsung_notice', '1'); } catch (e) {}
        box.className = 'hidden';
        box.innerHTML = '';
      };
    }
    renderBrowserNotice();
