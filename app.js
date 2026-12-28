(() => {
  const data = window.QUIZ_DATA;
  const questions = Array.isArray(data?.questions) ? data.questions : [];
  const optionLetters = ["a", "b", "c", "d"];

  // DOM elements
  const startScreen = document.getElementById("start-screen");
  const quizScreen = document.getElementById("quiz-screen");
  const resultScreen = document.getElementById("result-screen");

  const quizBadgeEl = document.getElementById("quiz-badge");
  const quizTitleEl = document.getElementById("quiz-title");
  const quizDescriptionEl = document.getElementById("quiz-description");
  const metaQuestionCountEl = document.getElementById("meta-question-count");

  const startBtn = document.getElementById("start-btn");
  const nextBtn = document.getElementById("next-btn");
  const restartBtn = document.getElementById("restart-btn");
  const homeBtn = document.getElementById("home-btn");

  const questionCounterEl = document.getElementById("question-counter");
  const scoreCounterEl = document.getElementById("score-counter");
  const progressFillEl = document.getElementById("progress-fill");
  const questionTextEl = document.getElementById("question-text");
  const optionsListEl = document.getElementById("options-list");
  const feedbackBoxEl = document.getElementById("feedback-box");
  const feedbackTitleEl = document.getElementById("feedback-title");
  const feedbackExplanationEl = document.getElementById("feedback-explanation");
  const keyboardHintEl = document.getElementById("keyboard-hint");

  const resultPercentageEl = document.getElementById("result-percentage");
  const resultFractionEl = document.getElementById("result-fraction");
  const resultMessageEl = document.getElementById("result-message");
  const reviewListEl = document.getElementById("review-list");
  const themeButtons = document.querySelectorAll(".theme-btn");

  const THEME_STORAGE_KEY = "winter-quiz-theme";
  const VALID_THEMES = new Set(["snow", "forest", "fireplace", "aurora"]);

  // Quiz state
  let currentIndex = 0;
  let score = 0;
  let answered = false;
  let userAnswers = [];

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
      // Ignore storage errors in restricted environments.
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

  function init() {
    initTheme();
    document.title = data.title || "Winter Quiz";
    quizBadgeEl.textContent = data.badge || "❄️ Winter Quiz";
    quizTitleEl.textContent = data.title || "Winter Quiz";
    quizDescriptionEl.textContent = data.description || "";
    metaQuestionCountEl.textContent = String(questions.length);

    if (questions.length === 0) {
      startBtn.disabled = true;
      startBtn.textContent = "No questions added yet";
    }
  }

  function showScreen(screenToShow) {
    const isQuiz = screenToShow === quizScreen;
    [startScreen, quizScreen, resultScreen].forEach((screen) => {
      screen.classList.toggle("hidden", screen !== screenToShow);
    });
    document.body.classList.toggle("bg-blurred", isQuiz);
    document.body.classList.toggle("quiz-mode", isQuiz);
  }

  function startQuiz() {
    if (questions.length === 0) return;
    currentIndex = 0;
    score = 0;
    answered = false;
    userAnswers = [];
    showScreen(quizScreen);
    renderQuestion();
  }

  function renderQuestion() {
    const current = questions[currentIndex];
    answered = false;

    questionCounterEl.textContent = `Question ${currentIndex + 1} of ${questions.length}`;
    scoreCounterEl.textContent = `⭐ Score: ${score}`;
    progressFillEl.style.width = `${(currentIndex / questions.length) * 100}%`;
    questionTextEl.textContent = current.question;

    feedbackBoxEl.className = "feedback-box hidden";
    nextBtn.classList.add("hidden");
    keyboardHintEl.textContent = `💡 Tip: Press 1–${current.options.length} to answer`;

    optionsListEl.innerHTML = "";
    current.options.forEach((optionText, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.dataset.index = String(index);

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
      btn.addEventListener("click", () => selectAnswer(index));
      optionsListEl.appendChild(btn);
    });
  }

  function selectAnswer(selectedIndex) {
    if (answered) return;
    answered = true;

    const current = questions[currentIndex];
    const isCorrect = selectedIndex === current.answerIndex;
    if (isCorrect) {
      score += 1;
    }

    userAnswers.push({
      question: current.question,
      selectedText: current.options[selectedIndex],
      correctText: current.options[current.answerIndex],
      isCorrect
    });

    scoreCounterEl.textContent = `⭐ Score: ${score}`;
    progressFillEl.style.width = `${((currentIndex + 1) / questions.length) * 100}%`;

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

    nextBtn.textContent =
      currentIndex === questions.length - 1 ? "🏆 See Results" : "Next Question ➡️";
    nextBtn.classList.remove("hidden");
    keyboardHintEl.textContent = "💡 Tip: Press Enter for next";
  }

  function nextQuestion() {
    if (!answered) return;
    currentIndex += 1;
    if (currentIndex < questions.length) {
      renderQuestion();
    } else {
      showResults();
    }
  }

  function getResultMessage(percent) {
    if (percent === 100) return "🌟 Perfect score! You nailed every single winter question!";
    if (percent >= 80) return "🎉 Great job! You really know your winter trivia!";
    if (percent >= 60) return "⛄ Nice effort! A solid cozy result.";
    return "❄️ Good try! Warm up and play again to boost your score!";
  }

  function showResults() {
    showScreen(resultScreen);

    const percent = Math.round((score / questions.length) * 100);
    resultPercentageEl.textContent = `${percent}%`;
    resultFractionEl.textContent = `${score} / ${questions.length}`;
    resultMessageEl.textContent = getResultMessage(percent);

    reviewListEl.innerHTML = "";
    userAnswers.forEach((entry, idx) => {
      const item = document.createElement("div");
      item.className = `review-item ${entry.isCorrect ? "correct" : "wrong"}`;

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

  // Event listeners
  startBtn.addEventListener("click", startQuiz);
  nextBtn.addEventListener("click", nextQuestion);
  restartBtn.addEventListener("click", startQuiz);
  homeBtn.addEventListener("click", () => showScreen(startScreen));

  document.addEventListener("keydown", (event) => {
    if (quizScreen.classList.contains("hidden")) return;

    if (!answered) {
      const num = Number(event.key);
      const current = questions[currentIndex];
      if (num >= 1 && num <= current.options.length) {
        selectAnswer(num - 1);
      }
    } else if (event.key === "Enter") {
      event.preventDefault();
      nextQuestion();
    }
  });

  init();
})();
