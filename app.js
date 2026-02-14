/**
 * Job Notification Tracker — Dashboard, Saved, filters, modal, matching
 * Uses window.JOBS_DATA and window.onRouteRendered.
 */
(function () {
  var STORAGE_KEY = "jnt_saved";
  var PREF_KEY = "jobTrackerPreferences";
  var DIGEST_PREFIX = "jobTrackerDigest_";
  var STATUS_KEY = "jobTrackerStatus";
  var UPDATES_KEY = "jobTrackerUpdates";
  var HISTORY_KEY = "placementHistory";
  var LATEST_ANALYSIS_KEY = "latestAnalysis";
  var currentPrefs = null;

  function getJobs() {
    return window.JOBS_DATA || [];
  }

  function getSavedIds() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function setSavedIds(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch (e) { }
  }

  function saveJob(id) {
    var ids = getSavedIds();
    if (ids.indexOf(id) === -1) {
      ids.push(id);
      setSavedIds(ids);
    }
  }

  function unsaveJob(id) {
    var ids = getSavedIds().filter(function (x) { return x !== id; });
    setSavedIds(ids);
  }

  function isSaved(id) {
    return getSavedIds().indexOf(id) !== -1;
  }

  function loadPreferences() {
    if (currentPrefs) return currentPrefs;
    try {
      var raw = localStorage.getItem(PREF_KEY);
      currentPrefs = raw ? JSON.parse(raw) : null;
    } catch (e) {
      currentPrefs = null;
    }
    return currentPrefs;
  }

  function savePreferences(prefs) {
    currentPrefs = prefs;
    try {
      localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    } catch (e) { }
  }

  function getTodayKey() {
    var d = new Date();
    var iso = d.toISOString().slice(0, 10);
    return DIGEST_PREFIX + iso;
  }

  function loadTodayDigest() {
    var key = getTodayKey();
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveTodayDigest(items) {
    var key = getTodayKey();
    var payload = { date: key.slice(DIGEST_PREFIX.length), items: items || [] };
    try {
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (e) { }
    return payload;
  }

  function getJobStatus(id) {
    try {
      var raw = localStorage.getItem(STATUS_KEY);
      var map = raw ? JSON.parse(raw) : {};
      return map[id] || "Not Applied";
    } catch (e) {
      return "Not Applied";
    }
  }

  function setJobStatus(id, status) {
    try {
      var raw = localStorage.getItem(STATUS_KEY);
      var map = raw ? JSON.parse(raw) : {};
      var old = map[id] || "Not Applied";
      if (old !== status) {
        map[id] = status;
        localStorage.setItem(STATUS_KEY, JSON.stringify(map));
        recordStatusUpdate(id, status);
        showToast("Status updated: " + status);
      }
    } catch (e) { }
  }

  function recordStatusUpdate(id, status) {
    try {
      var raw = localStorage.getItem(UPDATES_KEY);
      var list = raw ? JSON.parse(raw) : [];
      var job = findJobById(id);
      list.unshift({
        id: id,
        title: job ? job.title : "Unknown Job",
        company: job ? job.company : "Unknown Company",
        status: status,
        date: new Date().toISOString()
      });
      // Keep last 50
      if (list.length > 50) list = list.slice(0, 50);
      localStorage.setItem(UPDATES_KEY, JSON.stringify(list));
    } catch (e) { }
  }

  function getStatusUpdates() {
    try {
      var raw = localStorage.getItem(UPDATES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function showToast(msg) {
    var toast = document.createElement("div");
    toast.className = "kds-toast";
    toast.textContent = msg;
    document.body.appendChild(toast);
    // Trigger reflow
    void toast.offsetWidth;
    toast.classList.add("kds-toast--visible");
    setTimeout(function () {
      toast.classList.remove("kds-toast--visible");
      setTimeout(function () {
        if (toast.parentNode) document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }

  function escapeHtml(s) {
    var div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function postedLabel(days) {
    if (days === 0) return "Today";
    if (days === 1) return "1 day ago";
    return days + " days ago";
  }

  function normaliseTokens(str) {
    if (!str) return [];
    return String(str)
      .split(",")
      .map(function (s) { return s.trim().toLowerCase(); })
      .filter(Boolean);
  }

  function computeMatchScore(job, prefs) {
    if (!prefs) return 0;
    var score = 0;
    var roleKeywords = prefs.roleKeywords || [];
    var prefLocs = prefs.preferredLocations || [];
    var prefModes = prefs.preferredMode || [];
    var expLevel = (prefs.experienceLevel || "").toLowerCase();
    var userSkills = prefs.skills || [];

    var title = (job.title || "").toLowerCase();
    var desc = (job.description || "").toLowerCase();
    var loc = (job.location || "").toLowerCase();
    var mode = (job.mode || "").toLowerCase();
    var exp = (job.experience || "").toLowerCase();
    var source = (job.source || "").toLowerCase();

    if (roleKeywords.length) {
      var titleHit = roleKeywords.some(function (k) { return title.indexOf(k) !== -1; });
      if (titleHit) score += 25;
      var descHit = roleKeywords.some(function (k) { return desc.indexOf(k) !== -1; });
      if (descHit) score += 15;
    }

    if (prefLocs.length) {
      var locHit = prefLocs.some(function (l) { return loc === l.toLowerCase(); });
      if (locHit) score += 15;
    }

    if (prefModes.length) {
      var modeHit = prefModes.some(function (m) { return mode === m.toLowerCase(); });
      if (modeHit) score += 10;
    }

    if (expLevel && exp && exp === expLevel) {
      score += 10;
    }

    if (userSkills.length && job.skills && job.skills.length) {
      var jobSkills = job.skills.map(function (s) { return String(s).toLowerCase(); });
      var skillHit = userSkills.some(function (s) { return jobSkills.indexOf(s) !== -1; });
      if (skillHit) score += 15;
    }

    if (job.postedDaysAgo != null && job.postedDaysAgo <= 2) {
      score += 5;
    }

    if (source === "linkedin") {
      score += 5;
    }

    if (score > 100) score = 100;
    if (score < 0) score = 0;
    return score;
  }

  function filterAndSortJobs(jobs, opts) {
    var keyword = (opts.keyword || "").trim().toLowerCase();
    var location = (opts.location || "").trim();
    var mode = (opts.mode || "").trim();
    var experience = (opts.experience || "").trim();
    var source = (opts.source || "").trim();
    var status = (opts.status || "").trim();
    var showOnlyMatches = !!opts.showOnlyMatches;
    var sort = opts.sort || "latest";

    var prefs = loadPreferences();
    var out = jobs.slice().map(function (j) {
      j._matchScore = computeMatchScore(j, prefs);
      return j;
    });
    if (keyword) {
      out = out.filter(function (j) {
        return (j.title + " " + j.company).toLowerCase().indexOf(keyword) !== -1;
      });
    }
    if (location) out = out.filter(function (j) { return j.location === location; });
    if (mode) out = out.filter(function (j) { return j.mode === mode; });
    if (experience) out = out.filter(function (j) { return j.experience === experience; });
    if (source) out = out.filter(function (j) { return j.source === source; });
    if (status) {
      var statusMap = {};
      try {
        statusMap = JSON.parse(localStorage.getItem(STATUS_KEY) || "{}");
      } catch (e) { }
      out = out.filter(function (j) {
        var s = statusMap[j.id] || "Not Applied";
        return s === status;
      });
    }

    if (showOnlyMatches && prefs && typeof prefs.minMatchScore === "number") {
      out = out.filter(function (j) { return (j._matchScore || 0) >= prefs.minMatchScore; });
    }

    if (sort === "company") {
      out.sort(function (a, b) { return (a.company || "").localeCompare(b.company || ""); });
    } else if (sort === "match") {
      out.sort(function (a, b) { return (b._matchScore || 0) - (a._matchScore || 0); });
    } else if (sort === "salary") {
      out.sort(function (a, b) {
        var ar = (a.salaryRange || "").replace(/[^0-9]/g, "");
        var br = (b.salaryRange || "").replace(/[^0-9]/g, "");
        return (parseInt(br, 10) || 0) - (parseInt(ar, 10) || 0);
      });
    } else {
      out.sort(function (a, b) { return (a.postedDaysAgo || 0) - (b.postedDaysAgo || 0); });
    }
    return out;
  }

  function getFilterValues() {
    var kw = document.getElementById("filter-keyword");
    var loc = document.getElementById("filter-location");
    var mode = document.getElementById("filter-mode");
    var exp = document.getElementById("filter-experience");
    var src = document.getElementById("filter-source");
    var status = document.getElementById("filter-status");
    var sort = document.getElementById("filter-sort");
    var showOnly = document.getElementById("filter-show-matches");
    return {
      keyword: kw ? kw.value : "",
      location: loc ? loc.value : "",
      mode: mode ? mode.value : "",
      experience: exp ? exp.value : "",
      source: src ? src.value : "",
      status: status ? status.value : "",
      sort: sort ? sort.value : "latest",
      showOnlyMatches: !!(showOnly && showOnly.checked)
    };
  }

  function cardHtml(job, options) {
    var showSave = options.showSave !== false;
    var saved = options.saved === true;
    var id = escapeHtml(job.id);
    var title = escapeHtml(job.title);
    var company = escapeHtml(job.company);
    var location = escapeHtml(job.location);
    var mode = escapeHtml(job.mode);
    var experience = escapeHtml(job.experience);
    var salary = escapeHtml(job.salaryRange || "");
    var source = escapeHtml(job.source);
    var posted = postedLabel(job.postedDaysAgo != null ? job.postedDaysAgo : 0);
    var score = typeof job._matchScore === "number" ? job._matchScore : 0;
    var scoreText = score.toString() + "/100";
    var matchBadgeClass = "kds-match-badge--low";
    if (score >= 80) matchBadgeClass = "kds-match-badge--high";
    else if (score >= 60) matchBadgeClass = "kds-match-badge--mid";
    else if (score >= 40) matchBadgeClass = "kds-match-badge--base";

    var currentStatus = getJobStatus(job.id);
    var statusBadgeClass = "kds-status-badge--neutral"; // Default Not Applied
    if (currentStatus === "Applied") statusBadgeClass = "kds-status-badge--applied";
    else if (currentStatus === "Rejected") statusBadgeClass = "kds-status-badge--rejected";
    else if (currentStatus === "Selected") statusBadgeClass = "kds-status-badge--selected";

    var saveLabel = saved ? "Unsave" : "Save";
    var saveClass = saved ? "kds-job-card__btn--saved" : "";

    // Status Buttons HTML
    var statuses = ["Not Applied", "Applied", "Rejected", "Selected"];
    var buttonsHtml = statuses.map(function (s) {
      var isActive = s === currentStatus ? "is-active" : "";
      return '<button type="button" class="kds-status-btn ' + isActive + '" data-status="' + s + '">' + s + '</button>';
    }).join("");

    return (
      '<article class="kds-job-card" data-job-id="' + id + '">' +
      '<div class="kds-job-card__header">' +
      '<div class="kds-job-card__title-wrap">' +
      '<h2 class="kds-job-card__title">' + title + '</h2>' +
      '</div>' +
      '<div class="kds-job-card__badges">' +
      '<div style="display:flex; gap:0.5rem; align-items: center;">' +
      '<span class="kds-badge ' + statusBadgeClass + ' kds-job-card-status-badge">' + currentStatus + '</span>' +
      '<span class="kds-badge kds-match-badge ' + matchBadgeClass + '">' + scoreText + '</span>' +
      '<span class="kds-job-card__source kds-badge">' + source + '</span>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<p class="kds-job-card__company">' + company + '</p>' +
      '<p class="kds-job-card__meta">' + location + ' · ' + mode + '</p>' +
      '<p class="kds-job-card__meta">Experience: ' + experience + '</p>' +
      '<p class="kds-job-card__salary">' + salary + '</p>' +
      '<p class="kds-job-card__posted">' + posted + '</p>' +
      '<div class="kds-job-card__actions">' +
      '<div class="kds-status-btn-group">' + buttonsHtml + '</div>' +
      '<button type="button" class="kds-btn kds-btn--secondary kds-job-card__btn kds-job-card__btn--view">View</button>' +
      (showSave ? '<button type="button" class="kds-btn kds-btn--secondary kds-job-card__btn kds-job-card__btn--save ' + saveClass + '">' + saveLabel + '</button>' : '') +
      '<a href="' + escapeHtml(job.applyUrl || "#") + '" target="_blank" rel="noopener" class="kds-btn kds-btn--primary kds-job-card__btn">Apply</a>' +
      '</div>' +
      '</article>'
    );
  }

  function ensureModal() {
    var el = document.getElementById("job-modal");
    if (el) return el;
    el = document.createElement("div");
    el.id = "job-modal";
    el.className = "kds-modal";
    el.setAttribute("aria-hidden", "true");
    el.innerHTML =
      '<div class="kds-modal__backdrop" aria-hidden="true"></div>' +
      '<div class="kds-modal__panel" role="dialog" aria-modal="true" aria-labelledby="job-modal-title">' +
      '<div class="kds-modal__header">' +
      '<h2 id="job-modal-title" class="kds-modal__title"></h2>' +
      '<button type="button" class="kds-modal__close" aria-label="Close">×</button>' +
      '</div>' +
      '<div class="kds-modal__body"></div>' +
      '</div>';
    document.body.appendChild(el);
    return el;
  }

  function openModal(job) {
    var modal = ensureModal();
    var titleEl = modal.querySelector("#job-modal-title");
    var bodyEl = modal.querySelector(".kds-modal__body");
    var closeBtn = modal.querySelector(".kds-modal__close");
    var backdrop = modal.querySelector(".kds-modal__backdrop");
    if (titleEl) titleEl.textContent = job.title + " — " + job.company;
    if (bodyEl) {
      bodyEl.innerHTML =
        '<p class="kds-modal__description">' + escapeHtml(job.description || "") + '</p>' +
        '<p class="kds-modal__skills-label">Skills</p>' +
        '<p class="kds-modal__skills">' + (job.skills && job.skills.length ? job.skills.map(function (s) { return escapeHtml(s); }).join(", ") : "—") + '</p>';
    }
    modal.setAttribute("aria-hidden", "false");
    modal.classList.add("kds-modal--open");
    function close() {
      modal.setAttribute("aria-hidden", "true");
      modal.classList.remove("kds-modal--open");
      closeBtn.removeEventListener("click", close);
      backdrop.removeEventListener("click", close);
    }
    closeBtn.addEventListener("click", close);
    backdrop.addEventListener("click", close);
  }

  function findJobById(id) {
    var jobs = getJobs();
    for (var i = 0; i < jobs.length; i++) {
      if (jobs[i].id === id) return jobs[i];
    }
    return null;
  }

  function bindCardButtons() {
    document.body.addEventListener("click", function (e) {
      var viewBtn = e.target.closest(".kds-job-card__btn--view");
      var saveBtn = e.target.closest(".kds-job-card__btn--save");
      var statusBtn = e.target.closest(".kds-status-btn");
      var card = e.target.closest(".kds-job-card");
      if (!card) return;
      var id = card.getAttribute("data-job-id");
      var job = findJobById(id);

      if (statusBtn) {
        // Handle Status Change
        e.preventDefault();
        var newStatus = statusBtn.getAttribute("data-status");
        setJobStatus(id, newStatus);

        // Update UI locally without full re-render if possible, or just re-render
        // Re-rendering is safer for consistency across badges and buttons
        var isSavedPage = !!document.getElementById("saved-cards");
        if (isSavedPage) renderSavedPage();
        else renderDashboardCards();

      } else if (viewBtn && job) {
        e.preventDefault();
        openModal(job);
      } else if (saveBtn) {
        e.preventDefault();
        if (isSaved(id)) {
          unsaveJob(id);
          if (document.getElementById("saved-cards")) renderSavedPage();
          else renderDashboardCards();
        } else {
          saveJob(id);
          renderDashboardCards();
        }
      }
    });
  }

  function renderDashboardCards() {
    var container = document.getElementById("job-cards");
    if (!container) return;
    var jobs = getJobs();
    var opts = getFilterValues();
    var filtered = filterAndSortJobs(jobs, opts);
    var savedIds = getSavedIds();
    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="kds-empty"><p class="kds-empty__message">No roles match your criteria. Adjust filters or lower threshold.</p></div>';
    } else {
      container.innerHTML = filtered.map(function (j) {
        return cardHtml(j, { showSave: true, saved: savedIds.indexOf(j.id) !== -1 });
      }).join("");
    }
  }

  function renderSavedPage() {
    var container = document.getElementById("saved-cards");
    var emptyEl = document.getElementById("saved-empty");
    if (!container) return;
    var jobs = getJobs();
    var savedIds = getSavedIds();
    var savedJobs = jobs.filter(function (j) { return savedIds.indexOf(j.id) !== -1; });
    if (savedJobs.length === 0) {
      container.innerHTML = "";
      if (emptyEl) emptyEl.style.display = "block";
    } else {
      if (emptyEl) emptyEl.style.display = "none";
      container.innerHTML = savedJobs.map(function (j) {
        return cardHtml(j, { showSave: true, saved: true });
      }).join("");
    }
  }

  function fillLocationOptions() {
    var sel = document.getElementById("filter-location");
    if (!sel || !window.JOBS_DATA) return;
    var locs = [];
    var seen = {};
    window.JOBS_DATA.forEach(function (j) {
      if (j.location && !seen[j.location]) {
        seen[j.location] = true;
        locs.push(j.location);
      }
    });
    locs.sort();
    var first = sel.options[0];
    sel.innerHTML = "";
    if (first) sel.appendChild(first);
    locs.forEach(function (loc) {
      var opt = document.createElement("option");
      opt.value = loc;
      opt.textContent = loc;
      sel.appendChild(opt);
    });

    // Also populate preferred locations in settings if present
    var prefSel = document.getElementById("pref-locations");
    if (prefSel) {
      prefSel.innerHTML = "";
      locs.forEach(function (loc) {
        var opt2 = document.createElement("option");
        opt2.value = loc;
        opt2.textContent = loc;
        prefSel.appendChild(opt2);
      });
    }
  }

  function initDashboardFilters() {
    fillLocationOptions();
    ["filter-keyword", "filter-location", "filter-mode", "filter-experience", "filter-source", "filter-sort", "filter-status"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", renderDashboardCards);
        el.addEventListener("input", function () {
          if (id === "filter-keyword") renderDashboardCards();
        });
      }
    });
  }

  var bindCardButtonsOnce = (function () {
    var done = false;
    return function () {
      if (!done) {
        done = true;
        bindCardButtons();
      }
    };
  })();

  window.onRouteRendered = function (route) {
    bindCardButtonsOnce();
    if (route === "dashboard") {
      initDashboardFilters();
      renderDashboardCards();

      var banner = document.getElementById("dashboard-banner");
      if (banner) {
        if (!loadPreferences()) {
          banner.innerHTML = '<div class="kds-banner">Set your preferences to activate intelligent matching.</div>';
        } else {
          banner.innerHTML = "";
        }
      }
    } else if (route === "saved") {
      renderSavedPage();
    } else if (route === "settings") {
      initSettingsForm();
    } else if (route === "digest") {
      initDigestPage();
    } else if (route === "jt/07-test") {
      initTestChecklist();
    } else if (route === "jt/08-ship") {
      initShipPage();
    } else if (route === "jt/proof") {
      initProofPage();
    } else if (route === "analysis" || route === "landing") {
      initAnalysisPage();
    } else if (route === "history") {
      renderHistoryPage();
    } else if (route === "results") {
      renderResultsPage();
    }
  };

  function initSettingsForm() {
    var form = document.getElementById("preferences-form");
    if (!form) return;

    fillLocationOptions();

    var prefs = loadPreferences();
    if (prefs) {
      var rk = document.getElementById("pref-role-keywords");
      var skills = document.getElementById("pref-skills");
      var exp = document.getElementById("pref-experience");
      var slider = document.getElementById("pref-min-score");
      var sliderVal = document.getElementById("pref-min-score-value");
      if (rk) rk.value = (prefs.roleKeywords || []).join(", ");
      if (skills) skills.value = (prefs.skills || []).join(", ");
      if (exp) exp.value = prefs.experienceLevel || "";
      if (slider) {
        slider.value = String(prefs.minMatchScore != null ? prefs.minMatchScore : 40);
        if (sliderVal) sliderVal.textContent = slider.value;
      }
      var prefSel = document.getElementById("pref-locations");
      if (prefSel && prefs.preferredLocations) {
        Array.prototype.forEach.call(prefSel.options, function (opt) {
          opt.selected = prefs.preferredLocations.indexOf(opt.value) !== -1;
        });
      }
      var modeInputs = document.querySelectorAll(".kds-settings-form__mode-input");
      if (modeInputs && prefs.preferredMode) {
        modeInputs.forEach(function (el) {
          el.checked = prefs.preferredMode.indexOf(el.value) !== -1;
        });
      }
    } else {
      var slider0 = document.getElementById("pref-min-score");
      var sliderVal0 = document.getElementById("pref-min-score-value");
      if (slider0 && sliderVal0) sliderVal0.textContent = slider0.value;
    }

    var sliderEl = document.getElementById("pref-min-score");
    if (sliderEl) {
      sliderEl.addEventListener("input", function () {
        var out = document.getElementById("pref-min-score-value");
        if (out) out.textContent = sliderEl.value;
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var rkIn = document.getElementById("pref-role-keywords");
      var skillsIn = document.getElementById("pref-skills");
      var expIn = document.getElementById("pref-experience");
      var sliderIn = document.getElementById("pref-min-score");
      var locSel = document.getElementById("pref-locations");
      var modeInputs = document.querySelectorAll(".kds-settings-form__mode-input");

      var prefsObj = {
        roleKeywords: normaliseTokens(rkIn && rkIn.value),
        preferredLocations: [],
        preferredMode: [],
        experienceLevel: expIn ? expIn.value : "",
        skills: normaliseTokens(skillsIn && skillsIn.value),
        minMatchScore: sliderIn ? parseInt(sliderIn.value, 10) || 40 : 40
      };

      if (locSel) {
        Array.prototype.forEach.call(locSel.selectedOptions || [], function (opt) {
          if (opt.value) prefsObj.preferredLocations.push(opt.value);
        });
      }

      if (modeInputs && modeInputs.length) {
        modeInputs.forEach(function (el) {
          if (el.checked && el.value) prefsObj.preferredMode.push(el.value);
        });
      }

      savePreferences(prefsObj);
    });
  }

  function renderDigestView(payload) {
    var header = document.getElementById("digest-header");
    var list = document.getElementById("digest-list");
    var footer = document.getElementById("digest-footer");
    var msg = document.getElementById("digest-message");
    var dateEl = document.getElementById("digest-date");
    if (!header || !list || !footer) return;

    var items = (payload && payload.items) || [];
    if (!items.length) {
      if (msg) {
        msg.style.display = "block";
        msg.innerHTML = '<p class="kds-empty__message">No matching roles today. Check again tomorrow.</p>';
      }
      header.style.display = "none";
      footer.style.display = "none";
      list.innerHTML = "";
      return;
    }

    if (msg) msg.style.display = "none";
    header.style.display = "block";
    footer.style.display = "block";

    var today = payload.date || new Date().toISOString().slice(0, 10);
    if (dateEl) dateEl.textContent = today;

    var jobsById = {};
    getJobs().forEach(function (j) { jobsById[j.id] = j; });

    list.innerHTML = items.map(function (item, idx) {
      var j = jobsById[item.id];
      if (!j) return "";
      var title = escapeHtml(j.title || "");
      var company = escapeHtml(j.company || "");
      var loc = escapeHtml(j.location || "");
      var exp = escapeHtml(j.experience || "");
      var scoreText = (item.score != null ? item.score : 0) + "/100";
      var apply = escapeHtml(j.applyUrl || "#");
      return (
        '<article class="kds-digest-card">' +
        '<h3 class="kds-digest-card__title">' + (idx + 1) + ". " + title + '</h3>' +
        '<p class="kds-digest-card__company">' + company + '</p>' +
        '<p class="kds-digest-card__meta">' + loc + ' · Experience: ' + exp + '</p>' +
        '<div class="kds-digest-card__footer">' +
        '<span class="kds-small">Match score: ' + scoreText + '</span>' +
        '<a href="' + apply + '" target="_blank" rel="noopener" class="kds-btn kds-btn--primary">Apply</a>' +
        '</div>' +
        '</article>'
      );
    }).join("");
  }

  function buildDigestItemsFromPrefs() {
    var prefs = loadPreferences();
    if (!prefs) return [];
    var baseJobs = getJobs().slice().map(function (j) {
      j._matchScore = computeMatchScore(j, prefs);
      return j;
    });
    var candidates = baseJobs.filter(function (j) {
      if (typeof prefs.minMatchScore === "number") {
        return (j._matchScore || 0) >= prefs.minMatchScore;
      }
      return (j._matchScore || 0) > 0;
    });
    candidates.sort(function (a, b) {
      var sa = a._matchScore || 0;
      var sb = b._matchScore || 0;
      if (sb !== sa) return sb - sa;
      return (a.postedDaysAgo || 0) - (b.postedDaysAgo || 0);
    });
    var top = candidates.slice(0, 10);
    return top.map(function (j) {
      return { id: j.id, score: j._matchScore || 0 };
    });
  }

  function digestToPlainText(payload) {
    var items = (payload && payload.items) || [];
    var jobsById = {};
    getJobs().forEach(function (j) { jobsById[j.id] = j; });
    var today = payload && payload.date ? payload.date : new Date().toISOString().slice(0, 10);
    var lines = [];
    lines.push("Top 10 Jobs For You — 9AM Digest");
    lines.push(today);
    lines.push("");
    items.forEach(function (item, idx) {
      var j = jobsById[item.id];
      if (!j) return;
      lines.push((idx + 1) + ") " + (j.title || "") + " — " + (j.company || ""));
      lines.push("   Location: " + (j.location || ""));
      lines.push("   Experience: " + (j.experience || ""));
      lines.push("   Match Score: " + (item.score != null ? item.score : 0) + "/100");
      lines.push("   Apply: " + (j.applyUrl || ""));
      lines.push("");
    });
    lines.push("This digest was generated based on your preferences.");
    lines.push("Demo Mode: Daily 9AM trigger simulated manually.");
    return lines.join("\n");
  }

  function initDigestPage() {
    var prefs = loadPreferences();
    var msg = document.getElementById("digest-message");
    var genBtn = document.getElementById("digest-generate");
    var copyBtn = document.getElementById("digest-copy");
    var emailBtn = document.getElementById("digest-email");

    if (!prefs) {
      if (msg) {
        msg.style.display = "block";
        msg.innerHTML = '<p class="kds-empty__message">Set preferences to generate a personalized digest.</p>';
      }
      if (genBtn) genBtn.disabled = true;
      if (copyBtn) copyBtn.disabled = true;
      if (emailBtn) emailBtn.disabled = true;
      return;
    }

    if (genBtn) genBtn.disabled = false;
    if (copyBtn) copyBtn.disabled = false;
    if (emailBtn) emailBtn.disabled = false;

    var existing = loadTodayDigest();
    if (existing && existing.items && existing.items.length) {
      renderDigestView(existing);
    }

    if (genBtn) {
      genBtn.addEventListener("click", function () {
        var current = loadTodayDigest();
        if (current && current.items && current.items.length) {
          renderDigestView(current);
          return;
        }
        var items = buildDigestItemsFromPrefs();
        if (!items.length) {
          renderDigestView({ date: new Date().toISOString().slice(0, 10), items: [] });
          return;
        }
        var saved = saveTodayDigest(items);
        renderDigestView(saved);
      });
    }

    function withDigest(fn) {
      var payload = loadTodayDigest();
      if (!payload || !payload.items || !payload.items.length) {
        var items = buildDigestItemsFromPrefs();
        if (!items.length) return null;
        payload = saveTodayDigest(items);
      }
      fn(payload);
      return payload;
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        withDigest(function (payload) {
          var text = digestToPlainText(payload);
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text);
          } else {
            var ta = document.createElement("textarea");
            ta.value = text;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand("copy"); } catch (e) { }
            document.body.removeChild(ta);
          }
        });
      });
    }

    if (emailBtn) {
      emailBtn.addEventListener("click", function () {
        withDigest(function (payload) {
          var text = digestToPlainText(payload);
          var subject = encodeURIComponent("My 9AM Job Digest");
          var body = encodeURIComponent(text);
          window.location.href = "mailto:?subject=" + subject + "&body=" + body;
        });
      });
    }

    // Render Recent Status Updates
    var statusUpdates = getStatusUpdates();
    var statusSection = document.getElementById("digest-status-section");
    var statusList = document.getElementById("digest-status-list");

    if (statusSection && statusList && statusUpdates.length > 0) {
      statusSection.style.display = "block";
      statusList.innerHTML = statusUpdates.slice(0, 10).map(function (u) {
        var badge = "kds-status-badge--neutral";
        if (u.status === "Applied") badge = "kds-status-badge--applied";
        if (u.status === "Rejected") badge = "kds-status-badge--rejected";
        if (u.status === "Selected") badge = "kds-status-badge--selected";

        var dateStr = new Date(u.date).toLocaleDateString() + " " + new Date(u.date).toLocaleTimeString();
        return '<article class="kds-digest-card">' +
          '<h3 class="kds-digest-card__title">' + escapeHtml(u.title) + '</h3>' +
          '<p class="kds-digest-card__company">' + escapeHtml(u.company) + '</p>' +
          '<div class="kds-digest-card__footer">' +
          '<span class="kds-badge ' + badge + '">' + escapeHtml(u.status) + '</span>' +
          '<span class="kds-digest-card__meta">' + dateStr + '</span>' +
          '</div>' +
          '</article>';
      }).join("");
    } else if (statusSection) {
      statusSection.style.display = "none";
    }
  }

  // --- Placement Readiness Platform Logic ---

  var SKILL_CATEGORIES = {
    coreCS: ["DSA", "OOP", "DBMS", "OS", "Networks"],
    languages: ["Java", "Python", "JavaScript", "TypeScript", "C", "C++", "C#", "Go"],
    web: ["React", "Next.js", "Node.js", "Express", "REST", "GraphQL"],
    data: ["SQL", "MongoDB", "PostgreSQL", "MySQL", "Redis"],
    cloud: ["AWS", "Azure", "GCP", "Docker", "Kubernetes", "CI/CD", "Linux"],
    testing: ["Selenium", "Cypress", "Playwright", "JUnit", "PyTest"]
  };

  function extractSkills(text) {
    var detected = {
      coreCS: [],
      languages: [],
      web: [],
      data: [],
      cloud: [],
      testing: [],
      other: []
    };
    var hasAny = false;
    for (var cat in SKILL_CATEGORIES) {
      SKILL_CATEGORIES[cat].forEach(function (skill) {
        var regex = new RegExp("\\b" + skill.replace("+", "\\+").replace(".", "\\.") + "\\b", "gi");
        if (regex.test(text)) {
          detected[cat].push(skill);
          hasAny = true;
        }
      });
    }

    if (!hasAny) {
      detected.other = ["Communication", "Problem solving", "Basic coding", "Projects"];
    }
    return detected;
  }

  function generateChecklist(detectedSkills) {
    var rounds = [
      { name: "Round 1: Aptitude / Basics", items: ["Quantitative Aptitude", "Logical Reasoning", "Verbal Ability", "Basic Programming Logic", "Company values/culture"] },
      { name: "Round 2: DSA + Core CS", items: ["Data Structures (Arrays, Lists, Trees)", "Algorithms (Sorting, Searching)", "Time Complexity Analysis", "OOP Principles", "DBMS Basics"] },
      { name: "Round 3: Tech interview (projects + stack)", items: ["Project deep-dive", "System Design (Basic)", "Coding live task", "Resume review", "Tech stack specifics"] },
      { name: "Round 4: Managerial / HR", items: ["Behavioral questions", "Conflict resolution", "Salary/Relocation", "Career goals", "Strengths/Weaknesses"] }
    ];

    // Adapt based on skills
    if (detectedSkills.coreCS && detectedSkills.coreCS.length > 0) {
      rounds[1].items = rounds[1].items.concat(detectedSkills.coreCS.slice(0, 3));
    }
    if (detectedSkills.languages && detectedSkills.languages.length > 0) {
      rounds[2].items.push("In-depth " + detectedSkills.languages[0] + " concepts");
    }
    if (detectedSkills.web && detectedSkills.web.length > 0) {
      rounds[2].items.push(detectedSkills.web[0] + " architecture");
    }
    if (detectedSkills.other && detectedSkills.other.length > 0) {
      rounds[2].items.push("Project walkthrough and soft skills");
    }

    // Cap items at 8
    rounds.forEach(function (r) { r.items = r.items.slice(0, 8); });
    return rounds;
  }

  function generatePlan(detectedSkills) {
    var plan = [
      { day: "Day 1–2", title: "Basics + core CS", topics: ["Revise CS fundamentals (OS, DBMS)", "Fundamental programming concepts"] },
      { day: "Day 3–4", title: "DSA + coding practice", topics: ["Arrays & Strings", "Linked Lists & Stacks", "Mock coding problems"] },
      { day: "Day 5", title: "Project + resume alignment", topics: ["Review project architecture", "Tailor resume bullets to skills"] },
      { day: "Day 6", title: "Mock interview questions", topics: ["Standard tech questions", "Behavioral practice"] },
      { day: "Day 7", title: "Revision + weak areas", topics: ["Final logic check", "Company-specific research"] }
    ];

    if (detectedSkills.web && detectedSkills.web.indexOf("React") !== -1) {
      plan[0].topics.push("React state & hooks revision");
    }
    if (detectedSkills.data && detectedSkills.data.length > 0) {
      plan[2].topics.push("SQL Query optimization practice");
    }
    if (detectedSkills.other && detectedSkills.other.length > 0) {
      plan[4].topics.push("Soft skills & basic programming revision");
    }

    return plan;
  }

  function generateQuestions(detectedSkills) {
    var questions = [];
    if (detectedSkills.data && (detectedSkills.data.indexOf("SQL") !== -1 || detectedSkills.data.indexOf("MySQL") !== -1)) {
      questions.push("Explain indexing and when it helps.");
    }
    if (detectedSkills.web && detectedSkills.web.indexOf("React") !== -1) {
      questions.push("Explain state management options in React.");
    }
    if (detectedSkills.coreCS && detectedSkills.coreCS.indexOf("DSA") !== -1) {
      questions.push("How would you optimize search in sorted data?");
    }
    if (detectedSkills.coreCS && detectedSkills.coreCS.indexOf("OOP") !== -1) {
      questions.push("What are the 4 pillars of OOP and why are they used?");
    }
    if (detectedSkills.coreCS && detectedSkills.coreCS.indexOf("DBMS") !== -1) {
      questions.push("What is normalization and why do we need it?");
    }
    if (detectedSkills.languages && detectedSkills.languages.indexOf("Java") !== -1) {
      questions.push("How does JVM work and what is garbage collection?");
    }
    if (detectedSkills.cloud && detectedSkills.cloud.length > 0) {
      questions.push("Explain the difference between Docker and a Virtual Machine.");
    }
    if (detectedSkills.other && detectedSkills.other.length > 0) {
      questions.push("Describe a situation where you solved a difficult logical problem.");
    }

    // Add generic ones if needed
    var pool = [
      "Walk me through your most challenging project.",
      "How do you handle technical debt?",
      "Tell me about a time you solved a complex bug.",
      "Why do you want to join this company?",
      "What is your approach to learning new technologies?"
    ];
    while (questions.length < 10) {
      questions.push(pool[questions.length % pool.length]);
    }
    return questions.slice(0, 10);
  }

  function calculateReadiness(company, role, jd, detectedSkills) {
    var score = 35;
    var catCount = 0;
    for (var cat in detectedSkills) {
      if (detectedSkills[cat].length > 0 && cat !== "General") catCount++;
    }
    score += Math.min(catCount * 5, 30);
    if (company && company.trim()) score += 10;
    if (role && role.trim()) score += 10;
    if (jd && jd.length > 800) score += 10;
    return Math.min(score, 100);
  }

  function generateCompanyIntel(name) {
    var n = (name || "").toLowerCase();
    var enterpriseList = ["amazon", "infosys", "tcs", "wipro", "google", "microsoft", "meta", "apple", "accenture", "capgemini", "ibm", "cognizant", "hcl", "oracle"];
    var midSizeList = ["zomato", "swiggy", "paytm", "ola", "cred", "razorpay", "browserstack", "postman"];

    var size = "Startup (<200)";
    var focus = "Practical problem solving + stack depth";
    var industry = "Technology Services";

    if (enterpriseList.some(function (e) { return n.indexOf(e) !== -1; })) {
      size = "Enterprise (2000+)";
      focus = "Structured DSA + core fundamentals";
    } else if (midSizeList.some(function (m) { return n.indexOf(m) !== -1; })) {
      size = "Mid-size (200–2000)";
      focus = "Balanced DSA + specialized stack skills";
    }

    return {
      name: name || "Unknown Company",
      size: size,
      focus: focus,
      industry: industry
    };
  }

  function generateRoundMapping(intel, detectedSkills) {
    var rounds = [];
    var isEnterprise = intel.size.indexOf("Enterprise") !== -1;
    var hasDSA = detectedSkills["Core CS"] && detectedSkills["Core CS"].indexOf("DSA") !== -1;
    var hasWeb = detectedSkills["Web"] && detectedSkills["Web"].length > 0;

    if (isEnterprise) {
      rounds.push({
        name: "Round 1: Online Test",
        type: "DSA + Aptitude",
        why: "Filters candidates based on logical speed and basic coding ability."
      });
      rounds.push({
        name: "Round 2: Technical Interview I",
        type: "DSA + Core CS",
        why: "Deep dive into problem-solving efficiency and computer science foundations."
      });
      rounds.push({
        name: "Round 3: Technical Interview II",
        type: "Projects + Advanced Stack",
        why: "Evaluates your ability to apply knowledge to real-world scenarios and past work."
      });
      rounds.push({
        name: "Round 4: HR / Behavioral",
        type: "Culture Fit",
        why: "Ensures long-term alignment with company values and communication style."
      });
    } else {
      // Startup or Mid-size flow
      rounds.push({
        name: "Round 1: Practical Coding / Assignment",
        type: hasWeb ? "Feature Implementation" : "Problem Solving",
        why: "Verifies you can actually build things and write clean, working code."
      });
      rounds.push({
        name: "Round 2: Technical Discussion",
        type: "System Discussion + Stack Depth",
        why: "Explores how you think about architecture and how well you know your chosen tools."
      });
      rounds.push({
        name: "Round 3: Founder / Culture Round",
        type: "Alignment & Vision",
        why: "Startup teams are small; every hire must be deeply committed to the product vision."
      });
    }
    return rounds;
  }

  function initAnalysisPage() {
    var form = document.getElementById("analysis-form");
    if (!form) return;

    var jdArea = document.getElementById("analysis-jd");
    var jdWarning = document.getElementById("jd-warning");
    if (jdArea && jdWarning) {
      jdArea.addEventListener("input", function () {
        if (jdArea.value.length > 0 && jdArea.value.length < 200) {
          jdWarning.textContent = "This JD is too short to analyze deeply. Paste full JD for better output.";
          jdWarning.style.display = "block";
        } else {
          jdWarning.style.display = "none";
        }
      });
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var company = document.getElementById("analysis-company").value || "";
      var role = document.getElementById("analysis-role").value || "";
      var jd = document.getElementById("analysis-jd").value;

      if (!jd || jd.length < 1) return;

      var skills = extractSkills(jd);
      var intel = generateCompanyIntel(company);
      var roundMapping = generateRoundMapping(intel, skills);
      var baseScore = calculateReadiness(company, role, jd, skills);

      var result = {
        id: "an_" + Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        company: company,
        role: role,
        jdText: jd,
        extractedSkills: skills,
        roundMapping: roundMapping.map(function (r) {
          return { roundTitle: r.name, focusAreas: [r.type], whyItMatters: r.why };
        }),
        checklist: generateChecklist(skills).map(function (c) {
          return { roundTitle: c.name, items: c.items };
        }),
        plan7Days: generatePlan(skills).map(function (p) {
          return { day: p.day, focus: p.title, tasks: p.topics };
        }),
        questions: generateQuestions(skills),
        baseScore: baseScore,
        skillConfidenceMap: {},
        finalScore: baseScore
      };

      // Set initial competence map to "practice" for all detected skills
      for (var cat in skills) {
        skills[cat].forEach(function (s) {
          result.skillConfidenceMap[s] = "practice";
        });
      }

      // Final score adjustment based on initial practice state (though baseScore is initial)
      // The requirement says: baseScore computed only on analyze.
      // finalScore changes only based on skillConfidenceMap.
      // We'll calculate the initial finalScore based on the starting map.
      var initialKnow = 0;
      var initialPractice = 0;
      for (var s in result.skillConfidenceMap) {
        if (result.skillConfidenceMap[s] === "know") initialKnow++;
        else initialPractice++;
      }
      result.finalScore = Math.min(100, Math.max(0, result.baseScore + (initialKnow * 2) - (initialPractice * 2)));

      // Save to history
      var history = [];
      try {
        history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
        if (!Array.isArray(history)) history = [];
      } catch (e) {
        history = [];
      }
      history.unshift(result);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
      localStorage.setItem(LATEST_ANALYSIS_KEY, JSON.stringify(result));

      window.location.hash = "#/results";
    });
  }

  function renderHistoryPage() {
    var list = document.getElementById("history-list");
    var empty = document.getElementById("history-empty");
    if (!list) return;
    var history = [];
    try {
      var raw = localStorage.getItem(HISTORY_KEY);
      history = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(history)) {
        history = [];
      }
    } catch (e) {
      history = [];
    }

    if (history.length === 0) {
      if (empty) empty.style.display = "block";
      list.innerHTML = "";
    } else {
      if (empty) empty.style.display = "none";
      var validHistory = [];
      var html = history.map(function (item) {
        try {
          if (!item || typeof item !== "object" || !item.id || !item.createdAt) {
            throw new Error("Invalid entry");
          }
          var date = new Date(item.createdAt).toLocaleDateString();
          var score = typeof item.finalScore === "number" ? item.finalScore : (item.baseScore || 0);
          validHistory.push(item);
          return '<article class="kds-history-card kds-card" style="margin-bottom: var(--space-2); cursor: pointer;" data-id="' + item.id + '">' +
            '<div style="display:flex; justify-content:space-between; align-items:center;">' +
            '<div>' +
            '<h3 style="margin:0;">' + escapeHtml(item.company || "Unknown Company") + '</h3>' +
            '<div class="kds-small">' + escapeHtml(item.role || "Unknown Role") + ' · ' + date + '</div>' +
            '</div>' +
            '<span class="kds-badge kds-match-badge--' + (score >= 80 ? 'high' : (score >= 50 ? 'mid' : 'base')) + '">' +
            score + '%' +
            '</span>' +
            '</div>' +
            '</article>';
        } catch (e) {
          return '<div class="kds-small" style="margin-bottom: var(--space-2); opacity:0.8; padding: var(--space-2); background: rgba(0,0,0,0.05); border-radius: 8px;">' +
            'One saved entry couldn\'t be loaded. Create a new analysis.' +
            '</div>';
        }
      }).join("");

      list.innerHTML = html;

      list.querySelectorAll(".kds-history-card").forEach(function (card) {
        card.addEventListener("click", function () {
          var id = card.getAttribute("data-id");
          var item = validHistory.find(function (x) { return x.id === id; });
          if (item) {
            localStorage.setItem(LATEST_ANALYSIS_KEY, JSON.stringify(item));
            window.location.hash = "#/results";
          }
        });
      });
    }
  }

  function renderResultsPage() {
    var container = document.getElementById("results-content");
    if (!container) return;
    var result = null;
    try {
      result = JSON.parse(localStorage.getItem(LATEST_ANALYSIS_KEY));
    } catch (e) {
      result = null;
    }

    if (!result || !result.extractedSkills) {
      container.innerHTML = '<div class="kds-empty"><p class="kds-empty__message">No analysis found. Try analyzing a JD first.</p></div>';
      return;
    }

    var confidenceMap = result.skillConfidenceMap || {};
    var skillsHtml = "";
    var totalSkills = 0;
    var knowCount = 0;
    var practiceCount = 0;

    var categoryLabels = {
      coreCS: "Core CS",
      languages: "Languages",
      web: "Web",
      data: "Data",
      cloud: "Cloud/DevOps",
      testing: "Testing",
      other: "Miscellaneous"
    };

    for (var cat in result.extractedSkills) {
      if (result.extractedSkills[cat].length > 0) {
        var label = categoryLabels[cat] || cat;
        skillsHtml += '<div style="margin-bottom: var(--space-2);">' +
          '<span class="kds-small" style="font-weight:600; text-transform:uppercase; color:var(--color-accent);">' + label + '</span>' +
          '<div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:4px;">' +
          result.extractedSkills[cat].map(function (s) {
            totalSkills++;
            var conf = confidenceMap[s] || "practice";
            if (conf === "know") knowCount++; else practiceCount++;
            var isActive = conf === "know" ? "is-know" : "is-practice";
            return '<button type="button" class="kds-skill-toggle ' + isActive + '" data-skill="' + s + '">' +
              '<span>' + s + '</span>' +
              '<span class="kds-skill-toggle__status">' + (conf === "know" ? "✓" : "⋯") + '</span>' +
              '</button>';
          }).join("") +
          '</div>' +
          '</div>';
      }
    }

    // Live score calculation: Base + (know * 2) - (practice * 2)
    // baseScore is fixed from the analyze step.
    var currentScore = Math.min(100, Math.max(0, result.baseScore + (knowCount * 2) - (practiceCount * 2)));
    result.finalScore = currentScore;
    result.skillConfidenceMap = confidenceMap;

    var weakSkills = [];
    for (var s in confidenceMap) {
      if (confidenceMap[s] === "practice") weakSkills.push(s);
    }
    var topWeak = weakSkills.slice(0, 3);

    var roundsHtml = "";
    if (result.roundMapping && result.roundMapping.length > 0) {
      roundsHtml = '<div class="kds-timeline" style="margin-top: var(--space-2);">' +
        result.roundMapping.map(function (r, idx) {
          return '<div class="kds-timeline-item">' +
            '<div class="kds-timeline-item__marker">' + (idx + 1) + '</div>' +
            '<div class="kds-timeline-item__content">' +
            '<div style="font-weight:600; font-size:1rem;">' + escapeHtml(r.roundTitle) + '</div>' +
            '<div class="kds-small" style="color:var(--color-accent); font-weight:500;">Focus: ' + (r.focusAreas ? r.focusAreas.join(", ") : "") + '</div>' +
            '<p class="kds-small" style="margin:4px 0 0; opacity:0.8;">' + escapeHtml(r.whyItMatters) + '</p>' +
            '</div>' +
            '</div>';
        }).join("") +
        '</div>';
    }

    var planHtml = result.plan7Days ? result.plan7Days.map(function (day) {
      return '<div class="kds-card" style="margin-bottom: var(--space-2);">' +
        '<div style="font-weight:600; color:var(--color-accent);">' + day.day + ': ' + day.focus + '</div>' +
        '<ul style="margin: 0.5rem 0 0 1.25rem;">' +
        day.tasks.map(function (t) { return '<li>' + escapeHtml(t) + '</li>'; }).join("") +
        '</ul>' +
        '</div>';
    }).join("") : "";

    var questionsHtml = result.questions.map(function (q) {
      return '<div class="kds-card" style="margin-bottom: var(--space-1); border-left: 3px solid var(--color-accent);">' +
        escapeHtml(q) +
        '</div>';
    }).join("");

    container.innerHTML =
      '<div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom: var(--space-4);">' +
      '<div>' +
      '<h1>' + escapeHtml(result.company || "Unknown Company") + '</h1>' +
      '<p class="kds-app-placeholder__subtext">' + escapeHtml(result.role || "Unknown Role") + '</p>' +
      '</div>' +
      '<div style="text-align:right;">' +
      '<div id="live-score" style="font-size: 3rem; font-weight:700; color:var(--color-accent); transition: all 0.3s ease;">' + currentScore + '%</div>' +
      '<div class="kds-small">Current Readiness</div>' +
      '</div>' +
      '</div>' +

      '<div class="kds-action-bar" style="display:flex; gap:0.5rem; margin-bottom: var(--space-4); flex-wrap:wrap;">' +
      '<button id="export-plan" class="kds-btn kds-btn--secondary kds-btn--small">Copy 7-Day Plan</button>' +
      '<button id="export-checklist" class="kds-btn kds-btn--secondary kds-btn--small">Copy Checklist</button>' +
      '<button id="export-questions" class="kds-btn kds-btn--secondary kds-btn--small">Copy 10 Questions</button>' +
      '<button id="export-txt" class="kds-btn kds-btn--primary kds-btn--small">Download Full Prep TXT</button>' +
      '</div>' +

      '<div class="kds-results-grid" style="display:grid; grid-template-columns: 1fr 1fr; gap: var(--space-4);">' +
      '<section>' +
      (result.companyIntel ?
        '<h3>Company Intel</h3>' +
        '<div class="kds-card" style="margin-top: var(--space-2); margin-bottom: var(--space-4);">' +
        '<div style="display:flex; justify-content:space-between; margin-bottom: var(--space-2);">' +
        '<div>' +
        '<div class="kds-small" style="font-weight:600; opacity:0.6;">Industry</div>' +
        '<div>' + result.companyIntel.industry + '</div>' +
        '</div>' +
        '<div>' +
        '<div class="kds-small" style="font-weight:600; opacity:0.6;">Size</div>' +
        '<div>' + result.companyIntel.size + '</div>' +
        '</div>' +
        '</div>' +
        '<div style="border-top: 1px solid var(--border-color); padding-top: var(--space-2);">' +
        '<div class="kds-small" style="font-weight:600; opacity:0.6;">Typical Hiring Focus</div>' +
        '<div style="font-weight:500;">' + result.companyIntel.focus + '</div>' +
        '</div>' +
        '</div>' : '') +

      '<h3>A) Key Skills Extracted</h3>' +
      '<div class="kds-card" style="margin-top: var(--space-2);">' +
      '<p class="kds-small" style="margin-bottom: var(--space-2); opacity:0.7;">Click skills you already master to boost your score.</p>' +
      skillsHtml +
      '</div>' +

      '<h3 style="margin-top: var(--space-4);">B) Interview Round Mapping</h3>' +
      '<div class="kds-card" style="margin-top: var(--space-2);">' + (roundsHtml || "No timeline available.") + '</div>' +
      '</section>' +

      '<section>' +
      '<h3>C) 7-Day Action Plan</h3>' +
      '<div style="margin-top: var(--space-2);">' + planHtml + '</div>' +

      '<h3 style="margin-top: var(--space-4);">D) Likely Interview Questions</h3>' +
      '<div style="margin-top: var(--space-2);">' + questionsHtml + '</div>' +
      '</section>' +
      '</div>' +

      '<div class="kds-card kds-action-next" style="margin-top: var(--space-4); background: var(--color-bg); border-left: 4px solid var(--color-accent);">' +
      '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem;">' +
      '<div>' +
      '<h4 style="margin:0;">Action Next</h4>' +
      '<p class="kds-small" style="margin:4px 0 0;">Focus on: ' + (topWeak.length ? topWeak.join(", ") : "All set!") + '</p>' +
      '</div>' +
      '<div style="text-align:right;">' +
      '<div style="font-weight:600; color:var(--color-accent);">Start Day 1 plan now.</div>' +
      '<div class="kds-small" style="opacity:0.6; font-style:italic; margin-top:2px;">Demo Mode: Company intel generated heuristically.</div>' +
      '</div>' +
      '</div>' +
      '</div>';

    // Event Bindings
    container.querySelectorAll(".kds-skill-toggle").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var skill = btn.getAttribute("data-skill");
        var isKnow = btn.classList.contains("is-know");
        confidenceMap[skill] = isKnow ? "practice" : "know";
        updateHistoryAndRerender(result);
      });
    });

    document.getElementById("export-plan").addEventListener("click", function () {
      if (!result.plan7Days) return;
      var text = "7-DAY ACTION PLAN - " + (result.company || "Unknown") + "\n\n" +
        result.plan7Days.map(function (d) { return d.day + ": " + d.focus + "\n- " + d.tasks.join("\n- "); }).join("\n\n");
      copyToClipboard(text, "Plan copied!");
    });

    document.getElementById("export-checklist").addEventListener("click", function () {
      if (!result.checklist) return;
      var text = "INTERVIEW CHECKLIST - " + (result.company || "Unknown") + "\n\n" +
        result.checklist.map(function (r) { return r.roundTitle + "\n" + r.items.map(function (i) { return "[ ] " + i; }).join("\n"); }).join("\n\n");
      copyToClipboard(text, "Checklist copied!");
    });

    document.getElementById("export-questions").addEventListener("click", function () {
      var text = "10 LIKELY INTERVIEW QUESTIONS - " + (result.company || "Unknown") + "\n\n" +
        result.questions.map(function (q, i) { return (i + 1) + ". " + q; }).join("\n");
      copyToClipboard(text, "Questions copied!");
    });

    document.getElementById("export-txt").addEventListener("click", function () {
      var score = result.finalScore || result.readinessScore || 0;
      var text = (result.company || "Unknown Company") + " - PREPARATION GUIDE\n" +
        "Role: " + (result.role || "Not Specified") + "\n" +
        "Readiness: " + score + "%\n" +
        "=".repeat(40) + "\n\n" +
        "EXTRACTED SKILLS:\n" +
        Object.keys(result.extractedSkills).map(function (cat) {
          var label = categoryLabels[cat] || cat;
          return label + ": " + result.extractedSkills[cat].join(", ");
        }).join("\n") + "\n\n" +
        "=".repeat(40) + "\n" +
        "7-DAY PLAN:\n\n" +
        (result.plan7Days ? result.plan7Days.map(function (d) { return d.day + ": " + d.focus + "\n- " + d.tasks.join("\n- "); }).join("\n\n") : "No plan generated.") + "\n\n" +
        "=".repeat(40) + "\n" +
        "CHECKLIST:\n\n" +
        (result.checklist ? result.checklist.map(function (r) { return r.roundTitle + "\n" + r.items.map(function (i) { return "[ ] " + i; }).join("\n"); }).join("\n\n") : "No checklist generated.") + "\n\n" +
        "=".repeat(40) + "\n" +
        "INTERVIEW QUESTIONS:\n\n" +
        result.questions.map(function (q, i) { return (i + 1) + ". " + q; }).join("\n");

      var blob = new Blob([text], { type: "text/plain" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = (result.company || "Analysis").replace(/\s+/g, "_") + "_Prep.txt";
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  function updateHistoryAndRerender(item) {
    // Recalculate finalScore based on skillConfidenceMap before saving
    var knowCount = 0;
    var practiceCount = 0;
    for (var s in item.skillConfidenceMap) {
      if (item.skillConfidenceMap[s] === "know") knowCount++;
      else practiceCount++;
    }
    item.finalScore = Math.min(100, Math.max(0, item.baseScore + (knowCount * 2) - (practiceCount * 2)));
    item.updatedAt = new Date().toISOString();

    var history = [];
    try {
      history = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
    } catch (e) {
      history = [];
    }
    var idx = history.findIndex(function (x) { return x.id === item.id; });
    if (idx !== -1) {
      history[idx] = item;
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    }
    localStorage.setItem(LATEST_ANALYSIS_KEY, JSON.stringify(item));
    renderResultsPage();
  }

  function copyToClipboard(text, msg) {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(function () { showToast(msg); });
    } else {
      var ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(msg);
    }
  }

  function initTestChecklist() {
    var checkListEl = document.getElementById("test-list");
    var headerEl = document.getElementById("test-header");
    var resetBtn = document.getElementById("test-reset");

    if (!checkListEl || !headerEl) return;

    var checklistItems = [
      { label: "Preferences persist after refresh", hint: "Change setting and reload." },
      { label: "Match score calculates correctly", hint: "Check score vs keywords." },
      { label: 'Show only matches toggle works', hint: "Toggle on dashboard." },
      { label: "Save job persists after refresh", hint: "Save a job and reload." },
      { label: "Apply opens in new tab", hint: "Click apply and check tab." },
      { label: "Status update persists after refresh", hint: "Update status and reload." },
      { label: "Status filter works correctly", hint: "Change status filter." },
      { label: "Digest generates top 10 by score", hint: "Click generate digest." },
      { label: "Digest persists for the day", hint: "Refresh digest page." },
      { label: "No console errors on main pages", hint: "Open browser console." }
    ];

    var STORAGE_KEY_CHECKLIST = "jnt_test_checklist";

    function getChecklistState() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY_CHECKLIST);
        var state = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(state) || state.length !== checklistItems.length) {
          return new Array(checklistItems.length).fill(false);
        }
        return state;
      } catch (e) {
        return new Array(checklistItems.length).fill(false);
      }
    }

    function saveChecklistState(state) {
      localStorage.setItem(STORAGE_KEY_CHECKLIST, JSON.stringify(state));
    }

    function render() {
      var state = getChecklistState();
      var passedCount = state.filter(Boolean).length;
      var total = checklistItems.length;
      var isPerfect = passedCount === total;

      var statusClass = isPerfect ? "kds-match-badge--high" : "kds-test-warning";
      var statusText = isPerfect ? "Ready to Ship" : "Resolve all issues before shipping.";

      headerEl.innerHTML =
        '<div style="display:flex; align-items:center; gap:1rem; width:100%; justify-content:space-between;">' +
        '<span class="kds-test-score">Tests Passed: ' + passedCount + ' / ' + total + '</span>' +
        '<span class="' + statusClass + '" style="font-weight:500;">' + statusText + '</span>' +
        '</div>';

      checkListEl.innerHTML = checklistItems.map(function (item, idx) {
        var isChecked = state[idx];
        return (
          '<label class="kds-checklist__item">' +
          '<input type="checkbox" class="kds-checklist__checkbox" data-idx="' + idx + '" ' + (isChecked ? "checked" : "") + ' />' +
          '<div class="kds-checklist__content">' +
          '<span class="kds-checklist__label">' + item.label + '</span>' +
          (item.hint ? '<span class="kds-checklist__tooltip">How to test: ' + item.hint + '</span>' : '') +
          '</div>' +
          '</label>'
        );
      }).join("");

      var inputs = checkListEl.querySelectorAll(".kds-checklist__checkbox");
      inputs.forEach(function (input) {
        input.addEventListener("change", function (e) {
          var idx = parseInt(e.target.getAttribute("data-idx"), 10);
          state[idx] = e.target.checked;
          saveChecklistState(state);
          render();
        });
      });
    }

    if (resetBtn) {
      // Remove any existing listeners
      var newResetBtn = resetBtn.cloneNode(true);
      resetBtn.parentNode.replaceChild(newResetBtn, resetBtn);

      newResetBtn.addEventListener("click", function () {
        if (confirm("Reset all test statuses?")) {
          saveChecklistState(new Array(checklistItems.length).fill(false));
          render();
        }
      });
    }

    render();
  }

  function initProofPage() {
    var container = document.getElementById("proof-content");
    if (!container) return;

    var ARTIFACT_KEY = "jnt_proof_artifacts";
    var CHECKLIST_KEY = "jnt_test_checklist";

    function getArtifacts() {
      try {
        var raw = localStorage.getItem(ARTIFACT_KEY);
        return raw ? JSON.parse(raw) : { lovable: "", github: "", deploy: "" };
      } catch (e) {
        return { lovable: "", github: "", deploy: "" };
      }
    }

    function saveArtifacts(data) {
      localStorage.setItem(ARTIFACT_KEY, JSON.stringify(data));
    }

    function getChecklistState() {
      try {
        var raw = localStorage.getItem(CHECKLIST_KEY);
        var state = raw ? JSON.parse(raw) : [];
        return Array.isArray(state) ? state : [];
      } catch (e) {
        return [];
      }
    }

    function render() {
      var artifacts = getArtifacts();
      var checklist = getChecklistState();
      var testsPassedCount = checklist.filter(Boolean).length;
      var linksProvided = (artifacts.lovable && artifacts.github && artifacts.deploy) ? 3 : 0;
      if (linksProvided === 3 && (!artifacts.lovable.startsWith("http") || !artifacts.github.startsWith("http") || !artifacts.deploy.startsWith("http"))) {
        linksProvided = 0; // Simple validation check
      }

      var isShipped = (testsPassedCount === 10 && linksProvided === 3);
      var status = "Not Started";
      var statusClass = "kds-status-badge--neutral";

      if (isShipped) {
        status = "Shipped";
        statusClass = "kds-status-badge--selected";
      } else if (testsPassedCount > 0 || artifacts.lovable || artifacts.github || artifacts.deploy) {
        status = "In Progress";
        statusClass = "kds-status-badge--applied";
      }

      var steps = [
        { id: "01", name: "Problem Definition", status: "Completed" },
        { id: "02", name: "Market Analysis", status: "Completed" },
        { id: "03", name: "System Architecture", status: "Completed" },
        { id: "04", name: "High-Level Design", status: "Completed" },
        { id: "05", name: "Low-Level Design", status: "Completed" },
        { id: "06", name: "Core Build", status: "Completed" },
        { id: "07", name: "Quality Assurance", status: testsPassedCount === 10 ? "Completed" : "Pending" },
        { id: "08", name: "Final Deployment", status: isShipped ? "Completed" : "Pending" }
      ];

      container.innerHTML =
        '<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: var(--space-4);">' +
        '<h3>Project Status</h3>' +
        '<span class="kds-badge ' + statusClass + '" style="font-size: 1rem; padding: 0.5rem 1rem;">' + status + '</span>' +
        '</div>' +

        '<div class="kds-card" style="margin-bottom: var(--space-4);">' +
        '<h4 style="margin-top:0;">A) Step Completion Summary</h4>' +
        '<div style="display:grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: var(--space-2);">' +
        steps.map(function (s) {
          var isDone = s.status === "Completed";
          return '<div style="display:flex; justify-content:space-between; align-items:center; padding: 0.5rem; background: var(--color-bg); border-radius: var(--radius); border: 1px solid var(--border-color);">' +
            '<span class="kds-small">' + s.id + '. ' + s.name + '</span>' +
            '<span class="kds-small" style="color:' + (isDone ? "var(--color-success)" : "var(--color-warning)") + '; font-weight:600;">' + s.status + '</span>' +
            '</div>';
        }).join("") +
        '</div>' +
        '</div>' +

        '<div class="kds-card" style="margin-bottom: var(--space-4);">' +
        '<h4 style="margin-top:0;">B) Artifact Collection</h4>' +
        '<form id="proof-form" class="kds-settings-form">' +
        '<div class="kds-settings-form__field">' +
        '<label class="kds-settings-form__label">Lovable Project Link</label>' +
        '<input type="url" id="art-lovable" class="kds-input" value="' + (artifacts.lovable || "") + '" placeholder="https://lovable.dev/projects/..." required />' +
        '</div>' +
        '<div class="kds-settings-form__field">' +
        '<label class="kds-settings-form__label">GitHub Repository Link</label>' +
        '<input type="url" id="art-github" class="kds-input" value="' + (artifacts.github || "") + '" placeholder="https://github.com/user/repo" required />' +
        '</div>' +
        '<div class="kds-settings-form__field">' +
        '<label class="kds-settings-form__label">Live Deployment URL</label>' +
        '<input type="url" id="art-deploy" class="kds-input" value="' + (artifacts.deploy || "") + '" placeholder="https://project.vercel.app" required />' +
        '</div>' +
        '<div class="kds-settings-form__actions">' +
        '<button type="submit" class="kds-btn kds-btn--primary">Save Artifacts</button>' +
        '</div>' +
        '</form>' +
        '</div>' +

        '<div class="kds-card">' +
        '<h4 style="margin-top:0;">C) Export Final Submission</h4>' +
        '<p class="kds-small" style="margin-bottom: var(--space-2); opacity:0.7;">Copy this for your final submission once all artifacts are saved and tests passed.</p>' +
        '<button id="copy-summary" class="kds-btn kds-btn--secondary" ' + (!isShipped ? "disabled" : "") + '>Copy Final Submission</button>' +
        (!isShipped ? '<p class="kds-small" style="color:var(--color-warning); margin-top:0.5rem;">Unlock by completing all tests and providing valid URLs.</p>' : '') +
        '</div>' +

        (isShipped ? '<div style="margin-top: var(--space-4); text-align:center; color: var(--color-success); font-weight:500;">Project 1 Shipped Successfully.</div>' : '');

      var form = document.getElementById("proof-form");
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var data = {
            lovable: document.getElementById("art-lovable").value,
            github: document.getElementById("art-github").value,
            deploy: document.getElementById("art-deploy").value
          };
          saveArtifacts(data);
          showToast("Artifacts saved.");
          render();
        });
      }

      var copyBtn = document.getElementById("copy-summary");
      if (copyBtn) {
        copyBtn.addEventListener("click", function () {
          var arts = getArtifacts();
          var summary =
            "Job Notification Tracker — Final Submission\n\n" +
            "Lovable Project:\n" + arts.lovable + "\n\n" +
            "GitHub Repository:\n" + arts.github + "\n\n" +
            "Live Deployment:\n" + arts.deploy + "\n\n" +
            "Core Features:\n" +
            "- Intelligent match scoring\n" +
            "- Daily digest simulation\n" +
            "- Status tracking\n" +
            "- Test checklist enforced";
          copyToClipboard(summary, "Submission copied!");
        });
      }
    }

    render();
  }

  function initShipPage() {
    // Optional additional logic for ship page
  }
})();

