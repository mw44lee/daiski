// js/audio.js — 소리: 단문 음성 파일 재생 · 일본어 TTS · 후리가나(루비) 표시
// 모든 js/*.js 는 index.html 순서대로 불러오는 한 덩어리 프로그램이다 (서로의 함수·변수를 그대로 쓴다). 순서는 README "앱 코드 파일" 참고.
    // --- Native Audio Playback Engine ---
    const nativeAudio = document.getElementById('nativeAudio');

    function playSentenceAudio(index) {
      if (!nativeAudio) return;
      if (audioTimer) clearTimeout(audioTimer);
      const s = sentences[index];
      if (!s) return;
      const src = s.audioSrc || AUDIO_SOURCES[currentLesson];
      if (!s.audio || !src) {
        speakTTS(s.ja);
        return;
      }

      const [start, end] = s.audio;
      // 문장마다 음성 파일이 다를 수 있음 (s.audioSrc): 파일이 바뀌면 메타데이터를 읽은 뒤 구간 재생
      const absSrc = new URL(src, location.href).href;
      if (nativeAudio.src !== absSrc) {
        nativeAudio.src = absSrc;
        nativeAudio.addEventListener('loadedmetadata', () => playSentenceAudio(index), { once: true });
        nativeAudio.load();
        return;
      }
      try {
        nativeAudio.playbackRate = audioPlaybackRate;
        nativeAudio.currentTime = start;
        nativeAudio.play().then(() => {
          const dur = (end - start) / audioPlaybackRate;
          audioTimer = setTimeout(() => {
            nativeAudio.pause();
          }, dur * 1000);
        }).catch(err => {
          console.log('Audio autoplay prevented by browser policy:', err);
        });
      } catch (e) {
        console.log('Audio playback error', e);
      }
    }

    // --- 일본어 TTS 음성 선택 ---
    // 안드로이드 크롬은 lang='ja-JP'만 지정하면 기기 기본(한국어) 음성으로 읽어서 한자를 한국어로 읽는 경우가 있다.
    // → 일본어 음성을 직접 골라 u.voice에 지정한다. 음성 목록은 비동기로 늦게 채워지므로 voiceschanged 때 다시 고른다.
    let jaVoice = null;
    let jaVoiceWarned = false;
    function pickJaVoice() {
      if (!('speechSynthesis' in window)) return null;
      const voices = window.speechSynthesis.getVoices() || [];
      const ja = voices.filter(v => /^ja([-_]|$)/i.test(v.lang || '') || /japan|日本/i.test(v.name || ''));
      // 기기 내장(local) 음성 > Google 음성 > 그 외
      jaVoice = ja.find(v => v.localService) || ja.find(v => /google/i.test(v.name)) || ja[0] || null;
      return jaVoice;
    }
    if ('speechSynthesis' in window) {
      pickJaVoice();
      window.speechSynthesis.addEventListener('voiceschanged', pickJaVoice);
    }

    // --- TTS는 한자 대신 저장된 히라가나 읽기를 읽는다 ---
    // TTS 엔진은 한자 읽기를 추측하므로 틀리는 경우가 있다 (例: 行った方がいい 의 方를 かた로 읽음).
    // 모든 단원의 문장·단어·활용형은 정확한 히라가나(hira)를 갖고 있으므로, 같은 일본어 문자열이면 그 읽기를 대신 읽는다.
    let ttsReadingMap = null;
    function ttsReading(text) {
      if (!ttsReadingMap) {
        ttsReadingMap = new Map();
        const add = (ja, hira) => {
          if (ja && hira && ja !== '-' && hira !== '-' && !ttsReadingMap.has(ja)) ttsReadingMap.set(ja, hira);
        };
        Object.values(LESSONS_DB).forEach(d => {
          (d.sentences || []).forEach(s => add(s.ja, s.hira));
          ((d.reading_passage || {}).sentences || []).forEach(s => add(s.ja, s.hira));
          (d.words || []).forEach(w => add(w.kanji, w.hira));
          (d.conjugationItems || []).forEach(it => {
            add(it.dict, it.dictHira);
            (it.forms || []).forEach(f => add(f.ja, f.hira));
          });
        });
      }
      return ttsReadingMap.get(text) || text;
    }

    const IS_SAMSUNG_BROWSER = /SamsungBrowser/i.test(navigator.userAgent);
    let samsungTtsWarned = false;

    function speakTTS(text) {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      if (!jaVoice) pickJaVoice();
      const u = new SpeechSynthesisUtterance(ttsReading(text));
      u.lang = 'ja-JP';
      if (jaVoice) u.voice = jaVoice;
      u.rate = audioPlaybackRate;
      window.speechSynthesis.speak(u);
      if (IS_SAMSUNG_BROWSER && !samsungTtsWarned) {
        samsungTtsWarned = true;
        showToast('삼성 인터넷은 일본어를 한국어 음성으로 읽을 수 있어요. 발음 듣기는 크롬에서 열어 주세요 (포털 상단 "크롬으로 열기").', '⚠️');
      } else if (!jaVoice && !jaVoiceWarned && window.speechSynthesis.getVoices().length > 0) {
        jaVoiceWarned = true;
        showToast('이 기기에 일본어 TTS 음성이 없어 한국어로 읽힐 수 있어요. 설정 → 일반 → 텍스트 음성 변환(TTS) → Google 음성 엔진 → 일본어 음성 데이터를 설치해 주세요.', '⚠️');
      }
    }

    // --- FIXED ROBUST TOKEN-BASED FURIGANA PARSER (Prevents nested rubies and vertical stacking) ---
    function renderRubyFromText(ja, hira) {
      let tokens = [];
      let res = ja;
      for (const [k, r] of FURIGANA_MAP) {
        if (res.includes(k)) {
          const placeholder = `___RUBY_${tokens.length}___`;
          tokens.push(`<ruby>${k}<rt>${r}</rt></ruby>`);
          res = res.split(k).join(placeholder);
        }
      }
      tokens.forEach((tag, idx) => {
        res = res.split(`___RUBY_${idx}___`).join(tag);
      });
      return res;
    }

