// The welcome message at the top

// One of these is picked each time you come back. Add your own!
const welcomeMessages = [
  "Great to see you again!",
  "Welcome back! Ready to study?",
  "Good to have you back. What's first today?",
  "You came back, and that's the hardest part.",
  "One small task is enough to get started.",
];

const nameForm = document.getElementById("name-form");
const nameInput = document.getElementById("name-input");
const changeNameButton = document.getElementById("change-name");

// The name is saved in the browser, like everything else
let userName = localStorage.getItem("name") || "";

function greet(message) {
  document.getElementById("hello").textContent = userName ? "Hi " + userName + "!" : "Welcome!";
  document.getElementById("welcome").textContent = message;
  nameForm.hidden = userName !== "";
  changeNameButton.hidden = userName === "";
}

function pickMessage() {
  if (!userName) {
    return "What should I call you?";
  }

  // On a good streak? Celebrate it (countStreak is in focus.js)
  const streak = countStreak();
  if (streak >= 3) {
    return streak + " days in a row. Keep it going!";
  }

  // Otherwise pick a random message from the list
  const number = Math.floor(Math.random() * welcomeMessages.length);
  return welcomeMessages[number];
}

nameForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (name !== "") {
    userName = name;
    localStorage.setItem("name", userName);
    greet("Nice to meet you. Let's get studying!");
  }
});

changeNameButton.addEventListener("click", function () {
  nameInput.value = userName;
  nameForm.hidden = false;
  nameInput.focus();
});

greet(pickMessage());
