/* ==========================================================================
   Community Development Center — ARMHS training portal (front end)
   Pages: trainings.html (catalog + sign up), training-portal.html (dashboard),
   training-module.html (lesson + quiz), training-certificate.html, training-admin.html
   ========================================================================== */
(function () {
  "use strict";

  var ANNUAL = ["or1", "or2", "or3"]; // modules that must be repeated every year

  // ---------- helpers ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function api(path, opts) {
    opts = opts || {};
    var init = { method: opts.method || (opts.body ? "POST" : "GET"), credentials: "same-origin", headers: {} };
    if (opts.body) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(opts.body); }
    if (opts.headers) Object.keys(opts.headers).forEach(function (k) { init.headers[k] = opts.headers[k]; });
    return fetch("/api/training/" + path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) { var e = new Error(data.error || "Something went wrong."); e.status = r.status; throw e; }
        return data;
      });
    });
  }
  function hm(minutes) {
    minutes = Math.round(minutes || 0);
    return Math.floor(minutes / 60) + "h " + String(minutes % 60).padStart(2, "0") + "m";
  }
  function hmm(minutes) { minutes = Math.round(minutes || 0); return Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0"); }
  function date(iso) { return iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""; }
  function show(el, msg, isError) { if (!el) return; el.textContent = msg || ""; el.classList.toggle("error", !!isError); }
  function param(name) { return new URLSearchParams(location.search).get(name); }
  function busy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.disabled = true; btn.textContent = label || "Please wait..."; }
    else { btn.disabled = false; if (btn.dataset.label) btn.textContent = btn.dataset.label; }
  }
  function within(iso, days) { return iso && Date.now() - new Date(iso).getTime() < days * 864e5; }
  function latest(user, moduleId) {
    return (user.completions || []).filter(function (c) { return c.moduleId === moduleId; })
      .sort(function (a, b) { return b.completedAt.localeCompare(a.completedAt); })[0] || null;
  }
  function startCheckout(btn, msgEl) {
    busy(btn, true, "Opening secure checkout...");
    return api("checkout", { body: {} })
      .then(function (d) { location.href = d.url; })
      .catch(function (e) { busy(btn, false); show(msgEl, e.message, true); });
  }

  // ---------- trainings.html: catalog + sign up / log in ----------
  function initCatalog() {
    var listEl = $("#catalog");
    var msg = $("#auth-msg");
    if (param("checkout") === "cancelled") show(msg, "Checkout was cancelled. You can subscribe any time from your account.", false);

    api("catalog").then(function (data) {
      listEl.innerHTML = data.categories.map(function (cat) {
        var total = cat.modules.reduce(function (s, m) { return s + m.minutes; }, 0);
        return '<div class="category-block reveal in-view">' +
          '<div class="category-head"><div><span class="eyebrow">' + esc(hm(total)) + ' of training</span>' +
          "<h2>" + esc(cat.title) + "</h2><p>" + esc(cat.description) + '</p></div><span class="cite">' + esc(cat.citation) + "</span></div>" +
          '<div class="module-list">' + cat.modules.map(function (m) {
            return '<div class="module-card"><h3>' + esc(m.title) + "</h3><p>" + esc(m.summary) + "</p>" +
              '<div class="module-meta"><span class="pill">Up to ' + esc(hm(m.minutes)) + '</span><span class="pill">' + esc(m.frequency) +
              '</span><span class="pill">' + m.questions + "-question competency check</span></div></div>";
          }).join("") + "</div></div>";
      }).join("");
    }).catch(function () { listEl.innerHTML = '<p class="notice error">The course list could not be loaded. Please refresh the page.</p>'; });

    // Already signed in? Point them to their dashboard.
    api("me").then(function (d) {
      $("#auth-forms").hidden = true;
      $("#signed-in").hidden = false;
      $("#signed-in-name").textContent = d.user.name;
    }).catch(function () {});

    // Tabs
    document.querySelectorAll(".auth-tabs button").forEach(function (b) {
      b.addEventListener("click", function () {
        document.querySelectorAll(".auth-tabs button").forEach(function (x) { x.classList.toggle("active", x === b); });
        $("#signup-form").hidden = b.dataset.tab !== "signup";
        $("#login-form").hidden = b.dataset.tab !== "login";
        show(msg, "");
      });
    });

    $("#signup-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector("button[type=submit]");
      if (!f.agree.checked) { show(msg, "Please confirm you have read how these trainings work.", true); return; }
      busy(btn, true, "Creating account...");
      api("signup", { body: {
        name: f.name.value, email: f.email.value, password: f.password.value,
        organization: f.organization.value, accessCode: f.accessCode.value,
      } }).then(function (d) {
        if (d.user.access) { location.href = "training-portal.html?welcome=1"; return; }
        return startCheckout(btn, msg);
      }).catch(function (err) { busy(btn, false); show(msg, err.message, true); });
    });

    $("#login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector("button[type=submit]");
      busy(btn, true, "Logging in...");
      api("login", { body: { email: f.email.value, password: f.password.value } })
        .then(function () { location.href = "training-portal.html"; })
        .catch(function (err) { busy(btn, false); show(msg, err.message, true); });
    });
  }

  // ---------- training-portal.html: dashboard ----------
  function initPortal() {
    var msg = $("#portal-msg");
    var tries = 0;

    function load() {
      return Promise.all([api("me"), api("catalog")]).then(function (res) {
        render(res[0].user, res[1]);
        // Coming back from Stripe: the subscription can take a few seconds to register.
        if (param("checkout") === "success" && !res[0].user.access && tries++ < 8) {
          show(msg, "Payment received. Activating your subscription...", false);
          setTimeout(load, 2500);
        } else if (param("checkout") === "success" && res[0].user.access) {
          show(msg, "Thank you! Your subscription is active. Start any training below.", false);
        }
      }).catch(function (e) {
        if (e.status === 401) { location.href = "trainings.html#account"; return; }
        show(msg, e.message, true);
      });
    }

    function render(user, cat) {
      $("#learner-name").textContent = user.name;
      if (param("welcome")) show(msg, "Welcome! Your employee access code was accepted, and all trainings are free for you.", false);

      var accessEl = $("#access-status");
      if (user.accessType === "employee") accessEl.textContent = "Employee access (free)";
      else if (user.access) {
        var s = user.subscription;
        accessEl.textContent = "Subscription active" + (s && s.currentPeriodEnd ? (s.cancelAtPeriodEnd ? " until " : ", renews ") + date(new Date(s.currentPeriodEnd * 1000).toISOString()) : "");
      } else accessEl.textContent = "No active subscription";
      $("#manage-billing").hidden = user.accessType !== "subscription";
      $("#no-access").hidden = user.access;
      $("#training-lists").hidden = !user.access;

      // Hours toward 30 in the last two years
      var minutes = (user.completions || []).filter(function (c) { return within(c.completedAt, 730); })
        .reduce(function (s, c) { return s + (c.creditedMinutes || 0); }, 0);
      $("#hours-num").textContent = hm(minutes);
      $("#hours-meter").style.width = Math.min(100, (minutes / 1800) * 100) + "%";
      var annualDue = ANNUAL.filter(function (id) { var l = latest(user, id); return !l || !within(l.completedAt, 365); });
      $("#annual-num").textContent = annualDue.length ? annualDue.length + " due" : "Up to date";
      $("#done-num").textContent = (user.completions || []).length;

      $("#training-lists").innerHTML = cat.categories.map(function (c) {
        return '<div class="category-block"><div class="category-head"><div><h2>' + esc(c.title) + "</h2><p>" + esc(c.description) +
          '</p></div><span class="cite">' + esc(c.citation) + '</span></div><div class="module-list">' +
          c.modules.map(function (m) {
            var last = latest(user, m.id);
            var prog = (user.inProgress || {})[m.id];
            var pills = [];
            var annual = ANNUAL.indexOf(m.id) !== -1;
            if (last) pills.push('<span class="pill done">Completed ' + esc(date(last.completedAt)) + " · " + last.score + "% · " + esc(hm(last.creditedMinutes)) + " credited</span>");
            if (annual && (!last || !within(last.completedAt, 365))) pills.push('<span class="pill due">' + (last ? "Annual refresher due" : "Required") + "</span>");
            if (prog) pills.push('<span class="pill progress">In progress · ' + esc(hm(prog.seconds / 60)) + " recorded</span>");
            var label = prog ? "Continue" : last ? "Retake" : "Start";
            return '<div class="module-card"><h3>' + esc(m.title) + "</h3><p>" + esc(m.summary) + '</p><div class="module-meta"><span class="pill">Up to ' +
              esc(hm(m.minutes)) + '</span><span class="pill">' + esc(m.frequency) + "</span>" + pills.join("") + '</div><div class="module-actions">' +
              '<a class="btn btn-primary" href="training-module.html?id=' + encodeURIComponent(m.id) + '">' + label + "</a>" +
              (last ? '<a class="btn btn-outline" href="training-certificate.html?c=' + encodeURIComponent(last.id) + '">Certificate</a>' : "") +
              "</div></div>";
          }).join("") + "</div></div>";
      }).join("");
    }

    $("#subscribe-btn").addEventListener("click", function (e) { startCheckout(e.target, msg); });
    $("#manage-billing").addEventListener("click", function (e) {
      busy(e.target, true, "Opening...");
      api("portal", { body: {} }).then(function (d) { location.href = d.url; })
        .catch(function (err) { busy(e.target, false); show(msg, err.message, true); });
    });
    $("#redeem-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var btn = e.target.querySelector("button");
      busy(btn, true);
      api("redeem", { body: { accessCode: e.target.accessCode.value } })
        .then(function () { busy(btn, false); show(msg, "Access code accepted. All trainings are now free for you.", false); load(); })
        .catch(function (err) { busy(btn, false); show(msg, err.message, true); });
    });
    $("#logout-btn").addEventListener("click", function () {
      api("logout", { body: {} }).finally(function () { location.href = "trainings.html"; });
    });
    load();
  }

  // ---------- training-module.html: lesson, activities, timer, quiz ----------
  function initModule() {
    var id = param("id");
    var root = $("#lesson");
    var msg = $("#lesson-msg");
    var cap = 0, seconds = 0, lastActivity = Date.now();

    ["mousemove", "keydown", "scroll", "touchstart", "click"].forEach(function (ev) {
      window.addEventListener(ev, function () { lastActivity = Date.now(); }, { passive: true });
    });

    function updateTimer() {
      $("#timer-text").textContent = "Time recorded: " + hm(seconds / 60) + " of up to " + hm(cap / 60) +
        (seconds >= cap ? " (maximum reached)" : "");
    }

    api("module?id=" + encodeURIComponent(id)).then(function (d) {
      var m = d.module;
      cap = m.minutes * 60;
      seconds = d.progress.seconds || 0;
      document.title = m.title + " | CDC Training";
      updateTimer();
      var saved = function (i) { return localStorage.getItem("cdc-act-" + m.id + "-" + i) || ""; };

      root.innerHTML =
        '<span class="eyebrow">' + esc(m.category === "orientation" ? "Orientation & Annual Required" : "30-Hour Biennial CE") + "</span>" +
        "<h1>" + esc(m.title) + "</h1><p>" + esc(m.summary) + '</p><p class="cite">' + esc(m.citation) + " · " + esc(m.frequency) + "</p>" +
        '<div class="callout"><h4>Learning objectives</h4><ul>' + m.objectives.map(function (o) { return "<li>" + esc(o) + "</li>"; }).join("") + "</ul></div>" +
        m.sections.map(function (s) { return "<h2>" + esc(s.heading) + "</h2>" + s.html; }).join("") +
        (m.activities.length ? "<h2>Practice activities</h2><p>Work through each scenario and write your response. Your answers stay on this device; bring them to supervision if you'd like feedback.</p>" +
          m.activities.map(function (a, i) {
            return '<div class="activity"><h4>' + esc(a.title) + "</h4><p>" + esc(a.prompt) + '</p><textarea data-act="' + i + '" placeholder="Your response">' + esc(saved(i)) + "</textarea></div>";
          }).join("") : "") +
        '<h2 id="quiz">Competency check</h2><p>Answer all ' + m.quiz.length + " questions. You need 80% to pass. You can retake it as often as you need.</p>" +
        '<form id="quiz-form">' + m.quiz.map(function (q, i) {
          return '<div class="quiz-q" data-q="' + i + '"><strong>' + (i + 1) + ". " + esc(q.q) + "</strong>" +
            q.options.map(function (o, j) {
              return '<label><input type="radio" name="q' + i + '" value="' + j + '" required> <span>' + esc(o) + "</span></label>";
            }).join("") + '<div class="explain"></div></div>';
        }).join("") + '<button class="btn btn-primary btn-large" type="submit">Submit answers</button></form><div id="quiz-result" class="notice"></div>' +
        (m.sources.length ? "<h2>Sources</h2><ul>" + m.sources.map(function (s) {
          return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.label) + "</a></li>";
        }).join("") + "</ul>" : "");

      root.querySelectorAll("textarea[data-act]").forEach(function (t) {
        t.addEventListener("input", function () { localStorage.setItem("cdc-act-" + m.id + "-" + t.dataset.act, t.value); });
      });

      $("#quiz-form").addEventListener("submit", function (e) {
        e.preventDefault();
        var answers = m.quiz.map(function (_, i) { var c = e.target.querySelector('input[name="q' + i + '"]:checked'); return c ? Number(c.value) : null; });
        var btn = e.target.querySelector("button");
        busy(btn, true, "Grading...");
        api("quiz", { body: { id: m.id, answers: answers } }).then(function (r) {
          busy(btn, false);
          var res = $("#quiz-result");
          root.querySelectorAll(".quiz-q").forEach(function (el, i) {
            el.classList.toggle("right", r.results[i].correct);
            el.classList.toggle("wrong", !r.results[i].correct);
            el.querySelector(".explain").textContent = r.passed ? r.results[i].explain : (r.results[i].correct ? "Correct." : "Not quite. Review the lesson and try again.");
          });
          if (r.passed) {
            res.classList.remove("error");
            res.innerHTML = "<strong>Passed: " + r.score + "% (" + r.correct + " of " + r.total + ").</strong> " + esc(hm(r.completion.creditedMinutes)) +
              ' credited. <a href="training-certificate.html?c=' + encodeURIComponent(r.completion.id) + '">View your certificate</a> or <a href="training-portal.html">return to your trainings</a>.';
            clearInterval(beat);
          } else {
            res.classList.add("error");
            res.innerHTML = "<strong>Score: " + r.score + "% (" + r.correct + " of " + r.total + ").</strong> You need 80% to pass. Questions marked in red need another look.";
          }
          res.scrollIntoView({ behavior: "smooth", block: "center" });
        }).catch(function (err) { busy(btn, false); show($("#quiz-result"), err.message, true); });
      });
    }).catch(function (e) {
      if (e.status === 401) { location.href = "trainings.html#account"; return; }
      if (e.status === 403) { location.href = "training-portal.html"; return; }
      show(msg, e.message, true);
    });

    // One heartbeat a minute while the page is visible and the learner was active in the last 3 minutes.
    var beat = setInterval(function () {
      if (!cap || document.hidden || Date.now() - lastActivity > 180000 || seconds >= cap) return;
      api("heartbeat", { body: { id: id } }).then(function (d) { seconds = d.seconds; updateTimer(); }).catch(function () {});
    }, 60000);
  }

  // ---------- training-certificate.html ----------
  function initCertificate() {
    var cid = param("c");
    Promise.all([api("me"), api("catalog")]).then(function (res) {
      var user = res[0].user, provider = res[1].provider;
      var trainer = provider.trainerName ? provider.trainerName + (provider.trainerCredentials ? ", " + provider.trainerCredentials : "") : "Community Development Center";
      var list = cid === "all" ? (user.completions || []).slice().sort(function (a, b) { return a.completedAt.localeCompare(b.completedAt); })
        : (user.completions || []).filter(function (c) { return c.id === cid; });
      if (!list.length) { $("#cert").innerHTML = '<p class="notice error">Certificate not found.</p>'; return; }
      $("#cert").innerHTML = list.map(function (c) {
        return '<div class="certificate"><p class="center eyebrow">Community Development Center · Saint Paul, MN</p><h1>Certificate of Training Completion</h1>' +
          '<p class="center">This certifies that</p><h2 class="center">' + esc(user.name) + "</h2>" +
          (user.organization ? '<p class="center">' + esc(user.organization) + "</p>" : "") +
          '<p class="center">completed the training below and passed its competency check.</p><dl class="cert-grid">' +
          "<dt>Training topic</dt><dd>" + esc(c.title) + "</dd>" +
          "<dt>Requirement</dt><dd>" + esc(c.citation) + "</dd>" +
          "<dt>Trainer</dt><dd>" + esc(trainer) + "</dd>" +
          "<dt>Date completed</dt><dd>" + esc(date(c.completedAt)) + " (started " + esc(date(c.startedAt)) + ")</dd>" +
          "<dt>Length of training</dt><dd>" + esc(hmm(c.creditedMinutes)) + " (hours:minutes of recorded study time, of up to " + esc(hmm(c.maxMinutes)) + ")</dd>" +
          "<dt>Competency evaluation</dt><dd>Online knowledge assessment, score " + c.score + "% (80% required to pass)</dd>" +
          '<dt>Certificate ID</dt><dd class="mono">' + esc(c.id) + "</dd></dl>" +
          '<div class="sig-row"><div>Trainer / training provider</div><div>Employer review (supervisor signature and date)</div></div></div>';
      }).join("<br>");
    }).catch(function (e) {
      if (e.status === 401) { location.href = "trainings.html#account"; return; }
      $("#cert").innerHTML = '<p class="notice error">' + esc(e.message) + "</p>";
    });
    $("#print-btn").addEventListener("click", function () { window.print(); });
  }

  // ---------- training-admin.html ----------
  function initAdmin() {
    var msg = $("#admin-msg");
    var pw = sessionStorage.getItem("cdc-admin") || "";
    function admin(action, extra) {
      var b = extra || {}; b.action = action;
      return api("admin", { body: b, headers: { "X-Admin-Password": pw } });
    }
    function unlock() {
      $("#admin-login").hidden = true;
      $("#admin-panel").hidden = false;
      refresh();
    }
    function refresh() {
      admin("listCodes").then(function (d) {
        $("#codes-body").innerHTML = d.codes.map(function (t) {
          var status = t.revokedAt ? "Cancelled" : t.redeemedBy ? "Used by " + t.redeemedBy : "Unused";
          return '<tr><td class="mono">' + esc(t.code) + "</td><td>" + esc(t.note) + "</td><td>" + esc(status) + "</td><td>" + esc(date(t.createdAt)) +
            "</td><td>" + (t.revokedAt ? "" : '<button class="btn btn-outline" data-revoke="' + esc(t.code) + '">Cancel</button>') + "</td></tr>";
        }).join("") || '<tr><td colspan="5">No codes yet.</td></tr>';
      }).catch(function (e) { show(msg, e.message, true); });
      admin("listLearners").then(function (d) {
        window.__learners = d.learners;
        $("#learners-body").innerHTML = d.learners.sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (l) {
          var mins = l.completions.filter(function (c) { return within(c.completedAt, 730); }).reduce(function (s, c) { return s + c.creditedMinutes; }, 0);
          return "<tr><td>" + esc(l.name) + "<br><small>" + esc(l.email) + "</small></td><td>" + esc(l.organization) + "</td><td>" + esc(l.type) +
            "</td><td>" + l.completions.length + "</td><td>" + esc(hm(mins)) + "</td><td>" +
            (l.type === "employee" ? '<button class="btn btn-outline" data-emp="revokeEmployee" data-email="' + esc(l.email) + '">Remove access</button> ' : "") +
            (l.employeeCode && l.type !== "employee" ? '<button class="btn btn-outline" data-emp="restoreEmployee" data-email="' + esc(l.email) + '">Restore access</button> ' : "") +
            '<button class="btn btn-outline" data-reset="' + esc(l.email) + '">Reset password</button></td></tr>';
        }).join("") || '<tr><td colspan="6">No learners yet.</td></tr>';
      }).catch(function (e) { show(msg, e.message, true); });
    }

    $("#admin-login").addEventListener("submit", function (e) {
      e.preventDefault();
      pw = e.target.password.value;
      admin("listCodes").then(function () { sessionStorage.setItem("cdc-admin", pw); unlock(); })
        .catch(function (err) { show(msg, err.message, true); });
    });
    if (pw) admin("listCodes").then(unlock).catch(function () { sessionStorage.removeItem("cdc-admin"); });

    $("#codes-form").addEventListener("submit", function (e) {
      e.preventDefault();
      admin("createCodes", { count: e.target.count.value, note: e.target.note.value }).then(function (d) {
        show(msg, "New code(s): " + d.codes.map(function (c) { return c.code; }).join(", ") + " — give one code to each employee.", false);
        e.target.reset(); refresh();
      }).catch(function (err) { show(msg, err.message, true); });
    });
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t.dataset.revoke && confirm("Cancel code " + t.dataset.revoke + "? Anyone who used it loses free access.")) {
        admin("revokeCode", { code: t.dataset.revoke }).then(refresh).catch(function (err) { show(msg, err.message, true); });
      }
      if (t.dataset.emp) {
        admin(t.dataset.emp, { email: t.dataset.email }).then(refresh).catch(function (err) { show(msg, err.message, true); });
      }
      if (t.dataset.reset && confirm("Reset the password for " + t.dataset.reset + "?")) {
        admin("resetPassword", { email: t.dataset.reset }).then(function (d) {
          show(msg, "Temporary password for " + t.dataset.reset + ": " + d.temporaryPassword + " (give it to them privately).", false);
        }).catch(function (err) { show(msg, err.message, true); });
      }
    });
    // Training log export: one row per completion, with the documentation fields 245I.05 subd. 2 requires.
    $("#export-btn").addEventListener("click", function () {
      api("catalog").then(function (cat) {
        var p = cat.provider;
        var trainer = p.trainerName ? p.trainerName + (p.trainerCredentials ? ", " + p.trainerCredentials : "") : "Community Development Center";
        var rows = [["Trainee", "Email", "Organization", "Access type", "Training topic", "Requirement", "Trainer", "Competency evaluation", "Date completed", "Length (h:mm)", "Certificate ID"]];
        (window.__learners || []).forEach(function (l) {
          l.completions.forEach(function (c) {
            rows.push([l.name, l.email, l.organization, l.type, c.title, c.citation, trainer, "Online knowledge assessment, " + c.score + "% (80% to pass)",
              c.completedAt.slice(0, 10), hmm(c.creditedMinutes), c.id]);
          });
        });
        var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
        var a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
        a.download = "training-log-" + new Date().toISOString().slice(0, 10) + ".csv";
        a.click();
      });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var page = document.body.dataset.page;
    if (page === "catalog") initCatalog();
    if (page === "portal") initPortal();
    if (page === "module") initModule();
    if (page === "certificate") initCertificate();
    if (page === "admin") initAdmin();
  });
})();
