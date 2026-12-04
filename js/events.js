// js/events.js — 버튼·입력 연결 (페이지를 다 읽은 뒤 DOMContentLoaded 에서 실행)
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- Offline File Download Helper ---
    function downloadCurrentHtml() {
      try {
        const htmlStr = document.documentElement.outerHTML;
        const blob = new Blob([htmlStr], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = '다이스키_일본어_통합마스터_12_13_14_15과.html';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('단일 HTML 파일 다운로드가 시작되었습니다!', '💾');
      } catch (e) {
        console.error('Download error:', e);
        showToast('다운로드 처리 중 오류가 발생했습니다.', '❌');
      }
    }

    // --- Wire All DOM Events ---
    window.addEventListener('DOMContentLoaded', () => {
      // Initialize User System
      initUserSystem();

      // 처음 화면은 포털. 학습 화면 내용은 단원을 열 때(openLesson) 채운다.

      // Return to portal home
      document.getElementById('returnHomeBtn').onclick = returnToPortal;

      // Offline Download Buttons

      // User Modal Buttons
      document.getElementById('portalUserBtn').onclick = openUserModal;
      document.getElementById('workspaceUserBtn').onclick = openUserModal;
      document.getElementById('footerUserBtn').onclick = openUserModal;
      document.getElementById('closeUserModalBtn').onclick = closeUserModal;
      document.getElementById('modalLogoutBtn').onclick = logoutUser;

      const nameInputEl = document.getElementById('modalInputName');
      document.getElementById('modalSubmitUserBtn').onclick = () => selectUser(nameInputEl.value);
      nameInputEl.onkeydown = (e) => { if (e.key === 'Enter') selectUser(nameInputEl.value); };

      // Worksheet name input sync
      const sheetNameInput = document.getElementById('studentNameInput');
      if (sheetNameInput) {
        sheetNameInput.oninput = (e) => {
          const val = e.target.value.trim();
          if (val) currentUserName = val;
        };
      }

      // Navigation tab switching
      document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.onclick = () => {
          document.querySelectorAll('.nav-tab').forEach(t => {
            t.classList.remove('active', 'border-indigo-600', 'text-indigo-600');
            t.classList.add('border-transparent', 'text-slate-500');
          });
          tab.classList.add('active', 'border-indigo-600', 'text-indigo-600');
          tab.classList.remove('border-transparent', 'text-slate-500');

          const targetId = tab.dataset.tab;
          document.querySelectorAll('.tab-pane').forEach(p => p.classList.add('hidden'));
          document.getElementById(targetId).classList.remove('hidden');
          if (!routing) syncHash(false);
        };
      });

      // Homework sub-tabs switching
      document.getElementById('hwSubTabReading').onclick = () => {
        document.getElementById('hwSubTabReading').classList.add('bg-white', 'shadow-xs', 'text-emerald-700', 'font-bold');
        document.getElementById('hwSubTabRecording').classList.remove('bg-white', 'shadow-xs', 'text-emerald-700', 'font-bold');
        document.getElementById('hwReadingSection').classList.remove('hidden');
        document.getElementById('hwRecordingSection').classList.add('hidden');
      };

      document.getElementById('hwSubTabRecording').onclick = () => {
        document.getElementById('hwSubTabRecording').classList.add('bg-white', 'shadow-xs', 'text-emerald-700', 'font-bold');
        document.getElementById('hwSubTabReading').classList.remove('bg-white', 'shadow-xs', 'text-emerald-700', 'font-bold');
        document.getElementById('hwRecordingSection').classList.remove('hidden');
        document.getElementById('hwReadingSection').classList.add('hidden');
      };

      // Reading Voice Playback
      // 교재 트랙(reading_passage.audio)이 있으면 원어민 음성, 없으면 TTS. 재생 중 다시 누르면 정지.
      const readingAudio = new Audio();
      document.getElementById('playReadingVoiceBtn').onclick = () => {
        if (!readingPassage || !readingPassage.sentences) return;
        // 본문이 단문 음성 안에 들어 있는 단원(3·4·5과): 단원 음성의 [시작, 끝] 구간을 재생
        if (readingPassage.range && AUDIO_SOURCES[currentLesson] && nativeAudio) {
          if (!nativeAudio.paused) { nativeAudio.pause(); return; }
          if (audioTimer) clearTimeout(audioTimer);
          readingAudio.pause();
          const [start, end] = readingPassage.range;
          nativeAudio.playbackRate = audioPlaybackRate;
          nativeAudio.currentTime = start;
          nativeAudio.play().then(() => {
            audioTimer = setTimeout(() => nativeAudio.pause(), (end - start) / audioPlaybackRate * 1000);
          }).catch(err => console.log('Reading audio blocked:', err));
          return;
        }
        if (readingPassage.audio) {
          const src = new URL(readingPassage.audio, location.href).href;
          if (readingAudio.src === src && !readingAudio.paused) {
            readingAudio.pause();
            return;
          }
          if (nativeAudio) nativeAudio.pause();
          if (readingAudio.src !== src) readingAudio.src = src;
          readingAudio.currentTime = 0;
          readingAudio.playbackRate = audioPlaybackRate;
          readingAudio.play().catch(err => console.log('Reading audio blocked:', err));
          return;
        }
        // 문장마다 정확한 히라가나 읽기로 이어 읽기
        const fullText = readingPassage.sentences.map(s => s.hira || s.ja).join(' ');
        speakTTS(fullText);
      };

      // Print Worksheet Button
      document.getElementById('printWorksheetBtn').onclick = () => {
        window.print();
      };

      // Random 10 Select Button - FIXED: preserves random selection
      document.getElementById('randomSelect10Btn').onclick = () => {
        const allIds = sentences.map(s => s.id);
        selectedRecordingIds = allIds.sort(() => Math.random() - 0.5).slice(0, 10).sort((a,b) => a-b);
        renderSentencePicker(true);
        showToast(`랜덤 10개 문장 선택 완료! (${selectedRecordingIds.join(', ')}번)`, '🎲');
      };

      // Clear Select Button
      document.getElementById('clearSelectBtn').onclick = () => {
        selectedRecordingIds = [];
        renderSentencePicker(true);
        showToast('선택이 초기화되었습니다.', '🧹');
      };

      // Merge Audio Button
      document.getElementById('mergeAudioBtn').onclick = mergeAndSaveRecordings;

      // Flow step switching
      document.querySelectorAll('.flow-step-btn').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('.flow-step-btn').forEach(b => {
            b.classList.remove('active', 'border-indigo-600', 'bg-indigo-50/30');
            b.classList.add('border-slate-200');
          });
          btn.classList.add('active', 'border-indigo-600', 'bg-indigo-50/30');
          btn.classList.remove('border-slate-200');

          currentStep = parseInt(btn.dataset.step);
          document.getElementById('step1-container').classList.toggle('hidden', currentStep !== 1);
          document.getElementById('step2-container').classList.toggle('hidden', currentStep !== 2);
          document.getElementById('step3-container').classList.toggle('hidden', currentStep !== 3);
          document.getElementById('step4-container').classList.toggle('hidden', currentStep !== 4);

          if (currentStep === 1) renderCurrentCard();
          else if (currentStep === 2) renderQuizQuestion();
          else if (currentStep === 3) renderClozeQuestion();
          else if (currentStep === 4) renderWriteQuestion();
        };
      });

      // Part Filter buttons
      document.querySelectorAll('.filter-part-btn').forEach(btn => {
        btn.onclick = () => {
          document.querySelectorAll('.filter-part-btn').forEach(b => {
            b.classList.remove('active', 'bg-white', 'shadow-xs', 'text-slate-800');
            b.classList.add('text-slate-600');
          });
          btn.classList.add('active', 'bg-white', 'shadow-xs', 'text-slate-800');
          btn.classList.remove('text-slate-600');

          currentFilterPart = btn.dataset.part;
          updateFilteredIndices();
          if (currentStep === 1) renderCurrentCard();
          else if (currentStep === 2) renderQuizQuestion();
          else if (currentStep === 3) renderClozeQuestion();
          else if (currentStep === 4) renderWriteQuestion();
          renderJumpGrid();
        };
      });

      // Step 1 controls
      document.getElementById('prevCardBtn').onclick = () => {
        if (currentCardIndex > 0) currentCardIndex--;
        else currentCardIndex = filteredIndices.length - 1;
        renderCurrentCard();
        renderJumpGrid();
      };

      document.getElementById('nextCardBtn').onclick = () => {
        if (currentCardIndex < filteredIndices.length - 1) currentCardIndex++;
        else currentCardIndex = 0;
        renderCurrentCard();
        renderJumpGrid();
      };

      document.getElementById('playAudioBtn').onclick = () => {
        playSentenceAudio(filteredIndices[currentCardIndex]);
      };

      document.getElementById('toggleLearnBtn').onclick = () => {
        const actualIdx = filteredIndices[currentCardIndex];
        const s = sentences[actualIdx];
        if (learnedSentenceIds.has(s.id)) {
          learnedSentenceIds.delete(s.id);
        } else {
          learnedSentenceIds.add(s.id);
        }
        saveLearned();
        renderCurrentCard();
      };

      // Speed buttons
      const speedBtns = [
        { btn: document.getElementById('speed08'), rate: 0.8 },
        { btn: document.getElementById('speed10'), rate: 1.0 },
        { btn: document.getElementById('speed12'), rate: 1.2 }
      ];
      speedBtns.forEach(item => {
        item.btn.onclick = () => {
          audioPlaybackRate = item.rate;
          speedBtns.forEach(x => {
            x.btn.classList.remove('bg-white', 'shadow-xs', 'font-bold', 'text-indigo-600');
            x.btn.classList.add('text-slate-600');
          });
          item.btn.classList.add('bg-white', 'shadow-xs', 'font-bold', 'text-indigo-600');
          item.btn.classList.remove('text-slate-600');
        };
      });

      // Audio test button
      document.getElementById('audioTestBtn').onclick = () => {
        // 원어민 음성이 없는 화면(특강 등)에서는 TTS로 읽으므로, 어떤 일본어 음성이 잡혔는지도 알려준다
        const v = pickJaVoice();
        showToast(v ? `일본어 TTS 음성: ${v.name}` : '일본어 TTS 음성을 찾지 못했습니다 (기기 설정에서 일본어 음성 데이터를 설치하세요)', v ? '🔊' : '⚠️');
        playSentenceAudio(0);
        document.getElementById('audioTestText').textContent = '재생 중...';
        setTimeout(() => {
          document.getElementById('audioTestText').textContent = '음성 테스트';
        }, 3000);
      };

      // Furigana Toggle
      document.getElementById('toggleFurigana').onchange = (e) => {
        document.getElementById('cardJapanese').classList.toggle('hide-furigana', !e.target.checked);
      };

      // Auto play Toggle
      document.getElementById('toggleAutoPlay').onchange = (e) => {
        autoPlayEnabled = e.target.checked;
      };

      // Step 2 Quiz controls
      document.getElementById('quizReplayBtn').onclick = () => {
        playSentenceAudio(filteredIndices[quizCurrentIdx % filteredIndices.length]);
      };
      document.getElementById('quizNextBtn').onclick = () => {
        quizCurrentIdx++;
        renderQuizQuestion();
      };

      // Step 3 Cloze controls
      document.getElementById('clozeReplayBtn').onclick = () => {
        playSentenceAudio(filteredIndices[clozeCurrentIdx % filteredIndices.length]);
      };
      document.getElementById('clozeCheckBtn').onclick = checkClozeAnswer;
      document.getElementById('clozeInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') checkClozeAnswer();
      });
      document.getElementById('clozeHintBtn').onclick = () => {
        const actualIdx = filteredIndices[clozeCurrentIdx % filteredIndices.length];
        const s = sentences[actualIdx];
        const hintEl = document.getElementById('clozeHintText');
        hintEl.classList.remove('hidden');
        hintEl.textContent = `💡 힌트: 정답은 [${s.blankWord}] 입니다.`;
      };
      document.getElementById('clozeGiveUpBtn').onclick = () => {
        const actualIdx = filteredIndices[clozeCurrentIdx % filteredIndices.length];
        const s = sentences[actualIdx];
        document.getElementById('clozeInput').value = s.blankWord;
        checkClozeAnswer();
      };
      document.getElementById('clozeNextBtn').onclick = () => {
        clozeCurrentIdx++;
        renderClozeQuestion();
      };

      // Step 4 Writing controls
      document.getElementById('writeReplayBtn').onclick = () => {
        playSentenceAudio(filteredIndices[writeCurrentIdx % filteredIndices.length]);
      };
      document.getElementById('writeModeBlocksBtn').onclick = () => {
        writeMode = 'blocks';
        document.getElementById('writeModeBlocksBtn').classList.add('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('writeModeDirectBtn').classList.remove('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('scrambleBlockSection').classList.remove('hidden');
        document.getElementById('directInputSection').classList.add('hidden');
      };
      document.getElementById('writeModeDirectBtn').onclick = () => {
        writeMode = 'direct';
        document.getElementById('writeModeDirectBtn').classList.add('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('writeModeBlocksBtn').classList.remove('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('scrambleBlockSection').classList.add('hidden');
        document.getElementById('directInputSection').classList.remove('hidden');
      };
      document.getElementById('resetBlocksBtn').onclick = () => {
        const actualIdx = filteredIndices[writeCurrentIdx % filteredIndices.length];
        prepareScrambleBlocks(sentences[actualIdx]);
      };
      document.getElementById('checkBlocksBtn').onclick = checkWriteAnswer;
      document.getElementById('directCheckBtn').onclick = checkWriteAnswer;
      document.getElementById('writeNextBtn').onclick = () => {
        writeCurrentIdx++;
        renderWriteQuestion();
      };

      // Word Modes
      document.getElementById('wordModeCardsBtn').onclick = () => {
        wordMode = 'cards';
        document.getElementById('wordModeCardsBtn').classList.add('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('wordModeQuizBtn').classList.remove('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('wordCardsContainer').classList.remove('hidden');
        document.getElementById('wordQuizContainer').classList.add('hidden');
      };
      document.getElementById('wordModeQuizBtn').onclick = () => {
        wordMode = 'quiz';
        document.getElementById('wordModeQuizBtn').classList.add('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('wordModeCardsBtn').classList.remove('bg-white', 'shadow-xs', 'text-indigo-600', 'font-bold');
        document.getElementById('wordCardsContainer').classList.add('hidden');
        document.getElementById('wordQuizContainer').classList.remove('hidden');
        startWordQuiz();
      };
      document.getElementById('wquizNextBtn').onclick = () => {
        wquizIdx++;
        renderWordQuizQuestion();
      };

      // Mock Test controls
      document.getElementById('startMockBtn').onclick = () => {
        document.getElementById('mockIntro').classList.add('hidden');
        document.getElementById('mockTesting').classList.remove('hidden');
        document.getElementById('mockResult').classList.add('hidden');
        generateMockExam();
        renderMockQuestion();
      };
      document.getElementById('mockNextBtn').onclick = () => {
        mockIndex++;
        renderMockQuestion();
      };
      document.getElementById('mockReplayAudioBtn').onclick = () => {
        const q = mockQuestions[mockIndex];
        if (q && q.type === '단문표현') {
          const idx = sentences.findIndex(s => s.ja === q.correctText);
          if (idx !== -1) playSentenceAudio(idx);
        } else if (q && q.item) {
          speakTTS(q.item.kanji !== '-' ? q.item.kanji : q.item.hira);
        }
      };
      document.getElementById('restartMockBtn').onclick = () => {
        document.getElementById('mockResult').classList.add('hidden');
        document.getElementById('mockIntro').classList.remove('hidden');
      };

      // Conjugation Lab Sub-Modes & Controls
      const conjTableBtn = document.getElementById('conjModeTableBtn');
      const conjQuizBtn = document.getElementById('conjModeQuizBtn');
      const conjWriteBtn = document.getElementById('conjModeWriteBtn');

      function setConjSubMode(mode) {
        conjMode = mode;
        [
          { btn: conjTableBtn, active: mode === 'table' },
          { btn: conjQuizBtn, active: mode === 'quiz' },
          { btn: conjWriteBtn, active: mode === 'write' }
        ].forEach(x => {
          if (!x.btn) return;
          x.btn.classList.toggle('bg-white', x.active);
          x.btn.classList.toggle('shadow-xs', x.active);
          x.btn.classList.toggle('text-indigo-600', x.active);
          x.btn.classList.toggle('font-bold', x.active);
        });
        document.getElementById('conjTableSection').classList.toggle('hidden', mode !== 'table');
        document.getElementById('conjQuizSection').classList.toggle('hidden', mode !== 'quiz');
        document.getElementById('conjWriteSection').classList.toggle('hidden', mode !== 'write');
        if (mode === 'table') renderConjugationTable();
        else if (mode === 'quiz') renderConjugationQuizQuestion();
        else if (mode === 'write') renderConjugationWriteQuestion();
      }

      if (conjTableBtn) conjTableBtn.onclick = () => setConjSubMode('table');
      if (conjQuizBtn) conjQuizBtn.onclick = () => setConjSubMode('quiz');
      if (conjWriteBtn) conjWriteBtn.onclick = () => setConjSubMode('write');

      document.getElementById('cquizSpeakBtn').onclick = () => {
        if (conjQuizPool.length > 0) {
          const q = conjQuizPool[conjQuizIdx % conjQuizPool.length];
          speakTTS(q.baseDict);
        }
      };
      document.getElementById('cquizNextBtn').onclick = () => {
        conjQuizIdx++;
        renderConjugationQuizQuestion();
      };

      document.getElementById('cwriteSpeakBtn').onclick = () => {
        if (conjQuizPool.length > 0) {
          const q = conjQuizPool[conjWriteIdx % conjQuizPool.length];
          speakTTS(q.ja);
        }
      };
      document.getElementById('cwriteCheckBtn').onclick = () => checkConjugationWriteAnswer();
      document.getElementById('cwriteInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') checkConjugationWriteAnswer();
      });
      document.getElementById('cwriteHintBtn').onclick = () => {
        if (conjQuizPool.length === 0) return;
        const q = conjQuizPool[conjWriteIdx % conjQuizPool.length];
        const box = document.getElementById('cwriteHintBox');
        box.classList.remove('hidden');
        box.textContent = `💡 힌트 (히라가나 첫 글자: ${q.hira.slice(0, 2)}...) | 공식: ${q.rule}`;
      };
      document.getElementById('cwriteGiveUpBtn').onclick = () => {
        if (conjQuizPool.length === 0) return;
        const q = conjQuizPool[conjWriteIdx % conjQuizPool.length];
        document.getElementById('cwriteInput').value = q.ja;
        checkConjugationWriteAnswer(true);
      };
      document.getElementById('cwriteNextBtn').onclick = () => {
        conjWriteIdx++;
        renderConjugationWriteQuestion();
      };

      // 주소에 단원이 있으면(#h8 등) 그 단원으로 바로 연다
      if (location.hash) routeFromHash();
    });

