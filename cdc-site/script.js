/* ==========================================================================
   Community Development Center — shared behavior
   Theme toggle, mobile nav, scroll reveal, back-to-top, Netlify form AJAX
   ========================================================================== */

(function () {
  "use strict";

  /* ---------- Theme toggle ---------- */
  var THEME_KEY = "armhs-theme";

  function setTheme(theme) {
    if (theme === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* ignore */ }
  }

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var toggles = document.querySelectorAll(".theme-toggle");
    toggles.forEach(function (btn) {
      btn.addEventListener("click", function () {
        setTheme(currentTheme() === "light" ? "dark" : "light");
      });
    });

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

    /* ---------- Netlify AJAX form submit ---------- */
    var form = document.getElementById("assessment-form");
    var successBox = document.getElementById("form-success");
    var errorBox = document.getElementById("form-error");

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        if (successBox) successBox.style.display = "none";
        if (errorBox) errorBox.style.display = "none";

        var submitBtn = form.querySelector("button[type='submit']");
        if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = "Sending..."; }

        fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(form)).toString()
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
            if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Submit Referral Request"; }
          });
      });
    }
  });
})();
