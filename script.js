// Escena navideña pixelada - historia con inicio y avance manuales

const narrationText = document.getElementById("narration-text");
const narrationLabel = document.getElementById("narration-label");
const sceneTitles = [
  "1. Habitación de Liz",
  "2. Choza de Santa",
  "3. Plaza de Baños del Inca"
];
const scene1 = document.getElementById("scene-1");
const scene2 = document.getElementById("scene-2");
const scene3 = document.getElementById("scene-3");

const startOverlay = document.getElementById("start-overlay");
const startBtn = document.getElementById("start-btn");
const advanceBtn = document.getElementById("advance-btn");
const restartOverlay = document.getElementById("restart-overlay");
const restartBtn = document.getElementById("restart-btn");

const letterBody = document.getElementById("letter-body");
const flyingLetter = document.getElementById("flying-letter");
const letterCard = document.getElementById("letter-card");

const longList = document.getElementById("long-list");
const surpriseMark = document.getElementById("surprise-mark");
const santaEyesNormal = document.getElementById("santa-eyes-normal");
const santaEyesSurprised = document.getElementById("santa-eyes-surprised");
const santaMouthNormal = document.getElementById("santa-mouth-normal");
const santaMouthSurprised = document.getElementById("santa-mouth-surprised");

const parallaxTransition = document.getElementById("parallax-transition");
const musicToggleBtn = document.getElementById("music-toggle");

const snowLayer = document.getElementById("snow-layer");
const sleighWrap = document.getElementById("sleigh-wrap");
const selectGiftMsg = document.getElementById("select-gift-msg");
const giftsLayer = document.getElementById("gifts-layer");
const gifts = Array.from(document.querySelectorAll(".drop-gift"));
const scene3Girl = document.getElementById("scene3-girl");

const giftModal = document.getElementById("gift-modal");
const closeModalBtn = document.getElementById("close-modal");
const giftMessage = document.getElementById("gift-message");
const giftExtra = document.getElementById("gift-extra");

// Orden de las sorpresas: la 1ª caja que abras recibe la 1ª, la 2ª distinta la 2ª, etc.
// 1 = canción, 2 = cuadro, 3 = gato
const giftOrder = ["gift-1", "gift-3", "gift-2"];
const giftSurprise = {}; // id de caja -> índice de sorpresa asignado al abrirla
let surprisesAssigned = 0;

let giftClickable = false;
let giftBusy = false;
let currentScene = 0;
let landedCount = 0;
let openedCount = 0;
let lizBaseLeft = 0;

// ---------- Utilidades ----------
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Animación continua de un punto a otro (sin saltos ni desapariciones)
function animateSmooth(el, keyframes, duration, easing) {
  const animation = el.animate(keyframes, {
    duration,
    easing,
    fill: "forwards"
  });
  return animation.finished.catch(() => {});
}

function showScene(sceneNumber) {
  const scenes = [scene1, scene2, scene3];
  scenes.forEach((el, i) => {
    el.classList.toggle("active", i === sceneNumber - 1);
  });
  narrationLabel.textContent = sceneTitles[sceneNumber - 1] || "";
  return scenes[sceneNumber - 1];
}

// ---------- Transición vertical tipo parallax ----------
function playSceneTransition(switchScene) {
  return new Promise((resolve) => {
    parallaxTransition.classList.remove("hidden", "running");
    void parallaxTransition.offsetWidth;
    parallaxTransition.classList.add("running");

    // A mitad del barrido las 3 capas cubren la pantalla: se cambia la escena sin salto
    setTimeout(() => {
      const active = switchScene();
      if (active) {
        active.classList.remove("entering");
        void active.offsetWidth;
        active.classList.add("entering");
        setTimeout(() => active.classList.remove("entering"), 500);
      }
    }, 460);

    setTimeout(() => {
      parallaxTransition.classList.remove("running");
      parallaxTransition.classList.add("hidden");
      resolve();
    }, 950);
  });
}

// ---------- Música de fondo 8-bit: melodía de Carol of the Bells ----------
const MUSIC_STEP = 0.27; // duración de una corchea en segundos
const MUSIC_LOOP_STEPS = 112; // ~30 s por vuelta
const ostinatoNotes = ["Bb4", "A4", "Bb4", "G4", "D5", "C5", "D5", "Bb4"];
const bassNotes = ["G2", "G2", "Eb2", "D3", "C3", "D3", "G2", "G2", "G2", "G2", "Eb2", "D3", "C3", "D3"];
const melodyNotes = {
  32: ["G5", 1.4], 34: ["G5", 1.4], 36: ["G5", 1.4], 38: ["F5", 1.4],
  40: ["Eb5", 1.4], 42: ["D5", 1.4], 44: ["D5", 1.4], 46: ["D5", 1.4],
  48: ["C5", 1.4], 50: ["Bb4", 1.4], 52: ["C5", 1.4], 54: ["C5", 1.4],
  56: ["C5", 1.4], 58: ["D5", 1.4], 60: ["C5", 1.4], 62: ["G4", 1.4],
  64: ["G4", 1.4], 66: ["G4", 1.4], 68: ["G4", 1.4],
  72: ["D4", 1.4], 74: ["E4", 1.4], 76: ["F#4", 1.4], 78: ["G4", 1.4],
  80: ["A4", 1.4], 82: ["Bb4", 1.4], 84: ["C5", 1.4], 86: ["D5", 1.4],
  88: ["C5", 1.4], 90: ["Bb4", 1.4],
  92: ["D4", 1.4], 94: ["E4", 1.4], 96: ["F#4", 1.4], 98: ["G4", 1.4],
  100: ["A4", 1.4], 102: ["Bb4", 1.4], 104: ["C5", 1.4], 106: ["D5", 1.4],
  108: ["C5", 1.4], 110: ["Bb4", 1.4]
};

const music = {
  ctx: null,
  master: null,
  step: 0,
  nextTime: 0,
  muted: false,
  ducked: false
};

function noteToFreq(note) {
  const match = /^([A-G])([#b]?)(-?\d)$/.exec(note);
  const semitones = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let midi = (Number(match[3]) + 1) * 12 + semitones[match[1]];
  if (match[2] === "#") midi += 1;
  else if (match[2] === "b") midi -= 1;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function playTone(note, time, duration, volume, type) {
  const osc = music.ctx.createOscillator();
  const gain = music.ctx.createGain();
  osc.type = type;
  osc.frequency.value = noteToFreq(note);
  gain.gain.setValueAtTime(0.0001, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(gain);
  gain.connect(music.master);
  osc.start(time);
  osc.stop(time + duration + 0.02);
}

function scheduleMusic() {
  if (!music.ctx || music.ctx.state === "closed") return;
  if (music.nextTime < music.ctx.currentTime) music.nextTime = music.ctx.currentTime + 0.05;
  while (music.nextTime < music.ctx.currentTime + 1.2) {
    const step = music.step % MUSIC_LOOP_STEPS;
    playTone(ostinatoNotes[step % ostinatoNotes.length], music.nextTime, MUSIC_STEP * 0.85, 0.055, "triangle");
    if (step % 8 === 0) {
      playTone(bassNotes[Math.floor(step / 8) % bassNotes.length], music.nextTime, MUSIC_STEP * 7, 0.04, "square");
    }
    if (melodyNotes[step]) {
      playTone(melodyNotes[step][0], music.nextTime, MUSIC_STEP * melodyNotes[step][1], 0.075, "square");
    }
    music.nextTime += MUSIC_STEP;
    music.step += 1;
  }
}

function applyMusicVolume() {
  if (!music.master || !music.ctx) return;
  const target = music.muted ? 0 : (music.ducked ? 0.12 : 0.55);
  music.master.gain.setTargetAtTime(target, music.ctx.currentTime, 0.05);
}

function startMusic() {
  if (music.ctx) {
    if (music.ctx.state === "suspended") music.ctx.resume();
    return;
  }
  const AudioCtx = (typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext)) ||
    (typeof AudioContext !== "undefined" ? AudioContext : null);
  if (!AudioCtx) return;
  music.ctx = new AudioCtx();
  music.master = music.ctx.createGain();
  music.master.gain.value = music.muted ? 0 : 0.55;
  music.master.connect(music.ctx.destination);
  music.nextTime = music.ctx.currentTime + 0.05;
  setInterval(scheduleMusic, 250);
  scheduleMusic();
}

function setMusicDucked(isDucked) {
  music.ducked = isDucked;
  applyMusicVolume();
}

function updateMusicButton() {
  musicToggleBtn.textContent = music.muted ? "♪ Música: No" : "♪ Música: Sí";
  musicToggleBtn.setAttribute("aria-pressed", String(!music.muted));
}

musicToggleBtn.addEventListener("click", () => {
  if (!music.ctx) {
    startMusic();
    if (!music.ctx) return;
    music.muted = false;
  } else {
    music.muted = !music.muted;
  }
  applyMusicVolume();
  updateMusicButton();
});

async function setNarration(text) {
  narrationText.classList.add("fade-out");
  await wait(300);
  narrationText.textContent = text;
  narrationText.classList.remove("fade-out");
  await wait(300);
}

function showAdvanceButton() {
  advanceBtn.classList.remove("hidden");
  advanceBtn.disabled = false;
}

function hideAdvanceButton() {
  advanceBtn.classList.add("hidden");
  advanceBtn.disabled = true;
}

// ---------- Nieve (escena 3) ----------
function createSnowflakes(count = 45) {
  if (!snowLayer) return;
  snowLayer.innerHTML = "";

  for (let i = 0; i < count; i++) {
    const flake = document.createElement("div");
    flake.className = "snowflake";

    const size = Math.random() > 0.7 ? 6 : 4;
    const left = Math.random() * 100;
    const duration = 6 + Math.random() * 7;
    const delay = Math.random() * 8;
    const drift = (Math.random() * 40 - 20).toFixed(0) + "px";
    const opacity = (0.5 + Math.random() * 0.5).toFixed(2);

    flake.style.width = size + "px";
    flake.style.height = size + "px";
    flake.style.left = left + "%";
    flake.style.animationDuration = duration + "s";
    flake.style.animationDelay = delay + "s";
    flake.style.setProperty("--drift", drift);
    flake.style.opacity = opacity;

    snowLayer.appendChild(flake);
  }
}

// Contenido de cada sorpresa
const giftContents = {
  "gift-1": {
    title: "Villancico",
    message: "Es hora de poner los mejores villancicos.",
    type: "song",
    src: "recursos/Dalex - Cuaderno ft. Nicky Jam, Sech, Justin Quiles, Feid, Lenny Tavárez, Rafa Pabön.mp3"
  },
  "gift-3": {
    title: "Nuestro dibujo",
    message: "Una de las mejores cosas del año fue el dibujo que hicimos; falta enmarcarlo.",
    type: "image",
    src: "recursos/cuadro.jpeg",
    alt: "Dibujo"
  },
  "gift-2": {
    title: "Para Liz",
    message: "¡Feliz Navidad, Liiiiiz! Disfruta de lo que queda de la Navidad.",
    type: "image",
    src: "recursos/gato.jpg",
    alt: "Gato"
  }
};

// ---------- Modal ----------
function openGiftModal(surpriseId) {
  // Pausar audio anterior antes de cambiar de regalo
  const previousAudio = giftExtra.querySelector("audio");
  if (previousAudio) previousAudio.pause();

  const content = giftContents[surpriseId] || {
    title: "¡Sorpresa!",
    message: "Aquí irá tu mensaje o regalo especial.",
    type: "text"
  };

  document.getElementById("modal-title").textContent = content.title;
  giftMessage.textContent = content.message;
  giftExtra.innerHTML = "";

  if (content.type === "song") {
    const label = document.createElement("p");
    label.className = "gift-song-title";
    label.textContent = "🎵 Dale play a la canción";
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.src = content.src;
    audio.preload = "metadata";
    const errorMsg = document.createElement("p");
    errorMsg.className = "gift-media-error hidden";
    errorMsg.textContent = `No se encontró "${content.src}". Verifica que el archivo de audio exista en la carpeta recursos.`;
    audio.addEventListener("error", () => {
      errorMsg.classList.remove("hidden");
    });
    setMusicDucked(true);
    giftExtra.append(label, audio, errorMsg);
  } else if (content.type === "image") {
    const img = document.createElement("img");
    img.src = content.src;
    img.alt = content.alt || "Regalo";
    img.loading = "lazy";
    const errorMsg = document.createElement("p");
    errorMsg.className = "gift-media-error hidden";
    errorMsg.textContent = `No se encontró "${content.src}". Verifica que la imagen exista en la carpeta recursos.`;
    img.addEventListener("error", () => {
      img.style.display = "none";
      errorMsg.classList.remove("hidden");
    });
    giftExtra.append(img, errorMsg);
  }

  giftModal.classList.remove("hidden");
  giftModal.setAttribute("aria-hidden", "false");
}

function closeGift() {
  // detener audio si estaba sonando y devolver el volumen de la música de fondo
  setMusicDucked(false);
  const audio = giftExtra.querySelector("audio");
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }

  giftModal.classList.add("hidden");
  giftModal.setAttribute("aria-hidden", "true");
  giftBusy = false;

  // Permitir abrir nuevamente los regalos
  gifts.forEach((gift) => {
    if (gift.classList.contains("landed")) gift.disabled = false;
    gift.dataset.opening = "false";
  });

  if (giftClickable) {
    selectGiftMsg.textContent = "Selecciona un regalo para abrir";
    selectGiftMsg.classList.remove("hidden");
  }

  // Liz vuelve a su lugar para no tapar los regalos
  moveLizToBase();

  // Cuando ya abrió todos al menos una vez, mostrar opción de reanudar
  if (openedCount >= gifts.length) {
    restartOverlay.classList.remove("hidden");
  }
}

restartBtn.addEventListener("click", () => {
  location.reload();
});

closeModalBtn.addEventListener("click", closeGift);
giftModal.addEventListener("click", (event) => {
  if (event.target === giftModal) closeGift();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !giftModal.classList.contains("hidden")) {
    closeGift();
  }
});

// ---------- Escena 1: Liz escribe la carta ----------
const letterLines = [
  "Querido Santa:",
  "Este año he sido muy buena y me gustaría pedirte algunos regalos:",
  "1. 〰〰〰 〰 〰〰〰〰〰",
  "2. 〰〰〰〰〰〰",
  "3. 〰〰〰〰〰〰 〰〰",
  "4. 〰〰 〰〰〰 〰〰〰",
  "5. 〰〰〰〰〰",
  "6. 〰〰〰〰 〰〰〰〰 〰〰",
  "7. 〰〰〰〰〰〰",
  "8. 〰〰〰 〰〰〰〰〰",
  "",
  "Atte.: Liz"
];

async function typeLetter() {
  letterBody.textContent = "";
  for (let i = 0; i < letterLines.length; i++) {
    const line = letterLines[i];
    await typeLine(line);
    letterBody.textContent += (i < letterLines.length - 1 ? "\n" : "");
    await wait(250);
  }
}

async function typeLine(line) {
  for (let i = 0; i < line.length; i++) {
    letterBody.textContent += line[i];
    await wait(45);
  }
}

// La carta sale de la mesa y viaja hasta el borde, sin desaparecer
async function sendLetterToSantaEdge() {
  letterCard.style.opacity = "0";
  letterCard.style.transition = "opacity 0.4s ease";

  flyingLetter.getAnimations().forEach((animation) => animation.cancel());
  flyingLetter.classList.remove("hidden", "letter-opened");
  flyingLetter.style.opacity = "1";
  flyingLetter.style.transform = "none";
  flyingLetter.style.left = "auto";
  flyingLetter.style.right = "160px";
  flyingLetter.style.top = "120px";

  const sceneRect = scene1.getBoundingClientRect();
  const letterRect = flyingLetter.getBoundingClientRect();
  const dx = 26 - (letterRect.left - sceneRect.left);
  const dy = sceneRect.height * 0.42 - (letterRect.top - sceneRect.top);

  await animateSmooth(
    flyingLetter,
    [
      { transform: "translate(0, 0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.55}px) scale(0.9)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.7)`, opacity: 1 }
    ],
    1900,
    "cubic-bezier(0.35, 0.1, 0.25, 1)"
  );
}

function moveLetterToScene2() {
  document.querySelector(".santa-house").appendChild(flyingLetter);
  flyingLetter.getAnimations().forEach((animation) => animation.cancel());
  flyingLetter.classList.remove("hidden", "letter-opened");
  flyingLetter.style.opacity = "1";
  flyingLetter.style.transform = "none";
  flyingLetter.style.left = "auto";
  flyingLetter.style.right = "40px";
  flyingLetter.style.top = "120px";
}

// La carta llega volando hasta las manos de Santa
async function deliverLetterToSanta() {
  const santaWrap = document.getElementById("santa-reading-wrap");
  const sceneRect = scene2.getBoundingClientRect();
  const santaRect = santaWrap.getBoundingClientRect();
  const letterRect = flyingLetter.getBoundingClientRect();

  // Se acomoda justo en las manos de Santa (donde antes estaba dibujada la carta)
  const targetX = santaRect.left - sceneRect.left + santaRect.width * 0.36 - letterRect.width / 2;
  const targetY = santaRect.top - sceneRect.top + santaRect.height * 0.82 - letterRect.height / 2;
  const dx = targetX - (letterRect.left - sceneRect.left);
  const dy = targetY - (letterRect.top - sceneRect.top);

  await animateSmooth(
    flyingLetter,
    [
      { transform: "translate(0, 0) scale(0.7)", opacity: 1 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.4}px) scale(0.8)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1 }
    ],
    1500,
    "cubic-bezier(0.3, 0.1, 0.25, 1)"
  );
}

// Santa abre la carta: la lista se despliega desde donde estaba el sobre
async function revealLongList() {
  const letterRect = flyingLetter.getBoundingClientRect();
  longList.classList.remove("hidden");
  longList.getAnimations().forEach((animation) => animation.cancel());
  longList.style.opacity = "0";
  longList.style.transform = "none";

  const listRect = longList.getBoundingClientRect();
  const dx = letterRect.left + letterRect.width / 2 - (listRect.left + listRect.width / 2);
  const dy = letterRect.top + letterRect.height / 2 - (listRect.top + listRect.height / 2);

  await animateSmooth(
    longList,
    [
      { transform: `translate(${dx}px, ${dy}px) scale(0.35)`, opacity: 0 },
      { transform: `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(0.75)`, opacity: 1, offset: 0.55 },
      { transform: "translate(0, 0) scale(1)", opacity: 1 }
    ],
    900,
    "cubic-bezier(0.2, 0.8, 0.3, 1)"
  );

  // La carta se queda en las manos de Santa hasta terminar la escena
}

async function playScene1() {
  showScene(1);
  await setNarration("Liz está en su habitación escribiendo su carta para Santa...");
  await wait(600);
  await typeLetter();
  await wait(1200);
  await setNarration("Después de mucho tiempo, Liz termina su carta y la envía a Santa.");
  await wait(600);

  await sendLetterToSantaEdge();
}

// ---------- Escena 2: Santa lee la carta ----------
function setSantaSurprised(isSurprised) {
  santaEyesNormal.classList.toggle("hidden", isSurprised);
  santaEyesSurprised.classList.toggle("hidden", !isSurprised);
  santaMouthNormal.classList.toggle("hidden", isSurprised);
  santaMouthSurprised.classList.toggle("hidden", !isSurprised);
  surpriseMark.classList.toggle("hidden", !isSurprised);
}

async function playScene2() {
  showScene(2);
  setSantaSurprised(false);
  longList.classList.add("hidden");
  longList.getAnimations().forEach((animation) => animation.cancel());
  moveLetterToScene2();

  await setNarration("Santa recibe la carta de Liz y comienza a leerla...");
  await deliverLetterToSanta();
  await wait(400);

  flyingLetter.classList.add("letter-opened");
  await wait(500);

  await revealLongList();
  await wait(900);
  await setNarration("¡Santa casi se desmaya al ver semejante lista de regalos!");
  setSantaSurprised(true);
  await wait(1800);
}

// ---------- Escena 3: Noche nevada y regalos ----------
function resetGifts() {
  gifts.forEach((gift) => {
    gift.classList.remove("dropping", "landed", "opened");
    gift.style.opacity = "0";
    gift.style.left = "";
    gift.disabled = true;
    gift.dataset.opening = "false";
  });
  selectGiftMsg.classList.add("hidden");
  selectGiftMsg.textContent = "Selecciona un regalo para abrir";
  for (const key of Object.keys(giftSurprise)) delete giftSurprise[key];
  surprisesAssigned = 0;
  giftClickable = false;
  giftBusy = false;
  landedCount = 0;
  openedCount = 0;

  // Liz arranca desde su sitio (la posición base la define el CSS según pantalla)
  scene3Girl.style.transition = "none";
  scene3Girl.style.right = "";
  scene3Girl.style.left = "";
  scene3Girl.style.transform = "translateX(0)";
  void scene3Girl.offsetWidth;
  scene3Girl.style.transition = "";
  scene3Girl.classList.remove("walking");

  const sceneRect = scene3.getBoundingClientRect();
  const girlRect = scene3Girl.getBoundingClientRect();
  lizBaseLeft = girlRect.left - sceneRect.left;
}

// Espera a que el trineo (que va hacia la derecha) pase por el sitio del regalo
function waitForSleighToPass(gift) {
  return new Promise((resolve) => {
    const started = performance.now();
    function check() {
      const giftRect = gift.getBoundingClientRect();
      const sleighRect = sleighWrap.getBoundingClientRect();
      // Parte trasera del trineo ya pasó el regalo: cae detrás de Santa, nunca delante
      if (sleighRect.left >= giftRect.right - 8 || performance.now() - started > 6500) {
        resolve();
      } else {
        requestAnimationFrame(check);
      }
    }
    requestAnimationFrame(check);
  });
}

// Santa lanza cada regalo justo al pasar: caen separados y en el medio del árbol
function dropGiftFromSleigh(gift) {
  const sleighRect = sleighWrap.getBoundingClientRect();
  const layerRect = giftsLayer.getBoundingClientRect();

  // Altura desde la que se lanza: a la altura del trineo, hasta el suelo
  const baseTop = layerRect.top + layerRect.height - gift.offsetHeight;
  const sleighY = sleighRect.top + sleighRect.height * 0.55;
  const dropDistance = Math.max(120, baseTop - sleighY);

  // Mantiene la posición centrada y separada definida en CSS
  gift.style.left = "";
  gift.style.setProperty("--drop-y", dropDistance + "px");
  gift.style.opacity = "1";
  gift.classList.add("dropping");
}

async function throwGifts() {
  for (const gift of gifts) {
    await waitForSleighToPass(gift);
    dropGiftFromSleigh(gift);
    await wait(180);
  }
}

async function enableGiftSelection() {
  giftClickable = true;
  gifts.forEach((gift) => { gift.disabled = false; });
  selectGiftMsg.classList.remove("hidden");
  await setNarration("Selecciona un regalo para abrir");
}

function handleGiftLanding(gift) {
  gift.addEventListener("animationend", (event) => {
    if (event.animationName !== "giftDrop") return;

    gift.classList.remove("dropping");
    gift.classList.add("landed");
    landedCount += 1;

    if (landedCount === gifts.length) {
      enableGiftSelection();
    }
  });
}

async function moveLizToGift(gift) {
  const sceneRect = scene3.getBoundingClientRect();
  const giftRect = gift.getBoundingClientRect();
  const girlRect = scene3Girl.getBoundingClientRect();

  const giftCenterX = giftRect.left - sceneRect.left + giftRect.width / 2;
  const girlWidth = girlRect.width;
  const sceneMid = sceneRect.width / 2;

  // Se para al lado del regalo sin tapar el otro
  let targetLeft;
  if (giftCenterX < sceneMid) {
    targetLeft = giftRect.left - sceneRect.left - girlWidth * 0.55;
  } else {
    targetLeft = giftRect.right - sceneRect.left - girlWidth * 0.1;
  }

  const maxLeft = sceneRect.width - girlWidth - 10;
  const minLeft = 10;
  targetLeft = Math.max(minLeft, Math.min(maxLeft, targetLeft));

  // Se desliza desde donde está hasta el regalo, sin saltos
  const dx = targetLeft - lizBaseLeft;
  scene3Girl.style.transform = `translateX(${dx}px)`;
  scene3Girl.classList.add("walking");

  await wait(1500);
  scene3Girl.classList.remove("walking");
}

async function moveLizToBase() {
  if (giftBusy) return;
  scene3Girl.classList.add("walking");
  scene3Girl.style.transform = "translateX(0)";
  await wait(900);
  if (!giftBusy) scene3Girl.classList.remove("walking");
}

function setupGiftClicks() {
  gifts.forEach((gift) => {
    gift.addEventListener("click", async () => {
      if (!giftClickable || giftBusy) return;
      if (!gift.classList.contains("landed")) return;
      if (gift.dataset.opening === "true") return;

      giftBusy = true;
      gift.dataset.opening = "true";
      gift.disabled = true;
      selectGiftMsg.classList.add("hidden");

      const wasOpened = gift.classList.contains("opened");

      await setNarration(wasOpened ? "Liz va a abrir el regalo otra vez..." : "Liz va por su regalo...");
      await moveLizToGift(gift);

      // El regalo se abre con su animación (la primera vez)
      if (!wasOpened) {
        gift.classList.add("opened");
        openedCount += 1;
      }
      gift.dataset.opening = "false";
      await setNarration("¡Liz abrió un regalo!");
      await wait(500);

      // Cada caja conserva la sorpresa que le tocó la primera vez que se abrió
      let surpriseIdx = giftSurprise[gift.id];
      if (surpriseIdx === undefined) {
        surpriseIdx = Math.min(surprisesAssigned, giftOrder.length - 1);
        giftSurprise[gift.id] = surpriseIdx;
        surprisesAssigned += 1;
      }
      openGiftModal(giftOrder[surpriseIdx]);
    });
  });
}

let clicksSetup = false;
function setupGiftClicksOnce() {
  if (clicksSetup) return;
  gifts.forEach(handleGiftLanding);
  setupGiftClicks();
  clicksSetup = true;
}

async function playScene3() {
  showScene(3);
  createSnowflakes(45);
  resetGifts();
  setupGiftClicksOnce();

  await setNarration("Por la noche, Santa vuela en su trineo y lanza los regalos... ¡Jo, jo, jo! ¡Feliz Navidad!");
  sleighWrap.classList.remove("flying");
  void sleighWrap.offsetWidth;
  sleighWrap.classList.add("flying");

  await throwGifts();
}

// ---------- Control manual de escenas ----------
async function goToScene(number) {
  currentScene = number;
  hideAdvanceButton();

  await playSceneTransition(() => showScene(number));

  if (number === 1) await playScene1();
  else if (number === 2) await playScene2();
  else if (number === 3) await playScene3();

  // El avance solo aparece cuando termina la escena; nunca cambia solo
  if (number < 3) showAdvanceButton();
}

startBtn.addEventListener("click", async () => {
  startMusic();
  startBtn.disabled = true;
  startOverlay.classList.add("hidden");
  await goToScene(1);
});

advanceBtn.addEventListener("click", async () => {
  if (currentScene >= 3) return;
  advanceBtn.disabled = true;
  await goToScene(currentScene + 1);
});
