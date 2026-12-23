/* =========================================================
   ДОЕДЬ! — интерактивная логика промо-сайта
   Здесь нет библиотек: меню, вкладки и графика написаны на JS.
   ========================================================= */

"use strict";

// Класс нужен CSS: без JavaScript мобильное меню останется раскрытым и рабочим.
document.documentElement.classList.add("js");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const COLORS = {
  dark: "#11140f",
  olive: "#282c20",
  oliveLight: "#3b4231",
  lime: "#d2ff00",
  paper: "#f4f4ed",
  sage: "#b4b8a5",
  cyan: "#65d8f9",
  coral: "#ff4141"
};

/* ---------- Шапка и мобильное меню ---------- */
const header = document.querySelector("#siteHeader");
const menuToggle = document.querySelector("#menuToggle");
const siteNav = document.querySelector("#siteNav");

function setMenu(open) {
  header.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
  menuToggle.querySelector("span").textContent = open ? "Закрыть" : "Меню";
}

menuToggle.addEventListener("click", () => {
  setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
});

// Клик по пункту ведёт к секции и одновременно складывает меню на телефоне.
siteNav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

// Esc и клик вне шапки — дополнительные понятные способы закрыть меню.
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    menuToggle.focus(); // Возвращаем фокус туда, откуда меню было открыто.
  }
});
document.addEventListener("click", (event) => {
  if (!header.contains(event.target)) setMenu(false);
});
window.addEventListener("resize", () => {
  if (window.innerWidth >= 1024) setMenu(false);
});

function updateHeader() {
  header.classList.toggle("is-scrolled", window.scrollY > 24);
}
window.addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

/* ---------- Общие помощники для Canvas ---------- */
// ResizeObserver следит именно за размером элемента, включая смену вкладок и экрана.
function createSurface(canvas) {
  const surface = { canvas, ctx: canvas.getContext("2d"), width: 0, height: 0 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75); // Ограничение бережёт батарею.
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (surface.width === width && surface.height === height && canvas.width) return;

    surface.width = width;
    surface.height = height;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    surface.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  surface.resize = resize;
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize", resize);
  return surface;
}

function polygon(ctx, points, fill, stroke, lineWidth = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

function line(ctx, points, color, width = 1) {
  ctx.beginPath();
  points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function circle(ctx, x, y, radius, fill, stroke, width = 1) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function fillBackground(surface, topColor = COLORS.dark, bottomColor = COLORS.olive) {
  const { ctx, width, height } = surface;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, topColor);
  gradient.addColorStop(1, bottomColor);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

// Небольшая машина используется в обеих Canvas-сценах как узнаваемый силуэт игры.
function drawCanvasCar(ctx, x, y, scale, angle, time, bodyColor = COLORS.lime) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Колёса рисуются до кузова, чтобы он закрывал верхнюю часть покрышек.
  [-78, 82].forEach((wheelX) => {
    circle(ctx, wheelX, 39, 36, COLORS.dark, "#5d6753", 4);
    circle(ctx, wheelX, 39, 20, "#313a2c", bodyColor, 3);
    ctx.save();
    ctx.translate(wheelX, 39);
    ctx.rotate(time * 2.4);
    for (let spoke = 0; spoke < 4; spoke++) {
      ctx.rotate(Math.PI / 2);
      line(ctx, [[0, 0], [0, 17]], bodyColor, 3);
    }
    ctx.restore();
    circle(ctx, wheelX, 39, 5, COLORS.paper);
  });

  polygon(ctx, [[-126, 25], [-111, -24], [-52, -35], [-27, -76], [52, -76], [91, -34], [128, -20], [139, 25]], bodyColor);
  polygon(ctx, [[-126, 25], [-111, -24], [-29, -34], [-29, 25]], bodyColor === COLORS.lime ? "#a9cd09" : "#268da8");
  polygon(ctx, [[-20, -66], [44, -66], [70, -35], [-33, -35]], COLORS.dark);
  polygon(ctx, [[-20, -66], [12, -66], [7, -35], [-33, -35]], COLORS.cyan);
  polygon(ctx, [[52, -76], [91, -34], [72, -34], [40, -66]], "#efffa2");
  line(ctx, [[-110, 14], [123, 14]], COLORS.dark, 5);
  line(ctx, [[99, -14], [124, -8]], COLORS.paper, 5);
  ctx.restore();
}

/* ---------- Большая сцена первого экрана ---------- */
const hero = document.querySelector(".hero");
const heroScene = document.querySelector("#heroScene");
const heroSurface = createSurface(document.querySelector("#heroCanvas"));
const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

hero.addEventListener("pointermove", (event) => {
  if (reducedMotion.matches) return;
  const rect = hero.getBoundingClientRect();
  pointer.targetX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
  pointer.targetY = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
  heroScene.style.setProperty("--tilt-y", `${pointer.targetX * 1.4}deg`);
  heroScene.style.setProperty("--tilt-x", `${pointer.targetY * -0.9}deg`);
});
hero.addEventListener("pointerleave", () => {
  pointer.targetX = 0;
  pointer.targetY = 0;
  heroScene.style.setProperty("--tilt-y", "0deg");
  heroScene.style.setProperty("--tilt-x", "0deg");
});

function drawHero(time) {
  const { ctx, width: w, height: h } = heroSurface;
  if (!w || !h) return;
  fillBackground(heroSurface, "#10130e", "#28301e");

  const mobile = w < 768;
  const horizon = h * (mobile ? 0.46 : 0.38);
  const vanishingX = w * (mobile ? 0.68 : 0.73);

  // Мягкое свечение заменяет тяжёлую 3D-графику и работает на любом браузере.
  const glow = ctx.createRadialGradient(vanishingX, horizon, 0, vanishingX, horizon, w * 0.48);
  glow.addColorStop(0, "rgba(210,255,0,.19)");
  glow.addColorStop(0.45, "rgba(101,216,249,.055)");
  glow.addColorStop(1, "rgba(17,20,15,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Статичный псевдослучайный узор не «прыгает» между кадрами.
  for (let i = 0; i < 42; i++) {
    const sx = (i * 193.7) % w;
    const sy = (i * 71.3) % Math.max(horizon, 1);
    circle(ctx, sx, sy, i % 5 === 0 ? 1.7 : 0.8, i % 4 === 0 ? COLORS.cyan : COLORS.sage);
  }

  // Силуэты порта намекают на мир игры, не отвлекая от заголовка.
  ctx.globalAlpha = 0.42;
  for (let i = 0; i < 11; i++) {
    const bw = w * 0.055;
    const bh = h * (0.06 + ((i * 37) % 10) / 65);
    const bx = w * 0.45 + i * bw * 0.83;
    ctx.fillStyle = i % 3 ? "#1b2118" : "#252e1e";
    ctx.fillRect(bx, horizon - bh, bw, bh);
    if (i % 3 === 0) line(ctx, [[bx + bw / 2, horizon - bh], [bx + bw / 2, horizon - bh - 35]], COLORS.cyan, 1);
  }
  ctx.globalAlpha = 1;

  // Перспективная трасса: ближние сегменты шире и движутся быстрее.
  polygon(ctx, [[vanishingX - 12, horizon], [vanishingX + 12, horizon], [w * 1.12, h], [w * 0.26, h]], "#20271b", "#586343", 1);
  line(ctx, [[vanishingX - 12, horizon], [w * 0.26, h]], COLORS.lime, 2);
  line(ctx, [[vanishingX + 12, horizon], [w * 1.12, h]], COLORS.cyan, 2);

  for (let i = 0; i < 13; i++) {
    const progress = (i / 13 + time * 0.12) % 1;
    const depth = progress * progress;
    const y = horizon + depth * (h - horizon);
    const half = 8 + depth * w * 0.34;
    line(ctx, [[vanishingX - half, y], [vanishingX + half, y]], `rgba(180,184,165,${0.05 + depth * 0.13})`, 1);
  }

  // Пунктир по центру подчёркивает движение даже при неподвижной машине.
  for (let i = 0; i < 8; i++) {
    const progress = (i / 8 + time * 0.18) % 1;
    const depth = progress * progress;
    const y = horizon + depth * (h - horizon);
    const size = 2 + depth * 13;
    polygon(ctx, [[vanishingX - size / 2, y], [vanishingX + size / 2, y], [vanishingX + size, y + size * 2], [vanishingX - size, y + size * 2]], COLORS.paper);
  }

  const carX = w * (mobile ? 0.67 : 0.72);
  const carY = h * (mobile ? 0.7 : 0.62) + Math.sin(time * 1.7) * 5;
  const carScale = Math.max(0.62, Math.min(1.5, Math.min(w, h) / 560));

  // Полосы скорости слева от машины реагируют на общее время сцены.
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 7; i++) {
    const length = 30 + ((i * 23) % 80);
    const sy = carY - 70 + i * 18;
    const shift = (time * 70 + i * 31) % 45;
    line(ctx, [[carX - 145 * carScale - length - shift, sy], [carX - 150 * carScale - shift, sy]], i % 3 ? COLORS.lime : COLORS.cyan, 2);
  }
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(carX, carY + 60 * carScale);
  ctx.scale(1, 0.25);
  const shadow = ctx.createRadialGradient(0, 0, 5, 0, 0, 150 * carScale);
  shadow.addColorStop(0, "rgba(0,0,0,.65)");
  shadow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, 150 * carScale, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawCanvasCar(ctx, carX, carY, carScale, -0.055 + Math.sin(time * 1.25) * 0.025 + pointer.x * 0.035, time);

  // Золотой ключ — узнаваемая цель на каждой трассе.
  const keyX = carX + 160 * carScale;
  const keyY = carY - 115 * carScale + Math.sin(time * 2) * 8;
  ctx.save();
  ctx.translate(keyX, keyY);
  ctx.rotate(time * 0.55);
  ctx.shadowColor = COLORS.lime;
  ctx.shadowBlur = 20;
  circle(ctx, 0, -15, 14, null, COLORS.lime, 6);
  line(ctx, [[0, 0], [0, 39], [15, 39], [15, 28], [7, 28]], COLORS.lime, 6);
  ctx.restore();
}

/* ---------- Данные и переключение миров ---------- */
const WORLDS = {
  training: {
    number: "Три исходных мира",
    name: "Первые испытания",
    level: "Уровни 01—12",
    description: "Сначала всё просто только на вид. Освой прыжки, узкие платформы и качели — потом игра начнёт складывать их в длинные цепочки.",
    mechanics: ["Качели и хрупкие доски", "Лифты, паромы и маятники", "Первые ледяные участки"],
    tip: "Перед качелей сбрось скорость. Резкий разгон пригодится потом."
  },
  port: {
    number: "Четвёртый мир",
    name: "Неоновый порт",
    level: "Уровни 13—16",
    description: "Контейнеры, краны и конвейерные ленты. Попутная лента помогает разгону, встречная сопротивляется — а после неё обычно ждёт новый сюрприз.",
    mechanics: ["Попутные и встречные конвейеры", "Трамплины сразу после лент", "Качели среди неоновых кранов"],
    tip: "Скорость ленты тоже движение. Учитывай её, а не только показания спидометра."
  },
  ice: {
    number: "Пятый мир",
    name: "Ледяной каньон",
    level: "Уровни 17—20",
    description: "Холодные скалы, кристаллы и ветер, который не отпускает даже в прыжке. Здесь торможение начинается задолго до препятствия.",
    mechanics: ["Слабое сцепление на льду", "Попутный и встречный ветер", "Лёд вместе с качелями и лентами"],
    tip: "Встречный ветер требует разгона, а длинный лёд — раннего торможения. Не перепутай."
  },
  ruins: {
    number: "Финальный мир",
    name: "Небесные руины",
    level: "Уровни 21—24",
    description: "Древние колонны парят над пропастью, гравитация ослабевает, а фазовые плиты исчезают. Финал проверяет всё, чему ты научился.",
    mechanics: ["Низкая гравитация и дальние прыжки", "Предупреждающее мигание платформ", "Финальная двадцать четвёртая трасса"],
    tip: "Смотри на цикл платформы, а не только на машину. Иногда правильный старт — подождать."
  }
};

const worldPanel = document.querySelector("#worldPanel");
const worldCopy = document.querySelector("#worldCopy");
const worldTabs = [...document.querySelectorAll(".world-tab")];
const worldSurface = createSurface(document.querySelector("#worldCanvas"));
let activeWorld = "training";

function setWorld(key) {
  const data = WORLDS[key];
  if (!data) return;
  activeWorld = key;
  worldPanel.dataset.world = key;

  // Обновляем ARIA-состояния: скринридер и клавиатура видят ту же вкладку, что и мышь.
  worldTabs.forEach((tab) => {
    const selected = tab.dataset.world === key;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected) worldPanel.setAttribute("aria-labelledby", tab.id);
  });

  document.querySelector("#worldNumber").textContent = data.number;
  document.querySelector("#worldName").textContent = data.name;
  document.querySelector("#worldLevel").textContent = data.level;
  document.querySelector("#worldDescription").textContent = data.description;
  worldSurface.canvas.setAttribute("aria-label", `Стилизованная сцена: ${data.name}`);

  const mechanics = document.querySelector("#worldMechanics");
  mechanics.replaceChildren(...data.mechanics.map((text) => {
    const item = document.createElement("li");
    item.textContent = text;
    return item;
  }));

  const tip = document.querySelector("#worldTip");
  const tipLabel = document.createElement("span");
  tipLabel.textContent = "Совет";
  tip.replaceChildren(tipLabel, document.createTextNode(` ${data.tip}`));

  // Короткий переход смягчает замену контента, но ничего не скрывает до анимации.
  if (!reducedMotion.matches) {
    [worldCopy, worldSurface.canvas].forEach((element) => {
      element.animate(
        [{ opacity: 0.45, transform: "translateY(8px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 220, easing: "ease-out" }
      );
    });
  } else {
    // Без постоянного цикла сцену нужно перерисовать один раз после выбора вкладки.
    drawWorld(0);
  }
}

worldTabs.forEach((tab) => tab.addEventListener("click", () => setWorld(tab.dataset.world)));

// Стрелки, Home и End работают одинаково для вкладок миров и машин.
function addTabKeyboardNavigation(container, selector) {
  container.addEventListener("keydown", (event) => {
    const tabs = [...container.querySelectorAll(selector)];
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    let next = current;
    if (["ArrowRight", "ArrowDown"].includes(event.key)) next = (current + 1) % tabs.length;
    else if (["ArrowLeft", "ArrowUp"].includes(event.key)) next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    else return;
    event.preventDefault();
    tabs[next].focus();
    tabs[next].click();
  });
}
addTabKeyboardNavigation(document.querySelector(".world-tabs"), ".world-tab");
setWorld("training");

/* ---------- Четыре сцены для вкладок миров ---------- */
function drawPlatform(ctx, x, y, width, height, color) {
  polygon(ctx, [[x, y], [x + width, y], [x + width - 13, y - 12], [x + 12, y - 12]], color);
  polygon(ctx, [[x, y], [x + width, y], [x + width, y + height], [x, y + height]], "#252d20");
  line(ctx, [[x, y], [x + width, y]], color, 3);
}

function drawWorld(time) {
  const { ctx, width: w, height: h } = worldSurface;
  if (!w || !h) return;
  const color = activeWorld === "port" ? COLORS.coral : activeWorld === "ice" ? COLORS.cyan : activeWorld === "ruins" ? COLORS.paper : COLORS.lime;
  fillBackground(worldSurface, activeWorld === "ice" ? "#15272b" : "#141811", activeWorld === "port" ? "#29241e" : "#2b3225");

  // Общий горизонт объединяет сцены, а предметы создают характер каждого мира.
  const horizon = h * 0.48;
  line(ctx, [[0, horizon], [w, horizon]], "rgba(244,244,237,.14)", 1);
  for (let x = -h; x < w + h; x += 56) {
    line(ctx, [[w / 2, horizon], [x, h]], "rgba(244,244,237,.055)", 1);
  }
  for (let i = 1; i < 7; i++) {
    const y = horizon + (i / 7) ** 2 * (h - horizon);
    line(ctx, [[0, y], [w, y]], "rgba(244,244,237,.055)", 1);
  }

  if (activeWorld === "training") {
    // Паром движется по горизонтали, лифт — по вертикали, качель меняет угол.
    const ferryX = w * 0.1 + Math.sin(time * 0.7) * w * 0.035;
    drawPlatform(ctx, ferryX, h * 0.7, w * 0.25, 24, COLORS.lime);
    line(ctx, [[w * 0.72, h * 0.2], [w * 0.72, h * 0.83]], COLORS.sage, 3);
    drawPlatform(ctx, w * 0.63, h * (0.57 + Math.sin(time) * 0.08), w * 0.19, 20, COLORS.cyan);

    ctx.save();
    ctx.translate(w * 0.45, h * 0.54);
    ctx.rotate(Math.sin(time * 0.85) * 0.09);
    drawPlatform(ctx, -w * 0.15, 0, w * 0.3, 18, COLORS.lime);
    ctx.restore();
    polygon(ctx, [[w * 0.45 - 22, h * 0.74], [w * 0.45 + 22, h * 0.74], [w * 0.45, h * 0.55]], COLORS.oliveLight, COLORS.sage);
    drawCanvasCar(ctx, w * 0.37, h * 0.43, Math.min(w, h) / 650, Math.sin(time) * 0.025, time);
  }

  if (activeWorld === "port") {
    // Контейнеры и стрелы кранов строят узнаваемый портовый силуэт.
    const unit = w / 12;
    for (let i = 0; i < 6; i++) {
      const x = i * unit * 1.1;
      const y = horizon - (i % 2 + 1) * 42;
      ctx.fillStyle = i % 3 === 0 ? "#70352e" : "#323d31";
      ctx.fillRect(x, y, unit, (i % 2 + 1) * 42);
      ctx.strokeStyle = "rgba(244,244,237,.18)";
      ctx.strokeRect(x, y, unit, (i % 2 + 1) * 42);
    }
    line(ctx, [[w * 0.76, h * 0.12], [w * 0.76, h * 0.61]], COLORS.coral, 5);
    line(ctx, [[w * 0.58, h * 0.16], [w * 0.94, h * 0.16]], COLORS.coral, 5);
    line(ctx, [[w * 0.76, h * 0.16], [w * 0.65, h * 0.34]], COLORS.coral, 2);
    line(ctx, [[w * 0.89, h * 0.16], [w * 0.89, h * 0.39]], COLORS.sage, 2);

    drawPlatform(ctx, w * 0.08, h * 0.72, w * 0.82, 26, COLORS.coral);
    for (let i = 0; i < 11; i++) {
      const x = w * 0.1 + ((i * 58 + time * 55) % (w * 0.76));
      const y = h * 0.685;
      line(ctx, [[x - 12, y - 8], [x, y], [x - 12, y + 8]], COLORS.lime, 3);
    }
    drawCanvasCar(ctx, w * 0.49, h * 0.59, Math.min(w, h) / 650, -0.04, time, COLORS.coral);
  }

  if (activeWorld === "ice") {
    // Снежинки движутся по ветру, а горы и кристаллы остаются статичными.
    polygon(ctx, [[0, horizon], [w * 0.14, h * 0.18], [w * 0.29, horizon], [w * 0.42, h * 0.25], [w * 0.57, horizon]], "#293c40");
    polygon(ctx, [[w * 0.56, horizon], [w * 0.77, h * 0.14], [w, horizon]], "#31484e");
    for (let i = 0; i < 38; i++) {
      const x = (i * 97 + time * 44) % (w + 30) - 15;
      const y = (i * 53 + time * 21) % h;
      line(ctx, [[x, y], [x + 6, y + 3]], "rgba(244,244,237,.55)", 1);
    }
    drawPlatform(ctx, w * 0.08, h * 0.74, w * 0.84, 22, COLORS.cyan);
    for (let i = 0; i < 5; i++) {
      const x = w * (0.16 + i * 0.16);
      polygon(ctx, [[x - 13, h * 0.7], [x, h * (0.54 - (i % 2) * 0.07)], [x + 13, h * 0.7]], "rgba(101,216,249,.28)", COLORS.cyan);
    }
    for (let i = 0; i < 3; i++) {
      const x = w * 0.24 + ((time * 45 + i * 110) % (w * 0.48));
      line(ctx, [[x, h * 0.32 + i * 24], [x + 50, h * 0.32 + i * 24], [x + 41, h * 0.32 + i * 24 - 7]], COLORS.cyan, 2);
    }
    drawCanvasCar(ctx, w * 0.43, h * 0.6, Math.min(w, h) / 650, 0.035, time, COLORS.cyan);
  }

  if (activeWorld === "ruins") {
    // Парящие острова движутся с разной фазой; центральная плита периодически исчезает.
    for (let i = 0; i < 7; i++) {
      const x = w * (0.08 + (i % 4) * 0.25);
      const y = h * (0.28 + Math.floor(i / 4) * 0.4) + Math.sin(time * 0.7 + i) * 12;
      polygon(ctx, [[x, y], [x + 90, y], [x + 64, y + 47], [x + 25, y + 61]], "#4a5041", COLORS.sage);
      if (i % 2 === 0) {
        ctx.fillStyle = "#343a2e";
        ctx.fillRect(x + 25, y - 66, 15, 66);
        ctx.fillRect(x + 17, y - 72, 32, 7);
      }
    }
    const phaseVisible = Math.sin(time * 1.6) > -0.25;
    ctx.globalAlpha = phaseVisible ? 1 : 0.16 + Math.sin(time * 12) * 0.08;
    drawPlatform(ctx, w * 0.38, h * 0.65, w * 0.28, 22, COLORS.lime);
    ctx.globalAlpha = 1;
    drawPlatform(ctx, w * 0.08, h * 0.76, w * 0.24, 22, COLORS.paper);
    drawPlatform(ctx, w * 0.73, h * 0.52, w * 0.2, 22, COLORS.paper);
    drawCanvasCar(ctx, w * 0.39, h * 0.4 + Math.sin(time) * 10, Math.min(w, h) / 650, -0.12, time);
  }

  // Номер выбранного диапазона в углу сцены выглядит как игровая телеметрия.
  ctx.fillStyle = "rgba(244,244,237,.55)";
  ctx.font = '700 11px "Courier New", monospace';
  ctx.fillText(WORLDS[activeWorld].level.toUpperCase(), 20, h - 20);
}

/* ---------- Гараж: описания и векторные силуэты машин ---------- */
const CARS = {
  kozlik: {
    name: "Козлик",
    type: "Компактный задира",
    description: "Короткий, лёгкий в движении и всегда готов удивить на трамплине. Главное — вовремя поймать баланс.",
    title: "Козлик — компактная машина"
  },
  kirpich: {
    name: "Кирпич",
    type: "Тяжёлый авторитет",
    description: "Солидный вес даёт качелям почувствовать каждый килограмм. Планируй траекторию заранее и не жди мгновенных реакций.",
    title: "Кирпич — тяжёлая машина"
  },
  dylda: {
    name: "Дылда",
    type: "Длинная колёсная база",
    description: "Узкие стыки и короткие платформы требуют аккуратности. Зато уверенная посадка такой машины выглядит особенно эффектно.",
    title: "Дылда — машина с длинной колёсной базой"
  },
  buggy: {
    name: "Багги",
    type: "Рождён прыгать",
    description: "Открытая рама и трамплины — хорошая компания. Но даже багги не отменяет подготовку к правильной посадке.",
    title: "Багги — машина с открытой рамой"
  }
};

function wheelSvg(x, y, radius, accent) {
  return `<g class="wheel" transform="translate(${x} ${y})">
    <circle r="${radius}" fill="#10130f"/>
    <circle r="${radius * 0.68}" fill="#30382c" stroke="#768066" stroke-width="5"/>
    <path d="M0-${radius * 0.52}V${radius * 0.52}M-${radius * 0.52} 0H${radius * 0.52}M-${radius * 0.36}-${radius * 0.36}L${radius * 0.36} ${radius * 0.36}M${radius * 0.36}-${radius * 0.36}L-${radius * 0.36} ${radius * 0.36}" stroke="${accent}" stroke-width="6"/>
    <circle r="11" fill="#f4f4ed"/>
  </g>`;
}

// Функция собирает SVG из нескольких статических вариантов, а не загружает картинки.
function carSvgMarkup(key) {
  const data = CARS[key];
  let body = "";
  let wheels = "";

  if (key === "kozlik") {
    body = `<g class="car-body">
      <polygon fill="#d2ff00" points="149,221 179,153 256,139 292,79 421,79 481,143 554,166 578,230 531,253 179,253"/>
      <polygon fill="#a9cd09" points="149,221 179,153 292,139 292,253 179,253"/>
      <polygon fill="#efffa2" points="292,79 421,79 397,98 307,98"/>
      <polygon fill="#182118" points="309,101 395,101 433,143 289,143"/>
      <polygon fill="#65d8f9" points="309,101 352,101 347,143 289,143" opacity=".75"/>
      <polygon fill="#27331f" points="420,155 527,174 548,213 425,213"/>
      <path d="M173 222h379" stroke="#11140f" stroke-width="8"/>
      <path d="M207 169h52M470 177h51" stroke="#f4f4ed" stroke-width="7"/>
    </g>`;
    wheels = wheelSvg(237, 250, 62, "#d2ff00") + wheelSvg(494, 250, 62, "#d2ff00");
  }

  if (key === "kirpich") {
    body = `<g class="car-body">
      <polygon fill="#ff4141" points="112,231 129,107 410,107 449,65 552,65 591,142 610,235 558,261 154,261"/>
      <polygon fill="#a92e2e" points="112,231 129,107 410,107 410,261 154,261"/>
      <path d="M156 132h221M156 161h221M156 190h221" stroke="#ff8178" stroke-width="5" opacity=".65"/>
      <polygon fill="#131a16" points="461,88 537,88 561,140 439,140"/>
      <polygon fill="#65d8f9" points="461,88 500,88 492,140 439,140" opacity=".8"/>
      <polygon fill="#6c2424" points="424,156 576,156 590,218 424,218"/>
      <path d="M142 232h442" stroke="#11140f" stroke-width="10"/>
      <path d="M550 165h29" stroke="#f4f4ed" stroke-width="8"/>
    </g>`;
    wheels = wheelSvg(211, 252, 67, "#ff4141") + wheelSvg(521, 252, 67, "#ff4141");
  }

  if (key === "dylda") {
    body = `<g class="car-body">
      <polygon fill="#65d8f9" points="68,224 106,175 237,154 291,103 454,103 512,154 636,177 659,226 617,251 105,251"/>
      <polygon fill="#318da2" points="68,224 106,175 276,154 276,251 105,251"/>
      <polygon fill="#d4f7ff" points="291,103 454,103 430,119 307,119"/>
      <polygon fill="#142126" points="307,122 427,122 472,154 275,154"/>
      <path d="M343 122v32M405 122v32" stroke="#65d8f9" stroke-width="5"/>
      <polygon fill="#247285" points="293,170 598,187 617,224 293,224"/>
      <path d="M96 227h539" stroke="#11140f" stroke-width="8"/>
      <path d="M562 180h53M127 185h62" stroke="#f4f4ed" stroke-width="7"/>
      <path d="M353 172v53M476 179v46" stroke="#142126" stroke-width="4"/>
    </g>`;
    wheels = wheelSvg(166, 246, 57, "#65d8f9") + wheelSvg(561, 246, 57, "#65d8f9");
  }

  if (key === "buggy") {
    body = `<g class="car-body">
      <path d="M169 206 237 98h211l95 104M238 99l87 100 122-100M237 99l-20 116M448 99l-16 116" fill="none" stroke="#d2ff00" stroke-width="13"/>
      <polygon fill="#d2ff00" points="132,213 192,173 304,188 379,153 533,169 588,216 543,246 172,246"/>
      <polygon fill="#8da908" points="132,213 304,188 304,246 172,246"/>
      <polygon fill="#27331f" points="326,188 517,181 550,213 326,220"/>
      <path d="M267 110h132l-37 62h-95z" fill="#65d8f9" opacity=".55"/>
      <path d="M154 225h411" stroke="#11140f" stroke-width="9"/>
      <path d="M521 183h42" stroke="#f4f4ed" stroke-width="8"/>
      <path d="M212 135 152 113M459 131l69-28" stroke="#ff4141" stroke-width="7"/>
    </g>`;
    wheels = wheelSvg(202, 246, 70, "#d2ff00") + wheelSvg(526, 246, 70, "#d2ff00");
  }

  return `<title id="carSvgTitle">${data.title}</title>
    <g class="car-shadow"><ellipse cx="360" cy="302" rx="245" ry="24"/></g>
    ${body}${wheels}`;
}

const carTabs = [...document.querySelectorAll(".car-tab")];
const garagePanel = document.querySelector("#garagePanel");
const carSvg = document.querySelector("#carSvg");

function setCar(key) {
  const data = CARS[key];
  if (!data) return;

  carTabs.forEach((tab) => {
    const selected = tab.dataset.car === key;
    tab.classList.toggle("is-active", selected);
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    if (selected) garagePanel.setAttribute("aria-labelledby", tab.id);
  });

  carSvg.innerHTML = carSvgMarkup(key);
  document.querySelector("#carName").textContent = data.name;
  document.querySelector("#carType").textContent = data.type;
  document.querySelector("#carDescription").textContent = data.description;

  if (!reducedMotion.matches) {
    carSvg.animate(
      [{ opacity: 0.35, transform: "translateX(18px) scale(.97)" }, { opacity: 1, transform: "translateX(0) scale(1)" }],
      { duration: 240, easing: "ease-out" }
    );
  }
}

carTabs.forEach((tab) => tab.addEventListener("click", () => setCar(tab.dataset.car)));
addTabKeyboardNavigation(document.querySelector(".car-tabs"), ".car-tab");

/* ---------- Единый цикл отрисовки ---------- */
// Невидимые сцены не рисуются: это снижает нагрузку при прокрутке страницы.
const sceneVisibility = { hero: true, world: false };
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.target === hero) sceneVisibility.hero = entry.isIntersecting;
      if (entry.target === worldPanel) sceneVisibility.world = entry.isIntersecting;
    });
  }, { rootMargin: "100px" });
  observer.observe(hero);
  observer.observe(worldPanel);
}

let previousFrame = 0;
function renderFrame(timestamp) {
  // 40 кадров/с достаточно для декоративной сцены и оставляет ресурсы интерфейсу.
  if (timestamp - previousFrame >= 25) {
    const time = reducedMotion.matches ? 0 : timestamp / 1000;
    pointer.x += (pointer.targetX - pointer.x) * 0.08;
    pointer.y += (pointer.targetY - pointer.y) * 0.08;
    if (sceneVisibility.hero) drawHero(time);
    if (sceneVisibility.world) drawWorld(time);
    previousFrame = timestamp;
  }
  if (!reducedMotion.matches) requestAnimationFrame(renderFrame);
}

// При смене системной настройки анимации запускаем или останавливаем цикл корректно.
function restartAnimation() {
  heroSurface.resize();
  worldSurface.resize();
  previousFrame = 0;
  if (reducedMotion.matches) {
    drawHero(0);
    drawWorld(0);
  } else {
    requestAnimationFrame(renderFrame);
  }
}

if (typeof reducedMotion.addEventListener === "function") {
  reducedMotion.addEventListener("change", restartAnimation);
}
restartAnimation();
