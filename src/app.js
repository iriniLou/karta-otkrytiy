/* ===== ЛОГИКА «Карта открытий» ===== */
"use strict";

// координаты остановок на условной карте (холст 1200 × 640)
const NODES = [[170, 500], [400, 360], [640, 440], [850, 270], [1060, 150]];
const START = [60, 590], FINISH = [1150, 70];

let done = [];
let justDone = -1;

function seg(a, b) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - 40;
  return `M${a[0]} ${a[1]} Q${mx} ${my} ${b[0]} ${b[1]}`;
}

function mapSVG() {
  const pts = [START, ...NODES, FINISH];
  let route = "";
  for (let k = 0; k < pts.length - 1; k++) {
    // отрезок к остановке k+1; сплошной, если предыдущая остановка пройдена
    const solid = k === 0 || done[k - 1];
    route += `<path d="${seg(pts[k], pts[k + 1])}" class="rt ${solid ? "solid" : "dash"} ${k - 1 === justDone ? "just" : ""}"/>`;
  }
  const trees = [[90,250],[130,300],[240,200],[300,250],[260,560],[330,600],[500,560],[560,600],[470,250],[530,170],[700,560],[760,600],[930,450],[980,500],[1000,380],[1120,300],[1100,560],[1050,610],[200,140],[700,120],[620,220],[870,560]];
  const mountains = [[560,120,70],[640,100,90],[720,130,60],[300,120,60],[360,95,80],[950,330,55],[1010,300,70]];
  return `<svg viewBox="0 0 1200 640" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <defs>
      <filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .25  0 0 0 .10 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
      <radialGradient id="vign" cx="50%" cy="50%" r="70%"><stop offset="60%" stop-color="#f1e4c6" stop-opacity="0"/><stop offset="100%" stop-color="#b98d58" stop-opacity=".45"/></radialGradient>
    </defs>
    <rect width="1200" height="640" rx="24" fill="#efe2c4"/>
    <rect width="1200" height="640" rx="24" filter="url(#paper)" fill="#efe2c4"/>
    <rect width="1200" height="640" rx="24" fill="url(#vign)"/>
    <path class="river" d="M-10 300 C 150 330, 200 420, 330 450 S 520 520, 600 500 S 760 360, 880 360 S 1050 420, 1210 380"/>
    <path class="river thin" d="M600 500 C 620 580, 560 620, 580 650"/>
    <path class="river thin" d="M880 360 C 860 280, 900 200, 870 120"/>
    ${mountains.map(([x, y, s]) => `<path class="mt" d="M${x - s / 2} ${y + s * .55}L${x} ${y - s * .45}L${x + s / 2} ${y + s * .55}Z"/><path class="mt-s" d="M${x} ${y - s * .45}L${x + s / 2} ${y + s * .55}H${x + s * .1}Z"/>`).join("")}
    ${trees.map(([x, y]) => `<path class="tr" d="M${x} ${y - 22}l12 22h-24z M${x} ${y - 12}l14 24h-28z"/><path class="trunk" d="M${x} ${y + 12}v6"/>`).join("")}
    <g class="compass" transform="translate(1110 540)"><circle r="44"/><path d="M0 -50L9 0 0 50-9 0Z"/><path d="M-50 0L0 9 50 0 0-9Z" class="c2"/><text y="-56" text-anchor="middle">С</text></g>
    ${route}
    <g class="flag" transform="translate(${FINISH[0]} ${FINISH[1]})"><path d="M0 0v-46"/><path d="M0-46h30l-8 9 8 9H0z" class="${done.every(Boolean) ? "on" : ""}"/></g>
    <g class="flag start" transform="translate(${START[0]} ${START[1]})"><circle r="9"/></g>
    <text class="map-note" x="600" y="628" text-anchor="middle">Условная схема · не исторический маршрут</text>
  </svg>`;
}

function mapView(clickable) {
  const active = done.findIndex((d) => !d);
  const wrap = h("div", { class: "map", role: "group", "aria-label": "Карта экспедиции" }, h("div", { class: "map-svg", html: mapSVG() }));
  NODES.forEach(([x, y], i) => {
    const st = done[i] ? "done" : i === active ? "active" : "locked";
    const label = `Остановка ${i + 1}. ${DATA.stops[i].title}` + (done[i] ? " — пройдена" : i === active ? " — открыть" : " — пока закрыта");
    wrap.append(h("button", {
      class: "node " + st, type: "button", style: `left:${x / 12}%;top:${y / 6.4}%`,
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
