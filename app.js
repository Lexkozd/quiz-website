(() => {
  const mp = window.QuizMultiplayer;
  const QUIZ_CATALOG = {
    winter: {
      id: "winter",
      label: "❄️ Winter",
      title: window.QUIZ_DATA?.title || "Winter Quiz",
      questions: Array.isArray(window.QUIZ_DATA?.questions) ? window.QUIZ_DATA.questions : []
    },
    maths: {
      id: "maths",
      label: "🧮 Maths",
      title: window.MATHS_QUIZ_DATA?.title || "Maths Quiz",
      questions: Array.isArray(window.MATHS_QUIZ_DATA?.questions)
        ? window.MATHS_QUIZ_DATA.questions
        : []
    }
  };
  const optionLetters = ["a", "b", "c", "d"];

  // Screens
  const startScreen = document.getElementById("start-screen");
  const lobbyScreen = document.getElementById("lobby-screen");
  const quizScreen = document.getElementById("quiz-screen");
  const roundResultScreen = document.getElementById("round-result-screen");
  const resultScreen = document.getElementById("result-screen");
  const allScreens = [startScreen, lobbyScreen, quizScreen, roundResultScreen, resultScreen];

  // Start screen elements
  const quizTitleEl = document.getElementById("quiz-title");
  const openSoloBtn = document.getElementById("open-solo-btn");
  const openMpBtn = document.getElementById("open-mp-btn");
  const soloPanel = document.getElementById("solo-panel");
  const soloQuestionCountInput = document.getElementById("solo-question-count");
  const soloQuestionMaxEl = document.getElementById("solo-question-max");
  const soloTimerToggle = document.getElementById("solo-timer-toggle");
  const startBtn = document.getElementById("start-btn");
  const mpPanel = document.getElementById("mp-panel");
  const playerNameInput = document.getElementById("player-name-input");
  const roomCodeInput = document.getElementById("room-code-input");
  const joinRoomBtn = document.getElementById("join-room-btn");
  const scanQrBtn = document.getElementById("scan-qr-btn");
  const createRoomBtn = document.getElementById("create-room-btn");
  const mpStatusEl = document.getElementById("mp-status");

  // Global controls & Modals
  const exitBtn = document.getElementById("exit-btn");
  const musicToggleBtn = document.getElementById("music-toggle-btn");
  const musicIconEl = document.getElementById("music-icon");
  const musicLabelEl = document.getElementById("music-label");
  const exitModal = document.getElementById("exit-modal");
  const exitModalDescEl = document.getElementById("exit-modal-desc");
  const stayBtn = document.getElementById("stay-btn");
  const confirmLeaveBtn = document.getElementById("confirm-leave-btn");
  const qrScannerModal = document.getElementById("qr-scanner-modal");
  const qrVideoEl = document.getElementById("qr-video");
  const qrScannerStatusEl = document.getElementById("qr-scanner-status");
  const closeQrScannerBtn = document.getElementById("close-qr-scanner-btn");

  // Lobby screen elements
  const lobbyRoleBadgeEl = document.getElementById("lobby-role-badge");
  const lobbyRoomCodeEl = document.getElementById("lobby-room-code");
  const copyCodeBtn = document.getElementById("copy-code-btn");
  const lobbyQrWrapEl = document.getElementById("lobby-qr-wrap");
  const lobbyQrBoxEl = document.getElementById("lobby-qr-box");
  const lobbyCategoryPickerEl = document.getElementById("lobby-category-picker");
  const lobbyCategoryDisplayEl = document.getElementById("lobby-category-display");
  const lobbyQuestionCountInput = document.getElementById("lobby-question-count");
  const lobbyQuestionMaxEl = document.getElementById("lobby-question-max");
  const lobbyQuestionDisplayEl = document.getElementById("lobby-question-display");
  const lobbyTimerSwitchEl = document.getElementById("lobby-timer-switch");
  const lobbyTimerToggle = document.getElementById("lobby-timer-toggle");
  const lobbyTimerDisplayEl = document.getElementById("lobby-timer-display");
  const lobbyTvToggleRow = document.getElementById("lobby-tv-toggle-row");
  const lobbyTvModeToggle = document.getElementById("lobby-tv-mode-toggle");
  const lobbyPlayerCountEl = document.getElementById("lobby-player-count");
  const lobbyPlayersListEl = document.getElementById("lobby-players-list");
  const hostStartBtn = document.getElementById("host-start-btn");
  const guestWaitMsgEl = document.getElementById("guest-wait-msg");
  const leaveRoomBtn = document.getElementById("leave-room-btn");

  // Quiz screen elements
  const questionCounterEl = document.getElementById("question-counter");
  const timerPillEl = document.getElementById("timer-pill");
  const timerBarWrapEl = document.getElementById("timer-bar-wrap");
  const timerBarFillEl = document.getElementById("timer-bar-fill");
  const answeredCounterEl = document.getElementById("answered-counter");
  const scoreCounterEl = document.getElementById("score-counter");
  const progressFillEl = document.getElementById("progress-fill");
  const mpLiveBarEl = document.getElementById("mp-live-bar");
  const questionStageEl = document.getElementById("question-stage");
  const finalRoundBannerEl = document.getElementById("final-round-banner");
  const questionTextEl = document.getElementById("question-text");
  const optionsListEl = document.getElementById("options-list");
  const feedbackBoxEl = document.getElementById("feedback-box");
  const feedbackTitleEl = document.getElementById("feedback-title");
  const feedbackExplanationEl = document.getElementById("feedback-explanation");
  const keyboardHintEl = document.getElementById("keyboard-hint");
  const nextBtn = document.getElementById("next-btn");
  const tvScoreboardEl = document.getElementById("tv-scoreboard");
  const tvRoomBadgeEl = document.getElementById("tv-room-badge");
  const tvAnsweredStatusEl = document.getElementById("tv-answered-status");
  const tvLeaderboardListEl = document.getElementById("tv-leaderboard-list");

  // Round result screen elements (multiplayer between questions)
  const roundBadgeEl = document.getElementById("round-badge");
  const roundPointsPillEl = document.getElementById("round-points-pill");
  const roundVerdictBannerEl = document.getElementById("round-verdict-banner");
  const roundBonusTagsEl = document.getElementById("round-bonus-tags");
  const roundVerdictTitleEl = document.getElementById("round-verdict-title");
  const roundCorrectAnswerEl = document.getElementById("round-correct-answer");
  const roundVerdictDetailEl = document.getElementById("round-verdict-detail");
  const roundFastestCalloutEl = document.getElementById("round-fastest-callout");
  const roundLeaderboardListEl = document.getElementById("round-leaderboard-list");
  const roundNextBtn = document.getElementById("round-next-btn");
  const roundWaitMsgEl = document.getElementById("round-wait-msg");

  // Result screen elements
  const resultHeadingEl = document.getElementById("result-heading");
  const personalScoreSummaryEl = document.getElementById("personal-score-summary");
  const tvPodiumSectionEl = document.getElementById("tv-podium-section");
  const personalReviewSectionEl = document.getElementById("personal-review-section");
  const resultPercentageEl = document.getElementById("result-percentage");
  const resultFractionEl = document.getElementById("result-fraction");
  const resultMessageEl = document.getElementById("result-message");
  const mpLeaderboardSection = document.getElementById("mp-leaderboard-section");
  const mpLeaderboardList = document.getElementById("mp-leaderboard-list");
  const restartBtn = document.getElementById("restart-btn");
  const homeBtn = document.getElementById("home-btn");
  const reviewListEl = document.getElementById("review-list");

  const themeButtons = document.querySelectorAll(".theme-btn");
  const categoryButtons = document.querySelectorAll(".category-btn");
  const THEME_STORAGE_KEY = "winter-quiz-theme";
  const NAME_STORAGE_KEY = "winter-quiz-player-name";
  const VALID_THEMES = new Set(["snow", "forest", "fireplace", "aurora"]);

  // Capture base URL path once so room links resolve cleanly as /quiz-website/CODE
  const APP_BASE_PATH = (() => {
    const cleanPath = window.location.pathname.replace(/\/index\.html$/i, "");
    return cleanPath.endsWith("/") ? cleanPath : `${cleanPath}/`;
  })();

  function getRoomUrl(code) {
    const cleanCode = String(code || "").trim().toUpperCase();
    if (!cleanCode) return window.location.origin + APP_BASE_PATH;
    return `${window.location.origin}${APP_BASE_PATH}${encodeURIComponent(cleanCode)}`;
  }

  function setBrowserRoomUrl(code) {
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;
    try {
      const cleanCode = String(code || "").trim().toUpperCase();
      const target = cleanCode ? `${APP_BASE_PATH}${encodeURIComponent(cleanCode)}` : APP_BASE_PATH;
      window.history.replaceState(null, "", target);
    } catch {
      // Ignore history API errors in restricted environments.
    }
  }

  // Music tracks (host device / solo only — never plays on multiplayer guests)
  const MUSIC_TRACKS = [
    { name: "Winter Quiz", src: "Assets/Winter%20Quiz.mp3" }
  ];
  const bgMusic = new Audio(MUSIC_TRACKS[0].src);
  bgMusic.preload = "none";
  bgMusic.loop = true;
  bgMusic.volume = 0;
  let musicMuted = false;
  let musicFadeTimer = null;

  // App state
  let activeScreen = startScreen;
  let screenTransitionToken = 0;
  let questionTransitionTimer = null;
  let questionMounted = true;
  let selectedCategories = ["winter"];
  const QUESTION_TIMER_SECONDS = 20;
  let activeQuestions = QUIZ_CATALOG.winter.questions.slice();
  let currentIndex = 0;
  let score = 0;
  let soloStreak = 0;
  let answered = false;
  let selectedAnswerIndex = null;
  let questionRevealed = false;
  let pendingRevealInfo = null;
  let userAnswers = [];
  let isMultiplayer = false;
  let latestPlayers = [];
  let prevLeaderboardOrder = [];
  let roundSlideTimer = null;
  let activeTimerSeconds = QUESTION_TIMER_SECONDS;
  let questionTimerInterval = null;
  let questionTimerEndsAt = 0;
  let lastRevealFirstKey = null;

  // QR scanner runtime state
  let qrStream = null;
  let qrScanTimer = null;
  let qrScanCanvas = null;
  let qrScanCtx = null;
  let qrDetector = null;
  let qrScanBusy = false;

  function isFinalDoubleRound(index = currentIndex) {
    return activeQuestions.length >= 2 && index === activeQuestions.length - 1;
  }

  function stopQuestionTimer(hideUi = false) {
    if (questionTimerInterval) {
      clearInterval(questionTimerInterval);
      questionTimerInterval = null;
    }
    if (hideUi) {
      timerPillEl.classList.add("hidden");
      timerBarWrapEl.classList.add("hidden");
    }
  }

  function startQuestionTimer(totalSeconds, remainingMsOverride = null) {
    stopQuestionTimer(false);
    const secs = Math.max(0, Number(totalSeconds) || 0);
    if (secs <= 0) {
      timerPillEl.classList.add("hidden");
      timerBarWrapEl.classList.add("hidden");
      return;
    }

    const fullMs = secs * 1000;
    const initialRemMs =
      remainingMsOverride !== null && remainingMsOverride > 0
        ? Math.min(fullMs, remainingMsOverride)
        : fullMs;
    questionTimerEndsAt = Date.now() + initialRemMs;

    timerPillEl.classList.remove("hidden", "warning", "danger");
    timerBarWrapEl.classList.remove("hidden");
    timerBarFillEl.classList.remove("warning", "danger");

    const tick = () => {
      const remMs = Math.max(0, questionTimerEndsAt - Date.now());
      const remSecs = Math.ceil(remMs / 1000);
      const pct = Math.max(0, Math.min(100, (remMs / fullMs) * 100));

      timerPillEl.textContent = `⏱️ ${remSecs}s`;
      timerBarFillEl.style.width = `${pct}%`;

      const isDanger = remSecs <= 5;
      const isWarning = !isDanger && remSecs <= 9;
      timerPillEl.classList.toggle("danger", isDanger);
      timerPillEl.classList.toggle("warning", isWarning);
      timerBarFillEl.classList.toggle("danger", isDanger);
      timerBarFillEl.classList.toggle("warning", isWarning);

      if (remMs <= 0) {
        stopQuestionTimer(false);
        handleQuestionTimeout();
      }
    };

    tick();
    questionTimerInterval = setInterval(tick, 100);
  }

  function handleQuestionTimeout() {
    if (activeScreen !== quizScreen || questionRevealed) return;
    if (isMultiplayer) {
      if (mp?.getState().isHost) {
        const revealInfo = mp.hostRevealQuestion();
        if (revealInfo) {
          applyMultiplayerReveal(revealInfo);
        }
      } else {
        // Lock out buttons while host's reveal packet arrives
        const buttons = optionsListEl.querySelectorAll(".option-btn");
        buttons.forEach((btn) => {
          btn.disabled = true;
        });
        keyboardHintEl.textContent = "⏰ Time's up! Revealing round results...";
      }
      return;
    }

    if (!answered) {
      handleSoloTimeout();
    }
  }

  function renderLobbyQrCode(roomCode) {
    if (!roomCode || typeof window.qrcode !== "function") {
      lobbyQrWrapEl.classList.add("hidden");
      lobbyQrBoxEl.innerHTML = "";
      return;
    }
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(getRoomUrl(roomCode));
      qr.make();
      lobbyQrBoxEl.innerHTML = qr.createSvgTag({ scalable: true, margin: 1 });
      lobbyQrWrapEl.classList.remove("hidden");
    } catch {
      lobbyQrWrapEl.classList.add("hidden");
      lobbyQrBoxEl.innerHTML = "";
    }
  }

  function closeQrScanner() {
    if (qrScanTimer) {
      clearInterval(qrScanTimer);
      qrScanTimer = null;
    }
    qrScanBusy = false;
    if (qrStream) {
      qrStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors.
        }
      });
      qrStream = null;
    }
    if (qrVideoEl) {
      qrVideoEl.srcObject = null;
    }
    qrScannerModal.classList.add("hidden");
  }

  function handleQrCodeDecoded(rawValue) {
    const code = mp?.normalizeRoomCode?.(rawValue) || "";
    if (code.length < 4) return false;

    closeQrScanner();
    roomCodeInput.value = code;
    if (playerNameInput.value.trim()) {
      setMpStatus(mpStatusEl, `📷 Scanned room ${code}! Joining...`, "ok");
      handleJoinRoom();
    } else {
      setMpStatus(mpStatusEl, `📷 Scanned room ${code}! Enter your name to join.`, "ok");
      playerNameInput.focus();
    }
    return true;
  }

  async function openQrScanner() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      setMpStatus(
        mpStatusEl,
        "Camera scanning isn't supported in this browser. Type the room code instead.",
        "error"
      );
      return;
    }

    qrScannerModal.classList.remove("hidden");
    qrScannerStatusEl.textContent = "Starting camera...";

    try {
      qrStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
    } catch (err) {
      closeQrScanner();
      const denied = err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError";
      setMpStatus(
        mpStatusEl,
        denied
          ? "Camera permission was denied. Allow camera access or type the room code."
          : "No camera was found on this device. Type the room code instead.",
        "error"
      );
      return;
    }

    // In case the user closed the modal while permission prompt was open
    if (qrScannerModal.classList.contains("hidden")) {
      closeQrScanner();
      return;
    }

    qrVideoEl.srcObject = qrStream;
    try {
      await qrVideoEl.play();
    } catch {
      // Autoplay handled by playsinline/muted attributes.
    }

    qrScannerStatusEl.textContent = "Point your camera at the room QR code...";

    if (!qrDetector && typeof window.BarcodeDetector === "function") {
      try {
        qrDetector = new window.BarcodeDetector({ formats: ["qr_code"] });
      } catch {
        qrDetector = null;
      }
    }

    qrScanTimer = setInterval(async () => {
      if (qrScanBusy || !qrStream || qrVideoEl.readyState < 2) return;
      const vw = qrVideoEl.videoWidth;
      const vh = qrVideoEl.videoHeight;
      if (!vw || !vh) return;
      qrScanBusy = true;

      try {
        if (qrDetector) {
          const codes = await qrDetector.detect(qrVideoEl);
          if (codes && codes.length > 0 && codes[0].rawValue) {
            if (handleQrCodeDecoded(codes[0].rawValue)) return;
          }
        } else if (typeof window.jsQR === "function") {
          if (!qrScanCanvas) {
            qrScanCanvas = document.createElement("canvas");
            qrScanCtx = qrScanCanvas.getContext("2d", { willReadFrequently: true });
          }
          const scale = Math.min(1, 640 / Math.max(vw, vh));
          const w = Math.max(1, Math.round(vw * scale));
          const h = Math.max(1, Math.round(vh * scale));
          if (qrScanCanvas.width !== w || qrScanCanvas.height !== h) {
            qrScanCanvas.width = w;
            qrScanCanvas.height = h;
          }
          qrScanCtx.drawImage(qrVideoEl, 0, 0, w, h);
          const imgData = qrScanCtx.getImageData(0, 0, w, h);
          const found = window.jsQR(imgData.data, w, h, { inversionAttempts: "dontInvert" });
          if (found && found.data) {
            if (handleQrCodeDecoded(found.data)) return;
          }
        }
      } catch {
        // Ignore transient frame decode errors.
      } finally {
        qrScanBusy = false;
      }
    }, 150);
  }

  window.addEventListener("beforeunload", closeQrScanner);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !qrScannerModal.classList.contains("hidden")) {
      closeQrScanner();
    }
  });

  function clearRoundSlideTimer() {
    if (roundSlideTimer) {
      clearTimeout(roundSlideTimer);
      roundSlideTimer = null;
    }
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function getOrderRankMap(order) {
    const map = new Map();
    order.forEach((key, idx) => map.set(key, idx));
    return map;
  }

  function sortPlayersForLeaderboard(players, usePreRoundScore = false) {
    const prevRank = getOrderRankMap(prevLeaderboardOrder);
    return [...players].sort((a, b) => {
      const scoreA = usePreRoundScore
        ? Math.max(0, (Number(a.score) || 0) - (Number(a.lastPoints) || 0))
        : Number(a.score) || 0;
      const scoreB = usePreRoundScore
        ? Math.max(0, (Number(b.score) || 0) - (Number(b.lastPoints) || 0))
        : Number(b.score) || 0;
      if (scoreB !== scoreA) return scoreB - scoreA;
      if (!usePreRoundScore && (b.lastPoints || 0) !== (a.lastPoints || 0)) {
        return (b.lastPoints || 0) - (a.lastPoints || 0);
      }
      const rankA = prevRank.has(a.key) ? prevRank.get(a.key) : Number.MAX_SAFE_INTEGER;
      const rankB = prevRank.has(b.key) ? prevRank.get(b.key) : Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) return rankA - rankB;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  // Smooth FLIP animation: measures existing rows, reorders DOM nodes in-place, and slides movers up/down
  function flipReorderList(listEl, orderedKeys, getOrCreateRow) {
    const existingRows = new Map();
    const oldRects = new Map();
    const oldIndices = new Map();

    Array.from(listEl.children).forEach((child, idx) => {
      const key = child.dataset?.playerKey;
      if (!key) return;
      existingRows.set(key, child);
      oldIndices.set(key, idx);
      oldRects.set(key, child.getBoundingClientRect());
    });

    // Clear any stale non-player placeholder (e.g. empty message)
    Array.from(listEl.children).forEach((child) => {
      const key = child.dataset?.playerKey;
      if (!key || !orderedKeys.includes(key)) {
        child.remove();
      }
    });

    const nodes = orderedKeys.map((key, newIdx) => {
      const oldIdx = oldIndices.has(key) ? oldIndices.get(key) : newIdx;
      const shift = oldIdx - newIdx; // > 0 moved up, < 0 moved down
      const row = getOrCreateRow(key, existingRows.get(key) || null, newIdx, shift);
      row.dataset.playerKey = key;
      listEl.appendChild(row);
      return { key, row, shift };
    });

    if (prefersReducedMotion()) return;

    const moving = [];
    nodes.forEach(({ key, row, shift }) => {
      const prevRect = oldRects.get(key);
      if (!prevRect) return;
      const nextRect = row.getBoundingClientRect();
      const dy = prevRect.top - nextRect.top;
      if (Math.abs(dy) > 1) {
        moving.push({ row, dy, shift });
      }
    });

    if (moving.length === 0) return;

    // Invert: snap to previous visual Y position with transitions disabled
    moving.forEach(({ row, dy, shift }) => {
      row.classList.remove("is-sliding", "moved-up", "moved-down");
      row.classList.add("is-flipping");
      if (shift > 0) row.classList.add("moved-up");
      else if (shift < 0) row.classList.add("moved-down");
      row.style.transform = `translateY(${dy}px)`;
    });

    // Force layout flush before enabling transition
    void listEl.offsetHeight;

    // Play: smoothly slide to final Y position
    requestAnimationFrame(() => {
      moving.forEach(({ row }) => {
        row.classList.remove("is-flipping");
        row.classList.add("is-sliding");
        row.style.transform = "translateY(0)";
      });

      setTimeout(() => {
        moving.forEach(({ row }) => {
          row.classList.remove("is-sliding", "moved-up", "moved-down");
          row.style.transform = "";
        });
      }, 780);
    });
  }

  function isTvHost() {
    return Boolean(isMultiplayer && mp?.getState().isHost && mp?.getState().hostSpectator);
  }

  function syncTvHostUi() {
    const tvActive = isTvHost();
    document.body.classList.toggle("tv-host-mode", tvActive);
    if (isMultiplayer) {
      const mpState = mp.getState();
      lobbyRoleBadgeEl.textContent = mpState.isHost
        ? tvActive
          ? "📺 TV Mode"
          : "👑 Host"
        : "⛄ Player";
      lobbyTvToggleRow.classList.toggle("hidden", !mpState.isHost);
      lobbyTvModeToggle.checked = tvActive;
    } else {
      lobbyTvToggleRow.classList.add("hidden");
    }
  }

  // Host-only music controls (never shown on main menu or multiplayer guest devices)
  function canPlayMusicOnThisDevice() {
    if (activeScreen === startScreen) return false;
    if (!isMultiplayer) return true;
    return Boolean(mp?.getState().isHost);
  }

  function updateMusicButton() {
    const allowed = canPlayMusicOnThisDevice();
    musicToggleBtn.classList.toggle("hidden", !allowed);
    if (!allowed) return;
    musicIconEl.textContent = musicMuted ? "🔇" : "🔊";
    musicLabelEl.textContent = musicMuted ? " Muted" : " Music";
    musicToggleBtn.setAttribute("aria-pressed", String(!musicMuted));
  }

  function fadeMusicTo(targetVolume, onDone) {
    if (musicFadeTimer) {
      clearInterval(musicFadeTimer);
      musicFadeTimer = null;
    }
    const step = 0.04;
    musicFadeTimer = setInterval(() => {
      const diff = targetVolume - bgMusic.volume;
      if (Math.abs(diff) <= step) {
        bgMusic.volume = targetVolume;
        clearInterval(musicFadeTimer);
        musicFadeTimer = null;
        onDone?.();
      } else {
        bgMusic.volume = Math.max(0, Math.min(1, bgMusic.volume + Math.sign(diff) * step));
      }
    }, 45);
  }

  function startHostMusic() {
    if (!canPlayMusicOnThisDevice()) {
      stopHostMusic();
      return;
    }
    updateMusicButton();
    if (musicMuted) return;
    bgMusic.play().then(() => {
      fadeMusicTo(0.45);
    }).catch(() => {
      // Browser autoplay policy may wait for next click; toggle button remains ready.
    });
  }

  function stopHostMusic() {
    if (musicFadeTimer) {
      clearInterval(musicFadeTimer);
      musicFadeTimer = null;
    }
    bgMusic.pause();
    bgMusic.currentTime = 0;
    bgMusic.volume = 0;
    updateMusicButton();
  }

  // Multiplayer answered progress helpers
  function getAnsweredStats(players = latestPlayers) {
    const connected = (Array.isArray(players) ? players : []).filter((p) => p.connected !== false);
    const answeredCount = connected.filter((p) => p.answered).length;
    return {
      answeredCount,
      totalCount: connected.length,
      allAnswered: connected.length > 0 && answeredCount === connected.length
    };
  }

  function updateAnsweredCounterUi(players = latestPlayers) {
    if (!isMultiplayer) {
      answeredCounterEl.classList.add("hidden");
      return;
    }
    const { answeredCount, totalCount, allAnswered } = getAnsweredStats(players);
    answeredCounterEl.classList.remove("hidden");
    answeredCounterEl.classList.toggle("all-answered", allAnswered);
    answeredCounterEl.textContent = allAnswered
      ? `✅ ${answeredCount}/${totalCount}`
      : `👥 ${answeredCount}/${totalCount}`;
    answeredCounterEl.title = `${answeredCount} of ${totalCount} players answered`;
  }

  function checkMultiplayerAllAnswered() {
    if (!isMultiplayer || !mp?.getState().isHost) return;
    if (activeScreen !== quizScreen || !questionMounted) return;
    if (questionRevealed) return;

    const { allAnswered } = getAnsweredStats();
    if (!allAnswered) return;

    const revealInfo = mp.hostRevealQuestion();
    if (revealInfo) {
      applyMultiplayerReveal(revealInfo);
    }
  }

  const DEFAULT_QUESTION_COUNT = 10;
  const CATEGORY_ORDER = Object.keys(QUIZ_CATALOG);

  function normalizeCategories(categories) {
    const rawList = Array.isArray(categories)
      ? categories
      : typeof categories === "string" && categories
        ? [categories]
        : [];
    const set = new Set(rawList.filter((id) => Boolean(QUIZ_CATALOG[id])));
    const ordered = CATEGORY_ORDER.filter((id) => set.has(id));
    return ordered.length > 0 ? ordered : ["winter"];
  }

  function getSelectedLabel(categories = selectedCategories) {
    return normalizeCategories(categories)
      .map((id) => QUIZ_CATALOG[id].label)
      .join(" + ");
  }

  function getSelectedTitle(categories = selectedCategories) {
    const list = normalizeCategories(categories);
    if (list.length === 1) return QUIZ_CATALOG[list[0]].title;
    return "Winter & Maths Quiz";
  }

  function getCurrentPool(categories = selectedCategories) {
    const list = normalizeCategories(categories);
    const combined = [];
    list.forEach((id) => {
      combined.push(...QUIZ_CATALOG[id].questions);
    });
    return combined;
  }

  function getDefaultQuestionCount(categories = selectedCategories) {
    const pool = getCurrentPool(categories);
    return Math.min(DEFAULT_QUESTION_COUNT, Math.max(1, pool.length));
  }

  function clampQuestionInput(inputEl, categories = selectedCategories) {
    const pool = getCurrentPool(categories);
    if (pool.length === 0) return 0;
    const raw = parseInt(inputEl.value, 10);
    const clamped = Number.isNaN(raw)
      ? getDefaultQuestionCount(categories)
      : Math.max(1, Math.min(pool.length, raw));
    inputEl.value = String(clamped);
    return clamped;
  }

  function setQuizCategories(categories, syncToRoom = false) {
    selectedCategories = normalizeCategories(categories);
    const pool = getCurrentPool(selectedCategories);
    const maxCount = Math.max(1, pool.length);

    categoryButtons.forEach((btn) => {
      const isActive = selectedCategories.includes(btn.dataset.category);
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-checked", String(isActive));
    });

    lobbyCategoryDisplayEl.textContent = getSelectedLabel(selectedCategories);
    soloQuestionMaxEl.textContent = `(Max: ${pool.length})`;
    lobbyQuestionMaxEl.textContent = `(Max: ${pool.length})`;

    [soloQuestionCountInput, lobbyQuestionCountInput].forEach((input) => {
      input.min = "1";
      input.max = String(maxCount);
      clampQuestionInput(input, selectedCategories);
    });

    startBtn.disabled = pool.length === 0;
    if (pool.length === 0) {
      startBtn.textContent = "No questions added yet";
    } else if (selectedCategories.length > 1) {
      startBtn.textContent = "✨ Start Mixed Quiz";
    } else if (selectedCategories[0] === "maths") {
      startBtn.textContent = "🧮 Start Maths Quiz";
    } else {
      startBtn.textContent = "⛄ Start Quiz";
    }

    if (syncToRoom && isMultiplayer && mp?.getState().isHost) {
      const count = clampQuestionInput(lobbyQuestionCountInput, selectedCategories);
      applyQuestionCount(count, selectedCategories);
      mp.hostSetSettings({
        totalQuestions: count,
        quizCategories: selectedCategories
      });
    }
  }

  function toggleQuizCategory(categoryId, syncToRoom = false) {
    if (!QUIZ_CATALOG[categoryId]) return;
    const isCurrentlySelected = selectedCategories.includes(categoryId);
    // Keep at least one quiz topic selected at all times
    if (isCurrentlySelected && selectedCategories.length === 1) {
      return;
    }
    const nextList = isCurrentlySelected
      ? selectedCategories.filter((id) => id !== categoryId)
      : [...selectedCategories, categoryId];
    setQuizCategories(nextList, syncToRoom);
  }

  function buildRandomQuestionOrder(count, categories = selectedCategories) {
    const pool = getCurrentPool(categories);
    const safeCount = Math.max(1, Math.min(pool.length, Number(count) || pool.length));
    const indices = Array.from({ length: pool.length }, (_, i) => i);
    // Fisher-Yates shuffle over the combined selected question pool
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices.slice(0, safeCount);
  }

  function applyQuestionOrder(order, fallbackCount, categories = selectedCategories) {
    const pool = getCurrentPool(categories);
    if (Array.isArray(order) && order.length > 0) {
      const mapped = order
        .map((idx) => pool[idx])
        .filter((q) => q && typeof q === "object");
      if (mapped.length > 0) {
        activeQuestions = mapped;
        return activeQuestions.length;
      }
    }
    return applyQuestionCount(fallbackCount, categories);
  }

  function applyQuestionCount(count, categories = selectedCategories) {
    const pool = getCurrentPool(categories);
    const safeCount = Math.max(1, Math.min(pool.length, Number(count) || pool.length));
    activeQuestions = pool.slice(0, safeCount);
    return safeCount;
  }

  function setActiveMenuTab(tab) {
    const showSolo = tab === "solo";
    const showMp = tab === "multiplayer";

    soloPanel.classList.toggle("hidden", !showSolo);
    mpPanel.classList.toggle("hidden", !showMp);

    openSoloBtn.classList.toggle("btn-primary", !showMp);
    openSoloBtn.classList.toggle("btn-secondary", showMp);
    openSoloBtn.setAttribute("aria-expanded", String(showSolo));

    openMpBtn.classList.toggle("btn-primary", showMp);
    openMpBtn.classList.toggle("btn-secondary", !showMp);
    openMpBtn.setAttribute("aria-expanded", String(showMp));
  }

  // Theme handling
  function applyTheme(themeName) {
    const safeTheme = VALID_THEMES.has(themeName) ? themeName : "snow";
    document.body.dataset.theme = safeTheme;

    themeButtons.forEach((btn) => {
      const isActive = btn.dataset.themeChoice === safeTheme;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    try {
      localStorage.setItem(THEME_STORAGE_KEY, safeTheme);
    } catch {
      // Ignore storage errors.
    }
  }

  function initTheme() {
    let saved = "snow";
    try {
      saved = localStorage.getItem(THEME_STORAGE_KEY) || "snow";
    } catch {
      saved = "snow";
    }
    applyTheme(saved);

    themeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.themeChoice);
      });
    });
  }

  // Smooth fade-out / fade-in screen switcher
  function showScreen(screenToShow) {
    const isQuiz = screenToShow === quizScreen;
    const isRoundResult = screenToShow === roundResultScreen;
    if (!isQuiz) {
      stopQuestionTimer(true);
    }
    document.body.classList.toggle("bg-blurred", isQuiz || isRoundResult);
    document.body.classList.toggle("quiz-mode", isQuiz);
    document.body.classList.toggle("round-result-mode", isRoundResult);
    exitBtn.classList.toggle("hidden", screenToShow === startScreen);
    if (screenToShow === startScreen) {
      document.title = QUIZ_CATALOG.winter.title;
    }

    if (activeScreen === screenToShow && !screenToShow.classList.contains("hidden")) {
      updateMusicButton();
      return;
    }

    const token = ++screenTransitionToken;
    const prevScreen = activeScreen;
    activeScreen = screenToShow;
    updateMusicButton();

    const revealNext = () => {
      if (token !== screenTransitionToken) return;
      allScreens.forEach((screen) => {
        if (screen !== screenToShow) {
          screen.classList.add("hidden");
          screen.classList.remove("screen-visible", "screen-entering", "screen-leaving");
        }
      });

      screenToShow.classList.remove("hidden", "screen-leaving", "screen-visible");
      screenToShow.classList.add("screen-entering");

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (token !== screenTransitionToken) return;
          screenToShow.classList.remove("screen-entering");
          screenToShow.classList.add("screen-visible");
        });
      });
    };

    if (prevScreen && !prevScreen.classList.contains("hidden")) {
      prevScreen.classList.remove("screen-visible", "screen-entering");
      prevScreen.classList.add("screen-leaving");
      setTimeout(revealNext, 220);
    } else {
      revealNext();
    }
  }

  // Status banner helper
  function setMpStatus(el, message, kind = "info") {
    if (!message) {
      el.classList.add("hidden");
      return;
    }
    el.textContent = message;
    el.className = `mp-status ${kind}`;
  }

  function setMpButtonsBusy(busy) {
    joinRoomBtn.disabled = busy;
    createRoomBtn.disabled = busy;
  }

  function renderTvLiveLeaderboard(players) {
    const mpState = mp?.getState();
    tvRoomBadgeEl.textContent = `🔑 ${mpState?.roomCode || "-----"}`;

    const connected = players.filter((p) => p.connected !== false);
    const answeredCount = connected.filter((p) => p.answered).length;
    tvAnsweredStatusEl.textContent =
      connected.length === 0
        ? "⏳ Waiting for players..."
        : `👥 ${answeredCount} / ${connected.length} Answered`;

    const sorted = sortPlayersForLeaderboard(players, false);
    const medals = ["🥇", "🥈", "🥉"];

    if (sorted.length === 0) {
      tvLeaderboardListEl.innerHTML = "";
      const empty = document.createElement("li");
      empty.className = "tv-empty-row";
      empty.textContent = "No players in room yet.";
      tvLeaderboardListEl.appendChild(empty);
      return;
    }

    const byKey = new Map(sorted.map((p) => [p.key, p]));
    flipReorderList(
      tvLeaderboardListEl,
      sorted.map((p) => p.key),
      (key, existingLi, idx) => {
        const player = byKey.get(key);
        const li = existingLi || document.createElement("li");
        const isOffline = player.connected === false;
        li.className = `tv-score-row${player.answered ? " answered" : ""}${isOffline ? " offline" : ""}`;
        li.innerHTML = "";

        const left = document.createElement("span");
        left.className = "tv-score-left";
        const rank = medals[idx] || `#${idx + 1}`;
        const streakTag = (player.streak || 0) >= 3 ? ` 🔥${player.streak}` : "";
        left.textContent = `${rank} ${player.name}${streakTag}`;

        const right = document.createElement("span");
        right.className = "tv-score-right";

        const pts = document.createElement("span");
        pts.className = "tv-score-pts";
        const delta =
          questionRevealed && player.lastPoints > 0
            ? ` (+${player.lastPoints}${player.lastPoints === 2 ? "⚡" : ""})`
            : "";
        pts.textContent = `⭐ ${player.score}${delta}`;

        const status = document.createElement("span");
        status.textContent = isOffline ? "💤" : player.answered ? "✅" : "⏳";

        right.appendChild(pts);
        right.appendChild(status);
        li.appendChild(left);
        li.appendChild(right);
        return li;
      }
    );
  }

  function renderTvPodium(players) {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const topThree = sorted.slice(0, 3);
    tvPodiumSectionEl.innerHTML = "";

    if (topThree.length === 0) {
      tvPodiumSectionEl.classList.add("hidden");
      return;
    }

    // Visual podium order: 2nd (left), 1st (center), 3rd (right)
    const displayOrder =
      topThree.length >= 3
        ? [
            { player: topThree[1], place: 2, medal: "🥈" },
            { player: topThree[0], place: 1, medal: "🥇" },
            { player: topThree[2], place: 3, medal: "🥉" }
          ]
        : topThree.map((player, idx) => ({
            player,
            place: idx + 1,
            medal: idx === 0 ? "🥇" : "🥈"
          }));

    displayOrder.forEach(({ player, place, medal }, i) => {
      const card = document.createElement("div");
      card.className = `podium-slot place-${place}`;
      card.style.animationDelay = `${i * 80}ms`;

      const medalEl = document.createElement("span");
      medalEl.className = "podium-medal";
      medalEl.textContent = medal;

      const nameEl = document.createElement("strong");
      nameEl.className = "podium-name";
      nameEl.textContent = player.name;

      const scoreEl = document.createElement("span");
      scoreEl.className = "podium-score";
      scoreEl.textContent = `⭐ ${player.score} ${player.score === 1 ? "pt" : "pts"}`;

      card.appendChild(medalEl);
      card.appendChild(nameEl);
      card.appendChild(scoreEl);
      tvPodiumSectionEl.appendChild(card);
    });

    tvPodiumSectionEl.classList.remove("hidden");
  }

  // Render lobby & live players list
  function renderPlayers(players) {
    latestPlayers = Array.isArray(players) ? players : [];
    const myKey = mp?.getState().playerKey;
    const tvActive = isTvHost();

    // Lobby list
    lobbyPlayerCountEl.textContent = String(latestPlayers.length);
    lobbyPlayersListEl.innerHTML = "";
    if (latestPlayers.length === 0) {
      const emptyLi = document.createElement("li");
      emptyLi.className = "tv-empty-row";
      emptyLi.textContent = "Waiting for players to join with the room code...";
      lobbyPlayersListEl.appendChild(emptyLi);
    } else {
      latestPlayers.forEach((player) => {
        const li = document.createElement("li");
        li.className = `player-row${player.connected === false ? " offline" : ""}`;

        const nameSpan = document.createElement("span");
        const crown = player.isHost ? "👑 " : "⛄ ";
        const youTag = !tvActive && player.key === myKey ? " (You)" : "";
        nameSpan.textContent = `${crown}${player.name}${youTag}`;

        const badge = document.createElement("span");
        badge.className = "player-tag";
        if (player.isHost) {
          badge.textContent = "Host";
        } else if (player.connected === false) {
          badge.textContent = "💤 Reconnecting";
        } else {
          badge.textContent = "Ready";
        }

        li.appendChild(nameSpan);
        li.appendChild(badge);
        lobbyPlayersListEl.appendChild(li);
      });
    }

    // Live quiz bar / TV scoreboard
    if (isMultiplayer) {
      updateAnsweredCounterUi(latestPlayers);
      if (tvActive) {
        mpLiveBarEl.classList.add("hidden");
        tvScoreboardEl.classList.remove("hidden");
        renderTvLiveLeaderboard(latestPlayers);
      } else {
        tvScoreboardEl.classList.add("hidden");
        mpLiveBarEl.classList.remove("hidden");
        mpLiveBarEl.innerHTML = "";
        latestPlayers.forEach((player) => {
          const chip = document.createElement("span");
          const isOffline = player.connected === false;
          chip.className = `mp-player-chip${player.answered ? " answered" : ""}${isOffline ? " offline" : ""}`;
          const icon = player.isHost ? "👑" : "⛄";
          const statusIcon = isOffline ? "💤" : player.answered ? "✅" : "⏳";
          const delta =
            questionRevealed && player.lastPoints > 0
              ? ` (+${player.lastPoints}${player.lastPoints === 2 ? "⚡" : ""})`
              : "";
          chip.textContent = `${icon} ${player.name}: ${player.score}${delta} ${statusIcon}`;
          mpLiveBarEl.appendChild(chip);
        });
      }

      // Update answered count hint for everyone in multiplayer, and reveal once all players answer
      const mpState = mp.getState();
      if (activeScreen === quizScreen) {
        const { answeredCount, totalCount, allAnswered } = getAnsweredStats(latestPlayers);
        if (questionRevealed) {
          if (mpState.isHost) {
            keyboardHintEl.textContent = allAnswered
              ? `✅ ${answeredCount}/${totalCount} answered! Press Next when ready`
              : "✅ Answer revealed! Press Next when ready";
          } else {
            keyboardHintEl.textContent = "⏳ Waiting for host for next question...";
          }
        } else if (mpState.isHost && (answered || tvActive)) {
          keyboardHintEl.textContent =
            totalCount === 0
              ? "📺 TV Mode — waiting for players"
              : `👥 ${answeredCount}/${totalCount} answered`;
        } else if (!mpState.isHost && answered) {
          keyboardHintEl.textContent = `👥 ${answeredCount}/${totalCount} answered • Waiting for others...`;
        }
        if (mpState.isHost && !questionRevealed) {
          checkMultiplayerAllAnswered();
        }
      }
    } else {
      answeredCounterEl.classList.add("hidden");
      mpLiveBarEl.classList.add("hidden");
      tvScoreboardEl.classList.add("hidden");
    }

    // Update round leaderboard if currently viewing between-round screen (unless initial slide is pending)
    if (isMultiplayer && activeScreen === roundResultScreen && !roundSlideTimer) {
      renderRoundLeaderboard(latestPlayers, { animateReveal: false });
    }

    // Update leaderboard & podium if currently on results screen
    if (isMultiplayer && activeScreen === resultScreen) {
      renderLeaderboard(latestPlayers);
      if (tvActive) {
        renderTvPodium(latestPlayers);
      }
    }
  }

  function populateRoundLeaderboardRow(li, player, idx, { showRoundGain, displayScore, shift }) {
    const myKey = mp?.getState().playerKey;
    const tvActive = isTvHost();
    const medals = ["🥇", "🥈", "🥉"];
    const isMe = !tvActive && player.key === myKey;
    const isOffline = player.connected === false;

    li.className = `round-lb-row${idx === 0 ? " rank-1" : ""}${isMe ? " is-me" : ""}${isOffline ? " offline" : ""}`;
    li.innerHTML = "";

    const left = document.createElement("div");
    left.className = "round-lb-left";

    const rankEl = document.createElement("span");
    rankEl.className = "round-lb-rank";
    rankEl.textContent = medals[idx] || `#${idx + 1}`;

    const nameEl = document.createElement("span");
    nameEl.className = "round-lb-name";
    const youTag = isMe ? " (You)" : "";
    const offlineTag = isOffline ? " 💤" : "";
    nameEl.textContent = `${player.name}${youTag}${offlineTag}`;

    left.appendChild(rankEl);
    left.appendChild(nameEl);

    if (showRoundGain && (player.streak || 0) >= 3) {
      const streakEl = document.createElement("span");
      streakEl.className = "streak-badge";
      streakEl.textContent = `🔥 ${player.streak}`;
      streakEl.title = `${player.streak} correct in a row!`;
      left.appendChild(streakEl);
    }

    if (shift && shift !== 0) {
      const shiftEl = document.createElement("span");
      shiftEl.className = `round-lb-shift ${shift > 0 ? "up" : "down"}`;
      shiftEl.textContent = shift > 0 ? `▲${shift}` : `▼${Math.abs(shift)}`;
      left.appendChild(shiftEl);
    }

    const right = document.createElement("div");
    right.className = "round-lb-right";

    const gained = Number(player.lastPoints) || 0;
    if (showRoundGain && gained > 0) {
      const deltaEl = document.createElement("span");
      const isFirst = lastRevealFirstKey && player.key === lastRevealFirstKey;
      const isBonus = gained >= 2 || isFirst || Boolean(player.lastStreakBonus);
      deltaEl.className = `round-lb-delta ${isBonus ? "bonus" : "gain"}`;
      const badges = `${isFirst ? " ⚡" : ""}${player.lastStreakBonus ? " 🔥" : ""}`;
      deltaEl.textContent = `+${gained}${badges}`;
      right.appendChild(deltaEl);
    }

    const scoreEl = document.createElement("strong");
    scoreEl.className = "round-lb-score";
    scoreEl.textContent = `⭐ ${displayScore} ${displayScore === 1 ? "pt" : "pts"}`;
    right.appendChild(scoreEl);

    li.appendChild(left);
    li.appendChild(right);
  }

  function renderRoundLeaderboard(players, { animateReveal = false } = {}) {
    clearRoundSlideTimer();

    const afterSorted = sortPlayersForLeaderboard(players, false);
    if (afterSorted.length === 0) {
      roundLeaderboardListEl.innerHTML = "";
      const empty = document.createElement("li");
      empty.className = "tv-empty-row";
      empty.textContent = "No players in room yet.";
      roundLeaderboardListEl.appendChild(empty);
      return;
    }

    const beforeSorted = sortPlayersForLeaderboard(players, true);
    const hasRankChange =
      animateReveal &&
      !prefersReducedMotion() &&
      afterSorted.some((p, idx) => beforeSorted[idx]?.key !== p.key);

    if (hasRankChange) {
      // Phase 1: Render pre-round standings so the user sees starting positions when screen fades in
      roundLeaderboardListEl.innerHTML = "";
      beforeSorted.forEach((player, idx) => {
        const li = document.createElement("li");
        li.dataset.playerKey = player.key;
        const prevScore = Math.max(0, (Number(player.score) || 0) - (Number(player.lastPoints) || 0));
        populateRoundLeaderboardRow(li, player, idx, {
          showRoundGain: false,
          displayScore: prevScore,
          shift: 0
        });
        li.style.animationDelay = `${idx * 45}ms`;
        roundLeaderboardListEl.appendChild(li);
      });

      // Record new order right away so even fast host skips keep accurate standings for next round
      prevLeaderboardOrder = afterSorted.map((p) => p.key);

      // Phase 2: Once the screen has faded in, FLIP-slide players up/down into their new positions
      roundSlideTimer = setTimeout(() => {
        roundSlideTimer = null;
        if (activeScreen !== roundResultScreen) return;
        const latestAfter = sortPlayersForLeaderboard(latestPlayers, false);
        const byKey = new Map(latestAfter.map((p) => [p.key, p]));
        flipReorderList(
          roundLeaderboardListEl,
          latestAfter.map((p) => p.key),
          (key, existingLi, newIdx, shift) => {
            const player = byKey.get(key);
            const li = existingLi || document.createElement("li");
            populateRoundLeaderboardRow(li, player, newIdx, {
              showRoundGain: true,
              displayScore: Number(player.score) || 0,
              shift
            });
            return li;
          }
        );
        prevLeaderboardOrder = latestAfter.map((p) => p.key);
      }, 650);
      return;
    }

    // No rank change (or live update on screen): FLIP in-place if rows exist, else fresh render
    const byKey = new Map(afterSorted.map((p) => [p.key, p]));
    const hasExistingPlayerRows =
      roundLeaderboardListEl.children.length > 0 &&
      Boolean(roundLeaderboardListEl.firstElementChild?.dataset?.playerKey);

    if (hasExistingPlayerRows && !animateReveal) {
      flipReorderList(
        roundLeaderboardListEl,
        afterSorted.map((p) => p.key),
        (key, existingLi, newIdx, shift) => {
          const player = byKey.get(key);
          const li = existingLi || document.createElement("li");
          populateRoundLeaderboardRow(li, player, newIdx, {
            showRoundGain: true,
            displayScore: Number(player.score) || 0,
            shift
          });
          return li;
        }
      );
    } else {
      roundLeaderboardListEl.innerHTML = "";
      afterSorted.forEach((player, idx) => {
        const li = document.createElement("li");
        li.dataset.playerKey = player.key;
        populateRoundLeaderboardRow(li, player, idx, {
          showRoundGain: true,
          displayScore: Number(player.score) || 0,
          shift: 0
        });
        li.style.animationDelay = `${idx * 55}ms`;
        roundLeaderboardListEl.appendChild(li);
      });
    }
    prevLeaderboardOrder = afterSorted.map((p) => p.key);
  }

  function renderLeaderboard(players) {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const myKey = mp?.getState().playerKey;
    const tvActive = isTvHost();
    const medals = ["🥇", "🥈", "🥉"];

    mpLeaderboardList.innerHTML = "";
    if (sorted.length === 0) {
      const empty = document.createElement("li");
      empty.className = "tv-empty-row";
      empty.textContent = "No players scored in this round.";
      mpLeaderboardList.appendChild(empty);
      return;
    }

    sorted.forEach((player, idx) => {
      const li = document.createElement("li");
      const isMe = !tvActive && player.key === myKey;
      li.className = `leaderboard-row${isMe ? " is-me" : ""}`;
      li.style.animationDelay = `${idx * 60}ms`;

      const left = document.createElement("span");
      const rank = medals[idx] || `#${idx + 1}`;
      const youTag = isMe ? " (You)" : "";
      const streakTag = (player.streak || 0) >= 3 ? ` 🔥${player.streak}` : "";
      left.textContent = `${rank} ${player.name}${youTag}${streakTag}`;

      const right = document.createElement("strong");
      right.textContent = `⭐ ${player.score} ${player.score === 1 ? "pt" : "pts"}`;

      li.appendChild(left);
      li.appendChild(right);
      mpLeaderboardList.appendChild(li);
    });
  }

  // Solo quiz start
  function startSoloQuiz() {
    const pool = getCurrentPool();
    if (pool.length === 0) return;
    clearRoundSlideTimer();
    prevLeaderboardOrder = [];
    isMultiplayer = false;
    mp?.leaveRoom();
    syncTvHostUi();
    mpLiveBarEl.classList.add("hidden");
    tvScoreboardEl.classList.add("hidden");
    const randomOrder = buildRandomQuestionOrder(clampQuestionInput(soloQuestionCountInput));
    applyQuestionOrder(randomOrder);
    currentIndex = 0;
    score = 0;
    soloStreak = 0;
    answered = false;
    selectedAnswerIndex = null;
    questionRevealed = false;
    pendingRevealInfo = null;
    lastRevealFirstKey = null;
    activeTimerSeconds = soloTimerToggle.checked ? QUESTION_TIMER_SECONDS : 0;
    userAnswers = [];
    document.title = getSelectedTitle();
    showScreen(quizScreen);
    startHostMusic();
    renderQuestion(false);
  }

  // Multiplayer question sync
  function openMultiplayerQuestion(
    index,
    animateSwap,
    totalCount,
    restoredAnswerIndex = null,
    questionOrder = null,
    quizCategories = null,
    restoredRevealState = null
  ) {
    if (quizCategories) {
      setQuizCategories(quizCategories, false);
    }
    if (Array.isArray(questionOrder) && questionOrder.length > 0) {
      applyQuestionOrder(questionOrder, totalCount, selectedCategories);
    } else if (totalCount) {
      applyQuestionCount(totalCount, selectedCategories);
    }
    clearRoundSlideTimer();
    if (index === 0 && restoredAnswerIndex === null && !restoredRevealState?.questionRevealed) {
      score = 0;
      userAnswers = [];
      prevLeaderboardOrder = latestPlayers.map((p) => p.key);
    }
    currentIndex = index;
    answered = false;
    selectedAnswerIndex = null;
    questionRevealed = false;
    pendingRevealInfo = null;
    document.title = getSelectedTitle();

    // If reconnecting while room is already on the Round Results screen, go straight there
    if (restoredRevealState?.questionRevealed) {
      if (!isTvHost() && restoredAnswerIndex !== null && restoredAnswerIndex >= 0) {
        selectedAnswerIndex = restoredAnswerIndex;
        answered = true;
      }
      applyMultiplayerReveal(
        {
          questionIndex: currentIndex,
          firstCorrectKey: restoredRevealState.firstCorrectKey || null,
          firstCorrectName: restoredRevealState.firstCorrectName || "",
          players: latestPlayers
        },
        { animateLeaderboard: false }
      );
      updateMusicButton();
      return;
    }

    if (activeScreen !== quizScreen) {
      showScreen(quizScreen);
      renderQuestion(false, restoredAnswerIndex, restoredRevealState);
    } else {
      renderQuestion(animateSwap, restoredAnswerIndex, restoredRevealState);
    }
    updateMusicButton();
  }

  function renderQuestion(withFadeOut = false, restoredAnswerIndex = null, restoredRevealState = null) {
    if (questionTransitionTimer) {
      clearTimeout(questionTransitionTimer);
      questionTransitionTimer = null;
    }

    const mountQuestion = () => {
      const current = activeQuestions[currentIndex];
      if (!current) return;
      const tvActive = isTvHost();
      answered = false;
      selectedAnswerIndex = null;
      questionRevealed = false;

      questionCounterEl.textContent = `Question ${currentIndex + 1} of ${activeQuestions.length}`;
      scoreCounterEl.textContent = tvActive ? "📺 TV Mode" : `⭐ Score: ${score}`;
      updateAnsweredCounterUi(latestPlayers);
      progressFillEl.style.width = `${(currentIndex / activeQuestions.length) * 100}%`;
      finalRoundBannerEl.classList.toggle("hidden", !isFinalDoubleRound(currentIndex));
      questionTextEl.textContent = current.question;
      questionTextEl.classList.toggle("is-long-question", current.question.length > 72);

      feedbackBoxEl.className = "feedback-box hidden";
      if (tvActive) {
        nextBtn.textContent = "👀 Reveal Answer";
        nextBtn.classList.remove("hidden");
        const connectedPlayers = latestPlayers.filter((p) => p.connected !== false);
        const answeredCount = connectedPlayers.filter((p) => p.answered).length;
        keyboardHintEl.textContent =
          connectedPlayers.length === 0
            ? "📺 TV Mode — waiting for players"
            : `👥 ${answeredCount}/${connectedPlayers.length} answered`;
        renderTvLiveLeaderboard(latestPlayers);
      } else {
        nextBtn.classList.add("hidden");
        keyboardHintEl.textContent = `💡 Tip: Press 1–${current.options.length} to answer`;
      }

      optionsListEl.innerHTML = "";
      current.options.forEach((optionText, index) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `option-btn${tvActive ? " tv-display-only" : ""}`;
        btn.dataset.index = String(index);
        btn.style.setProperty("--stagger", String(index));
        if (tvActive) {
          btn.disabled = true;
        }

        const bannerImg = document.createElement("img");
        bannerImg.className = "answer-banner-img";
        bannerImg.src = "Assets/answerbanner.png";
        bannerImg.alt = "";
        bannerImg.setAttribute("aria-hidden", "true");

        const letterSlot = document.createElement("span");
        letterSlot.className = "option-letter-slot";

        const letterKey = optionLetters[index];
        if (letterKey) {
          const letterImg = document.createElement("img");
          letterImg.className = "option-letter-img";
          letterImg.src = `Assets/${letterKey}.png`;
          letterImg.alt = letterKey.toUpperCase();
          letterSlot.appendChild(letterImg);
        } else {
          letterSlot.textContent = String(index + 1);
        }

        const label = document.createElement("span");
        label.className = "option-label";
        label.textContent = optionText;

        btn.appendChild(bannerImg);
        btn.appendChild(letterSlot);
        btn.appendChild(label);
        if (!tvActive) {
          btn.addEventListener("click", () => selectAnswer(index));
        }
        optionsListEl.appendChild(btn);
      });

      // Trigger banner fade-in animation cleanly
      questionStageEl.classList.remove("is-fading-out", "is-entering");
      void questionStageEl.offsetWidth;
      questionStageEl.classList.add("is-entering");
      questionMounted = true;

      // Restore locked-in or revealed state if reconnecting mid-question
      if (isMultiplayer && restoredRevealState?.questionRevealed) {
        if (!tvActive && restoredAnswerIndex !== null && restoredAnswerIndex >= 0) {
          selectedAnswerIndex = restoredAnswerIndex;
          answered = true;
        }
        applyMultiplayerReveal({
          questionIndex: currentIndex,
          firstCorrectKey: restoredRevealState.firstCorrectKey || null,
          firstCorrectName: restoredRevealState.firstCorrectName || "",
          players: latestPlayers
        });
      } else if (isMultiplayer && pendingRevealInfo && pendingRevealInfo.questionIndex === currentIndex) {
        const info = pendingRevealInfo;
        pendingRevealInfo = null;
        applyMultiplayerReveal(info);
      } else if (!tvActive && restoredAnswerIndex !== null && restoredAnswerIndex >= 0) {
        if (isMultiplayer) {
          lockMultiplayerAnswer(restoredAnswerIndex);
        } else {
          revealAnswerState(restoredAnswerIndex);
        }
      } else if (isMultiplayer && mp?.getState().isHost) {
        // If all connected players answered during transition, reveal now
        checkMultiplayerAllAnswered();
      }

      if (!questionRevealed) {
        const remOverride =
          isMultiplayer && restoredRevealState?.remainingTimerMs > 0
            ? restoredRevealState.remainingTimerMs
            : null;
        startQuestionTimer(activeTimerSeconds, remOverride);
      }
    };

    if (withFadeOut) {
      questionMounted = false;
      questionStageEl.classList.remove("is-entering");
      questionStageEl.classList.add("is-fading-out");
      questionTransitionTimer = setTimeout(mountQuestion, 220);
    } else {
      mountQuestion();
    }
  }

  function lockMultiplayerAnswer(selectedIndex) {
    answered = true;
    selectedAnswerIndex = selectedIndex;

    const buttons = optionsListEl.querySelectorAll(".option-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      btn.classList.remove("correct", "wrong", "selected", "dimmed");
      if (idx === selectedIndex) {
        btn.classList.add("selected");
      } else {
        btn.classList.add("dimmed");
      }
    });

    feedbackBoxEl.className = "feedback-box locked";
    feedbackTitleEl.textContent = "🔒 Answer Locked In!";
    feedbackExplanationEl.textContent =
      "Waiting for everyone to answer before revealing results and scores...";

    const mpState = mp.getState();
    const { answeredCount, totalCount } = getAnsweredStats(latestPlayers);
    updateAnsweredCounterUi(latestPlayers);

    if (mpState.isHost) {
      nextBtn.textContent = "👀 Reveal Answer";
      nextBtn.classList.remove("hidden");
      keyboardHintEl.textContent = `👥 ${answeredCount}/${totalCount} answered`;
    } else {
      nextBtn.classList.add("hidden");
      keyboardHintEl.textContent = `👥 ${answeredCount}/${totalCount} answered • Waiting for others...`;
    }
  }

  function applyMultiplayerReveal(revealInfo, { animateLeaderboard = true } = {}) {
    if (questionRevealed) return;
    const current = activeQuestions[currentIndex];
    if (!current) return;

    stopQuestionTimer(false);
    questionRevealed = true;
    if (Array.isArray(revealInfo?.players)) {
      latestPlayers = revealInfo.players;
    }

    const tvActive = isTvHost();
    const mpState = mp.getState();
    const myKey = mpState.playerKey;
    const me = latestPlayers.find((p) => p.key === myKey);
    if (!tvActive && me) {
      score = Number(me.score) || 0;
    }

    progressFillEl.style.width = `${((currentIndex + 1) / activeQuestions.length) * 100}%`;

    const hostAcceptedAnswer = !me || me.answered !== false;
    const didAnswer = selectedAnswerIndex !== null && selectedAnswerIndex >= 0 && hostAcceptedAnswer;
    const isCorrect = didAnswer && selectedAnswerIndex === current.answerIndex;
    if (!hostAcceptedAnswer && userAnswers.length > 0) {
      const lastEntry = userAnswers[userAnswers.length - 1];
      if (lastEntry && lastEntry.question === current.question) {
        userAnswers.pop();
      }
    }

    const buttons = optionsListEl.querySelectorAll(".option-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      btn.classList.remove("selected", "dimmed", "correct", "wrong");
      if (idx === current.answerIndex) {
        btn.classList.add("correct");
      } else if (!tvActive && didAnswer && idx === selectedAnswerIndex && !isCorrect) {
        btn.classList.add("wrong");
      } else {
        btn.classList.add("dimmed");
      }
    });

    const firstKey = revealInfo?.firstCorrectKey || null;
    const firstName = revealInfo?.firstCorrectName || "";
    lastRevealFirstKey = firstKey;
    const isDouble = Boolean(revealInfo?.isDoublePoints) || isFinalDoubleRound(currentIndex);
    const baseExplanation = current.explanation || "";
    const correctOptionText = current.options[current.answerIndex];

    let gotFirst = false;
    let gotStreakBonus = false;
    let myStreak = 0;
    let earned = 0;

    if (!tvActive) {
      scoreCounterEl.textContent = `⭐ Score: ${score}`;
      gotFirst = isCorrect && Boolean(firstKey && firstKey === myKey);
      myStreak = me ? Number(me.streak) || 0 : 0;
      gotStreakBonus = isCorrect && Boolean(me?.lastStreakBonus);
      if (me && typeof me.lastPoints === "number") {
        earned = Number(me.lastPoints) || 0;
      } else if (didAnswer && isCorrect) {
        const base = 1 + (gotFirst ? 1 : 0) + (gotStreakBonus ? 1 : 0);
        earned = isDouble ? base * 2 : base;
      }

      if (didAnswer && userAnswers.length > 0) {
        const lastEntry = userAnswers[userAnswers.length - 1];
        if (lastEntry && lastEntry.question === current.question) {
          lastEntry.pointsEarned = earned;
          lastEntry.gotFirstBonus = gotFirst;
          lastEntry.gotStreakBonus = gotStreakBonus;
          lastEntry.doubleRound = isDouble;
        }
      }
    }

    // Populate the dedicated between-round screen (verdict + large-scale leaderboard)
    roundBadgeEl.textContent = isDouble
      ? `✨ Final Round (${currentIndex + 1} of ${activeQuestions.length})`
      : `Round ${currentIndex + 1} of ${activeQuestions.length}`;

    // Bonus chips (Final Round 2x and Streak Bonus)
    roundBonusTagsEl.innerHTML = "";
    if (isDouble) {
      const doubleChip = document.createElement("span");
      doubleChip.className = "bonus-chip double";
      doubleChip.textContent = "✨ FINAL ROUND • 2× POINTS";
      roundBonusTagsEl.appendChild(doubleChip);
    }
    if (!tvActive && gotStreakBonus) {
      const streakChip = document.createElement("span");
      streakChip.className = "bonus-chip streak";
      streakChip.textContent = `🔥 ${myStreak}x Answer Streak Bonus!`;
      roundBonusTagsEl.appendChild(streakChip);
    }
    roundBonusTagsEl.classList.toggle("hidden", roundBonusTagsEl.children.length === 0);

    const firstPlayer = firstKey ? latestPlayers.find((p) => p.key === firstKey) : null;
    const firstPtsLabel = firstPlayer?.lastPoints
      ? `+${firstPlayer.lastPoints} pts`
      : isDouble
        ? "+4 pts"
        : "+2 pts";

    if (tvActive) {
      roundPointsPillEl.classList.add("hidden");
      roundVerdictBannerEl.className = `round-verdict-banner tv-reveal${isDouble ? " bonus" : ""}`;
      roundVerdictTitleEl.textContent = correctOptionText;
      roundCorrectAnswerEl.textContent = current.question;
      if (baseExplanation) {
        roundVerdictDetailEl.textContent = baseExplanation;
        roundVerdictDetailEl.classList.remove("hidden");
      } else {
        roundVerdictDetailEl.classList.add("hidden");
      }
      if (firstName) {
        roundFastestCalloutEl.textContent = `⚡ First Correct (${firstPtsLabel}): ${firstName}`;
        roundFastestCalloutEl.classList.remove("hidden");
      } else {
        roundFastestCalloutEl.textContent = "❄️ Nobody got this one right!";
        roundFastestCalloutEl.classList.remove("hidden");
      }
    } else {
      roundPointsPillEl.classList.remove("hidden");
      const ptsSuffix = `${gotFirst ? " ⚡" : ""}${gotStreakBonus ? " 🔥" : ""}`;
      const ptsText = `+${earned} ${earned === 1 ? "pt" : "pts"}${ptsSuffix}`;

      if (!didAnswer) {
        roundPointsPillEl.className = "round-points-pill wrong";
        roundPointsPillEl.textContent = "+0 pts";
        roundVerdictBannerEl.className = "round-verdict-banner wrong";
        roundVerdictTitleEl.textContent = "⏰ Time's Up!";
        roundCorrectAnswerEl.textContent = `Correct Answer: ${correctOptionText}`;
      } else if (gotFirst) {
        roundPointsPillEl.className = "round-points-pill bonus";
        roundPointsPillEl.textContent = ptsText;
        roundVerdictBannerEl.className = "round-verdict-banner correct bonus";
        roundVerdictTitleEl.textContent = "⚡ First Correct!";
        roundCorrectAnswerEl.textContent = `Correct Answer: ${correctOptionText}`;
      } else if (isCorrect) {
        roundPointsPillEl.className = `round-points-pill ${earned >= 2 ? "bonus" : "correct"}`;
        roundPointsPillEl.textContent = ptsText;
        roundVerdictBannerEl.className = `round-verdict-banner correct${earned >= 2 ? " bonus" : ""}`;
        roundVerdictTitleEl.textContent = gotStreakBonus ? "🔥 On Fire!" : "🎉 You Got It Right!";
        roundCorrectAnswerEl.textContent = `Correct Answer: ${correctOptionText}`;
      } else {
        roundPointsPillEl.className = "round-points-pill wrong";
        roundPointsPillEl.textContent = "+0 pts";
        roundVerdictBannerEl.className = "round-verdict-banner wrong";
        roundVerdictTitleEl.textContent = "❄️ Wrong Answer";
        roundCorrectAnswerEl.textContent = `❌ You picked: ${current.options[selectedAnswerIndex]}  •  Correct: ${correctOptionText}`;
      }

      if (baseExplanation) {
        roundVerdictDetailEl.textContent = baseExplanation;
        roundVerdictDetailEl.classList.remove("hidden");
      } else {
        roundVerdictDetailEl.classList.add("hidden");
      }

      if (gotFirst) {
        roundFastestCalloutEl.textContent = `⚡ Speed Bonus! You were first to answer right (${ptsText})`;
        roundFastestCalloutEl.classList.remove("hidden");
      } else if (firstName) {
        roundFastestCalloutEl.textContent = `⚡ Fastest (${firstPtsLabel}): ${firstName}`;
        roundFastestCalloutEl.classList.remove("hidden");
      } else {
        roundFastestCalloutEl.classList.add("hidden");
      }
    }

    renderRoundLeaderboard(latestPlayers, { animateReveal: animateLeaderboard });

    const isLastQuestion = currentIndex === activeQuestions.length - 1;
    if (mpState.isHost) {
      roundNextBtn.textContent = isLastQuestion ? "🏆 See Final Results" : "Next Question ➡️";
      roundNextBtn.classList.remove("hidden");
      roundWaitMsgEl.classList.add("hidden");
    } else {
      roundNextBtn.classList.add("hidden");
      roundWaitMsgEl.textContent = isLastQuestion
        ? "⏳ Waiting for host to show final results..."
        : "⏳ Waiting for host for next question...";
      roundWaitMsgEl.classList.remove("hidden");
    }

    renderPlayers(latestPlayers);
    showScreen(roundResultScreen);
  }

  // Solo timeout handler
  function handleSoloTimeout() {
    answered = true;
    selectedAnswerIndex = null;
    questionRevealed = true;
    soloStreak = 0;
    const current = activeQuestions[currentIndex];
    if (!current) return;

    userAnswers.push({
      question: current.question,
      selectedText: "No answer (timed out)",
      correctText: current.options[current.answerIndex],
      isCorrect: false,
      timedOut: true,
      pointsEarned: 0
    });

    progressFillEl.style.width = `${((currentIndex + 1) / activeQuestions.length) * 100}%`;
    const buttons = optionsListEl.querySelectorAll(".option-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === current.answerIndex) {
        btn.classList.add("correct");
      } else {
        btn.classList.add("dimmed");
      }
    });

    feedbackBoxEl.className = "feedback-box wrong";
    feedbackTitleEl.textContent = "⏰ Time's Up! (+0 pts)";
    feedbackExplanationEl.textContent =
      current.explanation || `The correct answer is "${current.options[current.answerIndex]}".`;

    nextBtn.textContent =
      currentIndex === activeQuestions.length - 1 ? "🏆 See Results" : "Next Question ➡️";
    nextBtn.classList.remove("hidden");
    keyboardHintEl.textContent = "💡 Tip: Press Enter for next";
  }

  // Solo immediate answer reveal
  function revealAnswerState(selectedIndex, soloInfo = null) {
    stopQuestionTimer(false);
    answered = true;
    selectedAnswerIndex = selectedIndex;
    questionRevealed = true;
    const current = activeQuestions[currentIndex];
    const isCorrect = selectedIndex === current.answerIndex;

    scoreCounterEl.textContent = `⭐ Score: ${score}`;
    progressFillEl.style.width = `${((currentIndex + 1) / activeQuestions.length) * 100}%`;

    const buttons = optionsListEl.querySelectorAll(".option-btn");
    buttons.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === current.answerIndex) {
        btn.classList.add("correct");
      } else if (idx === selectedIndex && !isCorrect) {
        btn.classList.add("wrong");
      } else {
        btn.classList.add("dimmed");
      }
    });

    const gained = soloInfo?.pointsEarned || (isCorrect ? 1 : 0);
    const hasBonus = isCorrect && gained >= 2;
    feedbackBoxEl.className = `feedback-box ${isCorrect ? (hasBonus ? "correct bonus" : "correct") : "wrong"}`;
    if (isCorrect) {
      const extras = [];
      if (soloInfo?.gotStreakBonus) extras.push(`🔥 ${soloStreak}x Streak`);
      if (soloInfo?.doubleRound) extras.push("✨ 2× Final Round");
      feedbackTitleEl.textContent =
        extras.length > 0
          ? `🎉 Correct! (+${gained} pts • ${extras.join(" • ")})`
          : "🎉 Correct! (+1 pt)";
    } else {
      feedbackTitleEl.textContent = "❄️ Not quite! (+0 pts)";
    }
    feedbackExplanationEl.textContent =
      current.explanation || `The correct answer is "${current.options[current.answerIndex]}".`;

    nextBtn.textContent =
      currentIndex === activeQuestions.length - 1 ? "🏆 See Results" : "Next Question ➡️";
    nextBtn.classList.remove("hidden");
    keyboardHintEl.textContent = "💡 Tip: Press Enter for next";
  }

  function selectAnswer(selectedIndex) {
    if (answered || questionRevealed || isTvHost()) return;

    const current = activeQuestions[currentIndex];
    const isCorrect = selectedIndex === current.answerIndex;

    const answerRecord = {
      question: current.question,
      selectedText: current.options[selectedIndex],
      correctText: current.options[current.answerIndex],
      isCorrect
    };
    userAnswers.push(answerRecord);

    if (isMultiplayer) {
      // Lock answer in neutrally FIRST so host recording doesn't get overwritten if host is last to answer
      lockMultiplayerAnswer(selectedIndex);
      const mpState = mp.getState();
      if (mpState.isHost) {
        mp.hostRecordLocalAnswer(currentIndex, selectedIndex, isCorrect, answerRecord);
      } else {
        mp.sendAnswer(currentIndex, selectedIndex, isCorrect, answerRecord);
      }
      return;
    }

    let pointsEarned = 0;
    let gotStreakBonus = false;
    const doubleRound = isFinalDoubleRound(currentIndex);
    if (isCorrect) {
      soloStreak += 1;
      gotStreakBonus = soloStreak >= 3;
      const base = 1 + (gotStreakBonus ? 1 : 0);
      pointsEarned = doubleRound ? base * 2 : base;
      score += pointsEarned;
    } else {
      soloStreak = 0;
    }
    answerRecord.pointsEarned = pointsEarned;
    answerRecord.gotStreakBonus = gotStreakBonus;
    answerRecord.doubleRound = doubleRound;
    revealAnswerState(selectedIndex, { pointsEarned, gotStreakBonus, doubleRound });
  }

  function nextQuestion() {
    if (!answered && !(isMultiplayer && mp?.getState().isHost)) return;
    const nextIdx = currentIndex + 1;

    if (isMultiplayer) {
      if (!mp.getState().isHost) return;
      if (nextIdx < activeQuestions.length) {
        mp.hostNextQuestion(nextIdx);
        openMultiplayerQuestion(nextIdx, true);
      } else {
        mp.hostShowResults();
        showResults();
      }
      return;
    }

    currentIndex = nextIdx;
    if (currentIndex < activeQuestions.length) {
      renderQuestion(true);
    } else {
      showResults();
    }
  }

  function handleNextButtonClick() {
    if (isMultiplayer && mp?.getState().isHost && !questionRevealed) {
      const revealInfo = mp.hostRevealQuestion();
      if (revealInfo) {
        applyMultiplayerReveal(revealInfo);
      }
      return;
    }
    nextQuestion();
  }

  function getResultMessage(percent) {
    const isOnlyMaths = selectedCategories.length === 1 && selectedCategories[0] === "maths";
    const isMixed = selectedCategories.length > 1;

    if (isOnlyMaths) {
      if (percent === 100) return "🌟 Perfect score! You nailed every single maths problem!";
      if (percent >= 80) return "🎉 Great job! Your maths skills are super sharp!";
      if (percent >= 60) return "🧮 Nice effort! Solid maths work.";
      return "✏️ Good try! Practice again to boost your maths score!";
    }
    if (isMixed) {
      if (percent === 100) return "🌟 Perfect score! You nailed every single question!";
      if (percent >= 80) return "🎉 Great job! You crushed the mixed quiz!";
      if (percent >= 60) return "✨ Nice effort! A solid all-round result.";
      return "❄️ Good try! Play again to boost your score!";
    }
    if (percent === 100) return "🌟 Perfect score! You nailed every single winter question!";
    if (percent >= 80) return "🎉 Great job! You really know your winter trivia!";
    if (percent >= 60) return "⛄ Nice effort! A solid cozy result.";
    return "❄️ Good try! Warm up and play again to boost your score!";
  }

  function showResults() {
    clearRoundSlideTimer();
    showScreen(resultScreen);

    const tvActive = isTvHost();
    const total = activeQuestions.length || 1;
    const correctCount = userAnswers.filter((a) => a.isCorrect).length;
    const accuracyPercent = Math.round((correctCount / total) * 100);
    if (isMultiplayer && !tvActive) {
      const myKey = mp?.getState().playerKey;
      const me = latestPlayers.find((p) => p.key === myKey);
      if (me) score = Number(me.score) || 0;
      resultPercentageEl.textContent = `${score} ${score === 1 ? "pt" : "pts"}`;
      resultFractionEl.textContent = `${correctCount} / ${activeQuestions.length} right`;
      resultMessageEl.textContent = getResultMessage(accuracyPercent);
    } else if (!tvActive && score > correctCount) {
      resultPercentageEl.textContent = `${score} pts`;
      resultFractionEl.textContent = `${correctCount} / ${activeQuestions.length} right`;
      resultMessageEl.textContent = getResultMessage(accuracyPercent);
    } else {
      const percent = Math.round((correctCount / total) * 100);
      resultPercentageEl.textContent = `${percent}%`;
      resultFractionEl.textContent = `${correctCount} / ${activeQuestions.length}`;
      resultMessageEl.textContent = getResultMessage(percent);
    }

    resultHeadingEl.textContent = tvActive ? "🏆 Final Standings" : "Your Results";
    personalScoreSummaryEl.classList.toggle("hidden", tvActive);
    personalReviewSectionEl.classList.toggle("hidden", tvActive);

    if (isMultiplayer) {
      mpLeaderboardSection.classList.remove("hidden");
      renderLeaderboard(latestPlayers);
      if (tvActive) {
        renderTvPodium(latestPlayers);
      } else {
        tvPodiumSectionEl.classList.add("hidden");
      }
      const isHost = mp.getState().isHost;
      restartBtn.classList.toggle("hidden", !isHost);
      restartBtn.textContent = "🔄 Play Again (Room)";
      homeBtn.textContent = "🚪 Leave Room";
    } else {
      mpLeaderboardSection.classList.add("hidden");
      tvPodiumSectionEl.classList.add("hidden");
      restartBtn.classList.remove("hidden");
      restartBtn.textContent = "🔄 Play Again";
      homeBtn.textContent = "🏠 Back to Start";
    }

    if (tvActive) return;

    reviewListEl.innerHTML = "";
    userAnswers.forEach((entry, idx) => {
      const item = document.createElement("div");
      item.className = `review-item ${entry.isCorrect ? "correct" : "wrong"}`;
      item.style.animationDelay = `${idx * 55}ms`;

      const qEl = document.createElement("p");
      qEl.className = "review-question";
      qEl.textContent = `${idx + 1}. ${entry.question}`;

      const metaEl = document.createElement("p");
      metaEl.className = "review-meta";
      if (entry.isCorrect) {
        const tags = [];
        if (entry.gotFirstBonus) tags.push("⚡ First");
        if (entry.gotStreakBonus) tags.push("🔥 Streak");
        if (entry.doubleRound) tags.push("✨ 2×");
        const pts = Number(entry.pointsEarned) || 1;
        const ptsStr = `+${pts} ${pts === 1 ? "pt" : "pts"}`;
        metaEl.textContent =
          tags.length > 0
            ? `${tags.join(" • ")} (${ptsStr}) • Your answer: ${entry.selectedText}`
            : `✅ ${ptsStr} • Your answer: ${entry.selectedText}`;
      } else if (entry.timedOut) {
        metaEl.textContent = `⏰ Timed out • Correct: ${entry.correctText}`;
      } else {
        metaEl.textContent = `❌ Your answer: ${entry.selectedText} • Correct: ${entry.correctText}`;
      }

      item.appendChild(qEl);
      item.appendChild(metaEl);
      reviewListEl.appendChild(item);
    });
  }

  // Multiplayer room setup helpers
  function savePlayerName(name) {
    try {
      localStorage.setItem(NAME_STORAGE_KEY, name);
    } catch {
      // Ignore storage errors.
    }
  }

  function enterLobby(
    roomCode,
    isHost,
    players,
    totalCount,
    quizCategories,
    timerSeconds = activeTimerSeconds
  ) {
    clearRoundSlideTimer();
    stopQuestionTimer(true);
    prevLeaderboardOrder = [];
    isMultiplayer = true;
    activeTimerSeconds = Math.max(0, Number(timerSeconds) || 0);
    if (quizCategories) {
      setQuizCategories(quizCategories, false);
    }
    const pool = getCurrentPool();
    const count = applyQuestionCount(totalCount || getDefaultQuestionCount(), selectedCategories);
    lobbyRoomCodeEl.textContent = roomCode;
    renderLobbyQrCode(roomCode);
    setBrowserRoomUrl(roomCode);
    hostStartBtn.classList.toggle("hidden", !isHost);
    guestWaitMsgEl.classList.toggle("hidden", isHost);

    lobbyCategoryPickerEl.classList.toggle("hidden", !isHost);
    lobbyCategoryDisplayEl.classList.toggle("hidden", isHost);
    lobbyCategoryDisplayEl.textContent = getSelectedLabel();

    lobbyQuestionCountInput.classList.toggle("hidden", !isHost);
    lobbyQuestionDisplayEl.classList.toggle("hidden", isHost);
    lobbyQuestionCountInput.max = String(Math.max(1, pool.length));
    lobbyQuestionCountInput.value = String(count);
    lobbyQuestionDisplayEl.textContent = String(count);

    lobbyTimerSwitchEl.classList.toggle("hidden", !isHost);
    lobbyTimerDisplayEl.classList.toggle("hidden", isHost);
    lobbyTimerToggle.disabled = !isHost;
    lobbyTimerToggle.checked = activeTimerSeconds > 0;
    lobbyTimerDisplayEl.textContent = activeTimerSeconds > 0 ? `⏱️ ${activeTimerSeconds}s` : "Off";

    syncTvHostUi();
    renderPlayers(players);
    showScreen(lobbyScreen);
    if (isHost) {
      startHostMusic();
    } else {
      stopHostMusic();
    }
  }

  function handleCreateRoom(asTvHost = false) {
    const rawName = playerNameInput.value.trim();
    const hostName = rawName || (asTvHost ? "TV Host" : "Host");
    if (rawName) savePlayerName(rawName);
    setMpButtonsBusy(true);

    const initialCategories = [...selectedCategories];
    const initialCount = getDefaultQuestionCount(initialCategories);
    const initialTimer = QUESTION_TIMER_SECONDS;
    mp.createRoom(
      hostName,
      {
        onStatus: (msg, kind) => setMpStatus(mpStatusEl, msg, kind),
        onError: (msg) => {
          setMpButtonsBusy(false);
          setMpStatus(mpStatusEl, msg, "error");
        },
        onRoomCreated: (code, players) => {
          setMpButtonsBusy(false);
          setMpStatus(mpStatusEl, "");
          mp.hostSetSettings({
            totalQuestions: initialCount,
            quizCategories: initialCategories,
            timerSeconds: initialTimer
          });
          enterLobby(code, true, players, initialCount, initialCategories, initialTimer);
        },
        onPlayersUpdated: (players) => renderPlayers(players)
      },
      initialCount,
      asTvHost
    );
  }

  function handleJoinRoom() {
    const name = playerNameInput.value.trim();
    const code = roomCodeInput.value.trim();
    if (!name) {
      setMpStatus(mpStatusEl, "Please enter your name first.", "error");
      playerNameInput.focus();
      return;
    }
    if (!code) {
      setMpStatus(mpStatusEl, "Please enter a room code to join.", "error");
      roomCodeInput.focus();
      return;
    }
    savePlayerName(name);
    setMpButtonsBusy(true);

    mp.joinRoom(name, code, {
      onStatus: (msg, kind) => setMpStatus(mpStatusEl, msg, kind),
      onError: (msg) => {
        setMpButtonsBusy(false);
        setMpStatus(mpStatusEl, msg, "error");
      },
      onJoined: (
        roomCode,
        players,
        phase,
        qIndex,
        totalCount,
        restoredPlayer,
        questionOrder,
        quizCategories,
        revealState
      ) => {
        setMpButtonsBusy(false);
        setMpStatus(mpStatusEl, "");
        isMultiplayer = true;
        setBrowserRoomUrl(roomCode);
        stopHostMusic(); // Guests never play background music
        if (quizCategories) {
          setQuizCategories(quizCategories, false);
        }
        if (typeof revealState?.timerSeconds === "number") {
          activeTimerSeconds = Math.max(0, revealState.timerSeconds);
        }
        const count = applyQuestionOrder(
          questionOrder,
          totalCount || getDefaultQuestionCount(),
          selectedCategories
        );

        // Restore player's saved score & answers if rejoining with the same name
        if (restoredPlayer) {
          score = Number(restoredPlayer.score) || 0;
          userAnswers = Array.isArray(restoredPlayer.answers) ? [...restoredPlayer.answers] : [];
        } else {
          score = 0;
          userAnswers = [];
        }

        renderPlayers(players);
        if (phase === "playing") {
          const alreadyAnsweredThis =
            restoredPlayer && restoredPlayer.lastAnsweredIndex === qIndex
              ? restoredPlayer.lastSelectedIndex
              : null;
          openMultiplayerQuestion(
            qIndex,
            false,
            count,
            alreadyAnsweredThis,
            questionOrder,
            selectedCategories,
            revealState || null
          );
        } else if (phase === "results") {
          showResults();
        } else {
          enterLobby(roomCode, false, players, count, selectedCategories, activeTimerSeconds);
        }
      },
      onPlayersUpdated: (players) => renderPlayers(players),
      onSettingsUpdated: (totalCount, quizCategories, timerSeconds) => {
        if (quizCategories) {
          setQuizCategories(quizCategories, false);
        }
        if (typeof timerSeconds === "number") {
          activeTimerSeconds = Math.max(0, timerSeconds);
          lobbyTimerToggle.checked = activeTimerSeconds > 0;
          lobbyTimerDisplayEl.textContent =
            activeTimerSeconds > 0 ? `⏱️ ${activeTimerSeconds}s` : "Off";
        }
        const count = applyQuestionCount(totalCount, selectedCategories);
        lobbyQuestionDisplayEl.textContent = String(count);
        lobbyCategoryDisplayEl.textContent = getSelectedLabel();
      },
      onQuestion: (index, totalCount, questionOrder, quizCategories, timerSeconds) => {
        if (typeof timerSeconds === "number") {
          activeTimerSeconds = Math.max(0, timerSeconds);
        }
        openMultiplayerQuestion(
          index,
          activeScreen === quizScreen,
          totalCount,
          null,
          questionOrder,
          quizCategories
        );
      },
      onReveal: (revealInfo) => {
        if (!revealInfo) return;
        if (activeScreen === quizScreen && revealInfo.questionIndex === currentIndex) {
          if (questionMounted) {
            applyMultiplayerReveal(revealInfo);
          } else {
            pendingRevealInfo = revealInfo;
          }
        }
      },
      onResults: (players) => {
        renderPlayers(players);
        showResults();
      },
      onReturnToLobby: (players, totalCount, quizCategories, timerSeconds) => {
        score = 0;
        userAnswers = [];
        enterLobby(
          mp.getState().roomCode,
          false,
          players,
          totalCount || activeQuestions.length,
          quizCategories || selectedCategories,
          typeof timerSeconds === "number" ? timerSeconds : activeTimerSeconds
        );
      },
      onHostDisconnected: () => {
        clearRoundSlideTimer();
        stopQuestionTimer(true);
        prevLeaderboardOrder = [];
        stopHostMusic();
        isMultiplayer = false;
        latestPlayers = [];
        syncTvHostUi();
        answeredCounterEl.classList.add("hidden");
        mpLiveBarEl.classList.add("hidden");
        tvScoreboardEl.classList.add("hidden");
        setBrowserRoomUrl("");
        setActiveMenuTab("multiplayer");
        setMpStatus(mpStatusEl, "The host closed the room.", "error");
        showScreen(startScreen);
      }
    });
  }

  function openExitModal() {
    if (isMultiplayer) {
      const mpState = mp.getState();
      if (mpState.isHost) {
        exitModalDescEl.textContent =
          "Leaving will close this room and end the game for everyone.";
      } else {
        exitModalDescEl.textContent =
          "Your score stays saved while the lobby is open — you can rejoin anytime with the same name and room code.";
      }
    } else if (activeScreen === quizScreen) {
      exitModalDescEl.textContent = "Your current quiz progress will be lost.";
    } else {
      exitModalDescEl.textContent = "Return to the main menu?";
    }
    exitModal.classList.remove("hidden");
    stayBtn.focus();
  }

  function closeExitModal() {
    exitModal.classList.add("hidden");
  }

  function handleLeaveRoom() {
    clearRoundSlideTimer();
    stopQuestionTimer(true);
    closeQrScanner();
    prevLeaderboardOrder = [];
    closeExitModal();
    mp?.leaveRoom();
    isMultiplayer = false;
    latestPlayers = [];
    syncTvHostUi();
    answeredCounterEl.classList.add("hidden");
    mpLiveBarEl.classList.add("hidden");
    tvScoreboardEl.classList.add("hidden");
    setBrowserRoomUrl("");
    setMpButtonsBusy(false);
    setMpStatus(mpStatusEl, "");
    showScreen(startScreen);
    stopHostMusic();
  }

  function init() {
    initTheme();
    document.title = QUIZ_CATALOG.winter.title;
    quizTitleEl.textContent = QUIZ_CATALOG.winter.title;

    const defaultCount = getDefaultQuestionCount(["winter"]);
    [soloQuestionCountInput, lobbyQuestionCountInput].forEach((input) => {
      input.value = String(defaultCount);
      input.addEventListener("focus", () => input.select());
    });

    setQuizCategories(["winter"], false);
    lobbyQuestionDisplayEl.textContent = String(defaultCount);

    document.querySelectorAll("[data-category-count]").forEach((el) => {
      const info = QUIZ_CATALOG[el.dataset.categoryCount];
      if (info) {
        el.textContent = `${info.questions.length} Qs`;
      }
    });

    categoryButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const clickedCat = btn.dataset.category;
        const isLobbyScope = btn.dataset.categoryScope === "lobby";
        toggleQuizCategory(clickedCat, isLobbyScope);
      });
    });

    soloQuestionCountInput.addEventListener("change", () => {
      clampQuestionInput(soloQuestionCountInput);
    });
    soloQuestionCountInput.addEventListener("blur", () => {
      clampQuestionInput(soloQuestionCountInput);
    });

    const syncHostQuestionCount = () => {
      const count = clampQuestionInput(lobbyQuestionCountInput);
      applyQuestionCount(count);
      if (isMultiplayer && mp.getState().isHost) {
        mp.hostSetSettings({
          totalQuestions: count,
          quizCategories: selectedCategories
        });
      }
    };
    lobbyQuestionCountInput.addEventListener("change", syncHostQuestionCount);
    lobbyQuestionCountInput.addEventListener("blur", syncHostQuestionCount);

    try {
      const savedName = localStorage.getItem(NAME_STORAGE_KEY);
      if (savedName) playerNameInput.value = savedName;
    } catch {
      // Ignore storage errors.
    }

    // Auto-fill room code if opened via /<CODE> (redirected by 404.html) or ?room=CODE
    const params = new URLSearchParams(window.location.search);
    const sharedRoom = (params.get("room") || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");
    if (sharedRoom) {
      roomCodeInput.value = sharedRoom;
      setActiveMenuTab("multiplayer");
      setBrowserRoomUrl(sharedRoom);
      if (!playerNameInput.value.trim()) {
        playerNameInput.focus();
      }
    }
  }

  // Event listeners
  openSoloBtn.addEventListener("click", () => {
    const isCurrentlyOpen = !soloPanel.classList.contains("hidden");
    setActiveMenuTab(isCurrentlyOpen ? null : "solo");
  });

  startBtn.addEventListener("click", startSoloQuiz);

  openMpBtn.addEventListener("click", () => {
    const isCurrentlyOpen = !mpPanel.classList.contains("hidden");
    if (isCurrentlyOpen) {
      setActiveMenuTab(null);
    } else {
      setActiveMenuTab("multiplayer");
      setMpStatus(mpStatusEl, "");
      if (!playerNameInput.value.trim()) {
        playerNameInput.focus();
      } else {
        roomCodeInput.focus();
      }
    }
  });

  createRoomBtn.addEventListener("click", () => handleCreateRoom(false));
  joinRoomBtn.addEventListener("click", handleJoinRoom);
  scanQrBtn.addEventListener("click", openQrScanner);
  closeQrScannerBtn.addEventListener("click", closeQrScanner);
  qrScannerModal.addEventListener("click", (event) => {
    if (event.target === qrScannerModal) {
      closeQrScanner();
    }
  });

  lobbyTimerToggle.addEventListener("change", () => {
    if (!isMultiplayer || !mp.getState().isHost) return;
    activeTimerSeconds = lobbyTimerToggle.checked ? QUESTION_TIMER_SECONDS : 0;
    lobbyTimerDisplayEl.textContent =
      activeTimerSeconds > 0 ? `⏱️ ${activeTimerSeconds}s` : "Off";
    mp.hostSetSettings({ timerSeconds: activeTimerSeconds });
  });

  lobbyTvModeToggle.addEventListener("change", () => {
    if (!isMultiplayer || !mp.getState().isHost) return;
    mp.hostSetSpectatorMode(lobbyTvModeToggle.checked);
    syncTvHostUi();
  });

  playerNameInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && roomCodeInput.value.trim()) {
      event.preventDefault();
      handleJoinRoom();
    }
  });

  roomCodeInput.addEventListener("paste", () => {
    setTimeout(() => {
      const normalized = mp?.normalizeRoomCode?.(roomCodeInput.value);
      if (normalized) roomCodeInput.value = normalized;
    }, 0);
  });

  roomCodeInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleJoinRoom();
    }
  });

  copyCodeBtn.addEventListener("click", async () => {
    const code = lobbyRoomCodeEl.textContent.trim();
    if (!code || code === "-----") return;
    const roomUrl = getRoomUrl(code);
    try {
      await navigator.clipboard.writeText(roomUrl);
      copyCodeBtn.textContent = "✅ Link Copied!";
      setTimeout(() => {
        copyCodeBtn.textContent = "📋 Copy Link";
      }, 1800);
    } catch {
      window.prompt("Copy room link:", roomUrl);
    }
  });

  function startMultiplayerRound() {
    if (!mp.getState().isHost) return;
    const count = clampQuestionInput(lobbyQuestionCountInput);
    activeTimerSeconds = lobbyTimerToggle.checked ? QUESTION_TIMER_SECONDS : 0;
    const randomOrder = buildRandomQuestionOrder(count, selectedCategories);
    applyQuestionOrder(randomOrder, count, selectedCategories);
    mp.hostStartQuiz(randomOrder, selectedCategories, activeTimerSeconds);
    startHostMusic();
    openMultiplayerQuestion(0, false, count, null, randomOrder, selectedCategories);
  }

  hostStartBtn.addEventListener("click", startMultiplayerRound);

  exitBtn.addEventListener("click", openExitModal);
  stayBtn.addEventListener("click", closeExitModal);
  confirmLeaveBtn.addEventListener("click", handleLeaveRoom);

  musicToggleBtn.addEventListener("click", () => {
    if (!canPlayMusicOnThisDevice()) return;
    musicMuted = !musicMuted;
    if (musicMuted) {
      fadeMusicTo(0, () => {
        if (musicMuted) bgMusic.pause();
      });
    } else {
      startHostMusic();
    }
    updateMusicButton();
  });

  exitModal.addEventListener("click", (event) => {
    if (event.target === exitModal) {
      closeExitModal();
    }
  });

  leaveRoomBtn.addEventListener("click", openExitModal);
  nextBtn.addEventListener("click", handleNextButtonClick);
  roundNextBtn.addEventListener("click", nextQuestion);

  restartBtn.addEventListener("click", () => {
    if (isMultiplayer) {
      if (!mp.getState().isHost) return;
      score = 0;
      userAnswers = [];
      mp.hostReturnToLobby();
      const mpState = mp.getState();
      enterLobby(
        mpState.roomCode,
        true,
        mpState.players,
        mpState.totalQuestions || activeQuestions.length,
        mpState.quizCategories || selectedCategories,
        typeof mpState.timerSeconds === "number" ? mpState.timerSeconds : activeTimerSeconds
      );
    } else {
      stopHostMusic();
      setActiveMenuTab("solo");
      showScreen(startScreen);
    }
  });

  homeBtn.addEventListener("click", () => {
    if (isMultiplayer) {
      openExitModal();
    } else {
      showScreen(startScreen);
      stopHostMusic();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!qrScannerModal.classList.contains("hidden")) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeQrScanner();
      }
      return;
    }

    if (!exitModal.classList.contains("hidden")) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeExitModal();
      }
      return;
    }

    if (
      activeScreen === roundResultScreen &&
      !roundResultScreen.classList.contains("hidden")
    ) {
      if (event.key === "Enter" && isMultiplayer && mp.getState().isHost) {
        event.preventDefault();
        nextQuestion();
      }
      return;
    }

    if (activeScreen !== quizScreen || quizScreen.classList.contains("hidden")) return;

    if (!answered && !questionRevealed && !isTvHost()) {
      const num = Number(event.key);
      const current = activeQuestions[currentIndex];
      if (current && num >= 1 && num <= current.options.length) {
        selectAnswer(num - 1);
      }
    } else if (event.key === "Enter") {
      if ((!isMultiplayer && answered) || (isMultiplayer && mp.getState().isHost)) {
        event.preventDefault();
        handleNextButtonClick();
      }
    }
  });

  init();
})();
