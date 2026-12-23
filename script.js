// JavaScript = what the page DOES (adding, ticking, counting)

// ---------- 1. THE DATA ----------
// Everything you type is kept in one list called "subjects".
// A subject has chapters, and a chapter has tasks:
//
// [
//   {
//     name: "Biology", open: true,
//     chapters: [
//       {
//         name: "Cells", open: true,
//         tasks: [ { text: "Read the chapter", done: true } ]
//       }
//     ]
//   }
// ]
let subjects = JSON.parse(localStorage.getItem("subjects")) || [];

// Ready-made tasks you can add with one click. Change them if you like!
const quickTasks = ["Read the chapter", "Make notes", "Do the exercises", "Revise"];

// Save the list in the browser, so it survives a refresh
function save() {
  localStorage.setItem("subjects", JSON.stringify(subjects));
}

// ---------- 2. THE PERCENTAGES ----------

// Chapter = finished tasks ÷ all tasks. Example: 3 of 4 done = 75%
function chapterPercent(chapter) {
  if (chapter.tasks.length === 0) {
    return 0;
  }
  const done = chapter.tasks.filter((task) => task.done).length;
  return (done / chapter.tasks.length) * 100;
}

// Subject = the average of its chapters. Example: 100% and 50% = 75%
function subjectPercent(subject) {
  return average(subject.chapters.map(chapterPercent));
}

// Total = the average of all subjects
function totalPercent() {
  return average(subjects.map(subjectPercent));
}

function average(numbers) {
  if (numbers.length === 0) {
    return 0;
  }
  let sum = 0;
  for (const number of numbers) {
    sum = sum + number;
  }
  return sum / numbers.length;
}

// Turn 66.666 into "66%". Rounding down means 100% is only for "finished".
function percentText(percent) {
  return Math.floor(percent) + "%";
}

// ---------- 3. SMALL HELPERS ----------

// Make one piece of the page, for example make("p", "note", "Hello")
function make(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className || "";
  element.textContent = text || "";
  return element;
}

// Make a progress bar
function makeBar(percent) {
  const bar = make("div", "bar");
  const fill = make("div");
  fill.style.width = percent + "%";
  bar.append(fill);
  return bar;
}

// Make the line you click to open or close a subject or chapter
function makeSummary(id, name, note, percent) {
  const summary = make("summary");
  summary.id = id;

  const row = make("div", "title-row");
  row.append(make("span", "name", name), make("strong", "", percentText(percent)));

  summary.append(row, makeBar(percent), make("p", "note", note));
  return summary;
}

// Make a text box with an Add button.
// "whenAdded" is the function to run with the text you typed.
function makeAddForm(id, placeholder, whenAdded) {
  const form = make("form");
  const input = make("input");
  input.id = id;
  input.type = "text";
  input.placeholder = placeholder;
  input.setAttribute("aria-label", placeholder);
  input.maxLength = 200;
  input.autocomplete = "off";

  form.append(input, make("button", "", "Add"));
  form.addEventListener("submit", function (event) {
    event.preventDefault(); // stops the page from reloading
    const text = input.value.trim();
    if (text !== "") {
      input.focus();
      whenAdded(text);
      update();
    }
  });
  return form;
}

// Make a "Delete subject" or "Delete chapter" button
function makeDeleteButton(label, name, whenDeleted) {
  const button = make("button", "delete-group", label);
  button.type = "button";
  button.addEventListener("click", function () {
    if (confirm('Delete "' + name + '" and everything in it?')) {
      whenDeleted();
      update();
    }
  });
  return button;
}

// ---------- 4. DRAWING THE PAGE ----------

function makeTask(task, chapter, id) {
  const item = make("li", task.done ? "done" : "");

  const checkbox = make("input");
  checkbox.id = id;
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.addEventListener("change", function () {
    task.done = checkbox.checked;
    taskChanged(task.done); // gives you points (see focus.js)
    update();
  });

  const label = make("label");
  label.append(checkbox, make("span", "", task.text));

  const deleteButton = make("button", "delete", "×");
  deleteButton.id = id + "-delete";
  deleteButton.setAttribute("aria-label", "Delete " + task.text);
  deleteButton.addEventListener("click", function () {
    chapter.tasks = chapter.tasks.filter((other) => other !== task);
    update();
  });

  item.append(label, deleteButton);
  return item;
}

function makeChapter(chapter, subject, id) {
  const done = chapter.tasks.filter((task) => task.done).length;
  const note = chapter.tasks.length === 0
    ? "No tasks yet"
    : done + " of " + chapter.tasks.length + " tasks done";

  const box = make("details", "chapter");
  box.open = chapter.open;
  box.addEventListener("toggle", function () {
    chapter.open = box.open;
    save();
  });

  const list = make("ul");
  chapter.tasks.forEach(function (task, number) {
    list.append(makeTask(task, chapter, id + "-task" + number));
  });

  const addTask = function (text) {
    chapter.tasks.push({ text: text, done: false });
  };

  // One button for each ready-made task that isn't in the list yet
  const quick = make("div", "quick");
  for (const text of quickTasks) {
    const alreadyThere = chapter.tasks.some((task) => task.text === text);
    if (!alreadyThere) {
      const button = make("button", "", "+ " + text);
      button.addEventListener("click", function () {
        addTask(text);
        update();
      });
      quick.append(button);
    }
  }

  box.append(
    makeSummary(id, chapter.name, note, chapterPercent(chapter)),
    list,
    makeAddForm(id + "-add", "Write any task you want", addTask),
    quick,
    makeDeleteButton("Delete chapter", chapter.name, function () {
      subject.chapters = subject.chapters.filter((other) => other !== chapter);
    })
  );
  return box;
}

function makeSubject(subject, id) {
  const count = subject.chapters.length;
  const note = count === 0 ? "No chapters yet" : count + (count === 1 ? " chapter" : " chapters");

  const box = make("details", "subject");
  box.open = subject.open;
  box.addEventListener("toggle", function () {
    subject.open = box.open;
    save();
  });

  box.append(makeSummary(id, subject.name, note, subjectPercent(subject)));
  subject.chapters.forEach(function (chapter, number) {
    box.append(makeChapter(chapter, subject, id + "-chapter" + number));
  });
  box.append(
    makeAddForm(id + "-add", "Add a chapter", function (name) {
      subject.chapters.push({ name: name, open: true, tasks: [] });
    }),
    makeDeleteButton("Delete subject", subject.name, function () {
      subjects = subjects.filter((other) => other !== subject);
    })
  );
  return box;
}

// Draw everything again from the list
function draw() {
  // Remember where the cursor was, so we can put it back afterwards
  const focusedId = document.activeElement.id;

  const page = document.getElementById("subjects");
  page.innerHTML = "";
  subjects.forEach(function (subject, number) {
    page.append(makeSubject(subject, "subject" + number));
  });

  document.getElementById("total-percent").textContent = percentText(totalPercent());
  document.getElementById("total-bar").style.width = totalPercent() + "%";
  document.getElementById("empty").hidden = subjects.length > 0;

  const focused = document.getElementById(focusedId);
  if (focused) {
    focused.focus({ preventScroll: true });
  }
}

// After every change: save it, then draw the page again
function update() {
  save();
  draw();
}

// ---------- 5. START ----------

const subjectInput = document.getElementById("subject-input");

document.getElementById("subject-form").addEventListener("submit", function (event) {
  event.preventDefault();
  const name = subjectInput.value.trim();
  if (name !== "") {
    subjects.push({ name: name, open: true, chapters: [] });
    subjectInput.value = "";
    update();
  }
});

document.getElementById("today").textContent = new Date().toLocaleDateString("en", {
  weekday: "long",
  month: "long",
  day: "numeric",
});

draw();
