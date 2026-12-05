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
/* ===== FLUENT ERA - GRAMMAR STUDIO ===== */

const grammarLessons = [
  {
    title: "Present Simple",
    level: "BASIC GRAMMAR",
    description: "Talk about habits, routines and facts.",
    explanation: "We use the Present Simple for habits, repeated actions and general truths. With he, she or it, we usually add -s to the verb.",
    examples: [
      "I study English every day.",
      "She works at a university.",
      "The sun rises in the east."
    ],
    question: "She _____ English every morning.",
    options: ["study", "studies", "studying"],
    answer: "studies",
    reason: "With she, we add -s to the verb: studies."
  },
  {
    title: "Present Continuous",
    level: "VERB TENSES",
    description: "Describe actions happening right now.",
    explanation: "We use am, is or are + verb-ing for actions happening now or around the present moment.",
    examples: [
      "I am learning English.",
      "She is reading a book.",
      "They are studying together."
    ],
    question: "They _____ watching a movie now.",
    options: ["is", "are", "am"],
    answer: "are",
    reason: "We use are with they."
  },
  {
    title: "Past Simple",
    level: "VERB TENSES",
    description: "Talk about completed actions in the past.",
    explanation: "We use the Past Simple for actions that started and finished in the past. Regular verbs usually take -ed. Irregular verbs have different forms.",
    examples: [
      "I visited my friend yesterday.",
      "She went to school.",
      "We watched a film last night."
    ],
    question: "Yesterday, I _____ to the library.",
    options: ["go", "went", "going"],
    answer: "went",
    reason: "Went is the past form of the irregular verb go."
  },
  {
    title: "Present Perfect",
    level: "INTERMEDIATE",
    description: "Connect past experiences to the present.",
    explanation: "We form the Present Perfect with have or has + past participle. It describes experiences or past actions connected to the present.",
    examples: [
      "I have finished my homework.",
      "She has visited London.",
      "We have never tried sushi."
    ],
    question: "She _____ finished her assignment.",
    options: ["have", "has", "having"],
    answer: "has",
    reason: "We use has with he, she and it."
  },
  {
    title: "Future with Will",
    level: "BASIC GRAMMAR",
    description: "Speak about predictions and future decisions.",
    explanation: "We use will + the base form of the verb to make predictions, promises and spontaneous decisions.",
    examples: [
      "I will call you tomorrow.",
      "It will probably rain.",
      "I will help you."
    ],
    question: "I think she _____ pass the exam.",
    options: ["will", "is", "did"],
    answer: "will",
    reason: "Will is used to express a prediction about the future."
  }
];

let grammarCompleted = JSON.parse(
  localStorage.getItem("fluentEraGrammarCompleted") || "[]"
);

let grammarCorrect = Number(
  localStorage.getItem("fluentEraGrammarCorrect") || 0
);

let grammarAttempts = Number(
  localStorage.getItem("fluentEraGrammarAttempts") || 0
);

let currentGrammarLesson = null;
let grammarAnswered = false;

const grammarLessonContainer = document.getElementById("grammar-lessons");

function updateGrammarStats() {
  document.getElementById("grammar-total").textContent =
    grammarLessons.length;

  document.getElementById("grammar-completed").textContent =
    grammarCompleted.length;

  const percentage = grammarAttempts === 0
    ? 0
    : Math.round((grammarCorrect / grammarAttempts) * 100);

  document.getElementById("grammar-score").textContent =
    percentage + "%";
}

function renderGrammarLessons() {
  grammarLessonContainer.innerHTML = "";

  grammarLessons.forEach((lesson, index) => {
    const card = document.createElement("article");
    card.className = "grammar-lesson-card";

    const tag = document.createElement("span");
    tag.className = "lesson-tag";
    tag.textContent = lesson.level;

    const title = document.createElement("h3");
    title.textContent = lesson.title;

    const description = document.createElement("p");
    description.textContent = lesson.description;

    const status = document.createElement("small");
    status.textContent = grammarCompleted.includes(lesson.title)
      ? "✓ COMPLETED"
      : "♡ NOT COMPLETED";

    const button = document.createElement("button");
    button.className = "secondary-button";
    button.textContent = "Start lesson →";

    button.addEventListener("click", () => {
      openGrammarLesson(index);
    });

    card.append(tag, title, description, status, button);
    grammarLessonContainer.appendChild(card);
  });
}

function openGrammarLesson(index) {
  currentGrammarLesson = index;
  grammarAnswered = false;

  const lesson = grammarLessons[index];

  document.getElementById("grammar-lesson-title").textContent =
    lesson.title;

  document.getElementById("grammar-lesson-explanation").textContent =
    lesson.explanation;

  const examplesContainer = document.getElementById("grammar-examples");
  examplesContainer.innerHTML = "";

  lesson.examples.forEach(example => {
    const paragraph = document.createElement("p");
    paragraph.className = "grammar-example";
    paragraph.textContent = "♡ " + example;
    examplesContainer.appendChild(paragraph);
  });

  const completeButton = document.getElementById("grammar-complete");
  completeButton.disabled = false;
  completeButton.textContent = grammarCompleted.includes(lesson.title)
    ? "✓ Already completed"
    : "Mark as completed ♡";

  showGrammarQuestion();

  document.getElementById("grammar-lesson-area").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function showGrammarQuestion() {
  if (currentGrammarLesson === null) return;

  const lesson = grammarLessons[currentGrammarLesson];

  grammarAnswered = false;

  document.getElementById("grammar-question").textContent =
    lesson.question;

  document.getElementById("grammar-feedback").textContent = "";

  const optionsContainer = document.getElementById("grammar-options");
  optionsContainer.innerHTML = "";

  lesson.options.forEach(option => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      if (grammarAnswered) return;

      grammarAnswered = true;
      grammarAttempts++;

      const feedback = document.getElementById("grammar-feedback");

      if (option === lesson.answer) {
        grammarCorrect++;
        feedback.textContent = "Correct! " + lesson.reason + " 🎀";
        button.textContent = "✓ " + option;
      } else {
        feedback.textContent =
          "Not quite! The correct answer is " +
          lesson.answer + ". " + lesson.reason;
      }

      localStorage.setItem(
        "fluentEraGrammarCorrect",
        String(grammarCorrect)
      );

      localStorage.setItem(
        "fluentEraGrammarAttempts",
        String(grammarAttempts)
      );

      updateGrammarStats();
    });

    optionsContainer.appendChild(button);
  });
}

document.getElementById("grammar-complete").addEventListener("click", () => {
  if (currentGrammarLesson === null) return;

  const lesson = grammarLessons[currentGrammarLesson].title;

  if (!grammarCompleted.includes(lesson)) {
    grammarCompleted.push(lesson);

    localStorage.setItem(
      "fluentEraGrammarCompleted",
      JSON.stringify(grammarCompleted)
    );
  }

  updateGrammarStats();
  renderGrammarLessons();

  document.getElementById("grammar-complete").textContent =
    "✓ Lesson completed!";
});

document.getElementById("grammar-next").addEventListener("click", () => {
  if (currentGrammarLesson === null) {
    document.getElementById("grammar-feedback").textContent =
      "Choose a lesson first ♡";
    return;
  }

  showGrammarQuestion();
});

renderGrammarLessons();
updateGrammarStats();


