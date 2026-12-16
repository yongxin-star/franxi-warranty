/* ===== FRANXI Support — interactions ===== */
(function () {
  "use strict";

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", function (e) {
      if (nav.classList.contains("is-open") && !nav.contains(e.target) && !toggle.contains(e.target)) {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Accordions (troubleshooting + FAQ) ---------- */
  document.querySelectorAll("[data-accordion]").forEach(function (group) {
    var kind = group.getAttribute("data-accordion");
    var triggers = group.querySelectorAll(kind === "faq" ? ".faq-q" : ".accordion-q");

    triggers.forEach(function (trigger, index) {
      trigger.addEventListener("click", function () {
        var isOpen = trigger.classList.contains(kind === "faq" ? "is-active" : "is-open");

        triggers.forEach(function (other, i) {
          if (kind === "faq") {
            other.classList.remove("is-active");
            other.setAttribute("aria-expanded", "false");
            var answers = document.querySelectorAll(".faq-answer");
            if (answers[i]) answers[i].classList.remove("is-active");
          } else {
            other.classList.remove("is-open");
            other.setAttribute("aria-expanded", "false");
            other.parentElement.classList.remove("is-open");
          }
        });

        if (!isOpen) {
          if (kind === "faq") {
            trigger.classList.add("is-active");
            trigger.setAttribute("aria-expanded", "true");
            var answer = document.querySelectorAll(".faq-answer")[index];
            if (answer) answer.classList.add("is-active");
          } else {
            trigger.classList.add("is-open");
            trigger.setAttribute("aria-expanded", "true");
            trigger.parentElement.classList.add("is-open");
          }
        }
      });
    });
  });

  /* ---------- Toast helper ---------- */
  var toast = document.getElementById("toast");
  var toastTimer;
  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove("show"); }, 2800);
  }

  /* ---------- Copy email ---------- */
  var email = "support@franxi.net";
  var pageLang = document.documentElement.lang || "en";
  var COPY_OK = pageLang === "zh-CN" ? "邮箱地址已复制" : (pageLang.indexOf("es") === 0 ? "Correo electrónico copiado" : "Email address copied");
  var COPY_FAIL = pageLang === "zh-CN" ? "复制失败，请手动选择地址" : (pageLang.indexOf("es") === 0 ? "No se pudo copiar: selecciona la dirección manualmente" : "Copy failed — please select the address manually");
  var copyButtons = document.querySelectorAll("[data-copy-email]");
  if (copyButtons.length) {
    function copyEmail() {
      function fallback() {
        var input = document.createElement("textarea");
        input.value = email;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        try { document.execCommand("copy"); showToast(COPY_OK); }
        catch (err) { showToast(COPY_FAIL); }
        document.body.removeChild(input);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(function () {
          showToast(COPY_OK);
        }).catch(fallback);
      } else {
        fallback();
      }
    }
    copyButtons.forEach(function (btn) { btn.addEventListener("click", copyEmail); });
  }

  /* ---------- Newsletter (UI preview only) ---------- */
  var newsletter = document.getElementById("newsletterForm");
  if (newsletter) {
    newsletter.addEventListener("submit", function (e) {
      e.preventDefault();
      newsletter.reset();
      showToast("Thanks for subscribing!");
    });
  }

  /* ---------- Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
