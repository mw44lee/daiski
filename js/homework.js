// js/homework.js — 숙제 탭: 쓰기 프린트 · 10문장 녹음 · 녹음 합치기
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // ==========================================
    // TAB 2: 숙제 마스터 로직 (쓰기 & 녹음)
    // ==========================================
    let selectedRecordingIds = [];
    let recordedBlobs = {};
    let mediaRecorders = {};
    let activeMediaStream = null;

    function renderReadingHomework() {
      const mainHeading = document.getElementById('worksheetMainHeading');
      const titleTag = document.getElementById('readingPassageTitleTag');
      const sentBox = document.getElementById('readingPassageSentencesBox');
      const jaList = document.getElementById('readingHandwritingJaList');
      const krList = document.getElementById('readingHandwritingKrList');
      const answerKey = document.getElementById('readingAnswerKey');

      if (!readingPassage || !readingPassage.sentences) return;

      const lessonLabelText = lessonLabel();
      mainHeading.textContent = `📖 [${lessonLabelText}] 읽어 봅시다! 쓰기 & 한국어 번역 과제`;
      titleTag.textContent = `【 ${readingPassage.title} 】`;

      sentBox.innerHTML = '';
      jaList.innerHTML = '';
      krList.innerHTML = '';
      answerKey.innerHTML = '<div class="font-bold text-slate-500 pb-1">해석 참고</div>';

      readingPassage.sentences.forEach((ps, idx) => {
        const p = document.createElement('p');
        p.innerHTML = ps.ruby || renderRubyFromText(ps.ja, ps.hira);
        sentBox.appendChild(p);

        const jaDiv = document.createElement('div');
        jaDiv.className = 'space-y-1';
        jaDiv.innerHTML = `
          <div class="text-xs text-slate-500 font-jp font-medium">${idx + 1}. ${ps.ja}</div>
          <div class="min-h-12 border-b-2 border-slate-300 border-dashed relative flex items-end pb-1 text-slate-400 text-xs font-mono">
            <span class="text-slate-300">필기란 (일본어 정자체 쓰기)</span>
          </div>
        `;
        jaList.appendChild(jaDiv);

        const krDiv = document.createElement('div');
        krDiv.className = 'space-y-1';
        krDiv.innerHTML = `
          <div class="flex items-end gap-2 min-h-10 border-b-2 border-slate-300 border-dashed pb-1">
            <span class="text-xs text-slate-500 font-bold">${idx + 1}.</span>
          </div>
        `;
        krList.appendChild(krDiv);

        const keyLine = document.createElement('div');
        keyLine.textContent = `${idx + 1}. ${ps.kr}`;
        answerKey.appendChild(keyLine);
      });
    }

    // FIXED: preserveSelection parameter prevents resetting selectedRecordingIds on random selection!
    function renderSentencePicker(preserveSelection) {
      const grid = document.getElementById('sentencePickerGrid');
      if (!grid) return;
      grid.innerHTML = '';

      // Default pick first 10 ONLY when not preserving or empty
      if (!preserveSelection || !selectedRecordingIds || selectedRecordingIds.length === 0) {
        selectedRecordingIds = sentences.slice(0, Math.min(10, sentences.length)).map(s => s.id);
      }

      // Filter only IDs existing in current lesson
      const validLessonIds = new Set(sentences.map(s => s.id));
      selectedRecordingIds = selectedRecordingIds.filter(id => validLessonIds.has(id));
      if (selectedRecordingIds.length === 0) {
        selectedRecordingIds = sentences.slice(0, Math.min(10, sentences.length)).map(s => s.id);
      }

      sentences.forEach(s => {
        const isChecked = selectedRecordingIds.includes(s.id);
        const label = document.createElement('label');
        label.className = `flex items-center space-x-1.5 p-2 rounded-xl border text-xs cursor-pointer transition select-none ${
          isChecked ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-bold' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
        }`;
        label.innerHTML = `
          <input type="checkbox" value="${s.id}" ${isChecked ? 'checked' : ''} class="rounded text-indigo-600 focus:ring-indigo-500">
          <span>${s.id}번</span>
        `;
        const cb = label.querySelector('input');
        cb.onchange = () => {
          if (cb.checked) {
            if (selectedRecordingIds.length >= 10) {
              cb.checked = false;
              showToast('최대 10개 문장까지만 선택할 수 있습니다.', '⚠️');
              return;
            }
            selectedRecordingIds.push(s.id);
          } else {
            selectedRecordingIds = selectedRecordingIds.filter(id => id !== s.id);
          }
          selectedRecordingIds.sort((a,b) => a-b);
          updateRecordingSelectionUI();
        };
        grid.appendChild(label);
      });
      updateRecordingSelectionUI();
    }

    function updateRecordingSelectionUI() {
      const badge = document.getElementById('selectedCountBadge');
      if (badge) badge.textContent = selectedRecordingIds.length;
      renderRecordingCards();
    }

    function renderRecordingCards() {
      const container = document.getElementById('recordingCardsContainer');
      if (!container) return;
      container.innerHTML = '';

      if (selectedRecordingIds.length === 0) {
        container.innerHTML = '<div class="p-6 text-center text-slate-400 text-xs">선택된 문장이 없습니다. 위에서 문장을 선택해 주세요.</div>';
        return;
      }

      selectedRecordingIds.forEach((sid, idx) => {
        const s = sentences.find(item => item.id === sid);
        if (!s) return;

        const hasRecorded = !!recordedBlobs[s.id];

        const card = document.createElement('div');
        card.className = `p-4 md:p-5 rounded-2xl border transition space-y-3 ${
          hasRecorded ? 'bg-emerald-50/50 border-emerald-300' : 'bg-white border-slate-200'
        }`;

        card.innerHTML = `
          <div class="flex items-center justify-between text-xs">
            <span class="font-extrabold px-2.5 py-1 rounded-md ${
              hasRecorded ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
            }">과제 문장 #${idx + 1} (교재 ${s.id}번)</span>

            <div class="flex items-center space-x-2">
              <span id="recStatus-${s.id}" class="font-medium ${
                hasRecorded ? 'text-emerald-700 font-bold' : 'text-slate-400'
              }">${hasRecorded ? '✅ 녹음 완료' : '대기 중'}</span>

              <button class="native-play-btn px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg font-bold text-xs flex items-center space-x-1" title="원어민 표준 발음 듣기">
                <span>🔊 표준음성</span>
              </button>
            </div>
          </div>

          <div class="space-y-1">
            <div class="text-lg md:text-xl font-bold font-jp text-indigo-950">${renderRubyFromText(s.ja, s.hira)}</div>
            <div class="text-xs font-jp text-indigo-600 font-medium">${s.hira}</div>
            <div class="text-sm font-semibold text-slate-700 mt-1">뜻: ${s.kr}</div>
          </div>

          <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center space-x-2">
              <button id="recStartBtn-${s.id}" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm flex items-center space-x-1.5 transition active:scale-95">
                <span class="w-2.5 h-2.5 rounded-full bg-white animate-pulse"></span>
                <span id="recStartText-${s.id}">${hasRecorded ? '다시 녹음하기' : '녹음 시작'}</span>
              </button>
              <button id="recStopBtn-${s.id}" class="hidden px-4 py-2 rounded-xl bg-slate-800 text-white font-bold text-xs shadow-sm transition active:scale-95">
                ⏹️ 녹음 중지
              </button>
              <button id="recReplayBtn-${s.id}" class="${hasRecorded ? '' : 'hidden'} px-3.5 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold text-xs transition flex items-center space-x-1">
                <span>▶ 내 녹음 듣기</span>
              </button>
            </div>
            <audio id="recAudioPlayer-${s.id}" class="${hasRecorded ? '' : 'hidden'} h-8 max-w-xs" controls></audio>
          </div>
        `;

        card.querySelector('.native-play-btn').onclick = () => {
          const realIdx = sentences.findIndex(x => x.id === s.id);
          if (realIdx !== -1) playSentenceAudio(realIdx);
        };

        const startBtn = card.querySelector(`#recStartBtn-${s.id}`);
        const stopBtn = card.querySelector(`#recStopBtn-${s.id}`);
        const replayBtn = card.querySelector(`#recReplayBtn-${s.id}`);
        const player = card.querySelector(`#recAudioPlayer-${s.id}`);
        const statusSpan = card.querySelector(`#recStatus-${s.id}`);

        if (hasRecorded && recordedBlobs[s.id]) {
          player.src = URL.createObjectURL(recordedBlobs[s.id]);
        }

        startBtn.onclick = async () => {
          try {
            if (!activeMediaStream) {
              activeMediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            }
            const stream = activeMediaStream;
            const recorder = new MediaRecorder(stream);
            let chunks = [];

            recorder.ondataavailable = e => chunks.push(e.data);
            recorder.onstop = () => {
              const blob = new Blob(chunks, { type: 'audio/webm' });
              recordedBlobs[s.id] = blob;
              player.src = URL.createObjectURL(blob);
              player.classList.remove('hidden');
              replayBtn.classList.remove('hidden');
              statusSpan.textContent = '✅ 녹음 완료';
              statusSpan.className = 'font-bold text-emerald-700';
              card.classList.add('bg-emerald-50/50', 'border-emerald-300');
              updateCompletedCounter();
            };

            recorder.start();
            mediaRecorders[s.id] = recorder;

            startBtn.classList.add('hidden');
            stopBtn.classList.remove('hidden');
            statusSpan.textContent = '🔴 녹음 중...';
            statusSpan.className = 'font-bold text-rose-600 animate-pulse';
          } catch (err) {
            console.error('Microphone access error:', err);
            showToast('마이크 접근 권한이 필요합니다. 브라우저 설정에서 마이크를 허용해 주세요.', '🎙️');
          }
        };

        stopBtn.onclick = () => {
          const recorder = mediaRecorders[s.id];
          if (recorder && recorder.state !== 'inactive') {
            recorder.stop();
          }
          startBtn.classList.remove('hidden');
          stopBtn.classList.add('hidden');
          startBtn.querySelector(`#recStartText-${s.id}`).textContent = '다시 녹음하기';
        };

        replayBtn.onclick = () => {
          player.play();
        };

        container.appendChild(card);
      });

      updateCompletedCounter();
    }

    function updateCompletedCounter() {
      const el = document.getElementById('completedRecordCount');
      let count = 0;
      selectedRecordingIds.forEach(id => {
        if (recordedBlobs[id]) count++;
      });
      if (el) el.textContent = count;
    }

    // --- Merge 10 Audios into unified WAV ---
    async function mergeAndSaveRecordings() {
      const missing = selectedRecordingIds.filter(id => !recordedBlobs[id]);
      if (missing.length > 0) {
        showToast(`아직 녹음되지 않은 문장이 ${missing.length}개 있습니다. 10개 문장을 모두 녹음해 주세요.`, '⚠️');
        return;
      }

      const mergeBtn = document.getElementById('mergeAudioBtn');
      mergeBtn.disabled = true;
      mergeBtn.innerHTML = '<span>⏳ 합치는 중...</span>';

      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const audioBuffers = [];

        for (const sid of selectedRecordingIds) {
          const blob = recordedBlobs[sid];
          const arrayBuffer = await blob.arrayBuffer();
          const decoded = await audioCtx.decodeAudioData(arrayBuffer);
          audioBuffers.push(decoded);
        }

        const pauseSamples = Math.floor(audioCtx.sampleRate * 0.8);
        let totalSamples = 0;
        audioBuffers.forEach((buf, i) => {
          totalSamples += buf.length;
          if (i < audioBuffers.length - 1) totalSamples += pauseSamples;
        });

        const mergedBuffer = audioCtx.createBuffer(1, totalSamples, audioCtx.sampleRate);
        const channelData = mergedBuffer.getChannelData(0);

        let offset = 0;
        audioBuffers.forEach((buf, i) => {
          const inputChannel = buf.getChannelData(0);
          channelData.set(inputChannel, offset);
          offset += buf.length;
          if (i < audioBuffers.length - 1) {
            offset += pauseSamples;
          }
        });

        const wavBlob = audioBufferToWavBlob(mergedBuffer);
        const downloadUrl = URL.createObjectURL(wavBlob);

        const box = document.getElementById('mergedPlayerBox');
        box.classList.remove('hidden');
        const player = document.getElementById('mergedAudioPlayer');
        player.src = downloadUrl;
        const durMin = Math.floor(mergedBuffer.duration / 60);
        const durSec = Math.floor(mergedBuffer.duration % 60);
        document.getElementById('mergedDurationText').textContent = `${durMin}:${durSec < 10 ? '0' : ''}${durSec}`;

        const studentTag = currentUserName ? `_${currentUserName}` : '';
        const link = document.getElementById('downloadMergedLink');
        link.href = downloadUrl;
        link.download = `다이스키${lessonLabel()}_10문장_녹음과제${studentTag}.wav`;

        const autoLink = document.createElement('a');
        autoLink.href = downloadUrl;
        autoLink.download = `다이스키${lessonLabel()}_10문장_녹음과제${studentTag}.wav`;
        autoLink.click();

        mergeBtn.disabled = false;
        mergeBtn.innerHTML = '<span>⚡ 10개 문장 음성 합치기 & 파일 저장 완료!</span>';
        showToast('10문장 음성 합치기 및 저장이 완료되었습니다!', '✅');
      } catch (err) {
        console.error('Audio merge error:', err);
        showToast('음성 파일 합치기 오류: ' + err.message, '❌');
        mergeBtn.disabled = false;
        mergeBtn.innerHTML = '<span>⚡ 10개 문장 음성 합치기 & 파일 저장</span>';
      }
    }

    function audioBufferToWavBlob(buffer) {
      const numChannels = 1;
      const sampleRate = buffer.sampleRate;
      const format = 1; // PCM
      const bitDepth = 16;
      const bytesPerSample = bitDepth / 8;
      const blockAlign = numChannels * bytesPerSample;
      const data = buffer.getChannelData(0);
      const dataLength = data.length * bytesPerSample;
      const bufferLength = 44 + dataLength;

      const arrayBuffer = new ArrayBuffer(bufferLength);
      const view = new DataView(arrayBuffer);

      function writeString(view, offset, string) {
        for (let i = 0; i < string.length; i++) {
          view.setUint8(offset + i, string.charCodeAt(i));
        }
      }

      writeString(view, 0, 'RIFF');
      view.setUint32(4, 36 + dataLength, true);
      writeString(view, 8, 'WAVE');
      writeString(view, 12, 'fmt ');
      view.setUint32(16, 16, true);
      view.setUint16(20, format, true);
      view.setUint16(22, numChannels, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate * blockAlign, true);
      view.setUint16(32, blockAlign, true);
      view.setUint16(34, bitDepth, true);
      writeString(view, 36, 'data');
      view.setUint32(40, dataLength, true);

      let index = 44;
      for (let i = 0; i < data.length; i++) {
        let sample = Math.max(-1, Math.min(1, data[i]));
        view.setInt16(index, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
        index += 2;
      }

      return new Blob([view], { type: 'audio/wav' });
    }

