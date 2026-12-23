// The focus timer, the points and the streak

// ---------- 1. THE RULES (change them if you like!) ----------
const pointsPerTask = 10;
const pointsPerMinute = 1;
const breakMinutes = 5;

// ---------- 2. THE SCORE ----------
// minutesByDay remembers each day you studied, for example:
// { "2026-12-23": 25, "2026-12-24": 50 }
// pointsByDay does the same for the points you earned that day
let score = JSON.parse(localStorage.getItem("score")) || { points: 0, minutesByDay: {} };
score.pointsByDay = score.pointsByDay || {};

// Turn a date into text like "2026-12-23"
function dayText(date) {
  return date.toLocaleDateString("en-CA");
}

function addToScore(points, minutes) {
  const today = dayText(new Date());
  score.points = score.points + points;
  score.minutesByDay[today] = (score.minutesByDay[today] || 0) + minutes;
  // Math.max stops the day from going below zero
  score.pointsByDay[today] = Math.max(0, (score.pointsByDay[today] || 0) + points);
  localStorage.setItem("score", JSON.stringify(score));
  drawScore();
}

// script.js runs this when you tick or untick a task
function taskChanged(done) {
  if (done) {
    addToScore(pointsPerTask, 0);
    showMessage("Task finished: +" + pointsPerTask + " points");
  } else {
    addToScore(-pointsPerTask, 0);
    showMessage("Task reopened: -" + pointsPerTask + " points");
  }
}

// A day counts for the streak only if you earned points that day
function studiedOn(day) {
  return score.pointsByDay[dayText(day)] > 0;
}

// Count how many days in a row you studied
function countStreak() {
  const day = new Date();

  // Not studied yet today? The streak is still alive, so start from yesterday
  if (!studiedOn(day)) {
    day.setDate(day.getDate() - 1);
  }

  let streak = 0;
  while (studiedOn(day)) {
    streak = streak + 1;
    day.setDate(day.getDate() - 1); // go back one day
  }
  return streak;
}

function drawScore() {
  const minutes = score.minutesByDay[dayText(new Date())] || 0;
  document.getElementById("points").textContent = score.points + " points";
  document.getElementById("streak").textContent = countStreak() + "-day streak";
  document.getElementById("minutes").textContent = minutes + " min focused today";
}

// ---------- 3. THE TIMER ----------
// state: "ready", "running" or "paused"
// kind:  "focus" or "break"
let timer = JSON.parse(localStorage.getItem("timer")) || {
  state: "ready",
  kind: "focus",
  focusMinutes: 25,
  secondsLeft: 25 * 60,
  endsAt: 0,
};

const startButton = document.getElementById("timer-start");
const stopButton = document.getElementById("timer-stop");
const lengthChoice = document.getElementById("timer-length");
let sound = null;

function saveTimer() {
  localStorage.setItem("timer", JSON.stringify(timer));
  drawTimer();
}

// We compare with the real clock, so the timer stays right
// even when you are in another tab
function getSecondsLeft() {
  if (timer.state === "running") {
    return Math.max(0, Math.ceil((timer.endsAt - Date.now()) / 1000));
  }
  return timer.secondsLeft;
}

// Get the timer ready for a new focus session or a break
function prepare(kind) {
  timer.kind = kind;
  timer.state = "ready";
  timer.secondsLeft = (kind === "focus" ? timer.focusMinutes : breakMinutes) * 60;
  saveTimer();
}

function finish() {
  playSound();
  if (timer.kind === "focus") {
    const points = timer.focusMinutes * pointsPerMinute;
    addToScore(points, timer.focusMinutes);
    prepare("break");
    showMessage("Well done! +" + points + " points. Time for a break.");
  } else {
    prepare("focus");
    showMessage("Break over. Ready for another one?");
  }
}

function showMessage(text) {
  document.getElementById("timer-message").textContent = text;
}

function drawTimer() {
  const total = getSecondsLeft();
  const minutes = String(Math.floor(total / 60)).padStart(2, "0");
  const seconds = String(total % 60).padStart(2, "0");
  const clock = minutes + ":" + seconds;
  document.getElementById("clock").textContent = clock;

  if (timer.state === "running") {
    startButton.textContent = "Pause";
  } else if (timer.state === "paused") {
    startButton.textContent = "Continue";
  } else {
    startButton.textContent = timer.kind === "focus" ? "Start focus" : "Start break";
  }

  stopButton.textContent = timer.kind === "focus" ? "Stop" : "Skip break";
  stopButton.hidden = timer.kind === "focus" && timer.state === "ready";
  lengthChoice.hidden = timer.kind === "break" || timer.state !== "ready";
  lengthChoice.value = timer.focusMinutes;

  // Show the time in the browser tab too
  document.title = timer.state === "running" ? clock + " · Study Planner" : "Study Planner";
}

// Two short notes when the time is up
function playSound() {
  if (!sound) {
    return;
  }
  [660, 880].forEach(function (pitch, number) {
    const note = sound.createOscillator();
    const volume = sound.createGain();
    const start = sound.currentTime + number * 0.25;
    note.frequency.value = pitch;
    volume.gain.setValueAtTime(0.2, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
    note.connect(volume).connect(sound.destination);
    note.start(start);
    note.stop(start + 0.5);
  });
}

// ---------- 4. THE BUTTONS ----------

startButton.addEventListener("click", function () {
  // Browsers only allow sound after you click something
  sound = sound || new AudioContext();

  if (timer.state === "running") {
    timer.secondsLeft = getSecondsLeft();
    timer.state = "paused";
    showMessage("Paused.");
  } else {
    timer.endsAt = Date.now() + timer.secondsLeft * 1000;
    timer.state = "running";
    showMessage(timer.kind === "focus" ? "Phone away. One task at a time." : "Stretch, drink some water.");
  }
  saveTimer();
});

stopButton.addEventListener("click", function () {
  showMessage(timer.kind === "focus" ? "Stopped. Finish a session to earn its points." : "Ready when you are.");
  prepare("focus");
  startButton.focus();
});

lengthChoice.addEventListener("change", function () {
  timer.focusMinutes = Number(lengthChoice.value);
  prepare("focus");
});

// ---------- 5. START ----------

// Check the timer twice a second
setInterval(function () {
  if (timer.state === "running") {
    if (getSecondsLeft() === 0) {
      finish();
    } else {
      drawTimer();
    }
  }
}, 500);

drawScore();
drawTimer();
