/* =========================================================
   Optika Kršev — interakcije (GSAP + Lenis)
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = typeof window.gsap !== "undefined";

  if (reduced) document.documentElement.classList.add("reduced");
  $("#year").textContent = new Date().getFullYear();

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
  }

  /* ---------- Lenis glatki skrol ---------- */
  let lenis = null;
  if (!reduced && typeof window.Lenis !== "undefined" && hasGsap) {
    lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: -70, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  };
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      if (id.length < 2) return;
      const t = $(id);
      if (!t) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(t);
      history.replaceState(null, "", id);
    });
  });

  /* ---------- Navigacija ---------- */
  const nav = $("#nav");
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle("is-scrolled", y > 40);
    nav.classList.toggle("is-hidden", y > lastY && y > 600 && !menuOpen);
    lastY = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  const burger = $(".nav__burger");
  const mmenu = $("#mobilni-meni");
  let menuOpen = false;
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Otvori meni");
    mmenu.hidden = true;
    lenis && lenis.start();
  }
  burger.addEventListener("click", () => {
    if (menuOpen) return closeMenu();
    menuOpen = true;
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Zatvori meni");
    mmenu.hidden = false;
    lenis && lenis.stop();
    if (hasGsap && !reduced) gsap.from(mmenu.children, { y: 30, opacity: 0, stagger: 0.05, duration: 0.6, ease: "power3.out" });
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeMenu());

  /* ---------- Hero sočivo ---------- */
  const stage = $("[data-lens]");
  const lens = { x: 0, y: 0, r: 0, grow: 0 };
  const baseR = () => Math.max(110, Math.min(window.innerWidth * 0.15, 220));
  const renderLens = () => {
    const r = lens.r + (Math.hypot(stage.clientWidth, stage.clientHeight) - lens.r) * lens.grow;
    stage.style.setProperty("--x", lens.x + "px");
    stage.style.setProperty("--y", lens.y + "px");
    stage.style.setProperty("--r", r + "px");
  };
  const placeLens = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    lens.x = w < 700 ? w * 0.55 : w * 0.68;
    lens.y = w < 700 ? h * 0.2 : h * 0.45;
    lens.r = baseR();
    renderLens();
  };
  placeLens();
  window.addEventListener("resize", () => { lens.r = baseR(); renderLens(); });

  let drift = null;
  if (hasGsap && !reduced) {
    const qx = gsap.quickTo(lens, "x", { duration: 0.7, ease: "power3.out", onUpdate: renderLens });
    const qy = gsap.quickTo(lens, "y", { duration: 0.7, ease: "power3.out", onUpdate: renderLens });

    // sočivo lagano "pluta" dok ga korisnik ne pomeri
    const startDrift = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      drift = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut", duration: 3.2, onUpdate: renderLens } })
        .to(lens, { x: w * (w < 700 ? 0.3 : 0.5), y: h * (w < 700 ? 0.24 : 0.35) })
        .to(lens, { x: w * (w < 700 ? 0.7 : 0.78), y: h * (w < 700 ? 0.16 : 0.55) });
    };
    let idleTimer;
    const move = (cx, cy) => {
      if (drift) { drift.kill(); drift = null; }
      const b = stage.getBoundingClientRect();
      qx(cx - b.left); qy(cy - b.top);
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => { if (!drift) startDrift(); }, 5000);
    };
    const hero = $(".hero");
    hero.addEventListener("pointermove", (e) => move(e.clientX, e.clientY));
    hero.addEventListener("touchmove", (e) => { const t = e.touches[0]; move(t.clientX, t.clientY); }, { passive: true });
    window.__startDrift = startDrift;

    // na skrol sočivo raste i cela slika postaje oštra
    gsap.to(lens, {
      grow: 1, ease: "none", onUpdate: renderLens,
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 30%", scrub: true },
    });
    gsap.to(".hero__content", {
      yPercent: -18, opacity: 0, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "20% top", end: "bottom 20%", scrub: true },
    });
  }

  /* ---------- Uvodna animacija ---------- */
  const intro = () => {
    const title = $(".hero__title");
    if (!hasGsap || reduced) { $(".loader")?.remove(); return; }
    const split = new SplitText(title, { type: "lines", mask: "lines", linesClass: "line" });
    const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
    const paths = $$(".loader .draw");
    paths.forEach((p) => { const l = p.getTotalLength(); p.style.strokeDasharray = l; p.style.strokeDashoffset = l; });
    tl.to(paths, { strokeDashoffset: 0, duration: 1, stagger: 0.12, ease: "power2.inOut" })
      .to(".loader__word", { opacity: 1, y: 0, duration: 0.6 }, "-=0.4")
      .to(".loader", { yPercent: -100, duration: 1, ease: "expo.inOut" }, "+=0.15")
      .from(".hero__img--blur", { scale: 1.25, duration: 1.8 }, "<0.2")
      .from(lens, { r: 0, duration: 1.4, onUpdate: renderLens }, "<0.3")
      .from(split.lines, { yPercent: 110, duration: 1.2, stagger: 0.1 }, "<0.1")
      .from([".hero .eyebrow", ".hero__lead", ".hero__ctas", ".hero__hint", ".nav"], { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, "<0.25")
      .add(() => { $(".loader").remove(); window.__startDrift && window.__startDrift(); });
  };
  if (document.readyState === "complete") intro();
  else window.addEventListener("load", intro);

  /* ---------- Otkrivanje sekcija na skrol ---------- */
  if (hasGsap && !reduced) {
    $$("h2.split").forEach((h) => {
      const s = new SplitText(h, { type: "lines", mask: "lines", linesClass: "line" });
      gsap.from(s.lines, {
        yPercent: 110, duration: 1.1, stagger: 0.09, ease: "expo.out",
        scrollTrigger: { trigger: h, start: "top 85%" },
      });
    });
    $$(".sec-lead, .sec-head .eyebrow, .gbadge").forEach((el) => {
      gsap.from(el, { y: 30, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } });
    });
    ScrollTrigger.batch(".card, .review, .info, .map, .sim__view, .sim__panel, .gl-card, .gl-cta, .chip", {
      start: "top 88%",
      onEnter: (els) => gsap.from(els, { y: 60, opacity: 0, duration: 1, stagger: 0.08, ease: "power3.out", overwrite: true }),
      once: true,
    });
    $$(".card--photo img").forEach((img) => {
      gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: img.parentElement, scrub: true } });
    });
    gsap.fromTo(".cta__bg", { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".cta", scrub: true } });
    gsap.from(".cta__phone", { scale: 0.85, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".cta__phone", start: "top 90%" } });
    const fw = new SplitText(".footer__word", { type: "chars" });
    gsap.from(fw.chars, { yPercent: 100, opacity: 0, stagger: 0.05, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".footer", start: "top 90%" } });

    // magnetna dugmad
    if (finePointer) {
      $$(".btn--accent, .cta__phone").forEach((b) => {
        const xTo = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
        const yTo = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          xTo((e.clientX - r.left - r.width / 2) * 0.25);
          yTo((e.clientY - r.top - r.height / 2) * 0.35);
        });
        b.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
      });
    }
  }

  /* ---------- Galerija: horizontalni skrol ---------- */
  if (hasGsap && !reduced) {
    ScrollTrigger.matchMedia({
      "(min-width: 901px)": () => {
        const pin = $(".gallery__pin");
        const movers = [$(".gallery__intro"), $(".gallery__track")];
        const dist = () => pin.scrollWidth - window.innerWidth;
        const tween = gsap.to(movers, {
          x: () => -dist(), ease: "none",
          scrollTrigger: {
            trigger: ".gallery", pin: pin, start: "top top", end: () => "+=" + dist(),
            scrub: 1, invalidateOnRefresh: true,
            onUpdate: (st) => gsap.set(".gallery__progress span", { scaleX: st.progress }),
          },
        });
        $$(".shot__img img").forEach((img) => {
          gsap.fromTo(img, { xPercent: 6 }, {
            xPercent: -6, ease: "none",
            scrollTrigger: { trigger: img.parentElement, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          });
        });
        $$(".shot").forEach((s) => {
          gsap.from(s, {
            y: 80, rotate: 2, opacity: 0.3, ease: "power2.out",
            scrollTrigger: { trigger: s, containerAnimation: tween, start: "left 100%", end: "left 60%", scrub: true },
          });
        });
      },
    });
  }

  /* ---------- Simulator vida ---------- */
  const sim = {
    view: $("#simView"), far: $(".sim__far"), near: $(".sim__near"),
    range: $("#simRange"), out: $("#simOut"), btn: $("#simGlasses"), badge: $("#simBadge"),
    title: $("#simTitle"), text: $("#simText"),
    blur: $("#astigBlur"), off: $("#astigOff"),
  };
  const CONDS = {
    kratko: {
      name: "Kratkovidost",
      text: "Blizu vidite oštro, ali sve u daljini, poput table, saobraćajnih znakova ili lica preko ulice, deluje razmazano. Najčešće se primećuje u školi i noću za volanom.",
      d: (s) => `−${(s * 4).toFixed(2)} D`,
      fx: (s) => ({ far: 12 * s, near: 0, ax: 0, ay: 0 }),
    },
    daleko: {
      name: "Dalekovidost",
      text: "Daljina je uglavnom jasna, ali tekst izbliza, telefon ili jelovnik se muti, a oči se brzo umaraju pri čitanju. Posle četrdesete se često javlja i staračka dalekovidost.",
      d: (s) => `+${(s * 3).toFixed(2)} D`,
      fx: (s) => ({ far: 1.2 * s, near: 6 * s, ax: 0, ay: 0 }),
    },
    astig: {
      name: "Astigmatizam",
      text: "Slika je razvučena u jednom pravcu, i blizu i daleko. Ivice se udvajaju, a svetla noću dobijaju „repove”. Ispravlja se cilindričnim staklima.",
      d: (s) => `cil −${(s * 2.5).toFixed(2)} D`,
      fx: (s) => ({ far: 0, near: 0, ax: 9 * s, ay: 1.2 * s }),
    },
  };
  const simState = { cond: "kratko", s: 0.6, glasses: false };
  const cur = { far: 0, near: 0, ax: 0, ay: 0 };
  const renderSim = () => {
    sim.far.style.filter = cur.far > 0.05 ? `blur(${cur.far}px)` : "none";
    sim.near.style.filter = cur.near > 0.05 ? `blur(${cur.near}px)` : "none";
    sim.blur.setAttribute("stdDeviation", `${cur.ax} ${cur.ay}`);
    sim.off.setAttribute("dx", (cur.ax * 0.9).toFixed(2));
  };
  const updateSim = (animate = true) => {
    const c = CONDS[simState.cond];
    const target = simState.glasses ? { far: 0, near: 0, ax: 0, ay: 0 } : c.fx(simState.s);
    sim.view.classList.toggle("is-astig", simState.cond === "astig");
    $$(".seg button").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.cond === simState.cond)));
    sim.title.textContent = c.name;
    sim.text.textContent = c.text;
    sim.out.textContent = simState.glasses ? "korigovano" : c.d(simState.s);
    sim.badge.textContent = simState.glasses ? "Sa naočarima" : `${c.name} · bez naočara`;
    sim.btn.setAttribute("aria-pressed", String(simState.glasses));
    sim.btn.querySelector("span").textContent = simState.glasses ? "Skinite naočare" : "Stavite naočare";
    sim.range.style.setProperty("--p", simState.s * 100 + "%");
    if (hasGsap && animate && !reduced) gsap.to(cur, { ...target, duration: simState.glasses ? 0.9 : 0.45, ease: "power3.out", onUpdate: renderSim, overwrite: true });
    else { Object.assign(cur, target); renderSim(); }
  };
  $$(".seg button").forEach((b) => b.addEventListener("click", () => {
    simState.cond = b.dataset.cond; simState.glasses = false; updateSim();
  }));
  // strelice levo/desno za radio grupu
  $(".seg").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const keys = Object.keys(CONDS);
    const i = (keys.indexOf(simState.cond) + (e.key === "ArrowRight" ? 1 : -1) + keys.length) % keys.length;
    simState.cond = keys[i]; simState.glasses = false; updateSim();
    $(`.seg [data-cond="${keys[i]}"]`).focus();
  });
  sim.range.addEventListener("input", () => {
    simState.s = sim.range.value / 100; simState.glasses = false; updateSim(false);
  });
  sim.btn.addEventListener("click", () => {
    simState.glasses = !simState.glasses;
    if (simState.glasses && hasGsap && !reduced) {
      gsap.fromTo(".sim__wipe", { opacity: 1, scale: 0.2 }, { opacity: 0, scale: 2.4, duration: 1, ease: "power2.out" });
    }
    updateSim();
  });
  updateSim(false);

  /* ---------- Ponuda: filter i uvećanje ---------- */
  const glCards = $$(".gl-card");
  $$(".chip").forEach((chip) => chip.addEventListener("click", () => {
    const f = chip.dataset.filter;
    $$(".chip").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    const show = glCards.filter((c) => f === "sve" || c.dataset.cat === f);
    const hide = glCards.filter((c) => !show.includes(c));
    $("#glGrid").classList.toggle("is-filtered", f !== "sve");
    if (hasGsap && !reduced) {
      gsap.to(hide, { opacity: 0, scale: 0.96, duration: 0.25, ease: "power2.in", onComplete: () => hide.forEach((c) => (c.hidden = true)) });
      gsap.delayedCall(hide.length ? 0.26 : 0, () => {
        show.forEach((c) => (c.hidden = false));
        gsap.fromTo(show, { opacity: 0, y: 24, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, stagger: 0.06, ease: "power3.out" });
        ScrollTrigger.refresh();
      });
    } else {
      glCards.forEach((c) => (c.hidden = !show.includes(c)));
    }
  }));

  const lb = $("#lb");
  let lbIndex = 0;
  const visibleCards = () => glCards.filter((c) => !c.hidden);
  const openLb = (card) => {
    const list = visibleCards();
    lbIndex = Math.max(0, list.indexOf(card));
    renderLb(false);
    if (typeof lb.showModal === "function") lb.showModal(); else lb.setAttribute("open", "");
    lenis && lenis.stop();
  };
  const renderLb = (animate = true) => {
    const card = visibleCards()[lbIndex];
    const img = card.querySelector("img");
    $("#lbImg").src = img.src;
    $("#lbImg").alt = img.alt;
    $("#lbTitle").textContent = card.querySelector(".gl-card__title").textContent;
    $("#lbTag").textContent = card.querySelector(".gl-card__tag").textContent;
    if (hasGsap && animate && !reduced) gsap.fromTo(".lb__fig", { opacity: 0, x: 20 }, { opacity: 1, x: 0, duration: 0.4, ease: "power3.out" });
  };
  const stepLb = (d) => {
    const n = visibleCards().length;
    lbIndex = (lbIndex + d + n) % n;
    renderLb();
  };
  glCards.forEach((c) => c.querySelector(".gl-card__btn").addEventListener("click", () => openLb(c)));
  $(".lb__close").addEventListener("click", () => lb.close());
  $(".lb__prev").addEventListener("click", () => stepLb(-1));
  $(".lb__next").addEventListener("click", () => stepLb(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
  lb.addEventListener("close", () => lenis && lenis.start());
  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") stepLb(1);
    if (e.key === "ArrowLeft") stepLb(-1);
  });
  let touchX = null;
  lb.addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) stepLb(dx < 0 ? 1 : -1);
    touchX = null;
  });

  /* ---------- Radno vreme: otvoreno sada? ---------- */
  const HOURS = { 0: null, 1: [8, 19], 2: [8, 19], 3: [8, 19], 4: [8, 19], 5: [8, 19], 6: [8, 14] };
  const DAY_NAMES = ["nedelju", "ponedeljak", "utorak", "sredu", "četvrtak", "petak", "subotu"];
  const updateStatus = () => {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Belgrade", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
    const wd = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[parts.find((p) => p.type === "weekday").value];
    const h = +parts.find((p) => p.type === "hour").value % 24;
    const m = +parts.find((p) => p.type === "minute").value;
    const now = h + m / 60;
    const today = HOURS[wd];
    const status = $("#status"), txt = $("#statusText");
    $$("#hours div").forEach((r) => r.classList.toggle("is-today", r.dataset.days.split(",").map(Number).includes(wd)));
    if (today && now >= today[0] && now < today[1]) {
      status.className = "status is-open";
      txt.textContent = `Sada radimo, do ${today[1]}:00 h`;
    } else {
      status.className = "status is-closed";
      let d = wd, add = 0;
      if (today && now < today[0]) { txt.textContent = `Trenutno zatvoreno, otvaramo danas u 0${today[0]}:00 h`; return; }
      do { d = (d + 1) % 7; add++; } while (!HOURS[d]);
      const when = add === 1 ? "sutra" : `u ${DAY_NAMES[d]}`;
      txt.textContent = `Trenutno zatvoreno, otvaramo ${when} u 0${HOURS[d][0]}:00 h`;
    }
  };
  updateStatus();
  setInterval(updateStatus, 60000);

  window.addEventListener("load", () => hasGsap && ScrollTrigger.refresh());
})();
