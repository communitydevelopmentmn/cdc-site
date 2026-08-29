/* ==========================================================================
   Community Development Center — shared behavior
   Mobile nav, scroll reveal, back-to-top, Netlify form AJAX
   ========================================================================== */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    /* ---------- Mobile hamburger menu ---------- */
    var hamburger = document.querySelector(".hamburger");
    var mobileMenu = document.querySelector(".mobile-menu");
    if (hamburger && mobileMenu) {
      hamburger.addEventListener("click", function () {
        mobileMenu.classList.toggle("open");
        var isOpen = mobileMenu.classList.contains("open");
        hamburger.setAttribute("aria-expanded", isOpen ? "true" : "false");
      });
    }

    /* ---------- Scroll reveal ---------- */
    var reveals = document.querySelectorAll(".reveal");
    var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || !("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("in-view"); });
    } else {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15 });
      reveals.forEach(function (el) { observer.observe(el); });
    }

    /* ---------- Back to top ---------- */
    var backToTop = document.getElementById("back-to-top");
    if (backToTop) {
      window.addEventListener("scroll", function () {
        if (window.scrollY > 480) {
          backToTop.classList.add("visible");
        } else {
          backToTop.classList.remove("visible");
        }
      });
      backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
      });
    }

    /* ---------- Conditional referral / insurance fields ---------- */
    var referralSource = document.getElementById("referral-source");
    var referralOrgField = document.getElementById("referral-org-field");
    if (referralSource && referralOrgField) {
      var professionalSources = ["hospital", "physician", "court", "county", "other-provider", "employer"];
      referralSource.addEventListener("change", function () {
        if (professionalSources.indexOf(referralSource.value) !== -1) {
          referralOrgField.classList.add("visible");
        } else {
          referralOrgField.classList.remove("visible");
        }
      });
    }

    var insuranceStatus = document.getElementById("insurance-status");
    var insuranceDetails = document.getElementById("insurance-details");
    if (insuranceStatus && insuranceDetails) {
      insuranceStatus.addEventListener("change", function () {
        if (insuranceStatus.value === "yes") {
          insuranceDetails.classList.add("visible");
        } else {
          insuranceDetails.classList.remove("visible");
        }
      });
    }

    /* ---------- Netlify AJAX form submit (works for any number of forms) ---------- */
    var ajaxForms = document.querySelectorAll(".ajax-form");
    ajaxForms.forEach(function (form) {
      var successBox = form.querySelector(".form-success");
      var errorBox = form.querySelector(".form-error");
      var submitBtn = form.querySelector("button[type='submit']");
      var originalBtnText = submitBtn ? submitBtn.textContent : "";

      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (successBox) successBox.style.display = "none";
        if (errorBox) errorBox.style.display = "none";

        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Sending..."; }

        /* Sent as multipart/form-data (no Content-Type header — the browser sets the
           correct boundary itself) so file inputs, like a resume upload, actually
           transmit their bytes. A plain URL-encoded body would silently drop files. */
        fetch("/", {
          method: "POST",
          body: new FormData(form)
        })
          .then(function (response) {
            if (response.ok) {
              form.reset();
              if (referralOrgField) referralOrgField.classList.remove("visible");
              if (insuranceDetails) insuranceDetails.classList.remove("visible");
              if (successBox) successBox.style.display = "block";
              if (successBox) successBox.scrollIntoView({ behavior: "smooth", block: "center" });
            } else {
              if (errorBox) errorBox.style.display = "block";
            }
          })
          .catch(function () {
            if (errorBox) errorBox.style.display = "block";
          })
          .finally(function () {
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = originalBtnText; }
          });
      });
    });

    /* ---------- Qualification-route conditional fields (job applications) ---------- */
    document.querySelectorAll("[data-route-trigger]").forEach(function (trigger) {
      var form = trigger.closest("form");
      if (!form) return;
      var conditionals = form.querySelectorAll(".conditional-field[data-show-for]");

      function updateRouteFields() {
        var val = trigger.value;
        conditionals.forEach(function (el) {
          var showFor = (el.getAttribute("data-show-for") || "").split(",").map(function (s) { return s.trim(); });
          if (showFor.indexOf(val) !== -1) {
            el.classList.add("visible");
          } else {
            el.classList.remove("visible");
          }
        });
      }

      trigger.addEventListener("change", updateRouteFields);
      updateRouteFields();
    });

    /* ---------- Job application panels (Careers page) ---------- */
    var applyTriggers = document.querySelectorAll(".apply-trigger");
    var applyPanels = document.querySelectorAll(".application-panel");
    var openingsSection = document.getElementById("current-openings");

    function hideAllPanels() {
      applyPanels.forEach(function (panel) { panel.classList.remove("visible"); });
    }

    applyTriggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var targetId = btn.getAttribute("data-target");
        var targetPanel = document.getElementById(targetId);
        if (!targetPanel) return;
        hideAllPanels();
        targetPanel.classList.add("visible");
        targetPanel.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
      });
    });

    document.querySelectorAll(".apply-back").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        hideAllPanels();
        if (openingsSection) {
          openingsSection.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
        }
      });
    });
  });
})();
