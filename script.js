// Renders all dynamic sections from window.PROJECT_DATA (data.js)
// No localStorage; theme state is kept in memory only.

(function () {
  const data = window.PROJECT_DATA;
  if (!data) return;

  // 1. Compute weighted overall progress
  const totalWeight = data.phases.reduce((sum, p) => sum + p.weight, 0) || 100;
  const weightedSum = data.phases.reduce((sum, p) => sum + (p.weight * p.done) / 100, 0);
  const overallPct = Math.round((weightedSum / totalWeight) * 100);

  // Update Hero Progress Ring
  const ringPctEl = document.getElementById("hero-ring-pct");
  const ringCircle = document.getElementById("hero-ring-circle");
  if (ringPctEl && ringCircle) {
    const r = 56;
    const circumference = 2 * Math.PI * r;
    ringCircle.style.strokeDasharray = `${circumference}`;
    ringCircle.style.strokeDashoffset = `${circumference * (1 - overallPct / 100)}`;
    ringPctEl.textContent = `${overallPct}%`;
  }

  // Update Roadmap Overall Bar
  const overallLabel = document.getElementById("roadmap-overall-pct");
  const overallBar = document.getElementById("roadmap-overall-bar");
  if (overallLabel && overallBar) {
    overallLabel.textContent = `${overallPct}%`;
    overallBar.style.width = `${overallPct}%`;
  }

  // 2. Render 11-phase Roadmap
  const roadmapEl = document.getElementById("roadmap-list");
  if (roadmapEl) {
    roadmapEl.innerHTML = data.phases
      .map((phase, idx) => {
        let badgeClass = "badge-upcoming";
        let statusText = "Upcoming";
        if (phase.done >= 100) {
          badgeClass = "badge-done";
          statusText = "Done";
        } else if (phase.done > 0) {
          badgeClass = "badge-progress";
          statusText = "In progress";
        }
        return `
          <article class="timeline-item">
            <div>
              <h3>${idx + 1}. ${phase.name}</h3>
              <p class="timeline-meta">Weight: ${phase.weight}% · Completed: ${phase.done}%</p>
            </div>
            <span class="badge ${badgeClass}">${statusText}</span>
          </article>
        `;
      })
      .join("");
  }

  // 3. Render Documentation Tracker + Filter
  const docsBody = document.getElementById("docs-tbody");
  const filterBtns = document.querySelectorAll(".filter-btn");

  function renderDocs(filter) {
    if (!docsBody) return;
    const filtered = data.docs.filter((doc) => {
      if (filter === "done") return doc.done >= 100;
      if (filter === "pending") return doc.done < 100;
      return true;
    });

    docsBody.innerHTML = filtered
      .map((doc) => {
        const badgeClass =
          doc.done >= 100 ? "badge-done" : doc.done > 0 ? "badge-progress" : "badge-upcoming";
        const status = doc.done >= 100 ? "Done" : doc.done > 0 ? "In progress" : "Pending";
        return `
          <tr>
            <td>${doc.name}</td>
            <td><span class="badge ${badgeClass}">${status}</span></td>
            <td>${doc.done}%</td>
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

  // 4. Render Skills Tracker + Average Score
  const skillsGrid = document.getElementById("skills-grid");
  const skillsAvgEl = document.getElementById("skills-avg");

  if (skillsGrid && data.skills.length) {
    const avg = Math.round(
      data.skills.reduce((sum, s) => sum + s.current, 0) / data.skills.length
    );
    if (skillsAvgEl) skillsAvgEl.textContent = `${avg}%`;

    skillsGrid.innerHTML = data.skills
      .map((skill) => {
        const learned = skill.current >= skill.target;
        return `
          <article class="card">
            <div class="skill-head">
              <h3>${skill.name}</h3>
              <label class="skill-check">
                <input type="checkbox" ${learned ? "checked" : ""} disabled aria-label="${skill.name} learned" />
                <span>${learned ? "Learned" : "Target " + skill.target + "%"}</span>
              </label>
            </div>
            <div class="skill-track" role="progressbar" aria-valuenow="${skill.current}" aria-valuemin="0" aria-valuemax="100">
              <div class="skill-fill" style="width: ${skill.current}%;"></div>
            </div>
            <p>${skill.current}% current · ${skill.target}% target</p>
          </article>
        `;
      })
      .join("");
  }

  // 5. Light / Dark theme toggle (in memory only)
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const isLight = document.body.classList.toggle("theme-light");
      themeBtn.setAttribute("aria-pressed", String(isLight));
      themeBtn.textContent = isLight ? "Dark" : "Light";
    });
  }

  // 6. Mobile hamburger menu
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

  // 7. Scroll fade-up observer
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("visible"));
  }
})();
