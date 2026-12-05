const pageNames = ["home", "speaking", "vocabulary", "grammar", "listening", "writing", "pronunciation", "progress", "settings"];

function showPage(name) {
  if (!pageNames.includes(name)) return;
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active-page"));
  const target = document.getElementById(`page-${name}`);
  if (target) target.classList.add("active-page");
  document.querySelectorAll(".nav-item[data-page]").forEach(button => {
    button.classList.toggle("active", button.dataset.page === name);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

const themeToggle = document.getElementById("theme-toggle");
const savedTheme = localStorage.getItem("fluentEraTheme");
if (savedTheme === "dark") document.body.classList.add("dark");
themeToggle.textContent = document.body.classList.contains("dark") ? "☀" : "☾";

themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const isDark = document.body.classList.contains("dark");
  localStorage.setItem("fluentEraTheme", isDark ? "dark" : "light");
  themeToggle.textContent = isDark ? "☀" : "☾";
});

const today = new Date();
document.getElementById("today-label").textContent = today.toLocaleDateString("en-US", {
  weekday: "long", month: "long", day: "numeric"
}).toUpperCase();

let minutes = Number(localStorage.getItem("fluentEraMinutes") || 0);
const goal = 20;
const minutesDone = document.getElementById("minutes-done");
const ring = document.querySelector(".progress-ring");

function updateProgress() {
  minutesDone.textContent = minutes;
  const degrees = Math.min(minutes / goal, 1) * 360;
  ring.style.background = `conic-gradient(var(--pink) ${degrees}deg, var(--line) ${degrees}deg 360deg)`;
  ring.setAttribute("aria-label", `${minutes} of ${goal} minutes completed`);
  localStorage.setItem("fluentEraMinutes", String(minutes));
}
updateProgress();

document.getElementById("add-minute").addEventListener("click", () => {
  minutes = Math.min(minutes + 5, goal);
  updateProgress();
});

const todayKey = new Date().toISOString().slice(0, 10);
const lastVisit = localStorage.getItem("fluentEraLastVisit");
let streak = Number(localStorage.getItem("fluentEraStreak") || 0);
if (lastVisit !== todayKey) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  streak = lastVisit === yesterdayKey ? streak + 1 : 1;
  localStorage.setItem("fluentEraStreak", String(streak));
  localStorage.setItem("fluentEraLastVisit", todayKey);
}
document.getElementById("streak-count").textContent = streak;

/* ===== FLUENT ERA - VOCABULARY GARDEN ===== */

const vocabularyWords = [
  { word: "Thoughtful", phonetic: "/ˈθɔːt.fəl/", meaning: "Attentionné, prévenant", definition: "Showing that you care about other people.", example: "That was a thoughtful gift.", category: "personality" },
  { word: "Overwhelmed", phonetic: "/ˌəʊ.vəˈwelmd/", meaning: "Débordé, submergé", definition: "Feeling that you have too much to deal with.", example: "I feel overwhelmed with my studies.", category: "emotions" },
  { word: "Eventually", phonetic: "/ɪˈven.tʃu.ə.li/", meaning: "Finalement, à la fin", definition: "At the end of a period of time.", example: "Eventually, everything worked out.", category: "daily" },
  { word: "Improve", phonetic: "/ɪmˈpruːv/", meaning: "Améliorer, progresser", definition: "To become better or make something better.", example: "I want to improve my English.", category: "daily" },
  { word: "Assignment", phonetic: "/əˈsaɪn.mənt/", meaning: "Devoir, travail à rendre", definition: "A task given to students as part of their studies.", example: "I have an assignment to finish.", category: "university" },
  { word: "Research", phonetic: "/rɪˈsɜːtʃ/", meaning: "Recherche", definition: "Careful study to discover new information.", example: "She is doing research in biology.", category: "university" },
  { word: "Journey", phonetic: "/ˈdʒɜː.ni/", meaning: "Voyage, parcours", definition: "The act of travelling from one place to another.", example: "Learning English is a journey.", category: "travel" },
  { word: "Confident", phonetic: "/ˈkɒn.fɪ.dənt/", meaning: "Confiant, sûr de soi", definition: "Feeling sure about your abilities.", example: "I feel more confident when I speak English.", category: "personality" },
  { word: "Grateful", phonetic: "/ˈɡreɪt.fəl/", meaning: "Reconnaissant", definition: "Feeling or showing appreciation.", example: "I am grateful for your help.", category: "emotions" },
  { word: "Explore", phonetic: "/ɪkˈsplɔːr/", meaning: "Explorer", definition: "To discover or learn about something.", example: "I love to explore new places.", category: "travel" }
];

let favoriteWords = JSON.parse(localStorage.getItem("fluentEraFavorites") || "[]");
let learnedWords = JSON.parse(localStorage.getItem("fluentEraLearned") || "[]");
let currentFlashcard = 0;
let favoritesOnly = false;
let currentQuiz = 0;

const vocabSearch = document.getElementById("vocab-search");
const vocabCategory = document.getElementById("vocab-category");
const vocabList = document.getElementById("vocab-word-list");

function updateVocabStats() {
  document.getElementById("vocab-total").textContent = vocabularyWords.length;
  document.getElementById("vocab-favorites").textContent = favoriteWords.length;
  document.getElementById("vocab-learned").textContent = learnedWords.length;
}

function speakWord(word) {
  if (!("speechSynthesis" in window)) {
    alert("Speech is not available in this browser.");
    return;
  }

  window.speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(word);
  speech.lang = "en-US";
  speech.rate = 0.85;
  window.speechSynthesis.speak(speech);
}

function renderVocabulary() {
  if (!vocabList) return;

  const search = vocabSearch.value.toLowerCase().trim();
  const category = vocabCategory.value;

  const filteredWords = vocabularyWords.filter(item => {
    const matchesSearch =
      item.word.toLowerCase().includes(search) ||
      item.meaning.toLowerCase().includes(search);

    const matchesCategory =
      category === "all" || item.category === category;

    const matchesFavorite =
      !favoritesOnly || favoriteWords.includes(item.word);

    return matchesSearch && matchesCategory && matchesFavorite;
  });

  vocabList.innerHTML = "";

  if (filteredWords.length === 0) {
    vocabList.innerHTML = "<p>No words found. Try another search ♡</p>";
    return;
  }

  filteredWords.forEach(item => {
    const card = document.createElement("article");
    card.className = "vocab-word-card";

    const title = document.createElement("h3");
    title.textContent = item.word;

    const meaning = document.createElement("p");
    meaning.textContent = item.meaning;

    const definition = document.createElement("p");
    definition.textContent = item.definition;

    const example = document.createElement("small");
    example.textContent = "EXAMPLE: " + item.example;

    const categoryLabel = document.createElement("small");
    categoryLabel.textContent = item.category.toUpperCase();

    const favoriteButton = document.createElement("button");
    const isFavorite = favoriteWords.includes(item.word);
    favoriteButton.textContent = isFavorite ? "♥ Saved" : "♡ Add to favorites";

    favoriteButton.addEventListener("click", () => {
      if (favoriteWords.includes(item.word)) {
        favoriteWords = favoriteWords.filter(word => word !== item.word);
      } else {
        favoriteWords.push(item.word);
      }

      localStorage.setItem("fluentEraFavorites", JSON.stringify(favoriteWords));
      renderVocabulary();
      updateVocabStats();
    });

    const pronunciationButton = document.createElement("button");
    pronunciationButton.textContent = "🔊 Listen";
    pronunciationButton.addEventListener("click", () => speakWord(item.word));

    card.append(categoryLabel, title, meaning, definition, example, favoriteButton, pronunciationButton);
    vocabList.appendChild(card);
  });
}

vocabSearch.addEventListener("input", renderVocabulary);
vocabCategory.addEventListener("change", renderVocabulary);

document.getElementById("show-favorites").addEventListener("click", event => {
  favoritesOnly = !favoritesOnly;
  event.currentTarget.textContent = favoritesOnly ? "♡ All words" : "♡ Favorites";
  renderVocabulary();
});

function showFlashcard() {
  const item = vocabularyWords[currentFlashcard];

  document.getElementById("flashcard-word").textContent = item.word;
  document.getElementById("flashcard-phonetic").textContent = item.phonetic;
  document.getElementById("flashcard-meaning").textContent =
    item.meaning + " — " + item.definition + " Example: " + item.example;

  document.getElementById("flashcard-meaning").hidden = true;
  document.getElementById("flashcard-reveal").textContent = "Reveal meaning ♡";
}

document.getElementById("flashcard-reveal").addEventListener("click", () => {
  const item = vocabularyWords[currentFlashcard];
  const meaning = document.getElementById("flashcard-meaning");

  meaning.hidden = !meaning.hidden;

  if (!meaning.hidden) {
    learnedWords = [...new Set([...learnedWords, item.word])];
    localStorage.setItem("fluentEraLearned", JSON.stringify(learnedWords));
    updateVocabStats();
    document.getElementById("flashcard-reveal").textContent = "Hide meaning ♡";
  } else {
    document.getElementById("flashcard-reveal").textContent = "Reveal meaning ♡";
  }
});

document.getElementById("flashcard-next").addEventListener("click", () => {
  currentFlashcard = (currentFlashcard + 1) % vocabularyWords.length;
  showFlashcard();
});

document.getElementById("flashcard-previous").addEventListener("click", () => {
  currentFlashcard = (currentFlashcard - 1 + vocabularyWords.length) % vocabularyWords.length;
  showFlashcard();
});

const quizQuestions = [
  {
    question: 'What does "thoughtful" mean?',
    options: ["Attentionné", "Fatigué", "En colère"],
    answer: "Attentionné"
  },
  {
    question: 'What does "overwhelmed" mean?',
    options: ["Heureux", "Submergé", "Curieux"],
    answer: "Submergé"
  },
  {
    question: 'What does "grateful" mean?',
    options: ["Reconnaissant", "Timide", "En retard"],
    answer: "Reconnaissant"
  },
  {
    question: 'What does "assignment" mean?',
    options: ["Un voyage", "Un devoir", "Une pause"],
    answer: "Un devoir"
  },
  {
    question: 'What does "confident" mean?',
    options: ["Confiant", "Triste", "Perdu"],
    answer: "Confiant"
  }
];

function showQuiz() {
  const question = quizQuestions[currentQuiz];

  document.getElementById("vocab-quiz-question").textContent = question.question;
  document.getElementById("vocab-quiz-feedback").textContent = "";

  const optionsContainer = document.getElementById("vocab-quiz-options");
  optionsContainer.innerHTML = "";

  question.options.forEach(option => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      const feedback = document.getElementById("vocab-quiz-feedback");

      if (option === question.answer) {
        feedback.textContent = "Correct! Well done! 🎀";
        button.textContent = "✓ " + option;
        learnedWords = [...new Set([...learnedWords, vocabularyWords.find(word =>
          word.meaning === option
        )?.word].filter(Boolean))];
        localStorage.setItem("fluentEraLearned", JSON.stringify(learnedWords));
        updateVocabStats();
      } else {
        feedback.textContent = "Not quite! Try again or move to the next question ♡";
      }
    });

    optionsContainer.appendChild(button);
  });
}

document.getElementById("vocab-quiz-next").addEventListener("click", () => {
  currentQuiz = (currentQuiz + 1) % quizQuestions.length;
  showQuiz();
});

renderVocabulary();
updateVocabStats();
showFlashcard();
showQuiz();

