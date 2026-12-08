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
  // What the admin sees about the "you're approved" email to the learner.
  function approvalEmailNote(status) {
    if (status === "sent") return "They've been emailed that they're approved, with a link to start their trainings.";
    if (status === "failed") return "The approval email could not be sent. Use \"Email sign-in link\" on the admin page to try again, or contact them yourself.";
    return "Automatic emails aren't set up on the website yet (RESEND_API_KEY and EMAIL_FROM in Netlify), so they were NOT notified. Contact them yourself.";
  }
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
  // ---------- trainings.html: catalog + sign up / log in ----------
  function initCatalog() {
    var listEl = $("#catalog");
    var msg = $("#auth-msg");

    api("catalog").then(function (data) {
      var reqBody = $("#req-table tbody");
      if (reqBody) reqBody.innerHTML = data.requirements.map(function (r) {
        return "<tr><td><strong>" + esc(r.req) + "</strong><br><small>Minn. Stat. " + esc(r.cite) + "</small></td><td>" + esc(r.who) + "</td><td>" +
          r.modules.map(function (m) { return esc(m.title) + " <small>(" + esc(hm(m.minutes)) + ")</small>"; }).join("<br>") +
          (r.note ? '<br><small class="hint">' + esc(r.note) + "</small>" : "") + "</td></tr>";
      }).join("");
      listEl.innerHTML = data.categories.map(function (cat) {
        var total = cat.modules.reduce(function (s, m) { return s + m.minutes; }, 0);
        return '<div class="category-block reveal in-view">' +
          '<div class="category-head"><div><span class="eyebrow">' + esc(hm(total)) + ' of training</span>' +
          "<h2>" + esc(cat.title) + "</h2><p>" + esc(cat.description) + '</p></div><span class="cite">' + esc(cat.citation) + "</span></div>" +
          '<div class="module-list">' + cat.modules.map(function (m) {
            return '<div class="module-card"><h3>' + esc(m.title) + "</h3><p>" + esc(m.summary) + "</p>" +
              '<div class="module-meta"><span class="pill">Up to ' + esc(hm(m.minutes)) + '</span><span class="pill">' + esc(m.frequency) +
              '</span><span class="pill">' + m.questions + "-question competency check</span></div>" +
              (m.meets && m.meets.length ? '<p class="hint" style="margin-top:6px;"><strong>Meets:</strong> ' + m.meets.map(esc).join("; ") + "</p>" : "") + "</div>";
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

    // "I have read how these trainings work": if it's skipped, highlight the box and bring it into view.
    var agree = $("#su-agree"), agreeBox = agree.closest(".agree-box");
    function flagAgree() { agreeBox.classList.add("needs-check"); agreeBox.scrollIntoView({ block: "center", behavior: "smooth" }); }
    agree.addEventListener("invalid", flagAgree);
    agree.addEventListener("change", function () { agreeBox.classList.remove("needs-check"); if (agree.checked) show(msg, ""); });

    $("#signup-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector("button[type=submit]");
      if (!f.agree.checked) { flagAgree(); f.agree.focus(); show(msg, "Please check the box that says you have read how these trainings work, then press Request free access.", true); return; }
      busy(btn, true, "Requesting access...");
      // The server saves the request and emails the admin an Approve link.
      api("request", { body: {
        name: f.name.value, email: f.email.value, organization: f.organization.value,
        role: f.role.value, website: f.website.value,
      } }).then(function () {
        location.href = "training-portal.html?welcome=1";
      }).catch(function (err) { busy(btn, false); show(msg, err.message, true); });
    });

    $("#login-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, btn = f.querySelector("button[type=submit]");
      busy(btn, true, "Sending...");
      api("signin-link", { body: { email: f.email.value } })
        .then(function (d) { busy(btn, false); f.reset(); show(msg, d.message, false); })
        .catch(function (err) { busy(btn, false); show(msg, err.message, true); });
    });
  }

  // ---------- training-signin.html: one-time sign-in link from email ----------
  function initSignin() {
    var p = new URLSearchParams(location.search);
    var msg = $("#signin-msg");
    // Remove the token from the address bar and history right away.
    history.replaceState(null, "", location.pathname);
    if (!p.get("e") || !p.get("t")) { show(msg, "This sign-in link is incomplete. Request a new one from the Training page.", true); return; }
    api("signin", { body: { e: p.get("e"), x: p.get("x"), t: p.get("t") } })
      .then(function () { show(msg, "You're signed in. Taking you to your trainings…", false); location.replace("training-portal.html"); })
      .catch(function (err) { $("h1").textContent = "Sign-in link didn't work"; show(msg, err.message, true); });
  }

  // ---------- training-approve.html: admin approves from the email link ----------
  function initApprove() {
    var p = new URLSearchParams(location.search);
    var params = { e: p.get("e"), x: p.get("x"), t: p.get("t") };
    var msg = $("#approve-msg");
    var q = "approve?" + new URLSearchParams(params).toString();
    api(q).then(function (d) {
      var r = d.request;
      $("#ap-name").textContent = r.name;
      $("#ap-email").textContent = r.email;
      $("#ap-org").textContent = r.organization;
      $("#ap-role").textContent = r.role;
      $("#ap-date").textContent = date(r.requestedAt);
      $("#approve-card").hidden = false;
      if (r.status === "free") show(msg, "This request is already approved.", false);
    }).catch(function (err) { show(msg, err.message, true); });
    $("#approve-btn").addEventListener("click", function (e) {
      busy(e.target, true, "Approving...");
      api("approve", { body: params }).then(function (d) {
        e.target.hidden = true;
        show(msg, "Approved " + d.request.name + ". " + approvalEmailNote(d.email), d.email === "not-configured" || d.email === "failed");
        history.replaceState(null, "", location.pathname);
      }).catch(function (err) { busy(e.target, false); show(msg, err.message, true); });
    });
  }

  // ---------- training-portal.html: dashboard ----------
  function initPortal() {
    var msg = $("#portal-msg");

    function load() {
      return Promise.all([api("me"), api("catalog")]).then(function (res) {
        render(res[0].user, res[1]);
      }).catch(function (e) {
        if (e.status === 401) { location.href = "trainings.html#account"; return; }
        show(msg, e.message, true);
      });
    }

    function render(user, cat) {
      $("#learner-name").textContent = user.name;
      var pending = user.accessType === "pending";
      if (param("welcome") && pending) show(msg, "Thank you! Your request was received. Community Development Center will review it and email you when your access is approved.", false);
      else if (user.access && param("welcome")) show(msg, "Your access is approved. Start with any module below.", false);

      $("#access-status").textContent = user.access ? "Free access" : pending ? "Request pending approval" : "Access paused";
      $("#no-access").textContent = pending
        ? "Your access request is waiting for approval. We will email you when it is approved. Questions? Email admin@communitydevelopment.center."
        : "Your access to the trainings is paused. Your completed trainings and certificates are still available above. To restore access, email admin@communitydevelopment.center.";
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
        ((m.videos || []).length ? "<h2>Watch first</h2>" + m.videos.map(function (v) {
          return '<figure class="lesson-video"><video controls preload="metadata" playsinline src="' + esc(v.src) + '">' +
            '<track kind="captions" srclang="en" label="English" src="' + esc(v.captions) + '" default>' +
            "Your browser can't play this video.</video><figcaption>" + esc(v.title) + " · captions available (CC)</figcaption></figure>";
        }).join("") : "") +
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

      // Watching a training video counts as active study time.
      root.querySelectorAll("video").forEach(function (v) {
        v.addEventListener("timeupdate", function () { if (!v.paused) lastActivity = Date.now(); });
      });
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
      var modInfo = {};
      res[1].categories.forEach(function (cat) { cat.modules.forEach(function (m) { modInfo[m.id] = m; }); });
      var list = cid === "all" ? (user.completions || []).slice().sort(function (a, b) { return a.completedAt.localeCompare(b.completedAt); })
        : (user.completions || []).filter(function (c) { return c.id === cid; });
      if (!list.length) { $("#cert").innerHTML = '<p class="notice error">Certificate not found.</p>'; return; }
      $("#cert").innerHTML = list.map(function (c) {
        var info = modInfo[c.moduleId] || {};
        var meets = info.meets || [];
        var topics = info.objectives || [];
        return '<div class="certificate"><p class="center eyebrow">Community Development Center · Saint Paul, MN</p><h1>Continuing Education Certificate</h1>' +
          '<p class="center" style="margin-top:-4px;">ARMHS training for unlicensed staff · Minnesota Statutes, section 245I.05</p>' +
          '<p class="center">This certifies that</p><h2 class="center">' + esc(user.name) + "</h2>" +
          '<p class="center">' + esc([user.role, user.organization].filter(Boolean).join(" · ")) + "</p>" +
          '<p class="center">completed the training below and passed its competency check.</p><dl class="cert-grid">' +
          "<dt>Training</dt><dd>" + esc(c.title) + "</dd>" +
          "<dt>Topics covered</dt><dd>" + (topics.length ? "<ul style=\"margin:0;padding-left:18px;\">" + topics.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" : esc(c.title)) + "</dd>" +
          "<dt>Training requirement documented</dt><dd>" + (meets.length ? meets.map(function (x) { return "Minn. Stat. " + esc(x); }).join("<br>") : esc(c.citation)) + "</dd>" +
          "<dt>Trainer (name and credentials)</dt><dd>" + esc(trainer) + "</dd>" +
          "<dt>Training provider</dt><dd>Community Development Center, 2233 University Avenue W, STE 320, Saint Paul, MN 55114</dd>" +
          "<dt>Date completed</dt><dd>" + esc(date(c.completedAt)) + " (started " + esc(date(c.startedAt)) + ")</dd>" +
          "<dt>Length of training</dt><dd>" + esc(hmm(c.creditedMinutes)) + " (hours:minutes of recorded study time, of up to " + esc(hmm(c.maxMinutes)) + ")</dd>" +
          "<dt>Continuing education hours</dt><dd>" + (c.creditedMinutes / 60).toFixed(2) + " hours toward the 30 hours every two years (245I.05, subd. 4(b))</dd>" +
          "<dt>Competency evaluation</dt><dd>Online knowledge assessment graded by the training system, score " + c.score + "% (80% required to pass)" + (c.attempts > 1 ? ", passed on attempt " + c.attempts : "") + "</dd>" +
          "<dt>Delivery method</dt><dd>Online, self-paced</dd>" +
          '<dt>Certificate ID</dt><dd class="mono">' + esc(c.id) + "</dd></dl>" +
          '<p class="hint">This certificate records the training documentation required by Minn. Stat. 245I.05, subd. 2: topics, trainee, trainer name and credentials, method of evaluating competency, date, and length in hours and minutes. ' +
          "The employer decides whether this training meets its training plan (245I.05, subd. 1) and keeps this certificate in the staff person's personnel file (245I.07). " +
          "This continuing education is for unlicensed ARMHS staff working under a mental health professional's treatment supervision (245I.04, 245I.06). It is not board-approved continuing education (CEUs) for license renewal.</p>" +
          '<div class="sig-row"><div>Trainee signature and date</div><div>Employer review: supervisor signature, credentials and date</div></div></div>';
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
    function csvDownload(rows, name) {
      var csv = rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(","); }).join("\r\n");
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
      a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".csv";
      a.click();
    }
    function refresh() {
      return admin("listLearners").then(function (d) {
        window.__learners = d.learners;
        $("#learners-body").innerHTML = d.learners.sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); }).map(function (l) {
          var mins = l.completions.filter(function (c) { return within(c.completedAt, 730); }).reduce(function (s, c) { return s + c.creditedMinutes; }, 0);
          var pending = l.type === "pending";
          var paused = !l.access && !pending;
          var status = pending ? "<strong>Pending</strong>" : paused ? "Paused" : "Active";
          var action = pending ? ["approveAccess", "Approve", "btn-primary"] : paused ? ["restoreAccess", "Restore access", "btn-outline"] : ["revokeAccess", "Pause access", "btn-outline"];
          return "<tr><td>" + esc(l.name) + "<br><small>" + esc(l.email) + "</small></td><td>" + esc(l.organization) + (l.role ? "<br><small>" + esc(l.role) + "</small>" : "") +
            "</td><td>" + esc(date(l.createdAt)) + "</td><td>" + status + "</td><td>" + l.completions.length + "</td><td>" + esc(hm(mins)) + "</td><td>" +
            '<button class="btn ' + action[2] + '" data-access="' + action[0] + '" data-email="' + esc(l.email) + '">' + action[1] + "</button> " +
            (l.access ? '<button class="btn btn-outline" data-signin="' + esc(l.email) + '">Email sign-in link</button>' : "") + "</td></tr>";
        }).join("") || '<tr><td colspan="7">No access requests yet.</td></tr>';
        if (!d.emailConfigured) show(msg, "Automatic emails to learners aren't set up yet (RESEND_API_KEY and EMAIL_FROM in Netlify). Until then, approved learners can't receive sign-in links.", true);
      }).catch(function (e) { show(msg, e.message, true); });
    }

    $("#admin-login").addEventListener("submit", function (e) {
      e.preventDefault();
      pw = e.target.password.value;
      admin("listLearners").then(function () { sessionStorage.setItem("cdc-admin", pw); unlock(); })
        .catch(function (err) { show(msg, err.message, true); });
    });
    if (pw) admin("listLearners").then(unlock).catch(function () { sessionStorage.removeItem("cdc-admin"); });

    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t.dataset.access) {
        admin(t.dataset.access, { email: t.dataset.email }).then(function (d) {
          var done = t.dataset.access === "approveAccess" ? "Approved " : t.dataset.access === "restoreAccess" ? "Restored access for " : "Paused access for ";
          var note = d.email === "none" || t.dataset.access === "revokeAccess" ? "" : " " + approvalEmailNote(d.email);
          refresh().then(function () { show(msg, done + t.dataset.email + "." + note, d.email === "not-configured" || d.email === "failed"); });
        }).catch(function (err) { show(msg, err.message, true); });
      }
      if (t.dataset.signin) {
        admin("sendSigninLink", { email: t.dataset.signin }).then(function () {
          show(msg, "Sign-in link emailed to " + t.dataset.signin + ".", false);
        }).catch(function (err) { show(msg, err.message, true); });
      }
    });
    $("#requests-btn").addEventListener("click", function () {
      var rows = [["Name", "Email", "Organization", "Role", "Requested", "Access", "Trainings completed"]];
      (window.__learners || []).forEach(function (l) {
        rows.push([l.name, l.email, l.organization, l.role, l.createdAt.slice(0, 10), l.type === "pending" ? "Pending" : l.access ? "Active" : "Paused", l.completions.length]);
      });
      csvDownload(rows, "training-access-requests");
    });
    // Training log export: one row per completion, with the documentation fields 245I.05, subd. 2 requires.
    $("#export-btn").addEventListener("click", function () {
      api("catalog").then(function (cat) {
        var p = cat.provider;
        var trainer = p.trainerName ? p.trainerName + (p.trainerCredentials ? ", " + p.trainerCredentials : "") : "Community Development Center";
        var meets = {};
        cat.categories.forEach(function (c) { c.modules.forEach(function (m) { meets[m.id] = (m.meets || []).join(" | "); }); });
        var rows = [["Trainee", "Email", "Organization", "Role", "Training topic", "Requirement documented", "Trainer (name and credentials)", "Competency evaluation", "Date completed", "Length (h:mm)", "Certificate ID"]];
        (window.__learners || []).forEach(function (l) {
          l.completions.forEach(function (c) {
            rows.push([l.name, l.email, l.organization, l.role, c.title, meets[c.moduleId] || c.citation, trainer, "Online knowledge assessment, " + c.score + "% (80% to pass)",
              c.completedAt.slice(0, 10), hmm(c.creditedMinutes), c.id]);
          });
        });
        csvDownload(rows, "training-log");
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
    if (page === "signin") initSignin();
    if (page === "approve") initApprove();
  });
})();
