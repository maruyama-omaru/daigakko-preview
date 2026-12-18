/* 全国介護福祉大学校（仮称）HP の動き
   くらコレ HP の main.js をもとに、この学校で使うところだけを残した。
   - ヘッダーの下線・スマホのメニュー・文字を大きく・スマホの申込みボタン
   - 申込みフォーム：選んだものに合わせて項目を出し分け → 確認 → 送信（送信先は data/config.js）
   - よくある質問の開閉・スクロールで静かに出す */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };

  /* ---------- ヘッダー：スクロールで下線 ---------- */
  var header = document.querySelector(".site-header");
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- スマホのメニュー ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var drawer = document.getElementById("drawer");
  var setMenu = function (open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".menu-text").textContent = open ? "閉じる" : "メニュー";
    drawer.hidden = !open;
  };
  toggle.addEventListener("click", function () { setMenu(drawer.hidden); });
  drawer.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !drawer.hidden) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia("(min-width: 1081px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

  /* ---------- 文字の大きさ（大・標準）。見る人のブラウザだけに覚える ---------- */
  var fsBtns = document.querySelectorAll("[data-fs-toggle]");
  var setFs = function (on) {
    document.documentElement.classList.toggle("is-large", on);
    fsBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", String(on));
      b.querySelector(".fs-label").textContent = on ? "文字を標準に" : "文字を大きく";
      b.setAttribute("aria-label", on ? "文字を標準に" : "文字を大きく");
    });
    try { localStorage.setItem("dg-font-large", on ? "1" : "0"); } catch (e) {}
  };
  if (fsBtns.length) {
    setFs(document.documentElement.classList.contains("is-large"));
    fsBtns.forEach(function (b) {
      b.addEventListener("click", function () { setFs(!document.documentElement.classList.contains("is-large")); });
    });
  }

  /* ---------- スマホの申込みボタン：いちばん上とフッターでは隠す ---------- */
  var sticky = document.querySelector("[data-sticky-cta]");
  if (sticky) {
    var foot = document.querySelector(".site-footer");
    var stickyUpdate = function () {
      var footTop = foot ? foot.getBoundingClientRect().top : Infinity;
      sticky.classList.toggle("is-show", window.scrollY > 320 && footTop > window.innerHeight - 40);
    };
    window.addEventListener("scroll", stickyUpdate, { passive: true });
    window.addEventListener("resize", stickyUpdate);
    stickyUpdate();
  }

  /* ---------- よくある質問：下にすっと伸びて開く ---------- */
  document.querySelectorAll(".faq-item").forEach(function (d) {
    var sum = d.querySelector("summary"), body = d.querySelector(".faq-body");
    if (!sum || !body || reduceMotion) return;
    d.classList.add("is-anim");
    var busy = false;
    sum.addEventListener("click", function (e) {
      e.preventDefault();
      if (busy) return;
      busy = true;
      if (d.open) {
        body.style.height = body.scrollHeight + "px";
        requestAnimationFrame(function () { body.style.height = "0px"; });
        setTimeout(function () { d.open = false; body.style.height = ""; busy = false; }, 220);
      } else {
        d.open = true;
        body.style.height = "0px";
        requestAnimationFrame(function () { body.style.height = body.scrollHeight + "px"; });
        setTimeout(function () { body.style.height = ""; busy = false; }, 220);
      }
    });
  });

  /* ---------- スクロールで静かに出す（トップのコンセプトと特長だけ。読む所は動かさない） ---------- */
  var targets = document.querySelectorAll(".is-top .concept, .is-top .features");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    targets.forEach(function (t) {
      // 最初から画面に入っているものは、そのまま見せる（読み込み直後にちらつかないように）
      if (t.getBoundingClientRect().top < window.innerHeight) return;
      t.classList.add("reveal"); io.observe(t);
    });
  }

  /* ---------- 申込みフォーム ---------- */
  var form = document.getElementById("entry-form");
  if (!form) return;

  // 送信先は data/config.js の formEndpoint（Google の仕組みの URL）。空のあいだは試作として送らない
  var ENDPOINT = (window.DAIGAKKO_CONFIG || {}).formEndpoint || "";
  var MSG_REQUIRED = "入力が必要な項目があります。赤い枠の項目と、必須の選択をご確認ください。";

  // data-show-if="名前:値|値" … その名前で選ばれている値が合うときだけ出す。隠れた項目は送らない・チェックしない
  var conds = form.querySelectorAll("[data-show-if]");
  var valueOf = function (name) {
    var els = form.querySelectorAll('[name="' + name + '"]');
    if (!els.length) return "";
    if (els[0].type === "radio") {
      var c = form.querySelector('[name="' + name + '"]:checked');
      return c ? c.value : "";
    }
    return els[0].value;
  };
  var applyConds = function () {
    // 入れ子になっていても正しく決まるよう、外側から順に2回まわす
    for (var pass = 0; pass < 2; pass++) {
      conds.forEach(function (box) {
        var p = box.getAttribute("data-show-if").split(":");
        var on = p[1].split("|").indexOf(valueOf(p[0])) >= 0;
        var parentHidden = box.parentElement.closest("[data-show-if][hidden]");
        box.hidden = !on || !!parentHidden;
      });
    }
    form.querySelectorAll("input, select, textarea").forEach(function (el) {
      if (el.type === "hidden" || el.name === "website") return;
      el.disabled = !!el.closest("[hidden]");
    });
  };
  // 項目ごとのエラー文（項目のすぐ下に出し、読み上げでも分かるよう aria-invalid と aria-describedby をつなぐ）
  var groupOf = function (el) {
    return el.type === "radio" ? form.querySelectorAll('input[name="' + el.name + '"]') : [el];
  };
  var setErr = function (el, msg) {
    var id = (el.type === "radio" ? el.name : (el.id || el.name)) + "-err";
    var p = document.getElementById(id);
    if (!p) {
      p = document.createElement("p");
      p.className = "field-error"; p.id = id;
      if (el.type === "checkbox") { el.closest(".check").insertAdjacentElement("afterend", p); }
      else if (el.type === "radio") { el.closest("fieldset").appendChild(p); }
      else { el.closest(".field").appendChild(p); }
    }
    p.textContent = msg; p.hidden = false;
    groupOf(el).forEach(function (t) {
      t.setAttribute("aria-invalid", "true");
      var d = (t.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
      if (d.indexOf(id) < 0) { d.push(id); t.setAttribute("aria-describedby", d.join(" ")); }
    });
  };
  var clearErr = function (el) {
    if (!el.name) return;
    var id = (el.type === "radio" ? el.name : (el.id || el.name)) + "-err";
    var p = document.getElementById(id);
    if (p) p.hidden = true;
    groupOf(el).forEach(function (t) {
      t.removeAttribute("aria-invalid");
      var d = (t.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== id; });
      if (d.length) t.setAttribute("aria-describedby", d.join(" ")); else t.removeAttribute("aria-describedby");
    });
  };
  form.addEventListener("change", function (e) {
    applyConds();
    var t = e.target;
    t.classList.remove("is-invalid");
    var chk = t.closest(".check"); if (chk) chk.classList.remove("is-invalid");
    var grp = t.closest(".choices"); if (grp) grp.classList.remove("is-invalid-group");
    clearErr(t);
  });
  form.addEventListener("input", function (e) { e.target.classList.remove("is-invalid"); clearErr(e.target); });
  applyConds();

  var steps = form.querySelectorAll("[data-step]");
  var bar = form.querySelectorAll(".step-bar li");
  var prevB = form.querySelector("[data-step-prev]");
  var nextB = form.querySelector("[data-step-next]");
  var submitB = form.querySelector("[data-submit]");
  var errEl = form.querySelector(".cform-error");
  var cur = 0;

  var okEmail = function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); };
  var okTel = function (v) { return /^[0-9０-９\-－ー‐（）()+＋\s]{10,}$/.test(v); };
  var check = function (box) {
    var bad = [], seen = {};
    box.querySelectorAll("[required]").forEach(function (el) {
      if (el.disabled || el.closest("[hidden]")) return;
      if (el.type === "radio") { if (seen[el.name]) return; seen[el.name] = true; }
      var ok, msg = "";
      if (el.type === "radio") {
        ok = !!form.querySelector('input[name="' + el.name + '"]:checked:not(:disabled)');
        if (!ok) { var g = el.closest(".choices"); if (g) g.classList.add("is-invalid-group"); msg = labelOf(el) + "を選んでください"; }
      } else if (el.type === "checkbox") {
        ok = el.checked;
        if (!ok) { el.closest(".check").classList.add("is-invalid"); msg = el.getAttribute("data-err") || "内容をご確認のうえ、チェックを入れてください"; }
      } else {
        var v = el.value.trim();
        if (v === "") { ok = false; msg = labelOf(el) + (el.tagName === "SELECT" ? "を選んでください" : "を入力してください"); }
        else if (el.type === "email" && !okEmail(v)) { ok = false; msg = "メールアドレスの形をご確認ください（例：hanako@example.jp）"; }
        else if (el.type === "tel" && !okTel(v)) { ok = false; msg = "電話番号を数字でご入力ください（例：090-0000-0000）"; }
        else { ok = true; }
        if (!ok) el.classList.add("is-invalid");
      }
      if (ok) { clearErr(el); } else { setErr(el, msg); if (bad.indexOf(el) < 0) bad.push(el); }
    });
    return bad;
  };
  var showError = function (msg, focusEl) {
    errEl.textContent = msg;
    errEl.hidden = false;
    if (focusEl) focusEl.focus({ preventScroll: false });
  };

  var labelOf = function (el) {
    var t;
    if (el.type === "radio" || el.type === "checkbox") {
      var fs = el.closest("fieldset");
      t = fs && fs.querySelector("legend") ? fs.querySelector("legend").textContent : el.name;
    } else {
      var l = form.querySelector('label[for="' + el.id + '"]');
      t = l ? l.textContent : el.name;
    }
    return t.replace(/必須|任意/g, "").trim();
  };
  var buildConfirm = function () {
    var dl = form.querySelector("[data-confirm]"), seen = {}, html = "";
    steps[0].querySelectorAll("input, select, textarea").forEach(function (el) {
      if (el.disabled || !el.name || seen[el.name] || el.type === "hidden" || el.name === "website" || el.closest("[data-show-if][hidden]")) return;
      if (el.type === "checkbox") return; // 同意の印は確認に出さない
      seen[el.name] = true;
      var v;
      if (el.type === "radio") {
        var c = form.querySelector('input[name="' + el.name + '"]:checked');
        v = c ? c.value : "";
      } else { v = el.value.trim(); }
      if (!v) return;
      html += "<div><dt>" + esc(labelOf(el)) + "</dt><dd>" + esc(v).replace(/\n/g, "<br>") + "</dd></div>";
    });
    dl.innerHTML = html;
  };

  var show = function (n, scroll) {
    cur = n;
    steps.forEach(function (s, i) { s.hidden = i !== n; });
    bar.forEach(function (li, i) { li.classList.toggle("is-current", i === n); li.classList.toggle("is-done", i < n); });
    prevB.hidden = n !== 1;
    nextB.hidden = n !== 0;
    submitB.hidden = n !== 1;
    errEl.hidden = true;
    if (n === 1) buildConfirm();
    if (scroll) form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  };

  nextB.addEventListener("click", function () {
    var bad = check(steps[0]);
    if (bad.length) { showError(MSG_REQUIRED, bad[0]); return; }
    show(1, true);
  });
  prevB.addEventListener("click", function () { show(0, true); });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (cur !== 1) { nextB.click(); return; }
    var bad = check(steps[0]);
    if (bad.length) { show(0, true); showError(MSG_REQUIRED, bad[0]); return; }
    // 迷惑な自動送信よけ：見えない欄に何か入っていたら送らない
    if (form.querySelector('[name="website"]').value) return;

    if (!ENDPOINT) {
      show(2, true);
      prevB.hidden = true; submitB.hidden = true;
      form.querySelector("[data-done-text]").textContent =
        "（試作）入力内容のチェックは通りました。送信先の設定がすんだら、実際に送れるようになります。";
      return;
    }
    // 同じ名前の項目は「、」でつなげて1つにして送る
    var fd = new FormData(form), merged = {};
    fd.forEach(function (v, k) { merged[k] = merged[k] ? merged[k] + "、" + v : String(v); });
    merged.page = location.href;
    submitB.disabled = true; prevB.disabled = true;
    submitB.textContent = "送信しています…";
    fetch(ENDPOINT, { method: "POST", body: new URLSearchParams(merged) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) throw new Error("ng");
        show(2, true);
        prevB.hidden = true; submitB.hidden = true;
      })
      .catch(function () {
        showError("送信できませんでした。時間をおいてもう一度お試しいただくか、お電話でご連絡ください。");
      })
      .then(function () {
        submitB.disabled = false; prevB.disabled = false;
        submitB.textContent = "この内容で申し込む";
      });
  });

  show(0, false);
})();
