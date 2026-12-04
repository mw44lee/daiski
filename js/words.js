// js/words.js — 단어 탭: 단어장 · 단어 퀴즈
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- TAB 3: Words Engine ---
    let wordMode = 'cards';
    let currentWordCat = 'all';

    function renderWordsGrid() {
      const grid = document.getElementById('wordsGrid');
      const filterBox = document.getElementById('wordCategoryFilters');
      if (!grid || !filterBox) return;

      const cats = ['all', ...Array.from(new Set(words.map(w => w.category)))];
      filterBox.innerHTML = '';
      cats.forEach(c => {
        const btn = document.createElement('button');
        const count = c === 'all' ? words.length : words.filter(w => w.category === c).length;
        const isActive = currentWordCat === c;
        btn.className = `word-cat-btn px-3 py-1 rounded-full text-xs transition ${
          isActive ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-200 text-slate-700 font-medium hover:bg-slate-300'
        }`;
        btn.textContent = `${c === 'all' ? '전체' : c} (${count})`;
        btn.onclick = () => {
          currentWordCat = c;
          renderWordsGrid();
        };
        filterBox.appendChild(btn);
      });

      grid.innerHTML = '';
      const filtered = words.filter(w => {
        if (currentWordCat === 'all') return true;
        return w.category === currentWordCat;
      });

      filtered.forEach((w) => {
        const card = document.createElement('div');
        card.className = 'p-4 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-md hover:border-indigo-200 transition space-y-2 flex flex-col justify-between';
        card.innerHTML = `
          <div>
            <div class="flex items-center justify-between text-xs text-slate-400 mb-1">
              <span class="bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-medium">${w.category}</span>
              <button class="word-speak-btn text-indigo-500 hover:text-indigo-700 p-1" title="발음 듣기">🔊</button>
            </div>
            <div class="text-lg font-bold text-slate-900 mb-0.5">${w.kr}</div>
          </div>
          <div class="pt-2 border-t border-slate-100 flex items-baseline justify-between">
            <span class="text-xl font-bold font-jp text-indigo-950">${w.kanji !== '-' ? w.kanji : w.hira}</span>
            <span class="text-xs font-jp text-indigo-600 font-medium">${w.hira}</span>
          </div>
        `;
        card.querySelector('.word-speak-btn').onclick = (e) => {
          e.stopPropagation();
          speakTTS(w.kanji !== '-' ? w.kanji : w.hira);
        };
        grid.appendChild(card);
      });
    }

    // Word Quiz Mode
    let wquizIdx = 0;
    let wquizScoreVal = 0;
    let wquizList = [];

    let wordQuizTemplate = null; // 완료 화면이 퀴즈 화면을 덮어쓰므로 처음 모양을 보관했다가 다시 시작할 때 되돌린다
    function startWordQuiz() {
      const box = document.getElementById('wordQuizContainer');
      if (wordQuizTemplate === null) wordQuizTemplate = box.innerHTML;
      else if (!document.getElementById('wquizBadge')) {
        box.innerHTML = wordQuizTemplate;
        document.getElementById('wquizNextBtn').onclick = () => { wquizIdx++; renderWordQuizQuestion(); };
      }
      wquizIdx = 0;
      wquizScoreVal = 0;
      wquizList = [...words].sort(() => Math.random() - 0.5).slice(0, 10);
      renderWordQuizQuestion();
    }

    function renderWordQuizQuestion() {
      if (wquizIdx >= wquizList.length) {
        showWordQuizFinal();
        return;
      }
      const w = wquizList[wquizIdx];
      document.getElementById('wquizBadge').textContent = `단어 퀴즈 ${wquizIdx + 1} / ${wquizList.length}`;
      document.getElementById('wquizScore').textContent = `점수: ${wquizScoreVal * 10}점`;
      document.getElementById('wquizQuestion').textContent = w.kr;
      document.getElementById('wquizCatBadge').textContent = w.category;

      const optsContainer = document.getElementById('wquizOptions');
      optsContainer.innerHTML = '';
      document.getElementById('wquizFeedback').classList.add('hidden');

      const correctText = w.kanji !== '-' ? `${w.kanji} (${w.hira})` : w.hira;
      const wrongList = words.filter(x => x.kr !== w.kr)
        .sort(() => Math.random() - 0.5).slice(0, 3)
        .map(x => x.kanji !== '-' ? `${x.kanji} (${x.hira})` : x.hira);

      const allOpts = [
        { text: correctText, isCorrect: true, word: w },
        ...wrongList.map(t => ({ text: t, isCorrect: false, word: w }))
      ].sort(() => Math.random() - 0.5);

      allOpts.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'wquiz-btn w-full p-3.5 text-left rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition font-jp font-semibold text-slate-800 text-base flex items-center space-x-2';
        btn.innerHTML = `<span class="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-sans font-bold text-xs">${idx + 1}</span><span>${opt.text}</span>`;

        btn.onclick = () => {
          document.querySelectorAll('.wquiz-btn').forEach(b => b.disabled = true);
          speakTTS(w.kanji !== '-' ? w.kanji : w.hira);

          if (opt.isCorrect) {
            btn.classList.add('border-emerald-500', 'bg-emerald-50', 'text-emerald-900');
            wquizScoreVal++;
            document.getElementById('wquizScore').textContent = `점수: ${wquizScoreVal * 10}점`;
            showWQuizFeedback(true, `정답입니다! [${w.kr}] = ${correctText}`);
          } else {
            btn.classList.add('border-rose-500', 'bg-rose-50', 'text-rose-900');
            document.querySelectorAll('.wquiz-btn').forEach(b => {
              if (b.innerText.includes(w.hira)) b.classList.add('border-emerald-500', 'bg-emerald-50');
            });
            showWQuizFeedback(false, `오답입니다. 정답은 [${correctText}] 입니다.`);
          }
        };
        optsContainer.appendChild(btn);
      });
    }

    function showWQuizFeedback(isCorrect, exp) {
      const fb = document.getElementById('wquizFeedback');
      fb.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'bg-rose-50', 'border-rose-200');
      const title = document.getElementById('wquizFeedbackTitle');
      const detail = document.getElementById('wquizFeedbackDetail');

      if (isCorrect) {
        fb.classList.add('bg-emerald-50', 'border-emerald-200');
        title.innerHTML = '<span class="text-emerald-700 font-bold">⭕ 정답!</span>';
      } else {
        fb.classList.add('bg-rose-50', 'border-rose-200');
        title.innerHTML = '<span class="text-rose-700 font-bold">❌ 오답</span>';
      }
      detail.textContent = exp;
    }

    function showWordQuizFinal() {
      recordScore('word', wquizScoreVal * 10);
      const best = (loadProgress(currentLesson).word || {}).best || 0;
      const container = document.getElementById('wordQuizContainer');
      container.innerHTML = `
        <div class="bg-white rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto border border-slate-200">
          <div class="text-4xl">🏆</div>
          <h3 class="text-2xl font-bold text-slate-900">${lessonLabel()} 단어 퀴즈 완료!</h3>
          <div class="text-4xl font-extrabold text-indigo-600">${wquizScoreVal * 10}점 / 100점</div>
          <p class="text-xs text-slate-500">10문제 중 ${wquizScoreVal}문제를 맞히셨습니다. (이 단원 최고 ${best}점)</p>
          <button onclick="startWordQuiz()" class="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow hover:bg-indigo-700 transition">
            다시 도전하기
          </button>
        </div>
      `;
    }

