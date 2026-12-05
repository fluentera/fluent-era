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
