const STORAGE_KEY = "studyData";

// bugünün tarihini al
function getToday() {
  let d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// veri işlemleri
function getData() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
}

function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function addToToday(study, brk) {
  let data = getData();
  let today = getToday();

  if (!data[today]) {
    data[today] = { study: 0, break: 0 };
  }

  data[today].study = Math.floor(data[today].study + study);
  data[today].break = Math.floor(data[today].break + brk);

  saveData(data);
}

function loadTodayData() {
  let data = getData();
  let today = getToday();

  if (data[today]) {
    totalStudy = data[today].study;
    totalBreak = data[today].break;
  }
}

// streak hesaplama
function calculateStreak() {
  let data = getData();
  let dates = Object.keys(data).sort().reverse();

  let streak = 0;
  let today = new Date();

  for (let i = 0; i < dates.length; i++) {
    let d = new Date(dates[i]);
    let diff = Math.floor((today - d) / (1000 * 60 * 60 * 24));

    if (diff === streak) streak++;
    else break;
  }

  return streak;
}

function renderStreak() {
  document.getElementById("streak").textContent =
    "🔥 Streak: " + calculateStreak() + " days";
}

// reset
function resetData() {
  if (confirm("Tüm veriler silinsin mi?")) {
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  }
}

// timer değişkenleri
let studyStart = 0;
let breakStart = 0;

let studyTime = 0;
let breakTime = 0;

let running = false;
let onBreak = false;

let totalStudy = 0;
let totalBreak = 0;

let laps = [];
let lastLapIndex = null;

let gifInterval;

// gifler
const studyGifs = Array.from({ length: 7 }, (_, i) => `start${i + 1}.gif`);
const pauseGifs = Array.from({ length: 2 }, (_, i) => `pause${i + 1}.gif`);
const stopGifs = Array.from({ length: 11 }, (_, i) => `stop${i + 1}.gif`);
const finishGifs = ["finish1.gif"];

function getRandomGif(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function startGifLoop(list) {
  clearInterval(gifInterval);

  function changeGif() {
    document.getElementById("gif").src = getRandomGif(list);
  }

  changeGif();
  gifInterval = setInterval(changeGif, 5000);
}

// süre formatı
function formatTime(seconds) {
  let h = Math.floor(seconds / 3600);
  let m = Math.floor((seconds % 3600) / 60);
  let s = Math.floor(seconds % 60);

  return `${h.toString().padStart(2, "0")}:${m
    .toString()
    .padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

// start
function start() {
  if (onBreak && lastLapIndex !== null) {
    let currentBreak = (Date.now() - breakStart) / 1000;
    laps[lastLapIndex].break += currentBreak;
    totalBreak += currentBreak;
    updateLaps();
  }

  onBreak = false;

  if (!running) {
    running = true;
    studyStart = Date.now();
    startGifLoop(studyGifs);
  }
}

// pause
function pause() {
  if (running) {
    studyTime += (Date.now() - studyStart) / 1000;
    running = false;
  }

  if (onBreak) {
    breakTime += (Date.now() - breakStart) / 1000;
    onBreak = false;
  }

  startGifLoop(pauseGifs);
}

// stop (lap + break başlat)
function stop() {
  if (running) {
    studyTime += (Date.now() - studyStart) / 1000;
  }

  if (studyTime > 0) {
    laps.push({ study: studyTime, break: 0 });
    lastLapIndex = laps.length - 1;
    totalStudy += studyTime;
    updateLaps();
  }

  studyTime = 0;
  running = false;

  onBreak = true;
  breakStart = Date.now();

  startGifLoop(stopGifs);
}

// günü bitir
function finishDay() {
  if (running) {
    studyTime += (Date.now() - studyStart) / 1000;
  }

  if (onBreak && lastLapIndex !== null) {
    let currentBreak = (Date.now() - breakStart) / 1000;
    laps[lastLapIndex].break += currentBreak;
    totalBreak += currentBreak;
  }

  if (studyTime > 0) {
    laps.push({ study: studyTime, break: breakTime });
    totalStudy += studyTime;
  }

  addToToday(totalStudy, totalBreak);

  studyTime = 0;
  breakTime = 0;
  running = false;
  onBreak = false;

  updateLaps();
  renderCalendar();
  renderStreak();
  startGifLoop(finishGifs);
}

// lap listesi
function updateLaps() {
  let list = document.getElementById("lapList");
  list.innerHTML = "";

  laps.forEach((lap, i) => {
    let li = document.createElement("li");
    li.textContent = `${i + 1}. Study: ${formatTime(
      lap.study
    )} | Break: ${formatTime(lap.break)}`;
    list.appendChild(li);
  });
}

// takvim
function renderCalendar() {
  let data = getData();
  let container = document.getElementById("calendar");

  container.innerHTML = "";

  Object.keys(data)
    .sort()
    .reverse()
    .forEach((date) => {
      let div = document.createElement("div");
      div.className = "day active";

      let hours = (data[date].study / 3600).toFixed(1);

      div.innerHTML = `<strong>${date.split("-")[2]}</strong>${hours}h`;
      container.appendChild(div);
    });
}

// sürekli güncelleme
function update() {
  let currentStudy = studyTime;
  let currentBreak = breakTime;

  if (running) currentStudy += (Date.now() - studyStart) / 1000;
  if (onBreak) currentBreak += (Date.now() - breakStart) / 1000;

  document.getElementById("time").textContent =
    "Study: " + formatTime(currentStudy);

  document.getElementById("total").textContent =
    "Break: " +
    formatTime(currentBreak) +
    " | Total Study: " +
    formatTime(totalStudy);

  requestAnimationFrame(update);
}

// init
loadTodayData();
renderCalendar();
renderStreak();
update();