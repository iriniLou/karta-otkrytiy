/* ===== ЛОГИКА «Карта открытий» ===== */
"use strict";

// остановки и отрезки маршрута на условной карте (холст 1600 × 1000, слои от дизайнера)
const NODES = [[145, 735], [410, 570], [690, 465], [1010, 350], [1400, 240]];
const SEGS = [
  "M145 735 C251 680 309 610 410 570",
  "M410 570 C522 515 584 505 690 465",
  "M690 465 C818 410 888 390 1010 350",
  "M1010 350 C1166 295 1252 280 1400 240"
];

let done = [];
let justDone = -1;

function mapSVG() {
  // отрезок k ведёт от остановки k к k+1 и становится сплошным, когда остановка k пройдена
  const route = SEGS.map((d, k) => `<path d="${d}" class="rt ${done[k] ? "solid" : "dash"} ${k === justDone ? "just" : ""}"/>`).join("");
  return `<svg viewBox="0 0 1600 1000" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <image href="img/map-bg.svg" width="1600" height="1000"/>
    ${route}
    <text class="map-note" x="800" y="958" text-anchor="middle">Условная схема · не исторический маршрут</text>
  </svg>`;
}

function mapView(clickable) {
  const active = done.findIndex((d) => !d);
  const wrap = h("div", { class: "map", role: "group", "aria-label": "Карта экспедиции" }, h("div", { class: "map-svg", html: mapSVG() }));
  NODES.forEach(([x, y], i) => {
    const st = done[i] ? "done" : i === active ? "active" : "locked";
    const label = `Остановка ${i + 1}. ${DATA.stops[i].title}` + (done[i] ? " — пройдена" : i === active ? " — открыть" : " — пока закрыта");
    wrap.append(h("button", {
      class: "node " + st, type: "button", style: `left:${x / 16}%;top:${y / 10}%`,
      disabled: !(clickable && st === "active"), "aria-label": label,
      onclick: () => stopScreen(i)
    },
      h("span", { class: "dot", "aria-hidden": "true" }, done[i] ? "✓" : i + 1),
      h("span", { class: "nlabel", "aria-hidden": "true" }, DATA.stops[i].title)
    ));
  });
  return wrap;
}

function discoveries() {
  return h("ol", { class: "disc" }, DATA.stops.map((s, i) =>
    h("li", { class: done[i] ? "on" : "" }, h("span", { class: "n" }, done[i] ? "✓" : i + 1), done[i] ? s.discovery : "…")));
}

function header() {
  document.getElementById("progress").textContent = `Открытий: ${done.filter(Boolean).length} из ${DATA.stops.length}`;
}

/* ---------- экраны ---------- */
function startScreen() {
  done = DATA.stops.map(() => false);
  justDone = -1;
  header();
  show(h("section", { class: "screen" },
    h("div", { class: "start-grid" },
      h("div", { class: "hero" },
        h("h2", {}, DATA.start.heading),
        h("p", { class: "lead" }, DATA.start.text),
        h("p", { class: "note" }, DATA.start.note),
        h("div", { class: "actions" }, h("button", { class: "btn big", type: "button", onclick: () => mapScreen() }, DATA.start.button + " →"))
      ),
      mapView(false)
    )
  ));
}

function mapScreen() {
  header();
  const all = done.every(Boolean);
  const active = done.findIndex((d) => !d);
  const scr = h("section", { class: "screen" },
    h("div", { class: "map-head" },
      h("h2", {}, all ? "Маршрут пройден!" : `Остановка ${active + 1}: «${DATA.stops[active].title}»`),
      all ? h("button", { class: "btn", type: "button", onclick: finalScreen }, "К итогам →")
          : h("button", { class: "btn", type: "button", onclick: () => stopScreen(active) }, "Открыть остановку →")
    ),
    mapView(true),
    discoveries()
  );
  show(scr);
  justDone = -1;
}

function backToMap(i, actions) {
  done[i] = true;
  justDone = i;
  header();
  actions.append(h("button", { class: "btn", type: "button", onclick: mapScreen }, "Вернуться к карте →"));
  actions.querySelector("button:last-child").focus();
}

function stopScreen(i) {
  const s = DATA.stops[i];
  const actions = h("div", { class: "actions" });
  let left, right;
  const head = [h("p", { class: "kicker" }, `Остановка ${i + 1} из ${DATA.stops.length}`), h("h2", { class: "st-title" }, s.title)];

  if (s.type === "quiz") {
    left = figure(s.img, s.alt);
    right = h("div", { class: "panel" }, head, questionBlock(s, { onSolved: () => backToMap(i, actions) }), actions);
  }

  if (s.type === "source") {
    left = h("div", { class: "visual-col" },
      figure(s.img, s.alt, s.caption, true),
      h("div", { class: "transcript" }, h("b", {}, "Фрагмент в современной орфографии:"), h("p", {}, s.transcript)));
    const fb = h("div", { class: "feedback", "aria-live": "polite" });
    const picked = new Set();
    const list = h("ul", { class: "options" });
    const btns = s.options.map((t, j) => {
      const b = h("button", { class: "opt", type: "button", "aria-pressed": "false",
        onclick: () => { picked.has(j) ? picked.delete(j) : picked.add(j); b.setAttribute("aria-pressed", String(picked.has(j))); b.querySelector(".mark").textContent = picked.has(j) ? "☑" : "☐"; check.disabled = picked.size === 0; } },
        h("span", { class: "letter", "aria-hidden": "true" }, LETTERS[j]),
        h("span", { class: "txt" }, t),
        h("span", { class: "mark", "aria-hidden": "true" }, "☐"));
      list.append(h("li", {}, b));
      return b;
    });
    const check = h("button", { class: "btn", type: "button", disabled: true, onclick: () => {
      const ok = picked.size === s.correctSet.length && s.correctSet.every((k) => picked.has(k));
      if (ok) {
        btns.forEach((b, j) => { b.disabled = true; if (picked.has(j)) b.classList.add("is-correct"); else b.classList.add("is-dim"); });
        check.remove();
        fb.className = "feedback ok";
        fb.replaceChildren(h("div", { class: "fb-title" }, "✓ Верно: А, Б, В"), h("p", {}, s.okText));
        fb.after(h("div", { class: "discuss" }, h("b", {}, "Обсудите устно: "), s.discuss));
        announce("Верно. " + s.okText);
        backToMap(i, actions);
      } else {
        fb.className = "feedback bad";
        fb.replaceChildren(h("div", { class: "fb-title" }, "✗ Не совсем так"), h("p", {}, s.badText));
        announce(s.badText);
      }
    } }, "Проверить");
    actions.append(check);
    right = h("div", { class: "panel" }, head, h("p", { class: "situation" }, s.intro), h("h3", { class: "question" }, s.question), list, fb, actions);
  }

  if (s.type === "maps") {
    left = h("div", { class: "visual-col maps" }, s.maps.map((m) => figure(m.img, m.alt, m.caption, true)));
    right = h("div", { class: "panel" }, head, h("p", { class: "situation" }, s.intro),
      questionBlock(s, { onSolved: () => backToMap(i, actions) }), actions);
  }

  document.getElementById("progress").textContent = `Остановка ${i + 1} из ${DATA.stops.length}`;
  show(h("section", { class: "screen" }, h("div", { class: "split" }, left, right)));
}

function finalScreen() {
  header();
  show(h("section", { class: "screen" },
    h("div", { class: "hero" },
      h("h2", {}, DATA.final.heading),
      h("img", { class: "fin-map", src: "img/map-done.svg", alt: "Условная карта с полностью пройденным маршрутом" }),
      discoveries(),
      h("p", { class: "final-msg" }, "«" + DATA.final.text + "»"),
      h("p", { class: "class-q" }, h("b", {}, "Вопрос: "), DATA.final.question),
      h("div", { class: "actions" },
        h("button", { class: "btn ghost", type: "button", onclick: mapScreen }, "К карте"),
        restartButton(startScreen, "Начать заново"))
    )
  ));
}

document.getElementById("title").firstChild.textContent = DATA.title;
document.getElementById("subtitle").textContent = DATA.subtitle;
document.getElementById("restart").append(restartButton(startScreen));
startScreen();
