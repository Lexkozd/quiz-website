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
  const resultScreen = document.getElementById("result-screen");
  const allScreens = [startScreen, lobbyScreen, quizScreen, resultScreen];

  // Start screen elements
  const quizTitleEl = document.getElementById("quiz-title");
  const openSoloBtn = document.getElementById("open-solo-btn");
  const openMpBtn = document.getElementById("open-mp-btn");
  const soloPanel = document.getElementById("solo-panel");
  const soloQuestionCountInput = document.getElementById("solo-question-count");
  const soloQuestionMaxEl = document.getElementById("solo-question-max");
  const soloAutoTimerToggle = document.getElementById("solo-auto-timer-toggle");
  const startBtn = document.getElementById("start-btn");
  const mpPanel = document.getElementById("mp-panel");
  const playerNameInput = document.getElementById("player-name-input");
  const roomCodeInput = document.getElementById("room-code-input");
  const joinRoomBtn = document.getElementById("join-room-btn");
  const createRoomBtn = document.getElementById("create-room-btn");
  const mpStatusEl = document.getElementById("mp-status");

  // Global controls & Exit modal
  const exitBtn = document.getElementById("exit-btn");
  const musicToggleBtn = document.getElementById("music-toggle-btn");
  const musicIconEl = document.getElementById("music-icon");
  const musicLabelEl = document.getElementById("music-label");
  const exitModal = document.getElementById("exit-modal");
  const exitModalDescEl = document.getElementById("exit-modal-desc");
  const stayBtn = document.getElementById("stay-btn");
  const confirmLeaveBtn = document.getElementById("confirm-leave-btn");

  // Lobby screen elements
  const lobbyRoleBadgeEl = document.getElementById("lobby-role-badge");
  const lobbyRoomCodeEl = document.getElementById("lobby-room-code");
  const copyCodeBtn = document.getElementById("copy-code-btn");
  const lobbyTvJoinHintEl = document.getElementById("lobby-tv-join-hint");
  const lobbyCategoryPickerEl = document.getElementById("lobby-category-picker");
  const lobbyCategoryDisplayEl = document.getElementById("lobby-category-display");
  const lobbyQuestionCountInput = document.getElementById("lobby-question-count");
  const lobbyQuestionMaxEl = document.getElementById("lobby-question-max");
  const lobbyQuestionDisplayEl = document.getElementById("lobby-question-display");
  const lobbyAutoTimerSwitchEl = document.getElementById("lobby-auto-timer-switch");
  const lobbyAutoTimerToggle = document.getElementById("lobby-auto-timer-toggle");
  const lobbyAutoTimerDisplayEl = document.getElementById("lobby-auto-timer-display");
  const lobbyTvToggleRow = document.getElementById("lobby-tv-toggle-row");
  const lobbyTvModeToggle = document.getElementById("lobby-tv-mode-toggle");
  const lobbyPlayerCountEl = document.getElementById("lobby-player-count");
  const lobbyPlayersListEl = document.getElementById("lobby-players-list");
  const hostStartBtn = document.getElementById("host-start-btn");
  const guestWaitMsgEl = document.getElementById("guest-wait-msg");
  const leaveRoomBtn = document.getElementById("leave-room-btn");

  // Quiz screen elements
  const questionCounterEl = document.getElementById("question-counter");
  const answeredCounterEl = document.getElementById("answered-counter");
  const scoreCounterEl = document.getElementById("score-counter");
  const progressFillEl = document.getElementById("progress-fill");
  const mpLiveBarEl = document.getElementById("mp-live-bar");
  const questionStageEl = document.getElementById("question-stage");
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
  const AUTO_TIMER_STORAGE_KEY = "winter-quiz-auto-timer";
  const VALID_THEMES = new Set(["snow", "forest", "fireplace", "aurora"]);
  const AUTO_ADVANCE_SECONDS = 5;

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
  let autoAdvanceInterval = null;
  let autoAdvanceQuestionIndex = -1;
  let selectedCategory = "winter";
  let autoTimerEnabled = true;
  let activeQuestions = QUIZ_CATALOG.winter.questions.slice();
  let currentIndex = 0;
  let score = 0;
  let answered = false;
  let tvAnswerRevealed = false;
  let userAnswers = [];
  let isMultiplayer = false;
  let latestPlayers = [];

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
          ? "📺 TV Host"
          : "👑 Host"
        : "⛄ Player";
      lobbyTvJoinHintEl.classList.toggle("hidden", !tvActive);
      lobbyTvToggleRow.classList.toggle("hidden", !mpState.isHost);
      lobbyTvModeToggle.checked = tvActive;
    } else {
      lobbyTvJoinHintEl.classList.add("hidden");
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

  // Auto-advance 5-second countdown helpers
  function clearAutoAdvance() {
    if (autoAdvanceInterval) {
      clearInterval(autoAdvanceInterval);
      autoAdvanceInterval = null;
    }
    autoAdvanceQuestionIndex = -1;
  }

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

  function startAutoAdvance(seconds, shouldTriggerAdvance) {
    clearAutoAdvance();
    autoAdvanceQuestionIndex = currentIndex;
    let remaining = Math.max(1, Math.round(seconds));
    const isLast = currentIndex === activeQuestions.length - 1;

    const renderCountdownHint = () => {
      const nextLabel = isLast ? "Results" : "Next question";
      if (isMultiplayer) {
        const { answeredCount, totalCount, allAnswered } = getAnsweredStats();
        const prefix = allAnswered ? `✅ ${answeredCount}/${totalCount} answered • ` : "";
        keyboardHintEl.textContent = `${prefix}⏳ ${nextLabel} in ${remaining}s...`;
      } else {
        keyboardHintEl.textContent = `⏳ ${nextLabel} in ${remaining}s...`;
      }
    };

    renderCountdownHint();
    autoAdvanceInterval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearAutoAdvance();
        if (shouldTriggerAdvance && activeScreen === quizScreen) {
          nextQuestion();
        }
      } else {
        renderCountdownHint();
      }
    }, 1000);
  }

  function setAutoTimerEnabled(enabled, { save = true, syncToRoom = false } = {}) {
    autoTimerEnabled = Boolean(enabled);
    soloAutoTimerToggle.checked = autoTimerEnabled;
    lobbyAutoTimerToggle.checked = autoTimerEnabled;
    lobbyAutoTimerDisplayEl.textContent = autoTimerEnabled ? "On (5s)" : "Off";

    if (save) {
      try {
        localStorage.setItem(AUTO_TIMER_STORAGE_KEY, String(autoTimerEnabled));
      } catch {
        // Ignore storage errors.
      }
    }

    if (syncToRoom && isMultiplayer && mp?.getState().isHost) {
      const count = clampQuestionInput(lobbyQuestionCountInput, selectedCategory);
      mp.hostSetSettings({
        totalQuestions: count,
        quizCategory: selectedCategory,
        autoTimer: autoTimerEnabled
      });
    }
  }

  function checkMultiplayerAutoAdvance() {
    if (!isMultiplayer || !mp?.getState().isHost) return;
    if (activeScreen !== quizScreen || !questionMounted) return;
    if (autoAdvanceQuestionIndex === currentIndex) return;

    const connectedPlayers = latestPlayers.filter((p) => p.connected !== false);
    if (connectedPlayers.length === 0) return;
    if (!connectedPlayers.every((p) => p.answered)) return;

    if (isTvHost() && !tvAnswerRevealed) {
      revealTvAnswer();
    }

    if (!autoTimerEnabled) {
      const { answeredCount, totalCount } = getAnsweredStats();
      keyboardHintEl.textContent = `✅ ${answeredCount}/${totalCount} answered! Press Next when ready`;
      return;
    }

    mp.hostBroadcastCountdown(currentIndex, AUTO_ADVANCE_SECONDS);
    startAutoAdvance(AUTO_ADVANCE_SECONDS, true);
  }

  const DEFAULT_QUESTION_COUNT = 10;

  function getCategoryInfo(categoryId = selectedCategory) {
    return QUIZ_CATALOG[categoryId] || QUIZ_CATALOG.winter;
  }

  function getCurrentPool(categoryId = selectedCategory) {
    return getCategoryInfo(categoryId).questions;
  }

  function getDefaultQuestionCount(categoryId = selectedCategory) {
    const pool = getCurrentPool(categoryId);
    return Math.min(DEFAULT_QUESTION_COUNT, Math.max(1, pool.length));
  }

  function clampQuestionInput(inputEl, categoryId = selectedCategory) {
    const pool = getCurrentPool(categoryId);
    if (pool.length === 0) return 0;
    const raw = parseInt(inputEl.value, 10);
    const clamped = Number.isNaN(raw)
      ? getDefaultQuestionCount(categoryId)
      : Math.max(1, Math.min(pool.length, raw));
    inputEl.value = String(clamped);
    return clamped;
  }

  function setQuizCategory(categoryId, syncToRoom = false) {
    const info = getCategoryInfo(categoryId);
    selectedCategory = info.id;
    const pool = info.questions;
    const maxCount = Math.max(1, pool.length);

    categoryButtons.forEach((btn) => {
      const isActive = btn.dataset.category === selectedCategory;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    lobbyCategoryDisplayEl.textContent = info.label;
    soloQuestionMaxEl.textContent = `(Max: ${pool.length})`;
    lobbyQuestionMaxEl.textContent = `(Max: ${pool.length})`;

    [soloQuestionCountInput, lobbyQuestionCountInput].forEach((input) => {
      input.min = "1";
      input.max = String(maxCount);
      clampQuestionInput(input, selectedCategory);
    });

    startBtn.disabled = pool.length === 0;
    startBtn.textContent =
      pool.length === 0
        ? "No questions added yet"
        : selectedCategory === "maths"
          ? "🧮 Start Maths Quiz"
          : "⛄ Start Quiz";

    if (syncToRoom && isMultiplayer && mp?.getState().isHost) {
      const count = clampQuestionInput(lobbyQuestionCountInput, selectedCategory);
      applyQuestionCount(count, selectedCategory);
      mp.hostSetSettings({
        totalQuestions: count,
        quizCategory: selectedCategory,
        autoTimer: autoTimerEnabled
      });
    }
  }

  function buildRandomQuestionOrder(count, categoryId = selectedCategory) {
    const pool = getCurrentPool(categoryId);
    const safeCount = Math.max(1, Math.min(pool.length, Number(count) || pool.length));
    const indices = Array.from({ length: pool.length }, (_, i) => i);
    // Fisher-Yates shuffle over the entire expandable question pool
    for (let i = indices.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices.slice(0, safeCount);
  }

  function applyQuestionOrder(order, fallbackCount, categoryId = selectedCategory) {
    const pool = getCurrentPool(categoryId);
    if (Array.isArray(order) && order.length > 0) {
      const mapped = order
        .map((idx) => pool[idx])
        .filter((q) => q && typeof q === "object");
      if (mapped.length > 0) {
        activeQuestions = mapped;
        return activeQuestions.length;
      }
    }
    return applyQuestionCount(fallbackCount, categoryId);
  }

  function applyQuestionCount(count, categoryId = selectedCategory) {
    const pool = getCurrentPool(categoryId);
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
    document.body.classList.toggle("bg-blurred", isQuiz);
    document.body.classList.toggle("quiz-mode", isQuiz);
    exitBtn.classList.toggle("hidden", screenToShow === startScreen);
    if (screenToShow === startScreen) {
      document.title = QUIZ_CATALOG.winter.title;
    }
    if (!isQuiz) {
      clearAutoAdvance();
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

    const sorted = [...players].sort((a, b) => b.score - a.score);
    const medals = ["🥇", "🥈", "🥉"];

    tvLeaderboardListEl.innerHTML = "";
    if (sorted.length === 0) {
      const empty = document.createElement("li");
      empty.className = "tv-empty-row";
      empty.textContent = "No players in room yet.";
      tvLeaderboardListEl.appendChild(empty);
      return;
    }

    sorted.forEach((player, idx) => {
      const li = document.createElement("li");
      const isOffline = player.connected === false;
      li.className = `tv-score-row${player.answered ? " answered" : ""}${isOffline ? " offline" : ""}`;

      const left = document.createElement("span");
      left.className = "tv-score-left";
      const rank = medals[idx] || `#${idx + 1}`;
      left.textContent = `${rank} ${player.name}`;

      const right = document.createElement("span");
      right.className = "tv-score-right";

      const pts = document.createElement("span");
      pts.className = "tv-score-pts";
      pts.textContent = `⭐ ${player.score}`;

      const status = document.createElement("span");
      status.textContent = isOffline ? "💤" : player.answered ? "✅" : "⏳";

      right.appendChild(pts);
      right.appendChild(status);
      li.appendChild(left);
      li.appendChild(right);
      tvLeaderboardListEl.appendChild(li);
    });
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
      scoreEl.textContent = `⭐ ${player.score} / ${activeQuestions.length}`;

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
          chip.textContent = `${icon} ${player.name}: ${player.score} ${statusIcon}`;
          mpLiveBarEl.appendChild(chip);
        });
      }

      // Update answered count hint for everyone in multiplayer, and auto-advance on host once all answer
      const mpState = mp.getState();
      if (activeScreen === quizScreen) {
        const { answeredCount, totalCount, allAnswered } = getAnsweredStats(latestPlayers);
        if (autoAdvanceQuestionIndex !== currentIndex) {
          if (mpState.isHost && (answered || tvActive)) {
            keyboardHintEl.textContent =
              totalCount === 0
                ? "📺 TV Host Mode — waiting for players"
                : allAnswered
                  ? `✅ ${answeredCount}/${totalCount} answered! Press Next when ready`
                  : `👥 ${answeredCount}/${totalCount} answered`;
          } else if (!mpState.isHost && answered) {
            keyboardHintEl.textContent = allAnswered
              ? `✅ ${answeredCount}/${totalCount} answered • Waiting for host...`
              : `👥 ${answeredCount}/${totalCount} answered • Waiting for others...`;
          }
        }
        if (mpState.isHost) {
          checkMultiplayerAutoAdvance();
        }
      }
    } else {
      answeredCounterEl.classList.add("hidden");
      mpLiveBarEl.classList.add("hidden");
      tvScoreboardEl.classList.add("hidden");
    }

    // Update leaderboard & podium if currently on results screen
    if (isMultiplayer && activeScreen === resultScreen) {
      renderLeaderboard(latestPlayers);
      if (tvActive) {
        renderTvPodium(latestPlayers);
      }
    }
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
      left.textContent = `${rank} ${player.name}${youTag}`;

      const right = document.createElement("strong");
      right.textContent = `⭐ ${player.score} / ${activeQuestions.length}`;

      li.appendChild(left);
      li.appendChild(right);
      mpLeaderboardList.appendChild(li);
    });
  }

  // Solo quiz start
  function startSoloQuiz() {
    const pool = getCurrentPool();
    if (pool.length === 0) return;
    clearAutoAdvance();
    isMultiplayer = false;
    mp?.leaveRoom();
    syncTvHostUi();
    mpLiveBarEl.classList.add("hidden");
    tvScoreboardEl.classList.add("hidden");
    const randomOrder = buildRandomQuestionOrder(clampQuestionInput(soloQuestionCountInput));
    applyQuestionOrder(randomOrder);
    currentIndex = 0;
    score = 0;
    answered = false;
    userAnswers = [];
    document.title = getCategoryInfo().title;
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
    quizCategory = null
  ) {
    clearAutoAdvance();
    if (quizCategory) {
      setQuizCategory(quizCategory, false);
    }
    if (Array.isArray(questionOrder) && questionOrder.length > 0) {
      applyQuestionOrder(questionOrder, totalCount, selectedCategory);
    } else if (totalCount) {
      applyQuestionCount(totalCount, selectedCategory);
    }
    if (index === 0 && restoredAnswerIndex === null) {
      score = 0;
      userAnswers = [];
    }
    currentIndex = index;
    answered = false;
    document.title = getCategoryInfo().title;
    if (activeScreen !== quizScreen) {
      showScreen(quizScreen);
      renderQuestion(false, restoredAnswerIndex);
    } else {
      renderQuestion(animateSwap, restoredAnswerIndex);
    }
    updateMusicButton();
  }

  function renderQuestion(withFadeOut = false, restoredAnswerIndex = null) {
    if (questionTransitionTimer) {
      clearTimeout(questionTransitionTimer);
      questionTransitionTimer = null;
    }

    const mountQuestion = () => {
      const current = activeQuestions[currentIndex];
      if (!current) return;
      const tvActive = isTvHost();
      answered = false;
      tvAnswerRevealed = false;

      questionCounterEl.textContent = `Question ${currentIndex + 1} of ${activeQuestions.length}`;
      scoreCounterEl.textContent = tvActive ? "📺 TV Host" : `⭐ Score: ${score}`;
      updateAnsweredCounterUi(latestPlayers);
      progressFillEl.style.width = `${(currentIndex / activeQuestions.length) * 100}%`;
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
            ? "📺 TV Host Mode — waiting for players"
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

      // If player reconnected on a question they already answered, lock in their restored pick
      if (!tvActive && restoredAnswerIndex !== null && restoredAnswerIndex >= 0) {
        revealAnswerState(restoredAnswerIndex);
      }

      // If all connected players answered during transition, check auto-advance now
      if (isMultiplayer && mp?.getState().isHost) {
        checkMultiplayerAutoAdvance();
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

  function revealTvAnswer() {
    if (tvAnswerRevealed) return;
    tvAnswerRevealed = true;
    const current = activeQuestions[currentIndex];
    if (!current) return;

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

    feedbackBoxEl.className = "feedback-box correct";
    feedbackTitleEl.textContent = `✅ Answer: ${current.options[current.answerIndex]}`;
    feedbackExplanationEl.textContent = current.explanation || "";

    nextBtn.textContent =
      currentIndex === activeQuestions.length - 1 ? "🏆 See Results" : "Next Question ➡️";
    nextBtn.classList.remove("hidden");
  }

  function revealAnswerState(selectedIndex) {
    answered = true;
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

    feedbackBoxEl.className = `feedback-box ${isCorrect ? "correct" : "wrong"}`;
    feedbackTitleEl.textContent = isCorrect ? "🎉 Correct!" : "❄️ Not quite!";
    feedbackExplanationEl.textContent =
      current.explanation || `The correct answer is "${current.options[current.answerIndex]}".`;

    if (isMultiplayer) {
      const mpState = mp.getState();
      const { answeredCount, totalCount, allAnswered } = getAnsweredStats();
      updateAnsweredCounterUi(latestPlayers);
      if (mpState.isHost) {
        nextBtn.textContent =
          currentIndex === activeQuestions.length - 1 ? "🏆 See Results" : "Next Question ➡️";
        nextBtn.classList.remove("hidden");
        if (autoAdvanceQuestionIndex !== currentIndex) {
          keyboardHintEl.textContent = allAnswered
            ? `✅ ${answeredCount}/${totalCount} answered! Press Next when ready`
            : `👥 ${answeredCount}/${totalCount} answered`;
        }
        checkMultiplayerAutoAdvance();
      } else {
        nextBtn.classList.add("hidden");
        if (autoAdvanceQuestionIndex !== currentIndex) {
          keyboardHintEl.textContent = allAnswered
            ? `✅ ${answeredCount}/${totalCount} answered • Waiting for host...`
            : `👥 ${answeredCount}/${totalCount} answered • Waiting for others...`;
        }
      }
    } else {
      nextBtn.textContent =
        currentIndex === activeQuestions.length - 1 ? "🏆 See Results" : "Next Question ➡️";
      nextBtn.classList.remove("hidden");
      if (autoTimerEnabled) {
        startAutoAdvance(AUTO_ADVANCE_SECONDS, true);
      } else {
        keyboardHintEl.textContent = "💡 Tip: Press Enter for next";
      }
    }
  }

  function selectAnswer(selectedIndex) {
    if (answered || isTvHost()) return;

    const current = activeQuestions[currentIndex];
    const isCorrect = selectedIndex === current.answerIndex;
    if (isCorrect) {
      score += 1;
    }

    const answerRecord = {
      question: current.question,
      selectedText: current.options[selectedIndex],
      correctText: current.options[current.answerIndex],
      isCorrect
    };
    userAnswers.push(answerRecord);

    if (isMultiplayer) {
      const mpState = mp.getState();
      if (mpState.isHost) {
        mp.hostRecordLocalAnswer(currentIndex, selectedIndex, isCorrect, answerRecord);
      } else {
        mp.sendAnswer(currentIndex, selectedIndex, isCorrect, answerRecord);
      }
    }

    revealAnswerState(selectedIndex);
  }

  function nextQuestion() {
    if (!answered && !(isMultiplayer && mp?.getState().isHost)) return;
    clearAutoAdvance();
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
    if (isTvHost() && !tvAnswerRevealed) {
      revealTvAnswer();
      if (autoTimerEnabled) {
        mp.hostBroadcastCountdown(currentIndex, AUTO_ADVANCE_SECONDS);
        startAutoAdvance(AUTO_ADVANCE_SECONDS, true);
      } else {
        keyboardHintEl.textContent = "💡 Press Next Question when ready";
      }
      return;
    }
    nextQuestion();
  }

  function getResultMessage(percent) {
    if (selectedCategory === "maths") {
      if (percent === 100) return "🌟 Perfect score! You nailed every single maths problem!";
      if (percent >= 80) return "🎉 Great job! Your maths skills are super sharp!";
      if (percent >= 60) return "🧮 Nice effort! Solid maths work.";
      return "✏️ Good try! Practice again to boost your maths score!";
    }
    if (percent === 100) return "🌟 Perfect score! You nailed every single winter question!";
    if (percent >= 80) return "🎉 Great job! You really know your winter trivia!";
    if (percent >= 60) return "⛄ Nice effort! A solid cozy result.";
    return "❄️ Good try! Warm up and play again to boost your score!";
  }

  function showResults() {
    showScreen(resultScreen);

    const tvActive = isTvHost();
    const total = activeQuestions.length || 1;
    const percent = Math.round((score / total) * 100);
    resultPercentageEl.textContent = `${percent}%`;
    resultFractionEl.textContent = `${score} / ${activeQuestions.length}`;
    resultMessageEl.textContent = getResultMessage(percent);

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
      metaEl.textContent = entry.isCorrect
        ? `✅ Your answer: ${entry.selectedText}`
        : `❌ Your answer: ${entry.selectedText} • ✅ Correct: ${entry.correctText}`;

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

  function enterLobby(roomCode, isHost, players, totalCount, quizCategory, autoTimer) {
    isMultiplayer = true;
    if (quizCategory) {
      setQuizCategory(quizCategory, false);
    }
    if (typeof autoTimer === "boolean") {
      setAutoTimerEnabled(autoTimer, { save: isHost, syncToRoom: false });
    }
    const pool = getCurrentPool();
    const count = applyQuestionCount(totalCount || getDefaultQuestionCount(), selectedCategory);
    lobbyRoomCodeEl.textContent = roomCode;
    hostStartBtn.classList.toggle("hidden", !isHost);
    guestWaitMsgEl.classList.toggle("hidden", isHost);

    lobbyCategoryPickerEl.classList.toggle("hidden", !isHost);
    lobbyCategoryDisplayEl.classList.toggle("hidden", isHost);
    lobbyCategoryDisplayEl.textContent = getCategoryInfo().label;

    lobbyQuestionCountInput.classList.toggle("hidden", !isHost);
    lobbyQuestionDisplayEl.classList.toggle("hidden", isHost);
    lobbyQuestionCountInput.max = String(Math.max(1, pool.length));
    lobbyQuestionCountInput.value = String(count);
    lobbyQuestionDisplayEl.textContent = String(count);

    lobbyAutoTimerSwitchEl.classList.toggle("hidden", !isHost);
    lobbyAutoTimerDisplayEl.classList.toggle("hidden", isHost);
    lobbyAutoTimerDisplayEl.textContent = autoTimerEnabled ? "On (5s)" : "Off";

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

    const initialCategory = selectedCategory;
    const initialCount = getDefaultQuestionCount(initialCategory);
    const initialAutoTimer = autoTimerEnabled;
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
            quizCategory: initialCategory,
            autoTimer: initialAutoTimer
          });
          enterLobby(code, true, players, initialCount, initialCategory, initialAutoTimer);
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
        quizCategory,
        autoTimer
      ) => {
        setMpButtonsBusy(false);
        setMpStatus(mpStatusEl, "");
        isMultiplayer = true;
        stopHostMusic(); // Guests never play background music
        if (quizCategory) {
          setQuizCategory(quizCategory, false);
        }
        if (typeof autoTimer === "boolean") {
          setAutoTimerEnabled(autoTimer, { save: false, syncToRoom: false });
        }
        const count = applyQuestionOrder(
          questionOrder,
          totalCount || getDefaultQuestionCount(),
          selectedCategory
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
            selectedCategory
          );
        } else if (phase === "results") {
          showResults();
        } else {
          enterLobby(roomCode, false, players, count, selectedCategory, autoTimerEnabled);
        }
      },
      onPlayersUpdated: (players) => renderPlayers(players),
      onSettingsUpdated: (totalCount, quizCategory, autoTimer) => {
        if (quizCategory) {
          setQuizCategory(quizCategory, false);
        }
        if (typeof autoTimer === "boolean") {
          setAutoTimerEnabled(autoTimer, { save: false, syncToRoom: false });
        }
        const count = applyQuestionCount(totalCount, selectedCategory);
        lobbyQuestionDisplayEl.textContent = String(count);
        lobbyCategoryDisplayEl.textContent = getCategoryInfo().label;
      },
      onQuestion: (index, totalCount, questionOrder, quizCategory) =>
        openMultiplayerQuestion(
          index,
          activeScreen === quizScreen,
          totalCount,
          null,
          questionOrder,
          quizCategory
        ),
      onCountdown: (qIndex, seconds) => {
        if (activeScreen === quizScreen && qIndex === currentIndex) {
          startAutoAdvance(seconds, false);
        }
      },
      onResults: (players) => {
        clearAutoAdvance();
        renderPlayers(players);
        showResults();
      },
      onReturnToLobby: (players, totalCount, quizCategory, autoTimer) => {
        clearAutoAdvance();
        score = 0;
        userAnswers = [];
        enterLobby(
          mp.getState().roomCode,
          false,
          players,
          totalCount || activeQuestions.length,
          quizCategory || selectedCategory,
          typeof autoTimer === "boolean" ? autoTimer : autoTimerEnabled
        );
      },
      onHostDisconnected: () => {
        clearAutoAdvance();
        stopHostMusic();
        isMultiplayer = false;
        latestPlayers = [];
        syncTvHostUi();
        answeredCounterEl.classList.add("hidden");
        mpLiveBarEl.classList.add("hidden");
        tvScoreboardEl.classList.add("hidden");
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
    clearAutoAdvance();
    closeExitModal();
    mp?.leaveRoom();
    isMultiplayer = false;
    latestPlayers = [];
    syncTvHostUi();
    answeredCounterEl.classList.add("hidden");
    mpLiveBarEl.classList.add("hidden");
    tvScoreboardEl.classList.add("hidden");
    setMpButtonsBusy(false);
    setMpStatus(mpStatusEl, "");
    showScreen(startScreen);
    stopHostMusic();
  }

  function init() {
    initTheme();
    document.title = QUIZ_CATALOG.winter.title;
    quizTitleEl.textContent = QUIZ_CATALOG.winter.title;

    const defaultCount = getDefaultQuestionCount("winter");
    [soloQuestionCountInput, lobbyQuestionCountInput].forEach((input) => {
      input.value = String(defaultCount);
      input.addEventListener("focus", () => input.select());
    });

    setQuizCategory("winter", false);
    lobbyQuestionDisplayEl.textContent = String(defaultCount);

    let savedAutoTimer = true;
    try {
      const storedTimer = localStorage.getItem(AUTO_TIMER_STORAGE_KEY);
      if (storedTimer === "false") savedAutoTimer = false;
    } catch {
      // Ignore storage errors.
    }
    setAutoTimerEnabled(savedAutoTimer, { save: false, syncToRoom: false });

    soloAutoTimerToggle.addEventListener("change", () => {
      setAutoTimerEnabled(soloAutoTimerToggle.checked, { save: true, syncToRoom: false });
    });

    lobbyAutoTimerToggle.addEventListener("change", () => {
      setAutoTimerEnabled(lobbyAutoTimerToggle.checked, { save: true, syncToRoom: true });
    });

    categoryButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextCat = btn.dataset.category;
        const isLobbyScope = btn.dataset.categoryScope === "lobby";
        setQuizCategory(nextCat, isLobbyScope);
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
          quizCategory: selectedCategory,
          autoTimer: autoTimerEnabled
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

    // Auto-fill room code if shared via ?room=CODE
    const params = new URLSearchParams(window.location.search);
    const sharedRoom = params.get("room");
    if (sharedRoom) {
      roomCodeInput.value = sharedRoom.toUpperCase();
      setActiveMenuTab("multiplayer");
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

  lobbyTvModeToggle.addEventListener("change", () => {
    if (!isMultiplayer || !mp.getState().isHost) return;
    mp.hostSetSpectatorMode(lobbyTvModeToggle.checked);
    syncTvHostUi();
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
    try {
      await navigator.clipboard.writeText(code);
      copyCodeBtn.textContent = "✅ Copied!";
      setTimeout(() => {
        copyCodeBtn.textContent = "📋 Copy";
      }, 1800);
    } catch {
      copyCodeBtn.textContent = code;
    }
  });

  function startMultiplayerRound() {
    if (!mp.getState().isHost) return;
    const count = clampQuestionInput(lobbyQuestionCountInput);
    const randomOrder = buildRandomQuestionOrder(count, selectedCategory);
    applyQuestionOrder(randomOrder, count, selectedCategory);
    mp.hostStartQuiz(randomOrder, selectedCategory);
    startHostMusic();
    openMultiplayerQuestion(0, false, count, null, randomOrder, selectedCategory);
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

  restartBtn.addEventListener("click", () => {
    clearAutoAdvance();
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
        mpState.quizCategory || selectedCategory,
        typeof mpState.autoTimer === "boolean" ? mpState.autoTimer : autoTimerEnabled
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
      clearAutoAdvance();
      showScreen(startScreen);
      stopHostMusic();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (!exitModal.classList.contains("hidden")) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeExitModal();
      }
      return;
    }

    if (activeScreen !== quizScreen || quizScreen.classList.contains("hidden")) return;

    if (!answered && !isTvHost()) {
      const num = Number(event.key);
      const current = activeQuestions[currentIndex];
      if (current && num >= 1 && num <= current.options.length) {
        selectAnswer(num - 1);
      }
    } else if (event.key === "Enter") {
      if (!isMultiplayer || mp.getState().isHost) {
        event.preventDefault();
        handleNextButtonClick();
      }
    }
  });

  init();
})();
