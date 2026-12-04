// js/mock.js — 모의고사 탭
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- TAB 5: Mock Test Engine ---
    let mockQuestions = [];
    let mockIndex = 0;
    let mockScore = 0;
    let mockWrongItems = [];

    // 모의고사 구성: 단어 10 + 단문 10, 하권·특강은 활용 5문제 추가. 점수는 맞힌 비율 × 100
    const MOCK_CONJ_COUNT = 5;
    let mockCorrect = 0;
    function mockConjPool() {
      if (!(lessonBook() === '하' || APP_DATA.isSpecial)) return [];
      return conjItems().flatMap(item => (item.forms || []).map(f => ({
        baseDict: item.dict, baseHira: item.dictHira, baseKr: item.kr, rule: item.rule,
        targetLabel: f.label, ja: f.ja, hira: f.hira, kr: f.kr,
      })));
    }
    function mockPlan() {
      const conjPool = mockConjPool();
      return {
        words: Math.min(10, words.length),
        sents: Math.min(10, sentences.length),
        conj: conjPool.length >= 4 ? MOCK_CONJ_COUNT : 0,
      };
    }
    function renderMockIntro() {
      const sub = document.getElementById('mockTestSubtitle');
      const startBtn = document.getElementById('startMockBtn');
      if (!sub || !startBtn || !APP_DATA) return;
      const p = mockPlan();
      const total = p.words + p.sents + p.conj;
      sub.innerHTML = `단어 ${p.words}문항 + 단문표현 ${p.sents}문항${p.conj ? ` + 활용 ${p.conj}문항` : ''} = 총 ${total}문항 실전 시험<br>` +
        (p.conj ? '단원의 활용형까지 확인하는 실전 테스트입니다. (100점 만점)' : '핵심 문형과 조사를 총망라한 실전 테스트입니다.');
      startBtn.textContent = `시험 시작하기 (총 ${total}문제)`;
    }
    const conjText = x => (x.ja === x.hira ? x.ja : `${x.ja} (${x.hira})`);

    function generateMockExam() {
      mockQuestions = [];
      mockIndex = 0;
      mockScore = 0;
      mockCorrect = 0;
      mockWrongItems = [];

      const shuffledWords = [...words].sort(() => Math.random() - 0.5).slice(0, 10);
      shuffledWords.forEach(w => {
        const correctText = w.kanji !== '-' ? `${w.kanji} (${w.hira})` : w.hira;
        const wrongList = words.filter(x => x.kr !== w.kr)
          .sort(() => Math.random() - 0.5).slice(0, 3)
          .map(x => x.kanji !== '-' ? `${x.kanji} (${x.hira})` : x.hira);
        const options = [
          { text: correctText, isCorrect: true },
          ...wrongList.map(t => ({ text: t, isCorrect: false }))
        ].sort(() => Math.random() - 0.5);

        mockQuestions.push({
          type: '단어',
          q: `다음 한국어 단어의 일본어 표기는? [ ${w.kr} ]`,
          correctText,
          options,
          item: w
        });
      });

      const shuffledSentences = [...sentences].sort(() => Math.random() - 0.5).slice(0, 10);
      shuffledSentences.forEach(s => {
        const distractors = generateSentenceDistractors(s);
        const options = [
          { text: s.ja, isCorrect: true },
          ...distractors
        ].sort(() => Math.random() - 0.5);

        mockQuestions.push({
          type: '단문표현',
          q: `다음 한국어 문장을 일본어로 바르게 옮긴 것은? [ ${s.kr} ]`,
          correctText: s.ja,
          options,
          item: s
        });
      });

      // 활용: 서로 다른 단어에서 활용형을 골라 4지선다
      if (mockPlan().conj) {
        const pool = mockConjPool();
        const usedBase = new Set();
        pool.sort(() => Math.random() - 0.5).forEach(t => {
          if (mockQuestions.filter(q => q.type === '활용').length >= MOCK_CONJ_COUNT || usedBase.has(t.baseDict)) return;
          const correctText = conjText(t);
          const wrong = generateConjugationDistractors(t, pool).map(conjText).filter((x, i, arr) => x !== correctText && arr.indexOf(x) === i);
          if (wrong.length < 2) return;
          usedBase.add(t.baseDict);
          mockQuestions.push({
            type: '활용',
            q: `[ ${t.baseDict} (${t.baseKr}) ] 의 「${t.targetLabel}」 형태는?`,
            correctText,
            options: [{ text: correctText, isCorrect: true }, ...wrong.map(x => ({ text: x, isCorrect: false }))].sort(() => Math.random() - 0.5),
            item: { kanji: t.baseDict, hira: t.baseHira },
          });
        });
      }

      mockQuestions.sort(() => Math.random() - 0.5);
    }

    function renderMockQuestion() {
      if (mockIndex >= mockQuestions.length) {
        showMockResults();
        return;
      }
      const q = mockQuestions[mockIndex];
      document.getElementById('mockProgressBadge').textContent = `문제 ${mockIndex + 1} / ${mockQuestions.length}`;
      document.getElementById('mockTypeBadge').textContent = q.type === '단어' ? '📝 단어 영역' : q.type === '활용' ? '🔄 활용 영역' : '📖 단문표현 영역';
      document.getElementById('mockQuestionText').textContent = q.q;

      const optsContainer = document.getElementById('mockOptions');
      optsContainer.innerHTML = '';
      const nextBtn = document.getElementById('mockNextBtn');
      nextBtn.classList.add('hidden');

      q.options.forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.className = 'mock-opt-btn w-full p-4 text-left rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/30 transition font-jp font-semibold text-slate-800 text-base flex items-start space-x-2';
        btn.innerHTML = `<span class="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-sans font-bold text-xs shrink-0">${idx + 1}</span><span>${opt.text}</span>`;

        btn.onclick = () => {
          document.querySelectorAll('.mock-opt-btn').forEach(b => b.disabled = true);
          if (opt.isCorrect) {
            btn.classList.add('border-emerald-500', 'bg-emerald-50', 'text-emerald-900');
            mockCorrect++;
            mockScore = Math.round(mockCorrect * 100 / mockQuestions.length);
          } else {
            btn.classList.add('border-rose-500', 'bg-rose-50', 'text-rose-900');
            mockWrongItems.push({ q: q.q, correct: q.correctText, user: opt.text });
            document.querySelectorAll('.mock-opt-btn').forEach(b => {
              if (b.innerText.includes(q.correctText)) b.classList.add('border-emerald-500', 'bg-emerald-50');
            });
          }
          nextBtn.classList.remove('hidden');
        };
        optsContainer.appendChild(btn);
      });
    }

    function showMockResults() {
      recordScore('mock', mockScore);
      document.getElementById('mockTesting').classList.add('hidden');
      document.getElementById('mockResult').classList.remove('hidden');

      document.getElementById('mockScoreDisplay').textContent = `${mockScore}점`;
      const comment = document.getElementById('mockScoreComment');
      const emoji = document.getElementById('mockResultEmoji');

      if (mockScore === 100) {
        emoji.textContent = '💯';
        comment.textContent = `완벽합니다! ${lessonLabel()} 시험에서 만점이 확실합니다!`;
      } else if (mockScore >= 80) {
        emoji.textContent = '🎉';
        comment.textContent = '훌륭합니다! 조금만 복습하면 100점입니다!';
      } else {
        emoji.textContent = '💪';
        comment.textContent = '1단계와 2단계를 한 번 더 정주행해 보세요!';
      }

      const wrongList = document.getElementById('mockWrongList');
      wrongList.innerHTML = '';
      if (mockWrongItems.length === 0) {
        wrongList.innerHTML = '<div class="text-emerald-600 font-bold p-3 bg-emerald-50 rounded-xl">틀린 문제가 없습니다! 완벽합니다.</div>';
      } else {
        mockWrongItems.forEach(item => {
          const div = document.createElement('div');
          div.className = 'p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1';
          div.innerHTML = `
            <div class="font-bold text-slate-800">${item.q}</div>
            <div class="text-rose-600 font-jp">내가 고른 오답: ${item.user}</div>
            <div class="text-emerald-700 font-bold font-jp">올바른 정답: ${item.correct}</div>
          `;
          wrongList.appendChild(div);
        });
      }
    }

