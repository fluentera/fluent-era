/* ===== FLUENT ERA - SAFE STORAGE & SHARED HELPERS ===== */

// localStorage can throw (Safari private mode, blocked storage, corrupted JSON).
// These helpers make sure the app never crashes because of it.
function storeGet(key) {
  try { return window.localStorage.getItem(key); } catch (error) { return null; }
}
function storeSet(key, value) {
  try { window.localStorage.setItem(key, value); return true; } catch (error) { return false; }
}
function storeRemove(key) {
  try { window.localStorage.removeItem(key); } catch (error) { /* ignore */ }
}
function storeJSON(key, fallback) {
  try {
    const saved = storeGet(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return Array.isArray(fallback) ? (Array.isArray(parsed) ? parsed : fallback) : (parsed ?? fallback);
  } catch (error) {
    return fallback;
  }
}
function storeNumber(key, fallback) {
  const value = Number(storeGet(key));
  return Number.isFinite(value) && storeGet(key) !== null && storeGet(key) !== "" ? value : fallback;
}

// Local calendar date (YYYY-MM-DD). toISOString() uses UTC and gives the wrong day around midnight.
function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Callbacks run when the learner leaves a page (stop audio, microphone...).
const pageLeaveHooks = [];

function stopAllSpeech() {
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch (error) { /* ignore */ }
}

const levelNames = {
  A1: "Beginner", A2: "Elementary", B1: "Intermediate",
  B2: "Upper Intermediate", C1: "Advanced", C2: "Proficiency"
};

const pageNames = ["home", "speaking", "vocabulary", "grammar", "listening", "writing", "pronunciation", "progress", "settings"];

function showPage(name) {
  if (!pageNames.includes(name)) return;
  stopAllSpeech();
  pageLeaveHooks.forEach(hook => { try { hook(); } catch (error) { /* ignore */ } });
  document.querySelectorAll(".page").forEach(page => page.classList.remove("active-page"));
  const target = document.getElementById(`page-${name}`);
  if (target) target.classList.add("active-page");
  document.querySelectorAll(".nav-item[data-page]").forEach(button => {
    const isActive = button.dataset.page === name;
    button.classList.toggle("active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => showPage(button.dataset.page));
});

const themeToggle = document.getElementById("theme-toggle");

themeToggle.addEventListener("click", () => {
  applyFluentEraTheme(document.body.classList.contains("dark") ? "light" : "dark");
});

const today = new Date();
document.getElementById("today-label").textContent = today.toLocaleDateString("en-US", {
  weekday: "long", month: "long", day: "numeric"
}).toUpperCase();

let minutes = storeNumber("fluentEraMinutes", 0);
let goal = storeNumber("fluentEraDailyGoal", 20) || 20;

// "Daily" minutes must restart every day (they used to accumulate forever).
const minutesDateKey = getLocalDateKey();
const savedMinutesDate = storeGet("fluentEraMinutesDate");
if (savedMinutesDate && savedMinutesDate !== minutesDateKey) {
  minutes = 0;
  storeSet("fluentEraMinutes", "0");
}
storeSet("fluentEraMinutesDate", minutesDateKey);
const minutesDone = document.getElementById("minutes-done");
const ring = document.querySelector(".progress-ring");

function updateProgress() {
  minutesDone.textContent = minutes;

  // Keep the home texts in sync with the goal chosen in Settings.
  const ringUnit = ring.querySelector("span");
  if (ringUnit) ringUnit.textContent = `/ ${goal} min`;
  const goalCard = document.querySelector(".stats-grid .stat-card:nth-child(2) .stat-number");
  if (goalCard) goalCard.textContent = `${goal} min`;

  const degrees = Math.min(minutes / goal, 1) * 360;
  ring.style.background = `conic-gradient(var(--pink) ${degrees}deg, var(--line) ${degrees}deg 360deg)`;
  ring.setAttribute("aria-label", `${minutes} of ${goal} minutes completed`);
  storeSet("fluentEraMinutes", String(minutes));
}
updateProgress();

document.getElementById("add-minute").addEventListener("click", () => {
  minutes += 5; // may exceed the goal; the ring is capped visually
  updateProgress();
});

const todayKey = getLocalDateKey();
const lastVisit = storeGet("fluentEraLastVisit");
let streak = storeNumber("fluentEraStreak", 0);
if (lastVisit !== todayKey) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getLocalDateKey(yesterday);
  streak = lastVisit === yesterdayKey ? streak + 1 : 1;
  storeSet("fluentEraStreak", String(streak));
  storeSet("fluentEraLastVisit", todayKey);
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

let favoriteWords = storeJSON("fluentEraFavorites", []);
let learnedWords = storeJSON("fluentEraLearned", []);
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

      storeSet("fluentEraFavorites", JSON.stringify(favoriteWords));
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
    storeSet("fluentEraLearned", JSON.stringify(learnedWords));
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
  let quizSolved = false;

  document.getElementById("vocab-quiz-question").textContent = question.question;
  document.getElementById("vocab-quiz-feedback").textContent = "";

  const optionsContainer = document.getElementById("vocab-quiz-options");
  optionsContainer.innerHTML = "";

  question.options.forEach(option => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      if (quizSolved) return;
      const feedback = document.getElementById("vocab-quiz-feedback");

      if (option === question.answer) {
        quizSolved = true;
        feedback.textContent = "Correct! Well done! 🎀";
        button.textContent = "✓ " + option;
        // The word is the one quoted in the question (the old code compared with the full meaning and never matched).
        const quizWord = (question.question.match(/"([^"]+)"/) || [])[1];
        const vocabItem = quizWord && vocabularyWords.find(
          word => word.word.toLowerCase() === quizWord.toLowerCase()
        );
        if (vocabItem) {
          learnedWords = [...new Set([...learnedWords, vocabItem.word])];
          storeSet("fluentEraLearned", JSON.stringify(learnedWords));
          updateVocabStats();
        }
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

let grammarCompleted = storeJSON("fluentEraGrammarCompleted", []);

let grammarCorrect = storeNumber("fluentEraGrammarCorrect", 0);

let grammarAttempts = storeNumber("fluentEraGrammarAttempts", 0);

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

      storeSet(
        "fluentEraGrammarCorrect",
        String(grammarCorrect)
      );

      storeSet(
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

    storeSet(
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
/* ===== FLUENT ERA - LISTENING LOUNGE ===== */

const listeningLessons = [
  {
    title: "A Morning Routine",
    level: "BEGINNER",
    description: "Discover someone's everyday morning habits.",
    transcript: "Every morning, I wake up at seven o'clock. I drink a glass of water, take a shower and prepare my breakfast. Then, I get dressed and leave for university. I usually listen to music on my way there.",
    question: "What does the speaker do after waking up?",
    options: [
      "Goes running",
      "Drinks a glass of water",
      "Watches television"
    ],
    answer: "Drinks a glass of water",
    reason: "The speaker drinks a glass of water after waking up."
  },
  {
    title: "At the University",
    level: "BEGINNER",
    description: "Listen to a student talk about university life.",
    transcript: "I am a university student. My favourite subject is biology because I love learning about living organisms. I attend lectures, take notes and work with my classmates. Sometimes, we have practical sessions in the laboratory.",
    question: "What is the student's favourite subject?",
    options: ["History", "Chemistry", "Biology"],
    answer: "Biology",
    reason: "The student says biology is their favourite subject."
  },
  {
    title: "A Weekend Trip",
    level: "INTERMEDIATE",
    description: "Follow a short story about a weekend away.",
    transcript: "Last weekend, I travelled to a small coastal town with my friends. We visited the beach, tried some local food and took many pictures. The weather was beautiful, and we had a wonderful time together.",
    question: "Where did the friends travel?",
    options: [
      "To a mountain village",
      "To a coastal town",
      "To the capital city"
    ],
    answer: "To a coastal town",
    reason: "They travelled to a small coastal town."
  },
  {
    title: "Building Confidence",
    level: "INTERMEDIATE",
    description: "Learn about confidence and personal growth.",
    transcript: "Learning a new language can be challenging. Sometimes, we make mistakes or struggle to find the right words. However, making mistakes is part of the learning process. The important thing is to keep practising and never give up.",
    question: "According to the speaker, what is important?",
    options: [
      "Never making mistakes",
      "Practising and not giving up",
      "Learning everything quickly"
    ],
    answer: "Practising and not giving up",
    reason: "The speaker encourages regular practice and persistence."
  },
  {
    title: "The Power of Nature",
    level: "INTERMEDIATE",
    description: "Explore a short passage about the environment.",
    transcript: "Nature plays an essential role in our lives. Forests provide habitats for many species, help regulate the climate and contribute to the water cycle. Protecting natural ecosystems is important for both present and future generations.",
    question: "What do forests provide for many species?",
    options: [
      "Habitats",
      "Buildings",
      "Technology"
    ],
    answer: "Habitats",
    reason: "Forests provide habitats for many different species."
  }
];

let listeningCompleted = storeJSON("fluentEraListeningCompleted", []);

let listeningCorrect = storeNumber("fluentEraListeningCorrect", 0);

let listeningAttempts = storeNumber("fluentEraListeningAttempts", 0);

let currentListeningLesson = null;
let listeningAnswered = false;
let listeningToken = 0; // invalidates callbacks of an audio that was stopped or replaced

const listeningContainer =
  document.getElementById("listening-lessons");

const listeningPlay =
  document.getElementById("listening-play");

function updateListeningStats() {
  document.getElementById("listening-total").textContent =
    listeningLessons.length;

  document.getElementById("listening-completed").textContent =
    listeningCompleted.length;

  const percentage = listeningAttempts === 0
    ? 0
    : Math.round((listeningCorrect / listeningAttempts) * 100);

  document.getElementById("listening-score").textContent =
    percentage + "%";
}

function renderListeningLessons() {
  listeningContainer.innerHTML = "";

  listeningLessons.forEach((lesson, index) => {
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
    status.textContent = listeningCompleted.includes(lesson.title)
      ? "✓ COMPLETED"
      : "♡ NOT COMPLETED";

    const button = document.createElement("button");
    button.className = "secondary-button";
    button.textContent = "Listen now →";

    button.addEventListener("click", () => {
      openListeningLesson(index);
    });

    card.append(tag, title, description, status, button);
    listeningContainer.appendChild(card);
  });
}

function openListeningLesson(index) {
  listeningToken++;
  stopAllSpeech();
  currentListeningLesson = index;
  listeningAnswered = false;

  const lesson = listeningLessons[index];

  document.getElementById("listening-title").textContent =
    lesson.title;

  document.getElementById("listening-description").textContent =
    lesson.description;

  document.getElementById("listening-transcript").textContent =
    lesson.transcript;

  document.getElementById("listening-status").textContent =
    "Your audio is ready. Press play when you're ready!";

  listeningPlay.disabled = false;

  showListeningQuestion();

  document.getElementById("listening-player").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

listeningPlay.addEventListener("click", () => {
  if (currentListeningLesson === null) return;

  if (!("speechSynthesis" in window)) {
    document.getElementById("listening-status").textContent =
      "Audio playback is not supported by this browser.";
    return;
  }

  window.speechSynthesis.cancel();
  const token = ++listeningToken;

  const lesson = listeningLessons[currentListeningLesson];
  const speech = new SpeechSynthesisUtterance(lesson.transcript);

  speech.lang = "en-US";
  speech.rate = 0.88;
  speech.pitch = 1;

  speech.onstart = () => {
    if (token !== listeningToken) return;
    document.getElementById("listening-status").textContent =
      "Now playing... 🎧";
  };

  speech.onend = () => {
    if (token !== listeningToken) return; // stopped or replaced: not a real completion
    document.getElementById("listening-status").textContent =
      "Audio completed! Well done ♡";

    if (!listeningCompleted.includes(lesson.title)) {
      listeningCompleted.push(lesson.title);

      storeSet(
        "fluentEraListeningCompleted",
        JSON.stringify(listeningCompleted)
      );

      updateListeningStats();
      renderListeningLessons();
    }
  };

  speech.onerror = event => {
    if (token !== listeningToken) return;
    if (event && (event.error === "canceled" || event.error === "interrupted")) return;
    document.getElementById("listening-status").textContent =
      "Unable to play this audio. Please try again.";
  };

  window.speechSynthesis.speak(speech);
});

document.getElementById("listening-stop").addEventListener("click", () => {
  listeningToken++;
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  document.getElementById("listening-status").textContent =
    "Audio stopped.";
});

function showListeningQuestion() {
  if (currentListeningLesson === null) return;

  listeningAnswered = false;

  const lesson = listeningLessons[currentListeningLesson];

  document.getElementById("listening-question").textContent =
    lesson.question;

  document.getElementById("listening-feedback").textContent = "";

  const optionsContainer =
    document.getElementById("listening-options");

  optionsContainer.innerHTML = "";

  lesson.options.forEach(option => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      if (listeningAnswered) return;

      listeningAnswered = true;
      listeningAttempts++;

      const feedback =
        document.getElementById("listening-feedback");

      if (option === lesson.answer) {
        listeningCorrect++;
        feedback.textContent =
          "Correct! " + lesson.reason + " 🎀";
        button.textContent = "✓ " + option;
      } else {
        feedback.textContent =
          "Not quite! The correct answer is " +
          lesson.answer + ". " + lesson.reason;
      }

      storeSet(
        "fluentEraListeningCorrect",
        String(listeningCorrect)
      );

      storeSet(
        "fluentEraListeningAttempts",
        String(listeningAttempts)
      );

      updateListeningStats();
    });

    optionsContainer.appendChild(button);
  });
}

document.getElementById("listening-next").addEventListener("click", () => {
  if (currentListeningLesson === null) {
    document.getElementById("listening-feedback").textContent =
      "Choose an audio lesson first ♡";
    return;
  }

  showListeningQuestion();
});

renderListeningLessons();
updateListeningStats();
/* ===== FLUENT ERA - WRITING CORNER ===== */

let writingSaved = storeJSON("fluentEraWritingSaved", []);

const writingEditor = document.getElementById("writing-editor");
const writingTopic = document.getElementById("writing-topic");

function countWritingWords(text) {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function updateWritingStats() {
  const totalWords = writingSaved.reduce(
    (total, entry) => total + countWritingWords(entry.content),
    0
  );

  document.getElementById("writing-words").textContent = totalWords;
  document.getElementById("writing-entries").textContent =
    writingSaved.length;
}

function updateWritingCounter() {
  document.getElementById("writing-word-count").textContent =
    countWritingWords(writingEditor.value);
}

writingTopic.addEventListener("change", () => {
  document.getElementById("writing-prompt").textContent =
    writingTopic.value || "Write freely about anything you like. ♡";
});

writingEditor.addEventListener("input", updateWritingCounter);

document.getElementById("writing-clear").addEventListener("click", () => {
  writingEditor.value = "";
  updateWritingCounter();
  document.getElementById("writing-feedback").textContent =
    "Your writing space is clear ♡";
});

function renderWritingSaved() {
  const container = document.getElementById("writing-saved-list");
  container.innerHTML = "";

  if (writingSaved.length === 0) {
    container.textContent = "Your saved texts will appear here. ♡";
    return;
  }

  writingSaved.forEach((entry, index) => {
    const card = document.createElement("article");
    card.className = "writing-saved-card";

    const title = document.createElement("h3");
    title.textContent = entry.topic;

    const content = document.createElement("p");
    content.textContent = entry.content;

    const date = document.createElement("small");
    date.textContent = entry.date;

    const deleteButton = document.createElement("button");
    deleteButton.className = "secondary-button";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", () => {
      writingSaved.splice(index, 1);

      storeSet(
        "fluentEraWritingSaved",
        JSON.stringify(writingSaved)
      );

      renderWritingSaved();
      updateWritingStats();
    });

    card.append(title, content, date, deleteButton);
    container.appendChild(card);
  });
}

document.getElementById("writing-save").addEventListener("click", () => {
  const content = writingEditor.value.trim();

  if (!content) {
    document.getElementById("writing-feedback").textContent =
      "Write something before saving your text ♡";
    return;
  }

  const entry = {
    topic: writingTopic.options[writingTopic.selectedIndex].text,
    content: content,
    date: new Date().toLocaleDateString("en-GB")
  };

  writingSaved.unshift(entry);

  storeSet(
    "fluentEraWritingSaved",
    JSON.stringify(writingSaved)
  );

  writingEditor.value = "";
  updateWritingCounter();
  renderWritingSaved();
  updateWritingStats();

  document.getElementById("writing-feedback").textContent =
    "Your writing has been saved successfully! 🎀";
});

renderWritingSaved();
updateWritingStats();
updateWritingCounter();
/* ===== FLUENT ERA - PRONUNCIATION LAB ===== */

const pronunciationWords = [
  {
    word: "Beautiful",
    phonetic: "/ˈbjuːtɪfəl/",
    meaning: "Having beauty; pleasing to the senses.",
    category: "DAILY LIFE"
  },
  {
    word: "Thoughtful",
    phonetic: "/ˈθɔːtfəl/",
    meaning: "Showing care and consideration for others.",
    category: "PERSONALITY"
  },
  {
    word: "Confident",
    phonetic: "/ˈkɒnfɪdənt/",
    meaning: "Feeling sure about yourself and your abilities.",
    category: "PERSONALITY"
  },
  {
    word: "Environment",
    phonetic: "/ɪnˈvaɪrənmənt/",
    meaning: "The natural world around us.",
    category: "UNIVERSITY"
  },
  {
    word: "Comfortable",
    phonetic: "/ˈkʌmftəbəl/",
    meaning: "Feeling relaxed and at ease.",
    category: "DAILY LIFE"
  },
  {
    word: "Opportunity",
    phonetic: "/ˌɒpəˈtjuːnəti/",
    meaning: "A chance to do something.",
    category: "UNIVERSITY"
  },
  {
    word: "Grateful",
    phonetic: "/ˈɡreɪtfəl/",
    meaning: "Feeling thankful for something.",
    category: "EMOTIONS"
  },
  {
    word: "Achievement",
    phonetic: "/əˈtʃiːvmənt/",
    meaning: "Something successfully completed.",
    category: "UNIVERSITY"
  }
];

let pronunciationPracticed = storeJSON("fluentEraPronunciationPracticed", []);

let pronunciationCorrect = storeNumber("fluentEraPronunciationCorrect", 0);
let pronunciationAttempts = storeNumber("fluentEraPronunciationAttempts", 0);
let pronunciationRecognition = null;
let currentPronunciationIndex = 0;
let pronunciationAnswered = false;

const pronunciationContainer =
  document.getElementById("pronunciation-word-list");

function updatePronunciationStats() {
  document.getElementById("pronunciation-total").textContent =
    pronunciationWords.length;

  document.getElementById("pronunciation-practiced").textContent =
    pronunciationPracticed.length;

  const percentage = pronunciationAttempts === 0
    ? 0
    : Math.round(
        pronunciationCorrect / pronunciationAttempts * 100
      );

  document.getElementById("pronunciation-score").textContent =
    percentage + "%";
}

function speakPronunciation(word) {
  if (!("speechSynthesis" in window)) {
    document.getElementById("pronunciation-feedback").textContent =
      "Audio is not supported by this browser.";
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(word);
  speech.lang = "en-US";
  speech.rate = 0.82;

  window.speechSynthesis.speak(speech);
}

function showPronunciationWord(index) {
  currentPronunciationIndex = index;

  const item = pronunciationWords[index];

  document.getElementById("pronunciation-word").textContent =
    item.word;

  document.getElementById("pronunciation-phonetic").textContent =
    item.phonetic;

  document.getElementById("pronunciation-meaning").textContent =
    item.meaning;

  document.getElementById("pronunciation-feedback").textContent = "";
}

function renderPronunciationWords() {
  pronunciationContainer.innerHTML = "";

  pronunciationWords.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "grammar-lesson-card";

    const category = document.createElement("span");
    category.className = "lesson-tag";
    category.textContent = item.category;

    const title = document.createElement("h3");
    title.textContent = item.word;

    const phonetic = document.createElement("p");
    phonetic.textContent = item.phonetic;

    const button = document.createElement("button");
    button.className = "secondary-button";
    button.textContent = "Listen 🔊";

    button.addEventListener("click", () => {
      showPronunciationWord(index);
      speakPronunciation(item.word);
    });

    card.append(category, title, phonetic, button);
    pronunciationContainer.appendChild(card);
  });
}

document.getElementById("pronunciation-listen").addEventListener(
  "click",
  () => {
    const item = pronunciationWords[currentPronunciationIndex];

    speakPronunciation(item.word);

    document.getElementById("pronunciation-feedback").textContent =
      "Listen carefully to the word ♡";
  }
);

document.getElementById("pronunciation-practice").addEventListener(
  "click",
  () => {
    const item = pronunciationWords[currentPronunciationIndex];

    const feedback =
      document.getElementById("pronunciation-feedback");

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      feedback.textContent =
        "Voice recognition is not available in this browser. Listen and repeat aloud instead ♡";
      return;
    }

    if (pronunciationRecognition) return; // already listening

    stopAllSpeech();

    const recognition = new SpeechRecognition();
    pronunciationRecognition = recognition;
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;

    feedback.textContent = "Listening... Speak now! 🎙️";

    recognition.onresult = event => {
      const clean = text => text.toLowerCase().trim().replace(/[.,!?]/g, "");
      const heard = Array.from(event.results[0]).map(alt => clean(alt.transcript));
      const expected = item.word.toLowerCase();

      if (heard.includes(expected)) {
        feedback.textContent =
          "Great job! You pronounced the word correctly 🎀";

        if (!pronunciationPracticed.includes(item.word)) {
          pronunciationPracticed.push(item.word);

          storeSet(
            "fluentEraPronunciationPracticed",
            JSON.stringify(pronunciationPracticed)
          );

          updatePronunciationStats();
        }
      } else {
        feedback.textContent =
          'I heard "' + heard[0] +
          '". Try listening again and repeating "' +
          item.word + '".';
      }
    };

    recognition.onerror = event => {
      const reason = event && event.error;
      if (reason === "not-allowed" || reason === "service-not-allowed") {
        feedback.textContent =
          "Microphone access is blocked. Please allow the microphone in your browser settings ♡";
      } else if (reason === "no-speech") {
        feedback.textContent = "I didn't hear anything. Please try again ♡";
      } else {
        feedback.textContent =
          "I couldn't hear you clearly. Please try again ♡";
      }
    };

    recognition.onend = () => {
      pronunciationRecognition = null;
    };

    try {
      recognition.start();
    } catch (error) {
      pronunciationRecognition = null;
      feedback.textContent = "I couldn't start the microphone. Please try again ♡";
    }
  }
);

pageLeaveHooks.push(() => {
  if (pronunciationRecognition) {
    try { pronunciationRecognition.abort(); } catch (error) { /* ignore */ }
    pronunciationRecognition = null;
  }
});

const pronunciationQuestions = [
  {
    question: "Which word means feeling sure about yourself?",
    options: ["Confident", "Grateful", "Comfortable"],
    answer: "Confident"
  },
  {
    question: "Which word means thankful?",
    options: ["Beautiful", "Grateful", "Thoughtful"],
    answer: "Grateful"
  },
  {
    question: "Which word describes the natural world around us?",
    options: ["Achievement", "Opportunity", "Environment"],
    answer: "Environment"
  },
  {
    question: "Which word means a chance to do something?",
    options: ["Opportunity", "Comfortable", "Beautiful"],
    answer: "Opportunity"
  }
];

let currentPronunciationQuestion = 0;

function showPronunciationQuestion() {
  pronunciationAnswered = false;

  const question =
    pronunciationQuestions[currentPronunciationQuestion];

  document.getElementById("pronunciation-question").textContent =
    question.question;

  document.getElementById("pronunciation-quiz-feedback").textContent =
    "";

  const container =
    document.getElementById("pronunciation-options");

  container.innerHTML = "";

  question.options.forEach(option => {
    const button = document.createElement("button");
    button.className = "quiz-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      if (pronunciationAnswered) return;

      pronunciationAnswered = true;
      pronunciationAttempts++;

      const feedback =
        document.getElementById("pronunciation-quiz-feedback");

      if (option === question.answer) {
        pronunciationCorrect++;
        feedback.textContent = "Correct answer! Well done 🎀";
      } else {
        feedback.textContent =
          "Not quite! The correct answer is " +
          question.answer + ".";
      }

      storeSet("fluentEraPronunciationCorrect", String(pronunciationCorrect));
      storeSet("fluentEraPronunciationAttempts", String(pronunciationAttempts));
      updatePronunciationStats();
    });

    container.appendChild(button);
  });
}

document.getElementById("pronunciation-next").addEventListener(
  "click",
  () => {
    currentPronunciationQuestion =
      (currentPronunciationQuestion + 1) %
      pronunciationQuestions.length;

    showPronunciationQuestion();
  }
);

document.getElementById("pronunciation-word").textContent =
  pronunciationWords[0].word;

showPronunciationWord(0);
renderPronunciationWords();
updatePronunciationStats();
showPronunciationQuestion();
/* ===== FLUENT ERA - SPEAKING ROOM ===== */

const speakingTopics = {
  daily: {
    tip: "Try to use the present simple tense.",
    questions: [
      "Can you describe your typical day?",
      "What time do you usually wake up, and what do you do first?",
      "What is your favourite part of the day, and why?"
    ]
  },
  university: {
    tip: "Use words like lecture, assignment and classmates.",
    questions: [
      "What are you studying, and why did you choose it?",
      "Can you describe a typical day at university?",
      "What is the hardest part of your studies right now?"
    ]
  },
  dreams: {
    tip: "Try phrases like \"I would like to...\" or \"I hope to...\".",
    questions: [
      "What is your biggest dream for the future?",
      "Where do you see yourself in five years?",
      "What would you like to achieve this year?"
    ]
  },
  travel: {
    tip: "Use the past simple to talk about a trip you took.",
    questions: [
      "Can you describe a trip that you remember well?",
      "Which country would you love to visit, and why?",
      "Do you prefer the beach, the mountains or the city?"
    ]
  },
  personality: {
    tip: "Use adjectives such as thoughtful, confident or curious.",
    questions: [
      "How would your friends describe you?",
      "What are your strengths, and what would you like to improve?",
      "What makes you feel confident?"
    ]
  },
  environment: {
    tip: "Try using \"should\" to give your opinion.",
    questions: [
      "Why is it important to protect nature?",
      "What can people do every day to help the environment?",
      "Do you spend enough time outdoors?"
    ]
  }
};

const SPEAKING_PLACEHOLDER = "Your spoken words will appear here...";

let speakingSessions = storeNumber("fluentEraSpeakingSessions", 0);
let speakingWords = storeNumber("fluentEraSpeakingWords", 0);
let speakingTopicsExplored = storeJSON("fluentEraSpeakingTopics", []);
let speakingQuestionIndex = 0;
let speakingRecognition = null;

const speakingTopicSelect = document.getElementById("speaking-topic");
const speakingTranscript = document.getElementById("speaking-transcript");
const speakingStatus = document.getElementById("speaking-status");
const speakingFeedback = document.getElementById("speaking-feedback");
const speakingStartButton = document.getElementById("speaking-start");
const speakingStopButton = document.getElementById("speaking-stop");

function updateSpeakingStats() {
  document.getElementById("speaking-sessions").textContent = speakingSessions;
  document.getElementById("speaking-words").textContent = speakingWords;
  document.getElementById("speaking-topics").textContent = speakingTopicsExplored.length;
}

function showSpeakingQuestion() {
  const topic = speakingTopics[speakingTopicSelect.value];
  if (!topic) return;

  const total = topic.questions.length;
  speakingQuestionIndex = ((speakingQuestionIndex % total) + total) % total;

  document.getElementById("speaking-question").textContent = topic.questions[speakingQuestionIndex];
  document.getElementById("speaking-tip").textContent = topic.tip;
  speakingTranscript.textContent = SPEAKING_PLACEHOLDER;
  speakingFeedback.textContent = "";
}

function setSpeakingRecording(isRecording) {
  speakingStartButton.disabled = isRecording;
  speakingStopButton.disabled = !isRecording;
  const circle = document.querySelector(".speaking-mic-circle");
  if (circle) circle.classList.toggle("recording", isRecording);
}

function finishSpeakingSession(text) {
  const wordCount = countSpokenWords(text);

  if (wordCount === 0) {
    speakingFeedback.textContent = "I didn't catch anything. Check your microphone and try again ♡";
    return;
  }

  speakingSessions += 1;
  speakingWords += wordCount;

  if (!speakingTopicsExplored.includes(speakingTopicSelect.value)) {
    speakingTopicsExplored.push(speakingTopicSelect.value);
  }

  storeSet("fluentEraSpeakingSessions", String(speakingSessions));
  storeSet("fluentEraSpeakingWords", String(speakingWords));
  storeSet("fluentEraSpeakingTopics", JSON.stringify(speakingTopicsExplored));
  updateSpeakingStats();

  speakingFeedback.textContent = wordCount < 15
    ? "Nice start! You said " + wordCount + " words. Try to add a little more detail next time ♡"
    : "Well done! You said " + wordCount + " words 🎀";
}

function countSpokenWords(text) {
  const trimmed = (text || "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

speakingTopicSelect.addEventListener("change", () => {
  speakingQuestionIndex = 0;
  showSpeakingQuestion();
});

document.getElementById("speaking-next").addEventListener("click", () => {
  if (speakingRecognition) speakingRecognition.stop();
  speakingQuestionIndex += 1;
  showSpeakingQuestion();
});

document.getElementById("speaking-listen").addEventListener("click", () => {
  const question = document.getElementById("speaking-question").textContent.trim();

  if (!("speechSynthesis" in window)) {
    speakingStatus.textContent = "Audio is not supported by this browser.";
    return;
  }

  window.speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(question);
  speech.lang = "en-US";
  speech.rate = 0.9;
  window.speechSynthesis.speak(speech);
});

speakingStartButton.addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    speakingStatus.textContent =
      "Voice recognition is not available in this browser. Listen to the question and answer out loud ♡";
    return;
  }

  if (speakingRecognition) return;

  stopAllSpeech();

  const recognition = new SpeechRecognition();
  speakingRecognition = recognition;
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  let finalText = "";
  let fatalError = false;

  speakingTranscript.textContent = "";
  speakingFeedback.textContent = "";
  speakingStatus.textContent = "Listening... Speak now! 🎙️";
  setSpeakingRecording(true);

  recognition.onresult = event => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const piece = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += piece + " ";
      else interim += piece;
    }
    speakingTranscript.textContent = (finalText + interim).trim() || SPEAKING_PLACEHOLDER;
  };

  recognition.onerror = event => {
    const reason = event && event.error;
    if (reason === "not-allowed" || reason === "service-not-allowed") {
      fatalError = true;
      speakingStatus.textContent =
        "Microphone access is blocked. Please allow the microphone in your browser settings ♡";
    } else if (reason === "no-speech") {
      speakingStatus.textContent = "I didn't hear anything. Please try again ♡";
    } else if (reason !== "aborted") {
      speakingStatus.textContent = "Something went wrong with the microphone. Please try again ♡";
    }
  };

  recognition.onend = () => {
    speakingRecognition = null;
    setSpeakingRecording(false);
    if (!speakingTranscript.textContent.trim() || speakingTranscript.textContent === SPEAKING_PLACEHOLDER) {
      speakingTranscript.textContent = SPEAKING_PLACEHOLDER;
    }
    if (!fatalError) {
      if (speakingStatus.textContent.startsWith("Listening")) {
        speakingStatus.textContent = "Recording finished. Press the microphone when you're ready.";
      }
      finishSpeakingSession(finalText || (speakingTranscript.textContent === SPEAKING_PLACEHOLDER ? "" : speakingTranscript.textContent));
    }
  };

  try {
    recognition.start();
  } catch (error) {
    speakingRecognition = null;
    setSpeakingRecording(false);
    speakingStatus.textContent = "I couldn't start the microphone. Please try again ♡";
  }
});

speakingStopButton.addEventListener("click", () => {
  if (speakingRecognition) speakingRecognition.stop();
});

pageLeaveHooks.push(() => {
  if (speakingRecognition) {
    try { speakingRecognition.stop(); } catch (error) { /* ignore */ }
  }
});

/* AI conversation: no AI service is connected yet, so nothing is sent and nothing is faked.
   IMPORTANT: when you connect a real service, never put an API key in this file.
   Call your own secure endpoint (proxy / serverless function) instead. */
document.getElementById("ai-chat-send").addEventListener("click", () => {
  const input = document.getElementById("ai-chat-input");
  const status = document.getElementById("ai-chat-status");

  if (!input.value.trim()) {
    status.textContent = "Write a message first ♡";
    return;
  }

  status.textContent =
    "The AI conversation isn't active yet, so your message has not been sent. It will work once the secure AI service is connected ♡";
});

updateSpeakingStats();

/* ===== FLUENT ERA - MY PROGRESS ===== */

// Read saved data safely
function getProgressData(key, fallback) {
  try {
    const saved = storeGet(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

// Weekly activity storage
let weeklyActivity = getProgressData(
  "fluentEraWeeklyActivity",
  {}
);

// Track daily minutes added from the homepage
let progressLastMinutes = storeNumber("fluentEraProgressLastMinutes", 0);

if (!storeGet("fluentEraProgressLastMinutes")) {
  progressLastMinutes = storeNumber("fluentEraMinutes", 0);

  storeSet(
    "fluentEraProgressLastMinutes",
    String(progressLastMinutes)
  );
}

function getProgressDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function updateWeeklyActivity() {
  const currentMinutes = storeNumber("fluentEraMinutes", 0);

  const addedMinutes = Math.max(
    0,
    currentMinutes - progressLastMinutes
  );

  if (addedMinutes > 0) {
    const todayKey = getProgressDateKey(new Date());

    weeklyActivity[todayKey] =
      Number(weeklyActivity[todayKey] || 0) + addedMinutes;

    storeSet(
      "fluentEraWeeklyActivity",
      JSON.stringify(weeklyActivity)
    );
  }

  progressLastMinutes = currentMinutes;

  storeSet(
    "fluentEraProgressLastMinutes",
    String(progressLastMinutes)
  );
}

function renderWeeklyProgress() {
  const container = document.getElementById("progress-week");

  if (!container) return;

  container.innerHTML = "";

  const today = new Date();
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Display the current week, starting on Monday
  const monday = new Date(today);
  const dayOffset = (today.getDay() + 6) % 7;

  monday.setDate(today.getDate() - dayOffset);

  const weekData = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);

    const key = getProgressDateKey(date);

    weekData.push({
      day: dayNames[date.getDay()],
      minutes: Number(weeklyActivity[key] || 0),
      isToday: key === getProgressDateKey(today)
    });
  }

  const maxMinutes = Math.max(
    20,
    ...weekData.map(day => day.minutes)
  );

  weekData.forEach(day => {
    const item = document.createElement("div");
    item.className = "progress-day";

    const label = document.createElement("span");
    label.textContent = day.day;

    const bar = document.createElement("div");
    bar.className = "progress-day-bar";

    const fill = document.createElement("div");
    fill.className = "progress-day-fill";

    fill.style.height =
      Math.max(4, (day.minutes / maxMinutes) * 100) + "%";

    if (day.isToday) {
      label.style.color = "var(--pink-dark)";
      label.style.fontWeight = "700";
    }

    const minutes = document.createElement("small");
    minutes.textContent = day.minutes + " min";

    bar.appendChild(fill);
    item.append(label, bar, minutes);
    container.appendChild(item);
  });
}

function refreshMyProgressDashboard() {
  updateWeeklyActivity();

  const streak = storeNumber("fluentEraStreak", 0);

  // Total study time = every minute ever logged per day (today's counter alone resets daily).
  const studyMinutes = Object.values(weeklyActivity || {}).reduce(
    (total, value) => total + (Number(value) || 0),
    0
  );

  const learnedWords = getProgressData(
    "fluentEraLearned",
    []
  );

  const pronunciationWords = getProgressData(
    "fluentEraPronunciationPracticed",
    []
  );

  const grammarLessons = getProgressData(
    "fluentEraGrammarCompleted",
    []
  );

  const listeningLessons = getProgressData(
    "fluentEraListeningCompleted",
    []
  );

  const writingEntries = getProgressData(
    "fluentEraWritingSaved",
    []
  );

  const totalWords =
    learnedWords.length + pronunciationWords.length;

  const totalLessons =
    grammarLessons.length + listeningLessons.length;

  document.getElementById("progress-streak").textContent =
    streak;

  document.getElementById("progress-minutes").textContent =
    studyMinutes;

  document.getElementById("progress-words").textContent =
    totalWords;

  document.getElementById("progress-lessons").textContent =
    totalLessons;

  document.getElementById("progress-vocabulary").textContent =
    learnedWords.length + " words";

  document.getElementById("progress-grammar").textContent =
    grammarLessons.length + " lessons";

  document.getElementById("progress-listening").textContent =
    listeningLessons.length + " lessons";

  document.getElementById("progress-writing").textContent =
    writingEntries.length + " texts";

  document.getElementById("progress-pronunciation").textContent =
    pronunciationWords.length + " words";

  renderWeeklyProgress();
}

// Refresh whenever the user opens My Progress
document.querySelectorAll('[data-page="progress"]').forEach(button => {
  button.addEventListener("click", refreshMyProgressDashboard);
});

// Track minutes added from the homepage
document.getElementById("add-minute").addEventListener("click", () => {
  updateWeeklyActivity();
  renderWeeklyProgress();
});

// Initial display
refreshMyProgressDashboard();
/* ===== FLUENT ERA - SETTINGS ===== */

// Theme preferences
const lightThemeButton =
  document.getElementById("light-theme-button");

const darkThemeButton =
  document.getElementById("dark-theme-button");

function applyFluentEraTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";

  storeSet("fluentEraTheme", isDark ? "dark" : "light");

  const toggle = document.getElementById("theme-toggle");

  if (toggle) {
    toggle.textContent = isDark ? "☀" : "☾";
  }

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.setAttribute("content", isDark ? "#211a22" : "#fff7fa");

  lightThemeButton.setAttribute("aria-pressed", String(!isDark));
  darkThemeButton.setAttribute("aria-pressed", String(isDark));
}

lightThemeButton.addEventListener("click", () => {
  applyFluentEraTheme("light");
});

darkThemeButton.addEventListener("click", () => {
  applyFluentEraTheme("dark");
});


// Daily study goal
const dailyGoalSelect =
  document.getElementById("settings-daily-goal");

const goalFeedback =
  document.getElementById("settings-goal-feedback");

dailyGoalSelect.value = String(goal);

dailyGoalSelect.addEventListener("change", () => {
  goal = Number(dailyGoalSelect.value);

  storeSet(
    "fluentEraDailyGoal",
    String(goal)
  );

  updateProgress();

  goalFeedback.textContent =
    "Your daily goal has been updated! ♡";

  refreshMyProgressDashboard();
});


// English level
const levelSelect =
  document.getElementById("settings-level");

// Show the chosen level everywhere it appears.
// The home page keeps its original texts until the learner actually picks a level.
function applyLevel(level, explicit) {
  const name = levelNames[level];
  if (!name) return;

  const progressLevel = document.querySelector("#page-progress .progress-level strong");
  if (progressLevel) progressLevel.textContent = level + " — " + name;

  const writingLevel = document.getElementById("writing-level");
  if (writingLevel) writingLevel.textContent = level;

  const aiTag = document.querySelector(".ai-teacher-card .lesson-tag");
  if (aiTag) aiTag.textContent = level + " — " + name.toUpperCase();

  if (!explicit) return;

  const levelCard = document.querySelector(".stats-grid .stat-card:nth-child(3)");
  if (levelCard) {
    const number = levelCard.querySelector(".stat-number");
    const small = levelCard.querySelector("small");
    if (number) number.textContent = level;
    if (small) small.textContent = name + " learner";
  }

  const profileLevel = document.querySelector(".profile small");
  if (profileLevel) profileLevel.textContent = name + " · " + level;
}

const savedLevel = storeGet("fluentEraLevel");
const hasSavedLevel = Boolean(levelNames[savedLevel]);

levelSelect.value = hasSavedLevel ? savedLevel : "B1";
applyLevel(levelSelect.value, hasSavedLevel);

levelSelect.addEventListener("change", () => {
  storeSet(
    "fluentEraLevel",
    levelSelect.value
  );

  document.getElementById("settings-level-feedback").textContent =
    "Your English level has been saved! 🎀";

  applyLevel(levelSelect.value, true);
});


// Reset learning progress
document.getElementById("settings-reset-progress")
  .addEventListener("click", () => {

    const confirmed = window.confirm(
      "Are you sure you want to reset your learning progress? This action cannot be undone."
    );

    if (!confirmed) return;

    const keysToPreserve = [
      "fluentEraTheme",
      "fluentEraDailyGoal",
      "fluentEraLevel"
    ];

    const keysToDelete = [];

    let storageLength = 0;
    try { storageLength = window.localStorage.length; } catch (error) { /* ignore */ }

    for (let i = 0; i < storageLength; i++) {
      let key = null;
      try { key = window.localStorage.key(i); } catch (error) { /* ignore */ }

      if (
        key &&
        key.startsWith("fluentEra") &&
        !keysToPreserve.includes(key)
      ) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => {
      storeRemove(key);
    });

    window.location.reload();
  });


// Initialise saved preferences
applyFluentEraTheme(
  storeGet("fluentEraTheme") || "light"
);













