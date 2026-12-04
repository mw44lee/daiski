// js/sentences.js — 단문 탭: 1~4단계 (카드 · 4지선다 · 빈칸 · 문장 쓰기)
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- STEP 1: Render Card ---
    function renderCurrentCard() {
      if (filteredIndices.length === 0) updateFilteredIndices();
      const actualIdx = filteredIndices[currentCardIndex];
      const s = sentences[actualIdx];
      if (!s) return;

      document.getElementById('cardIndexBadge').textContent = `문장 ${currentCardIndex + 1} / ${filteredIndices.length} (전체 ${s.id}번)`;
      document.getElementById('step1PartBadge').textContent = s.part === 1 ? '단문표현-1' : '단문표현-2';
      document.getElementById('cardKorean').textContent = s.kr;

      const cardJa = document.getElementById('cardJapanese');
      cardJa.innerHTML = renderRubyFromText(s.ja, s.hira);
      document.getElementById('cardHiragana').textContent = s.hira;
      document.getElementById('cardGrammar').textContent = s.grammar;

      const isLearned = learnedSentenceIds.has(s.id);
      document.getElementById('learnCheckIcon').textContent = isLearned ? '✅' : '⚪';
      document.getElementById('learnCheckText').textContent = isLearned ? '암기 완료!' : '암기 체크';

      // 단문 탭이 보일 때만 자동 재생 (단원을 열면 단어 탭이 먼저 나오므로 뒤에서 소리가 나지 않게)
      const sentencePane = document.getElementById('tab-sentences');
      if (autoPlayEnabled && sentencePane && !sentencePane.classList.contains('hidden')) {
        playSentenceAudio(actualIdx);
      }
    }

    function renderJumpGrid() {
      const grid = document.getElementById('sentenceJumpGrid');
      if (!grid) return;
      grid.innerHTML = '';
      sentences.forEach((s, idx) => {
        const btn = document.createElement('button');
        const isLearned = learnedSentenceIds.has(s.id);
        const isCurrent = filteredIndices[currentCardIndex] === idx;
        btn.className = `py-1.5 text-xs font-bold rounded-lg border transition ${
          isCurrent ? 'ring-2 ring-indigo-600 bg-indigo-600 text-white' :
          isLearned ? 'bg-emerald-50 text-emerald-700 border-emerald-300' :
          'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
        }`;
        btn.textContent = idx + 1;
        btn.onclick = () => {
          const targetPos = filteredIndices.indexOf(idx);
          if (targetPos !== -1) {
            currentCardIndex = targetPos;
          } else {
            currentFilterPart = 'all';
            document.querySelectorAll('.filter-part-btn').forEach(b => {
              b.classList.toggle('active', b.dataset.part === 'all');
              b.classList.toggle('bg-white', b.dataset.part === 'all');
            });
            updateFilteredIndices();
            currentCardIndex = idx;
          }
          renderCurrentCard();
          renderJumpGrid();
        };
        grid.appendChild(btn);
      });
    }

    // --- STEP 2: 4-Choice Drill ---
    let quizCurrentIdx = 0;
    function renderQuizQuestion() {
      if (filteredIndices.length === 0) updateFilteredIndices();
      const actualIdx = filteredIndices[quizCurrentIdx % filteredIndices.length];
      const correct = sentences[actualIdx];

      document.getElementById('quizBadge').textContent = `객관식 퀴즈 ${quizCurrentIdx + 1} / ${filteredIndices.length}`;
      document.getElementById('quizQuestion').textContent = correct.kr;

      const distractors = generateSentenceDistractors(correct);
      const allOptions = [
        { text: correct.ja, isCorrect: true, exp: '정답입니다! ' + correct.grammar },
        ...distractors
      ].sort(() => Math.random() - 0.5);

      const optsContainer = document.getElementById('quizOptions');
      optsContainer.innerHTML = '';
      document.getElementById('quizFeedback').classList.add('hidden');

      allOptions.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'quiz-opt-btn w-full p-4 text-left rounded-2xl border-2 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition text-slate-800 font-jp font-medium text-base flex items-start space-x-3';
        btn.innerHTML = `<span class="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-sans font-bold text-xs shrink-0 mt-0.5">${String.fromCharCode(65 + idx)}</span><span class="flex-1">${opt.text}</span>`;

        btn.onclick = () => {
          document.querySelectorAll('.quiz-opt-btn').forEach(b => b.disabled = true);
          if (opt.isCorrect) {
            btn.classList.add('border-emerald-500', 'bg-emerald-50', 'text-emerald-900');
            showQuizFeedback(true, opt.exp);
            learnedSentenceIds.add(correct.id);
            saveLearned();
          } else {
            btn.classList.add('border-rose-500', 'bg-rose-50', 'text-rose-900');
            document.querySelectorAll('.quiz-opt-btn').forEach(b => {
              if (b.innerText.includes(correct.ja)) b.classList.add('border-emerald-500', 'bg-emerald-50');
            });
            showQuizFeedback(false, opt.exp || '오답입니다. 문형과 조사를 다시 확인하세요.');
          }
        };
        optsContainer.appendChild(btn);
      });

      if (autoPlayEnabled) {
        playSentenceAudio(actualIdx);
      }
    }

    function generateSentenceDistractors(s) {
      const list = [];
      const ja = s.ja;

      if (String(currentLesson) === '12') {
        if (ja.includes('買います')) list.push({ text: ja.replace('買います', '買きます'), isCorrect: false, exp: '동사 활용 오류: 買う는 1그룹이므로 い단 買います입니다.' });
        if (ja.includes('行きます')) list.push({ text: ja.replace('行きます', '行ちます'), isCorrect: false, exp: '동사 활용 오류: 行く는 き단 行きます입니다.' });
        if (ja.includes('へ')) list.push({ text: ja.replace('へ', 'で'), isCorrect: false, exp: '조사 오류: 방향/목적지에는 조사 へ를 씁니다.' });
        if (ja.includes('で')) list.push({ text: ja.replace('で', 'に'), isCorrect: false, exp: '조사 오류: 수단/방법에는 조사 で를 씁니다.' });
      } else if (String(currentLesson) === '13') {
        if (ja.includes('有名に なりました')) list.push({ text: ja.replace('有名に なりました', '有名く なりました'), isCorrect: false, exp: '함정! 有名だ는 な형용사이므로 有名に なりました입니다.' });
        if (ja.includes('上手に なりました')) list.push({ text: ja.replace('上手に なりました', '上手く なりました'), isCorrect: false, exp: '함정! 上手だ는 な형용사이므로 上手に なりました입니다.' });
        if (ja.includes('難しく なりました')) list.push({ text: ja.replace('難しく なりました', '難しに なりました'), isCorrect: false, exp: '함정! 難しい는 い형용사이므로 難しく なりました입니다.' });
        if (ja.includes('よく なりました')) list.push({ text: ja.replace('よく なりました', 'いいに なりました'), isCorrect: false, exp: '함정! いい의 활용형은 よい이므로 よく なりました입니다.' });
        if (ja.includes('何か ありますか')) list.push({ text: ja.replace('何か ありますか', '何が ありますか'), isCorrect: false, exp: '함정! "무언가 있습니까?"는 조사 없이 何か ありますか입니다.' });
        if (ja.includes('誰か いますか')) list.push({ text: ja.replace('誰か いますか', '誰が いますか'), isCorrect: false, exp: '함정! "누군가 있습니까?"는 誰か いますか입니다.' });
      } else if (String(currentLesson) === '14') {
        if (ja.includes('行きたいです')) list.push({ text: ja.replace('行きたいです', '行くたいです'), isCorrect: false, exp: '함정! 〜たい입니다 앞에는 ます형 어간(行き)이 와야 합니다.' });
        if (ja.includes('飲みませんか')) list.push({ text: ja.replace('飲みませんか', '飲むませんか'), isCorrect: false, exp: '함정! 권유형 〜ませんか 앞에는 ます형 어간(飲み)이 옵니다.' });
        if (ja.includes('食べましょう')) list.push({ text: ja.replace('食べましょう', '食べるましょう'), isCorrect: false, exp: '함정! 제안형 〜ましょう 앞에는 ます형 어간(食べ)이 옵니다.' });
        if (ja.includes('コーヒーに します')) list.push({ text: ja.replace('コーヒーに します', 'コーヒーを します'), isCorrect: false, exp: '함정! 선택·결정에는 조사 に します를 씁니다.' });
      } else if (String(currentLesson) === '15') {
        if (ja.includes('やすい')) list.push({ text: ja.replace('やすい', 'にくい'), isCorrect: false, exp: '함정! 〜やすい는 "하기 쉽다", 〜にくい는 "하기 어렵다"입니다.' });
        if (ja.includes('にくい')) list.push({ text: ja.replace('にくい', 'やすい'), isCorrect: false, exp: '함정! 〜にくい는 "하기 어렵다", 〜やすい는 "하기 쉽다"입니다.' });
        if (ja.includes('ながら')) list.push({ text: ja.replace('ながら', 'すぎて'), isCorrect: false, exp: '함정! 동시동작 "~하면서"는 ます형 어간 + ながら입니다.' });
        if (ja.includes('すぎました')) list.push({ text: ja.replace('すぎました', 'やすいです'), isCorrect: false, exp: '함정! "너무 많이 ~했습니다"는 ます형 어간 + すぎました입니다.' });
        if (ja.includes('だから')) list.push({ text: ja.replace('だから', 'くて'), isCorrect: false, exp: '함정! 명사·な형용사 뒤에 이유의 から가 올 때는 だから가 됩니다.' });
        if (ja.includes('方')) list.push({ text: ja.replace('方', 'ながら'), isCorrect: false, exp: '함정! "~하는 법(방법)"은 ます형 어간 + 方(かた)입니다.' });
      } else if (currentLesson === 'h1') {
        const TE_TRAPS = [
          ['待って', '待いて', '함정! 待つ(つ로 끝남)는 っ+て ➔ 待って입니다.'],
          ['会って', '会いて', '함정! 会う(う로 끝남)는 っ+て ➔ 会って입니다.'],
          ['撮って', '撮りて', '함정! 撮る(1그룹 る)는 っ+て ➔ 撮って입니다.'],
          ['帰って', '帰て', '함정! 帰る는 예외 1그룹이라 帰って입니다 (帰て ✕).'],
          ['行って', '行いて', '함정! 行く는 예외로 行って입니다 (行いて ✕).'],
          ['飲んで', '飲みて', '함정! む로 끝나는 동사는 ん+で ➔ 飲んで입니다.'],
          ['遊んで', '遊びて', '함정! ぶ로 끝나는 동사는 ん+で ➔ 遊んで입니다.'],
          ['書いて', '書って', '함정! く로 끝나는 동사는 い+て ➔ 書いて입니다.'],
          ['泳いで', '泳いて', '함정! ぐ로 끝나는 동사는 い+で ➔ 泳いで입니다.'],
          ['話して', '話いて', '함정! す로 끝나는 동사는 し+て ➔ 話して입니다.'],
          ['見て', '見って', '함정! 2그룹 동사는 る를 떼고 て ➔ 見て입니다.'],
          ['勉強して', '勉強しって', '함정! する ➔ して입니다.'],
          ['おいしくて', 'おいしいで', '함정! い형용사 て형은 い ➔ くて: おいしくて입니다.'],
          ['暑くて', '暑いで', '함정! い형용사 て형은 い ➔ くて: 暑くて입니다.'],
          ['まじめで', 'まじめくて', '함정! な형용사 て형은 だ ➔ で: まじめで입니다.'],
          ['便利で', '便利くて', '함정! な형용사 て형은 だ ➔ で: 便利で입니다.'],
          ['会社員で', '会社員て', '함정! 명사 て형은 명사 + で입니다.'],
        ];
        TE_TRAPS.forEach(([ok, ng, exp]) => {
          if (ja.includes(ok)) list.push({ text: ja.replace(ok, ng), isCorrect: false, exp });
        });
      }

      let attempts = 0;
      while (list.length < 3 && attempts < 20) {
        attempts++;
        const rand = sentences[Math.floor(Math.random() * sentences.length)];
        if (rand.id !== s.id && !list.some(d => d.text === rand.ja)) {
          list.push({ text: rand.ja, isCorrect: false, exp: `이 문장은 "${rand.kr}"의 뜻입니다.` });
        }
      }
      return list.slice(0, 3);
    }

    function showQuizFeedback(isCorrect, exp) {
      const fb = document.getElementById('quizFeedback');
      fb.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'bg-rose-50', 'border-rose-200');
      const title = document.getElementById('quizFeedbackTitle');
      const detail = document.getElementById('quizFeedbackDetail');

      if (isCorrect) {
        fb.classList.add('bg-emerald-50', 'border-emerald-200');
        title.innerHTML = '<span class="text-emerald-700 font-bold">⭕ 정답입니다! 아주 잘 하셨습니다.</span>';
      } else {
        fb.classList.add('bg-rose-50', 'border-rose-200');
        title.innerHTML = '<span class="text-rose-700 font-bold">❌ 아쉽네요! 다시 한 번 확인해 보세요.</span>';
      }
      detail.textContent = exp;
    }

    // --- STEP 3: Cloze Blank ---
    let clozeCurrentIdx = 0;
    function renderClozeQuestion() {
      if (filteredIndices.length === 0) updateFilteredIndices();
      const actualIdx = filteredIndices[clozeCurrentIdx % filteredIndices.length];
      const s = sentences[actualIdx];

      document.getElementById('clozeBadge').textContent = `빈칸 훈련 ${clozeCurrentIdx + 1} / ${filteredIndices.length}`;
      document.getElementById('clozeKr').textContent = s.kr;
      document.getElementById('clozePrompt').textContent = s.blankQ;
      document.getElementById('clozeInput').value = '';
      document.getElementById('clozeHintText').classList.add('hidden');
      document.getElementById('clozeFeedback').classList.add('hidden');

      if (autoPlayEnabled) {
        playSentenceAudio(actualIdx);
      }
    }

    function checkClozeAnswer() {
      const actualIdx = filteredIndices[clozeCurrentIdx % filteredIndices.length];
      const s = sentences[actualIdx];
      const input = document.getElementById('clozeInput').value.trim();
      const target = s.blankWord.replace(/\s+/g, '');
      const cleanInput = input.replace(/\s+/g, '');

      const fb = document.getElementById('clozeFeedback');
      fb.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'bg-rose-50', 'border-rose-200');
      const title = document.getElementById('clozeFeedbackTitle');
      const corr = document.getElementById('clozeFeedbackCorrect');
      const gram = document.getElementById('clozeFeedbackGrammar');

      const isMatch = (cleanInput === target || cleanInput === s.ja.replace(/\s+/g, '') || (input.length > 1 && s.ja.includes(input)));

      if (isMatch) {
        fb.classList.add('bg-emerald-50', 'border-emerald-200');
        title.innerHTML = '<span class="text-emerald-700 font-bold">⭕ 정답입니다!</span>';
        learnedSentenceIds.add(s.id);
        saveLearned();
      } else {
        fb.classList.add('bg-rose-50', 'border-rose-200');
        title.innerHTML = '<span class="text-rose-700 font-bold">❌ 아쉬워요! 아래 정답을 확인하세요.</span>';
      }
      corr.textContent = `정답 빈칸: ${s.blankWord} (전체 문장: ${s.ja})`;
      gram.textContent = `핵심 포인트: ${s.grammar}`;
    }

    // --- STEP 4: Full Sentence Writing ---
    let writeCurrentIdx = 0;
    let writeMode = 'blocks';
    let currentAssembledWords = [];
    let currentAvailableWords = [];

    function renderWriteQuestion() {
      if (filteredIndices.length === 0) updateFilteredIndices();
      const actualIdx = filteredIndices[writeCurrentIdx % filteredIndices.length];
      const s = sentences[actualIdx];

      document.getElementById('writeBadge').textContent = `전체 문장 쓰기 ${writeCurrentIdx + 1} / ${filteredIndices.length}`;
      document.getElementById('writeKr').textContent = s.kr;
      document.getElementById('directInputText').value = '';
      document.getElementById('writeFeedback').classList.add('hidden');

      prepareScrambleBlocks(s);

      if (autoPlayEnabled) {
        playSentenceAudio(actualIdx);
      }
    }

    function prepareScrambleBlocks(s) {
      currentAssembledWords = [];
      const rawTokens = s.ja.split(' ').filter(t => t.trim().length > 0);
      let tokens = [];
      rawTokens.forEach(t => {
        if (t.includes('、')) {
          const parts = t.split('、');
          tokens.push(parts[0] + '、');
          if (parts[1]) tokens.push(parts[1]);
        } else {
          tokens.push(t);
        }
      });

      const distractors = ['に', 'を', 'が', 'で', 'へ', 'なりました', 'あります', 'います', 'つもりです', 'たいです', 'しました'];
      const extra = distractors.filter(d => !tokens.includes(d)).slice(0, 2);
      currentAvailableWords = [...tokens, ...extra].map((text, id) => ({ id, text }));
      currentAvailableWords.sort(() => Math.random() - 0.5);

      renderBlocksUI();
    }

    let assembledPlaceholderEl = null;
    function renderBlocksUI() {
      const assembledArea = document.getElementById('assembledWordsArea');
      // 조각을 고르면 placeholder가 DOM에서 빠지므로, 처음 한 번 잡아 둔 노드를 재사용한다
      // (매번 getElementById로 찾으면 null이 되어 appendChild에서 오류 → 조각 목록이 갱신되지 않던 버그)
      if (!assembledPlaceholderEl) assembledPlaceholderEl = document.getElementById('assembledPlaceholder');
      const placeholder = assembledPlaceholderEl;
      assembledArea.innerHTML = '';

      if (currentAssembledWords.length === 0) {
        assembledArea.appendChild(placeholder);
      } else {
        currentAssembledWords.forEach((word, idx) => {
          const chip = document.createElement('button');
          chip.className = 'px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-jp font-bold text-sm shadow-sm flex items-center space-x-1';
          chip.innerHTML = `<span>${word.text}</span><span class="text-indigo-200 text-xs ml-1">×</span>`;
          chip.onclick = () => {
            currentAssembledWords.splice(idx, 1);
            currentAvailableWords.push(word);
            renderBlocksUI();
          };
          assembledArea.appendChild(chip);
        });
      }

      const poolArea = document.getElementById('availableWordsPool');
      poolArea.innerHTML = '';
      currentAvailableWords.forEach((word) => {
        const btn = document.createElement('button');
        btn.className = 'px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-900 border border-slate-200 hover:border-indigo-300 font-jp font-semibold text-sm shadow-xs transition active:scale-95';
        btn.textContent = word.text;
        btn.onclick = () => {
          currentAssembledWords.push(word);
          currentAvailableWords = currentAvailableWords.filter(w => w.id !== word.id);
          renderBlocksUI();
        };
        poolArea.appendChild(btn);
      });
    }

    function checkWriteAnswer() {
      const actualIdx = filteredIndices[writeCurrentIdx % filteredIndices.length];
      const s = sentences[actualIdx];

      let userStr = '';
      if (writeMode === 'blocks') {
        userStr = currentAssembledWords.map(w => w.text).join('').replace(/\s+/g, '');
      } else {
        userStr = document.getElementById('directInputText').value.replace(/\s+/g, '');
      }

      const targetKanji = s.ja.replace(/\s+/g, '').replace(/[。、]/g, '');
      const targetHira = s.hira.replace(/\s+/g, '').replace(/[。、]/g, '');
      const cleanUser = userStr.replace(/[。、]/g, '');

      const isMatch = (cleanUser === targetKanji || cleanUser === targetHira);

      const fb = document.getElementById('writeFeedback');
      fb.classList.remove('hidden', 'bg-emerald-50', 'border-emerald-200', 'bg-rose-50', 'border-rose-200');
      const title = document.getElementById('writeFeedbackTitle');
      const corr = document.getElementById('writeFeedbackCorrect');
      const hira = document.getElementById('writeFeedbackHira');
      const gram = document.getElementById('writeFeedbackGrammar');

      if (isMatch) {
        fb.classList.add('bg-emerald-50', 'border-emerald-200');
        title.innerHTML = '<span class="text-emerald-700 font-bold">🎉 완벽합니다! 시험에서 100점 맞을 실력입니다!</span>';
        learnedSentenceIds.add(s.id);
        saveLearned();
      } else {
        fb.classList.add('bg-rose-50', 'border-rose-200');
        title.innerHTML = '<span class="text-rose-700 font-bold">📝 아쉽습니다! 아래 정답과 철자를 비교해 보세요.</span>';
      }

      corr.textContent = s.ja;
      hira.textContent = s.hira;
      gram.textContent = `핵심 문법: ${s.grammar}`;
    }

