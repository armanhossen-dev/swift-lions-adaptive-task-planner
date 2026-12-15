// AdaptiveTask.ai — Vanilla JS controller
// Reads window.SITE_DATA from data.js; no localStorage; respects prefers-reduced-motion.

(function () {
  const data = window.SITE_DATA;
  if (!data) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Hero word-by-word reveal
  const headlineEl = document.getElementById("hero-headline");
  if (headlineEl) {
    const raw = headlineEl.textContent.trim();
    const accentWords = new Set(["History-Aware", "Personalized", "Distraction-Aware"]);
    headlineEl.innerHTML = raw
      .split(/\s+/)
      .map((word, idx) => {
        const cls = accentWords.has(word) ? "word-reveal serif-italic" : "word-reveal";
        const delay = reducedMotion ? 0 : idx * 60;
        return `<span class="${cls}" style="animation-delay:${delay}ms">${word}</span>`;
      })
      .join(" ");
  }

  // 2. Rotating word cycle (Perceive, Learn, Plan, Adapt)
  const cycleEl = document.getElementById("cycle-word");
  const cycleWords = ["Perceive", "Learn", "Plan", "Adapt"];
  let cycleIdx = 0;
  if (cycleEl && !reducedMotion) {
    setInterval(() => {
      cycleEl.style.opacity = "0";
      cycleEl.style.transform = "translateY(-100%)";
      setTimeout(() => {
        cycleIdx = (cycleIdx + 1) % cycleWords.length;
        cycleEl.textContent = cycleWords[cycleIdx];
        cycleEl.style.transform = "translateY(0)";
        cycleEl.style.opacity = "1";
      }, 220);
    }, 2200);
  }

  // 3. Weighted overall progress calculation
  const totalWeight = data.phases.reduce((sum, p) => sum + p.weight, 0) || 100;
  const weightedDone = data.phases.reduce((sum, p) => sum + (p.weight * p.done) / 100, 0);
  const overallPct = Math.round((weightedDone / totalWeight) * 100);

  const ringPct = document.getElementById("progress-ring-pct");
  const ringCircle = document.getElementById("progress-ring-circle");
  if (ringPct && ringCircle) {
    const r = 50;
    const c = 2 * Math.PI * r;
    ringCircle.style.strokeDasharray = `${c}`;
    ringCircle.style.strokeDashoffset = `${c * (1 - overallPct / 100)}`;
    ringPct.textContent = `${overallPct}%`;
  }

  const barPct = document.getElementById("progress-bar-pct");
  const barFill = document.getElementById("progress-bar-fill");
  if (barPct && barFill) {
    barPct.textContent = `${overallPct}%`;
    barFill.style.width = `${overallPct}%`;
  }

  // 4. Render 11-phase timeline
  const timelineEl = document.getElementById("roadmap-timeline");
  if (timelineEl) {
    timelineEl.innerHTML = data.phases
      .map((phase, i) => {
        let badge = `<span class="badge badge-idle">Not started</span>`;
        if (phase.done >= 100) badge = `<span class="badge badge-done">Done</span>`;
        else if (phase.done > 0) badge = `<span class="badge badge-active">In progress</span>`;

        return `
          <article class="timeline-item">
            <div>
              <h3>${i + 1}. ${phase.name}</h3>
              <p class="mono" style="font-size:0.78rem;color:var(--muted);">Weight ${phase.weight}% · ${phase.done}% complete</p>
            </div>
            ${badge}
          </article>
        `;
      })
      .join("");
  }

  // 5. Render Documentation table + filters
  const docsTbody = document.getElementById("docs-tbody");
  const filterBtns = document.querySelectorAll(".filter-btn");

  function renderDocs(filter) {
    if (!docsTbody) return;
    const rows = data.docs.filter((d) => {
      if (filter === "done") return d.done >= 100;
      if (filter === "pending") return d.done < 100;
      return true;
    });
    docsTbody.innerHTML = rows
      .map((doc) => {
        const isDone = doc.done >= 100;
        const badge = isDone
          ? `<span class="badge badge-done">Done</span>`
          : doc.done > 0
          ? `<span class="badge badge-active">In progress</span>`
          : `<span class="badge badge-idle">Not started</span>`;
        return `
          <tr>
            <td><input type="checkbox" ${isDone ? "checked" : ""} disabled aria-label="${doc.name} complete" /> ${doc.name}</td>
            <td>${badge}</td>
            <td class="mono">${doc.done}%</td>
          </tr>
        `;
      })
      .join("");
  }

  renderDocs("all");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderDocs(btn.dataset.filter || "all");
    });
  });

  // 6. Render Skills grid + average score
  const skillsGrid = document.getElementById("skills-grid");
  const skillsAvg = document.getElementById("skills-avg");
  if (skillsGrid && data.skills.length) {
    const avg = Math.round(data.skills.reduce((s, k) => s + k.current, 0) / data.skills.length);
    if (skillsAvg) skillsAvg.textContent = `${avg}%`;

    skillsGrid.innerHTML = data.skills
      .map((skill) => {
        const reached = skill.current >= skill.goal;
        const badge = reached
          ? `<span class="badge badge-done">Goal reached</span>`
          : `<span class="badge badge-idle">Learning</span>`;
        return `
          <article class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
              <h3>${skill.name}</h3>
              ${badge}
            </div>
            <div class="bar-track" role="progressbar" aria-valuenow="${skill.current}" aria-valuemin="0" aria-valuemax="100">
              <div class="bar-fill" style="width:${skill.current}%;"></div>
            </div>
            <p class="mono" style="font-size:0.78rem;margin-top:8px;">${skill.current}% current · ${skill.goal}% goal</p>
          </article>
        `;
      })
      .join("");
  }

  // 7. Card hover spotlight
  document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // 8. Hero container-scroll tilt reveal
  const heroFrame = document.getElementById("hero-tilt-frame");
  if (heroFrame && !reducedMotion) {
    const updateTilt = () => {
      const rect = heroFrame.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, 1 - rect.top / window.innerHeight));
      heroFrame.style.setProperty("--tilt", `${(1 - progress) * 10}deg`);
      heroFrame.style.setProperty("--scale", `${0.95 + progress * 0.05}`);
    };
    window.addEventListener("scroll", updateTilt, { passive: true });
    updateTilt();
  }

  // 9. Mono label subtle scramble (< 600ms) on first reveal
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  function scrambleText(el) {
    const target = el.dataset.text || el.textContent;
    el.dataset.text = target;
    let frame = 0;
    const totalFrames = 14;
    const timer = setInterval(() => {
      el.textContent = target
        .split("")
        .map((ch, i) => (ch === " " || i < (frame / totalFrames) * target.length ? ch : chars[Math.floor(Math.random() * chars.length)]))
        .join("");
      frame++;
      if (frame > totalFrames) {
        el.textContent = target;
        clearInterval(timer);
      }
    }, 35);
  }

  // 10. IntersectionObserver for fade-up & mono scramble
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            entry.target.querySelectorAll(".scramble").forEach(scrambleText);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }

  // 11. In-memory theme toggle + mobile menu
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const isLight = document.body.classList.toggle("theme-light");
      themeBtn.setAttribute("aria-pressed", String(isLight));
      themeBtn.textContent = isLight ? "Dark" : "Light";
    });
  }

  const menuBtn = document.getElementById("menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      const open = mobileMenu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileMenu.classList.remove("open");
        menuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }
})();
