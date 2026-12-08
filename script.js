"use strict";

// =====================
// Renderowanie i motywy
// =====================
document.addEventListener("DOMContentLoaded", () => {
  renderKaTeX();
  initializeTheme();
  initializeCipher();
  initializeExample();
  initializeExercises();
  initializeNavigation();
  initializeAnimations();
  createCipherRain();
  document.getElementById("footerYear").textContent = new Date().getFullYear();
});

function renderKaTeX() {
  if (typeof katex === "undefined") return;
  katex.render("C_i = (P_i + K_i) \\bmod 26", document.getElementById("encryptFormula"), { throwOnError: false, displayMode: true });
  katex.render("P_i = (C_i - K_i + 26) \\bmod 26", document.getElementById("decryptFormula"), { throwOnError: false, displayMode: true });
}

function initializeTheme() {
  const root = document.documentElement;
  const savedMode = localStorage.getItem("vigenere-mode");
  const savedColor = localStorage.getItem("vigenere-color");
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const mode = savedMode || (systemDark ? "dark" : "light");
  root.setAttribute("data-mode", mode);
  document.body.dataset.color = savedColor || "cyber";

  const themeToggle = document.getElementById("themeToggle");
  const palettePanel = document.getElementById("palettePanel");

  themeToggle.setAttribute("aria-label", mode === "dark" ? "Przełącz tryb jasny" : "Przełącz tryb ciemny");
  themeToggle.addEventListener("click", handleThemeSwitch);

  document.getElementById("paletteToggle").addEventListener("click", () => palettePanel.classList.toggle("open"));
  document.getElementById("paletteClose").addEventListener("click", () => palettePanel.classList.remove("open"));
  document.querySelectorAll(".palette-option").forEach(option => {
    option.addEventListener("click", () => handleColorScheme(option.dataset.theme));
  });
  document.addEventListener("click", event => {
    if (!palettePanel.contains(event.target) && !document.getElementById("paletteToggle").contains(event.target)) {
      palettePanel.classList.remove("open");
    }
  });
}

function handleThemeSwitch() {
  const root = document.documentElement;
  const nextMode = root.getAttribute("data-mode") === "dark" ? "light" : "dark";
  root.setAttribute("data-mode", nextMode);
  localStorage.setItem("vigenere-mode", nextMode);
  document.getElementById("themeToggle").setAttribute("aria-label", nextMode === "dark" ? "Przełącz tryb jasny" : "Przełącz tryb ciemny");
}

function handleColorScheme(themeName) {
  document.body.dataset.color = themeName;
  localStorage.setItem("vigenere-color", themeName);
  document.getElementById("palettePanel").classList.remove("open");
  document.querySelectorAll(".palette-option").forEach(option => {
    option.setAttribute("aria-pressed", String(option.dataset.theme === themeName));
  });
}

// =====================
// Algorytm Vigenère'a
// =====================
function normalizeText(text) {
  const polishMap = {
    "Ą": "A", "Ć": "C", "Ę": "E", "Ł": "L", "Ń": "N", "Ó": "O", "Ś": "S", "Ź": "Z", "Ż": "Z"
  };
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[ĄĆĘŁŃÓŚŹŻąćęłńóśźż]/g, char => polishMap[char.toUpperCase()] || char)
    .replace(/[^A-Z]/gi, char => char);
}

function encryptVigenere(text, key) {
  const normalizedKey = normalizeText(key).replace(/[^A-Z]/g, "");
  if (!normalizedKey) throw new Error("Klucz musi zawierać co najmniej jedną literę A–Z.");

  let keyIndex = 0;
  let changedCount = 0;
  let result = "";
  for (const char of text) {
    if (/[A-Za-z]/.test(char)) {
      const isUpper = char === char.toUpperCase();
      const base = isUpper ? 65 : 97;
      const value = char.toUpperCodePoint ? char.toUpperCodePoint() : char.toUpperCase().charCodeAt(0);
      const plain = char.toUpperCase().charCodeAt(0) - 65;
      const shift = normalizedKey.charCodeAt(keyIndex % normalizedKey.length) - 65;
      result += String.fromCharCode(base + ((plain + shift) % 26));
      keyIndex++;
      changedCount++;
    } else {
      result += char;
    }
  }
  return { result, changedCount, normalizedKey };
}

function decryptVigenere(text, key) {
  const normalizedKey = normalizeText(key).replace(/[^A-Z]/g, "");
  if (!normalizedKey) throw new Error("Klucz musi zawierać co najmniej jedną literę A–Z.");

  let keyIndex = 0;
  let changedCount = 0;
  let result = "";
  for (const char of text) {
    if (/[A-Za-z]/.test(char)) {
      const isUpper = char === char.toUpperCase();
      const base = isUpper ? 65 : 97;
      const cipher = char.toUpperCase().charCodeAt(0) - 65;
      const shift = normalizedKey.charCodeAt(keyIndex % normalizedKey.length) - 65;
      result += String.fromCharCode(base + ((cipher - shift + 26) % 26));
      keyIndex++;
      changedCount++;
    } else {
      result += char;
    }
  }
  return { result, changedCount, normalizedKey };
}

function initializeCipher() {
  const messageInput = document.getElementById("messageInput");
  const keyInput = document.getElementById("keyInput");
  const validation = document.getElementById("cipherValidation");
  const result = document.getElementById("cipherResult");

  document.getElementById("encryptButton").addEventListener("click", () => processCipher("encrypt"));
  document.getElementById("decryptButton").addEventListener("click", () => processCipher("decrypt"));
  document.getElementById("clearCipher").addEventListener("click", () => {
    messageInput.value = "";
    keyInput.value = "";
    result.textContent = "Oczekiwanie na dane...";
    validation.textContent = "";
    validation.className = "validation";
    document.getElementById("normalizedInfo").textContent = "Znaki oczyszczone: —";
    document.getElementById("keyInfo").textContent = "Klucz: —";
  });
  document.getElementById("copyResult").addEventListener("click", () => copyResult(result.textContent));

  function processCipher(mode) {
    const text = messageInput.value;
    const key = keyInput.value.trim();
    validation.className = "validation";

    if (!text.trim()) {
      validation.textContent = "Wpisz tekst do szyfrowania lub odszyfrowania.";
      result.textContent = "Brak danych wejściowych";
      return;
    }
    if (!key) {
      validation.textContent = "Podaj niepusty klucz szyfrujący.";
      result.textContent = "Brak klucza";
      return;
    }
    const normalizedKey = normalizeText(key).replace(/[^A-Z]/g, "");
    if (!normalizedKey) {
      validation.textContent = "Klucz musi zawierać co najmniej jedną literę alfabetu A–Z.";
      result.textContent = "Nieprawidłowy klucz";
      return;
    }

    let processing;
    try {
      processing = mode === "encrypt" ? encryptVigenere(text, key) : decryptVigenere(text, key);
    } catch (error) {
      validation.textContent = error.message;
      return;
    }

    result.textContent = processing.result;
    validation.textContent = mode === "encrypt" ? "Tekst został zaszyfrowany." : "Tekst został odszyfrowany.";
    validation.classList.add("success");
    document.getElementById("normalizedInfo").textContent = `Znaki przetworzonych liter: ${processing.changedCount}`;
    document.getElementById("keyInfo").textContent = `Klucz: ${processing.normalizedKey}`;
  }
}

async function copyResult(value) {
  if (!value || value === "Oczekiwanie na dane..." || value === "Brak danych wejściowych" || value === "Brak klucza") return;
  try {
    await navigator.clipboard.writeText(value);
    const button = document.getElementById("copyResult");
    const oldText = button.textContent;
    button.textContent = "Skopiowano!";
    setTimeout(() => { button.textContent = oldText; }, 1600);
  } catch {
    document.getElementById("cipherValidation").textContent = "Nie udało się skopiować wyniku. Zaznacz go ręcznie.";
  }
}

// =====================
// Interaktywny przykład
// =====================
function initializeExample() {
  const plain = "TAJNAWIADOMOSC";
  const key = "KLUCZ";
  const body = document.getElementById("exampleBody");

  [...plain].forEach((letter, index) => {
    const keyLetter = key[index % key.length];
    const p = letter.charCodeAt(0) - 65;
    const k = keyLetter.charCodeAt(0) - 65;
    const cipher = String.fromCharCode(65 + ((p + k) % 26));
    const row = document.createElement("tr");
    row.innerHTML = `<td>${index + 1}</td><td>${letter}</td><td>${keyLetter}</td><td>${p}</td><td>${k}</td><td>${p} + ${k} mod 26</td><td><strong>${cipher}</strong></td>`;
    body.appendChild(row);
  });

  let timer = null;
  let active = -1;
  document.getElementById("playExample").addEventListener("click", () => {
    clearInterval(timer);
    active = -1;
    [...body.rows].forEach(row => row.className = "");
    timer = setInterval(() => {
      if (active >= 0) body.rows[active].className = "completed";
      active++;
      if (active < body.rows.length) {
        body.rows[active].className = "active";
        body.rows[active].scrollIntoView({ block: "nearest", behavior: "smooth" });
      } else {
        clearInterval(timer);
      }
    }, 550);
  });
  document.getElementById("resetExample").addEventListener("click", () => {
    clearInterval(timer);
    active = -1;
    [...body.rows].forEach(row => row.className = "");
  });
}

// =====================
// Zadania i punktacja
// =====================
const exercises = {
  1: { answer: "NCF", points: 1 },
  2: { answer: "ATTACKATDAWN", points: 2 },
  3: { answer: "UEICMXCIRRLTFB", points: 3 }
};
const solvedExercises = new Set();

function initializeExercises() {
  document.querySelectorAll(".check-answer").forEach(button => {
    button.addEventListener("click", () => checkExerciseAnswer(Number(button.dataset.exercise)));
  });
  document.querySelectorAll("[data-hint]").forEach(button => {
    button.addEventListener("click", () => {
      const hint = document.getElementById(button.dataset.hint);
      hint.classList.toggle("open");
      button.textContent = hint.classList.contains("open") ? "Ukryj podpowiedź" : "Pokaż podpowiedź";
    });
  });
  document.getElementById("resetQuiz").addEventListener("click", resetQuiz);
  renderExerciseTable();
  updateScore();
}

function checkExerciseAnswer(exerciseNumber) {
  const exercise = exercises[exerciseNumber];
  const input = document.getElementById(`answer${exerciseNumber}`);
  const normalizedAnswer = normalizeText(input.value).replace(/[^A-Z]/g, "");
  const feedback = document.getElementById(`feedback${exerciseNumber}`);
  const detail = document.getElementById(`detail${exerciseNumber}`);

  if (!normalizedAnswer) {
    feedback.textContent = "Wpisz odpowiedź przed sprawdzeniem.";
    feedback.className = "exercise-feedback error";
    return;
  }

  if (normalizedAnswer === exercise.answer) {
    feedback.textContent = "Poprawna odpowiedź!";
    feedback.className = "exercise-feedback success";
    detail.classList.add("open");
    if (!solvedExercises.has(exerciseNumber)) {
      solvedExercises.add(exerciseNumber);
      document.querySelector(`[data-exercise="${exerciseNumber}"]`).classList.add("solved");
      updateScore();
    }
  } else {
    feedback.textContent = "Niepoprawnie. Sprawdź obliczenia i spróbuj ponownie.";
    feedback.className = "exercise-feedback error";
  }
}

function updateScore() {
  const score = [...solvedExercises].reduce((sum, number) => sum + exercises[number].points, 0);
  const solvedCount = solvedExercises.size;
  const percent = Math.round((solvedCount / 3) * 100);
  document.getElementById("scoreValue").textContent = score;
  document.getElementById("percentValue").textContent = `${percent}%`;
  document.getElementById("scoreBar").style.width = `${(score / 6) * 100}%`;

  let summary;
  if (solvedCount === 3) summary = "Doskonale! Rozwiązałeś wszystkie zadania i zdobyłeś maksymalnie 6 punktów.";
  else if (solvedCount === 0) summary = "Rozwiąż zadania, aby poznać wynik.";
  else summary = `Rozwiązano ${solvedCount} z 3 zadań. Możesz zdobyć jeszcze ${6 - score} punktów.`;
  document.getElementById("summaryText").textContent = summary;
}

function resetQuiz() {
  solvedExercises.clear();
  for (let number = 1; number <= 3; number++) {
    document.getElementById(`answer${number}`).value = "";
    document.getElementById(`feedback${number}`).textContent = "";
    document.getElementById(`feedback${number}`).className = "exercise-feedback";
    document.getElementById(`detail${number}`).classList.remove("open");
    document.querySelector(`[data-exercise="${number}"]`).classList.remove("solved");
    const hint = document.getElementById(`hint${number}`);
    hint.classList.remove("open");
  }
  document.querySelectorAll("[data-hint]").forEach(button => { button.textContent = "Pokaż podpowiedź"; });
  updateScore();
}

function renderExerciseTable() {
  const plain = "BEZPIECZENSTWO";
  const key = "TAJNE";
  const table = document.getElementById("exerciseTable");
  const rows = [`<span>Tekst</span><span>Klucz</span><span>Szyfrogram</span>`];
  [...plain].forEach((letter, index) => {
    const keyLetter = key[index % key.length];
    const cipher = String.fromCharCode(65 + (((letter.charCodeAt(0) - 65) + (keyLetter.charCodeAt(0) - 65)) % 26));
    rows.push(`<span>${letter}</span><span>${keyLetter}</span><span>${cipher}</span>`);
  });
  table.innerHTML = rows.join("");
}

// =====================
// Nawigacja i animacje
// =====================
function initializeNavigation() {
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  navToggle.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });
  navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  const backToTop = document.getElementById("backToTop");
  const progress = document.getElementById("scrollProgress");
  window.addEventListener("scroll", () => {
    const scrollTop = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = `${maxScroll > 0 ? (scrollTop / maxScroll) * 100 : 0}%`;
    backToTop.classList.toggle("visible", scrollTop > 500);
  }, { passive: true });
  backToTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  const sections = [...document.querySelectorAll("main section[id]")];
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.querySelectorAll("a").forEach(link => {
          link.classList.toggle("active", link.getAttribute("href") === `#${entry.target.id}`);
        });
      }
    });
  }, { rootMargin: "-35% 0px -55% 0px" });
  sections.forEach(section => observer.observe(section));
}

function initializeAnimations() {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(element => observer.observe(element));
}

function createCipherRain() {
  const rain = document.getElementById("cipherRain");
  const symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let i = 0; i < 34; i++) {
    const item = document.createElement("span");
    item.textContent = symbols[(Math.random() * symbols.length) | 0];
    item.style.left = `${Math.random() * 100}%`;
    item.style.top = `${Math.random() * 100}%`;
    item.style.animationDuration = `${8 + Math.random() * 12}s`;
    item.style.animationDelay = `${-Math.random() * 12}s`;
    rain.appendChild(item);
  }
}
