/**
 * Job Notification Tracker — Route skeleton
 * Hash-based routes. Premium app shell only.
 */

(function () {
  function getRoute() {
    var hash = window.location.hash.slice(1).replace(/^\/+|\/+$/g, "") || "";
    return hash;
  }

  function setActiveLink(route) {
    var links = document.querySelectorAll(".kds-app-nav__link");
    links.forEach(function (link) {
      var linkRoute = link.getAttribute("data-route");
      link.classList.toggle("is-active", linkRoute === route);
    });
  }

  function renderLanding() {
    return renderAnalysis(); // Use the form as the main entry point
  }

  function renderDashboard() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Dashboard</h1>' +
      '<div id="dashboard-banner"></div>' +
      '<div class="kds-filter-bar" aria-label="Filter jobs">' +
      '<input type="search" id="filter-keyword" class="kds-input kds-filter-bar__input" placeholder="Keyword (title or company)" />' +
      '<select id="filter-status" class="kds-input kds-filter-bar__select"><option value="">All Statuses</option><option value="Not Applied">Not Applied</option><option value="Applied">Applied</option><option value="Rejected">Rejected</option><option value="Selected">Selected</option></select>' +
      '<select id="filter-location" class="kds-input kds-filter-bar__select"><option value="">Location</option></select>' +
      '<select id="filter-mode" class="kds-input kds-filter-bar__select"><option value="">Mode</option><option value="Remote">Remote</option><option value="Hybrid">Hybrid</option><option value="Onsite">Onsite</option></select>' +
      '<select id="filter-experience" class="kds-input kds-filter-bar__select"><option value="">Experience</option><option value="Fresher">Fresher</option><option value="0-1">0-1</option><option value="1-3">1-3</option><option value="3-5">3-5</option></select>' +
      '<select id="filter-source" class="kds-input kds-filter-bar__select"><option value="">Source</option><option value="LinkedIn">LinkedIn</option><option value="Naukri">Naukri</option><option value="Indeed">Indeed</option></select>' +
      '<select id="filter-sort" class="kds-input kds-filter-bar__select"><option value="latest">Latest</option><option value="match">Match score</option><option value="salary">Salary</option><option value="company">Company</option></select>' +
      '<label class="kds-filter-bar__toggle"><input type="checkbox" id="filter-show-matches" class="kds-filter-bar__toggle-input" />' +
      '<span class="kds-filter-bar__toggle-label">Show only jobs above my threshold</span></label>' +
      '</div>' +
      '<div id="job-cards" class="kds-job-cards"></div>' +
      '</div>'
    );
  }

  function renderSettings() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Settings</h1>' +
      '<p class="kds-app-placeholder__subtext">Set your preferences to activate deterministic matching.</p>' +
      '<form id="preferences-form" class="kds-settings-form" aria-label="Preferences">' +
      '<div class="kds-settings-form__field">' +
      '<label for="pref-role-keywords" class="kds-settings-form__label">Role keywords</label>' +
      '<input type="text" id="pref-role-keywords" class="kds-input" placeholder="e.g. SDE Intern, React, Backend" />' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<label for="pref-locations" class="kds-settings-form__label">Preferred locations</label>' +
      '<select id="pref-locations" class="kds-input" multiple></select>' +
      '<small class="kds-small">Use Ctrl / Cmd to select multiple.</small>' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<span class="kds-settings-form__label">Preferred mode</span>' +
      '<div class="kds-settings-form__modes">' +
      '<label><input type="checkbox" value="Remote" class="kds-settings-form__mode-input" /> Remote</label>' +
      '<label><input type="checkbox" value="Hybrid" class="kds-settings-form__mode-input" /> Hybrid</label>' +
      '<label><input type="checkbox" value="Onsite" class="kds-settings-form__mode-input" /> Onsite</label>' +
      '</div>' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<label for="pref-experience" class="kds-settings-form__label">Experience level</label>' +
      '<select id="pref-experience" class="kds-input">' +
      '<option value="">Any</option>' +
      '<option value="Fresher">Fresher</option>' +
      '<option value="0-1">0-1</option>' +
      '<option value="1-3">1-3</option>' +
      '<option value="3-5">3-5</option>' +
      '</select>' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<label for="pref-skills" class="kds-settings-form__label">Skills</label>' +
      '<input type="text" id="pref-skills" class="kds-input" placeholder="e.g. Java, SQL, React" />' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<label for="pref-min-score" class="kds-settings-form__label">Minimum match score</label>' +
      '<input type="range" id="pref-min-score" min="0" max="100" step="5" value="40" />' +
      '<div class="kds-settings-form__slider-label">Current threshold: <span id="pref-min-score-value">40</span></div>' +
      '</div>' +
      '<div class="kds-settings-form__actions">' +
      '<button type="submit" class="kds-btn kds-btn--primary">Save preferences</button>' +
      '</div>' +
      '</form>' +
      '</div>'
    );
  }

  function renderSaved() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Saved</h1>' +
      '<div id="saved-cards-wrap">' +
      '<div id="saved-cards" class="kds-job-cards"></div>' +
      '<div id="saved-empty" class="kds-empty" style="display:none">' +
      '<p class="kds-empty__message">No saved jobs yet. Save roles from your dashboard or digest to see them here.</p>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function renderDigest() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Digest</h1>' +
      '<p class="kds-app-placeholder__subtext">Your 9AM email-style digest, generated from your preferences.</p>' +
      '<div id="digest-note" class="kds-small">Demo Mode: Daily 9AM trigger simulated manually.</div>' +
      '<div class="kds-digest-actions">' +
      '<button type="button" id="digest-generate" class="kds-btn kds-btn--primary">Generate Today\'s 9AM Digest (Simulated)</button>' +
      '<button type="button" id="digest-copy" class="kds-btn kds-btn--secondary">Copy Digest to Clipboard</button>' +
      '<button type="button" id="digest-email" class="kds-btn kds-btn--secondary">Create Email Draft</button>' +
      '</div>' +
      '<div id="digest-content" class="kds-digest">' +
      '<div id="digest-message" class="kds-empty">' +
      '<p class="kds-empty__message">Your daily digest will appear here once preferences are set and jobs are matched.</p>' +
      '</div>' +
      '<div id="digest-header" class="kds-digest__header" style="display:none">' +
      '<h2 class="kds-digest__title">Top 10 Jobs For You — 9AM Digest</h2>' +
      '<p class="kds-digest__subtext"><span id="digest-date"></span></p>' +
      '</div>' +
      '<div id="digest-list" class="kds-digest__list"></div>' +
      '<div id="digest-status-section" style="margin-top: 3rem; display: none;">' +
      '<h2 class="kds-digest__title">Recent Status Updates</h2>' +
      '<div id="digest-status-list" class="kds-digest__list"></div>' +
      '</div>' +
      '<div id="digest-footer" class="kds-digest__footer" style="display:none">' +
      '<p class="kds-digest__footer-text">This digest was generated based on your preferences.</p>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  function renderProofPage() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Project 1 — Proof of Build</h1>' +
      '<p class="kds-app-placeholder__subtext">Finalize your Job Notification Tracker submission.</p>' +
      '<div id="proof-content" style="margin-top: var(--space-4);">' +
      '<!-- Populated by app.js -->' +
      '</div>' +
      '</div>'
    );
  }

  function renderAnalysis() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Placement Analysis</h1>' +
      '<p class="kds-app-placeholder__subtext">Analyze any Job Description to generate a tailored preparation plan.</p>' +
      '<form id="analysis-form" class="kds-settings-form" style="margin-top: var(--space-4);">' +
      '<div class="kds-settings-form__field">' +
      '<label for="analysis-company" class="kds-settings-form__label">Company Name</label>' +
      '<input type="text" id="analysis-company" class="kds-input" placeholder="e.g. Google, Amazon" />' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<label for="analysis-role" class="kds-settings-form__label">Role</label>' +
      '<input type="text" id="analysis-role" class="kds-input" placeholder="e.g. Software Development Engineer" />' +
      '</div>' +
      '<div class="kds-settings-form__field">' +
      '<label for="analysis-jd" class="kds-settings-form__label">Job Description</label>' +
      '<textarea id="analysis-jd" class="kds-input" style="min-height: 200px;" placeholder="Paste the job description here..." required></textarea>' +
      '<div id="jd-warning" class="kds-small" style="color:var(--color-warning); margin-top:4px; display:none;">' +
      'This JD is too short to analyze deeply. Paste full JD for better output.' +
      '</div>' +
      '</div>' +
      '<div class="kds-settings-form__actions">' +
      '<button type="submit" class="kds-btn kds-btn--primary">Analyze Readiness</button>' +
      '</div>' +
      '</form>' +
      '</div>'
    );
  }

  function renderHistory() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Analysis History</h1>' +
      '<p class="kds-app-placeholder__subtext">Review your past placement analyses and preparation plans.</p>' +
      '<div id="history-list" class="kds-history-list" style="margin-top: var(--space-4);">' +
      '<!-- Populated by app.js -->' +
      '</div>' +
      '<div id="history-empty" class="kds-empty" style="display:none">' +
      '<p class="kds-empty__message">No history yet. Start by analyzing a job description.</p>' +
      '</div>' +
      '</div>'
    );
  }

  function renderResults() {
    return (
      '<div class="kds-app-placeholder">' +
      '<div id="results-content">' +
      '<!-- Populated by app.js -->' +
      '</div>' +
      '</div>'
    );
  }

  function render(route) {
    var main = document.getElementById("app-content");
    if (!main) return;
    var normalized = route || "landing";
    var html = "";
    switch (normalized) {
      case "":
      case "landing":
        html = renderLanding();
        break;
      case "dashboard":
        html = renderDashboard();
        break;
      case "settings":
        html = renderSettings();
        break;
      case "saved":
        html = renderSaved();
        break;
      case "digest":
        html = renderDigest();
        break;
      case "proof":
        html = renderProof();
        break;
      case "analysis":
        html = renderAnalysis();
        break;
      case "history":
        html = renderHistory();
        break;
      case "results":
        html = renderResults();
        break;
      case "jt/07-test":
        html = renderTestChecklist();
        break;
      case "jt/08-ship":
        html = renderShip();
        break;
      case "jt/proof":
        html = renderProofPage();
        break;
      default:
        html = renderDashboard();
        normalized = "dashboard";
    }
    main.innerHTML = html;
    setActiveLink(route);
    if (typeof window.onRouteRendered === "function") {
      window.onRouteRendered(normalized);
    }
  }

  function renderTestChecklist() {
    return (
      '<div class="kds-app-placeholder">' +
      '<h1>Test Checklist</h1>' +
      '<p class="kds-app-placeholder__subtext">Verify system stability before shipping.</p>' +
      '<div id="test-header" class="kds-test-header">' +
      '<!-- Populated by app.js -->' +
      '</div>' +
      '<div id="test-list" class="kds-checklist">' +
      '<!-- Populated by app.js -->' +
      '</div>' +
      '<div style="margin-top: 2rem;">' +
      '<button type="button" id="test-reset" class="kds-btn kds-btn--secondary">Reset Test Status</button>' +
      '</div>' +
      '</div>'
    );
  }

  function renderShip() {
    var locked = true;
    try {
      var storeChecklist = localStorage.getItem("jnt_test_checklist");
      var storeArtifacts = localStorage.getItem("jnt_proof_artifacts");
      var checklistOk = false;
      var artifactsOk = false;

      if (storeChecklist) {
        var data = JSON.parse(storeChecklist);
        if (Array.isArray(data) && data.length === 10 && data.every(function (x) { return x === true })) {
          checklistOk = true;
        }
      }

      if (storeArtifacts) {
        var arts = JSON.parse(storeArtifacts);
        if (arts.lovable && arts.github && arts.deploy &&
          arts.lovable.startsWith("http") && arts.github.startsWith("http") && arts.deploy.startsWith("http")) {
          artifactsOk = true;
        }
      }

      if (checklistOk && artifactsOk) {
        locked = false;
      }
    } catch (e) { }

    if (locked) {
      return (
        '<div class="kds-app-placeholder">' +
        '<div class="kds-ship-locked">' +
        '<div class="kds-ship-locked__icon">🔒</div>' +
        '<h1>Ship Locked</h1>' +
        '<p class="kds-app-placeholder__subtext">Resolve all 10 checklist items and provide all 3 artifacts to fully unlock the shipping route.</p>' +
        '<div style="display:flex; gap: 1rem; justify-content:center; margin-top: var(--space-3)">' +
        '<a href="#/jt/07-test" class="kds-btn kds-btn--secondary">Checklist</a>' +
        '<a href="#/jt/proof" class="kds-btn kds-btn--secondary">Provide Proof</a>' +
        '</div>' +
        '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="kds-app-placeholder">' +
      '<div class="kds-ship-success">' +
      '<div class="kds-ship-success__icon">🚀</div>' +
      '<h1>Ready to Ship</h1>' +
      '<p class="kds-app-placeholder__subtext">All tests passed and artifacts saved. System is stable and ready for deployment.</p>' +
      '<div style="margin-top: var(--space-4); color: var(--color-success); font-weight:500;">Project 1 Shipped Successfully.</div>' +
      '</div>' +
      '</div>'
    );
  }

  function syncFromHash() {
    var route = getRoute();
    if (route === "" && !window.location.hash) {
      window.location.hash = "#/";
      return;
    }
    render(route);
  }

  function initHamburger() {
    var toggle = document.querySelector(".kds-app-nav__toggle");
    var links = document.querySelector(".kds-app-nav__links");
    if (!toggle || !links) return;

    // Clean up old listeners to avoid duplicates if re-run
    var newToggle = toggle.cloneNode(true);
    toggle.parentNode.replaceChild(newToggle, toggle);
    toggle = newToggle;

    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open);
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });

    document.querySelectorAll(".kds-app-nav__link").forEach(function (link) {
      link.addEventListener("click", function () {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      });
    });
  }

  window.addEventListener("hashchange", syncFromHash);
  window.addEventListener("load", function () {
    if (!window.location.hash) {
      window.location.hash = "#/";
      return;
    }
    syncFromHash();
    initHamburger();
  });
})();
