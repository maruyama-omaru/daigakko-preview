/* 全国介護福祉大学校HP の動き
   - トップを開いたときの動き（星の印・言葉・校名。いまは外している＝build.py の OPENING）と、冒頭の写真・見出しの動き
   - ヘッダーの下線・スマホのメニュー・文字を大きく・スマホの申込みボタン
   - 申込みフォーム：選んだものに合わせて項目を出し分け → 確認 → 送信（送信先は data/config.js）
     事業所・法人は「＋ 受講する方を追加」で何人かまとめて申し込める。入力の途中はこのタブの中だけに一時保存する
   - よくある質問の開閉・スクロールで静かに出す */
(function () {
  "use strict";
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var esc = function (s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  };

  /* ---------- トップを開いたときの動き（同じタブで1回だけ。押すか、キーを押せば飛ばせる） ----------
     星の印がくるくる形を変える → 言葉が1文字ずつ出る → 校名 → 消える。
     動きを減らす設定の方には、星を止め、言葉もまとめて出して短く終える。
     確認用のプレビューでは、合言葉が通ってから始める（pv-unlocked）。?hold-opening を付けると止めたまま（確認・撮影用） */
  var root = document.documentElement;
  // ページ内のリンクでなめらかに動くのは、読み込みと書体がそろってから（style.css の html.is-ready）
  window.addEventListener("load", function () {
    var go = function () { requestAnimationFrame(function () { root.classList.add("is-ready"); }); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
  });
  var opening = document.querySelector(".opening");
  if (opening && root.classList.contains("is-opening")) {
    var opTimers = [], opDone = false, hold = location.search.indexOf("hold-opening") > -1;
    var later = function (f, ms) { opTimers.push(setTimeout(f, ms)); };
    var closeOpening = function () {
      if (opDone) return;
      opDone = true;
      opTimers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
      opening.classList.add("is-out");
      try { sessionStorage.setItem("dg-opening", "1"); } catch (e) {}
      // 消えるのに合わせて、トップの冒頭（写真・見出し）を順に出す。終わったら印を外す
      root.classList.add("hero-enter");
      setTimeout(function () { root.classList.remove("hero-enter"); }, 2400);
      setTimeout(function () { root.classList.remove("is-opening", "op-lock"); }, 650);
    };
    var startOpening = function () {
      root.classList.add("op-lock");
      var mark = opening.querySelector(".opening__mark");
      var kw = opening.querySelector(".opening__kw");
      var STAR = ["·", "✢", "✶", "✻", "✽", "✻", "✶", "✢"], k = 0, n = 0;
      if (!reduceMotion) {
        opTimers.push(setInterval(function () { k = (k + 1) % STAR.length; mark.textContent = STAR[k]; }, 120));
        // 言葉を1文字ずつ span に分けて、少しずつ遅らせて出す
        var walk = function (node) {
          Array.prototype.slice.call(node.childNodes).forEach(function (c) {
            if (c.nodeType === 3) {
              var frag = document.createDocumentFragment();
              c.textContent.split("").forEach(function (ch) {
                var sp = document.createElement("span");
                sp.className = "ch"; sp.textContent = ch;
                sp.style.animationDelay = (n * 0.06).toFixed(2) + "s"; n++;
                frag.appendChild(sp);
              });
              node.replaceChild(frag, c);
            } else { walk(c); }
          });
        };
        walk(kw);
      }
      var shown = false;
      var showWords = function () {
        if (shown || opDone) return;
        shown = true;
        opening.classList.add("is-kw");
        var after = reduceMotion ? 0 : n * 60 + 500;
        later(function () { opening.classList.add("is-brand"); }, after);
        if (!hold) later(closeOpening, after + (reduceMotion ? 1000 : 1200));
      };
      // 文字の書体が届くのを少しだけ待つ（届かなくても1.6秒で出す）
      later(function () {
        if (!document.fonts || document.fonts.status === "loaded") showWords();
        else document.fonts.ready.then(showWords);
      }, reduceMotion ? 200 : 1000);
      later(showWords, 1600);
    };
    opening.addEventListener("click", closeOpening);
    document.addEventListener("keydown", function () {
      if (root.classList.contains("op-lock")) closeOpening();
    });
    if (root.classList.contains("pv-locked")) document.addEventListener("pv-unlocked", startOpening, { once: true });
    else startOpening();
  } else if (root.classList.contains("hero-enter")) {
    /* オープニングを外しているとき（2026-12-18〜）：冒頭の写真・見出しの動きだけ流す。
       印 hero-enter は head の中で描く前に付けてある（build.py の opening_head）。ここでは流れ終わったら外し、
       同じタブでは2回目から流さない。プレビューでは合言葉が通って画面が出てから数える */
    var heroStart = function () {
      try { sessionStorage.setItem("dg-hero", "1"); } catch (e) {}
      setTimeout(function () { root.classList.remove("hero-enter"); }, 2400);
    };
    if (root.classList.contains("pv-locked")) document.addEventListener("pv-unlocked", heroStart, { once: true });
    else heroStart();
  }

  /* ---------- ヘッダー：スクロールで下線 ---------- */
  var header = document.querySelector(".site-header");
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- スマホのメニュー ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var drawer = document.getElementById("drawer");
  /* 開いている間は、画面の下まで覆い（style.css）、後ろのページを止め、Tab がメニューの外（本文・フッター・下の申込みボタン）へ
     抜けないように、ヘッダーのほかを inert にする（2026-12-19） */
  var siteHeader = document.querySelector(".site-header");
  var behind = Array.prototype.filter.call(document.body.children, function (el) {
    return el !== siteHeader && el.tagName !== "SCRIPT" && el.tagName !== "STYLE";
  });
  var setMenu = function (open) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".menu-text").textContent = open ? "閉じる" : "メニュー";
    drawer.hidden = !open;
    root.classList.toggle("menu-open", open);
    behind.forEach(function (el) { el.inert = open; });
  };
  toggle.addEventListener("click", function () { setMenu(drawer.hidden); });
  drawer.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !drawer.hidden) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia("(min-width: 1240px)").addEventListener("change", function (m) { if (m.matches) setMenu(false); });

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

  /* ---------- 講師のスライダー（トップ）：指で横に送る。自動では動かない ----------
     真ん中に近い人ほど大きく・濃く（指の動きにそのままついてくる）。横の人を押すと真ん中へ来て、真ん中の人を押すと講師ページへ。
     キーボードで講師に移る・左右の矢印キーでも、その人が真ん中に来る。前後のボタンと「01 / 04」もある。
     キーボードで動かしたときは、すっと動かさずにその場で切り替える。
     横の人は写真だけを薄くする（文字は読める濃さのまま）。
     動きを減らす設定の方には、大きさは変えず濃さだけで真ん中を示す */
  var tsl = document.querySelector("[data-tslider]");
  if (tsl) {
    var track = tsl.querySelector(".tslider__track");
    var slides = Array.prototype.slice.call(track.querySelectorAll(".tslide"));
    var tPrev = tsl.querySelector("[data-tslider-prev]"), tNext = tsl.querySelector("[data-tslider-next]");
    var tNow = tsl.querySelector("[data-tslider-now]");
    var tImgs = slides.map(function (s) { return s.querySelector(".tslide__img"); });
    var tCur = -1, tGoal = -1, tRaf = 0, MIN = 0.86, mids = [], unit = 1, half = 0;
    // 位置は最初と画面の幅が変わったときだけ測る（動いている間は書くだけにして軽くする）
    var measure = function () {
      mids = slides.map(function (el) { return el.offsetLeft + el.offsetWidth / 2; });
      unit = slides.length > 1 ? mids[1] - mids[0] : 1;
      half = track.clientWidth / 2;
    };
    var setActive = function (i) {
      var dir = i > tCur ? 1 : -1, first = tCur === -1;
      tCur = i;
      slides.forEach(function (s, k) { s.classList.toggle("is-active", k === i); });
      tPrev.setAttribute("aria-disabled", i === 0 ? "true" : "false");
      tNext.setAttribute("aria-disabled", i === slides.length - 1 ? "true" : "false");
      tNow.textContent = (i < 9 ? "0" : "") + (i + 1);
      // 数字は、進むときは下から・戻るときは上から入れ替わる
      if (!first && !reduceMotion && tNow.animate) {
        tNow.animate([{ transform: "translateY(" + dir * 70 + "%)", opacity: 0 }, { transform: "none", opacity: 1 }],
          { duration: 300, easing: "cubic-bezier(.23,1,.32,1)" });
      }
    };
    var paint = function () {
      tRaf = 0;
      if (unit <= 0) measure();   // 見えていない間に測ると 0 になるので、測り直す
      var c = track.scrollLeft + half, best = 0, bestD = Infinity;
      slides.forEach(function (s, i) {
        var d = Math.abs(mids[i] - c) / unit, p = Math.max(0, 1 - d);
        if (!reduceMotion) s.style.transform = "scale(" + (MIN + (1 - MIN) * p).toFixed(4) + ")";
        if (tImgs[i]) tImgs[i].style.opacity = (0.5 + 0.5 * p).toFixed(3);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best === tGoal) tGoal = -1;
      if (best !== tCur) setActive(best);
    };
    var schedule = function () { if (!tRaf) tRaf = requestAnimationFrame(paint); };
    // instant＝キーボードから（すっと動かさない）
    var goTo = function (i, instant) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      if (unit <= 0) measure();
      tGoal = i;
      track.scrollTo({ left: mids[i] - half, behavior: (reduceMotion || instant) ? "auto" : "smooth" });
    };
    // 動いている途中でボタンを続けて押しても、押した数だけ進む（行き先から数える）
    var base = function () { return tGoal < 0 ? tCur : tGoal; };
    track.addEventListener("scroll", schedule, { passive: true });
    track.addEventListener("pointerdown", function () { tGoal = -1; }, { passive: true });
    track.addEventListener("wheel", function () { tGoal = -1; }, { passive: true });
    window.addEventListener("resize", function () { measure(); schedule(); });
    tPrev.addEventListener("click", function () { goTo(base() - 1); });
    tNext.addEventListener("click", function () { goTo(base() + 1); });
    // 横の人を押したら、講師ページへは飛ばずに真ん中へ（キーボードの Enter はそのまま飛ぶ）
    track.addEventListener("click", function (e) {
      var s = e.target.closest(".tslide"); if (!s) return;
      var i = slides.indexOf(s);
      if (i !== tCur && e.detail !== 0) { e.preventDefault(); goTo(i); }
    });
    track.addEventListener("focusin", function (e) {
      var s = e.target.closest(".tslide");
      if (s && slides.indexOf(s) !== tCur) goTo(slides.indexOf(s), e.target.matches(":focus-visible"));
    });
    track.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      var i = base() + (e.key === "ArrowRight" ? 1 : -1);
      if (i < 0 || i >= slides.length) return;
      e.preventDefault();
      slides[i].querySelector("a").focus({ preventScroll: true });
      goTo(i, true);
    });
    tsl.classList.add("is-ready");
    var startSlider = function () {
      measure();
      // 広い画面では左右に人が見えるので、真ん中あたりの人から始める（左側が空かないように）。スマホは1人目から
      if (window.matchMedia("(min-width: 901px)").matches && slides.length > 2) {
        track.scrollLeft = mids[Math.floor((slides.length - 1) / 2)] - half;
      }
      paint();
    };
    // 確認用のプレビューでは、合言葉が通って画面が見えてから測る
    if (root.classList.contains("pv-locked")) document.addEventListener("pv-unlocked", startSlider, { once: true });
    else startSlider();
  }

  /* ---------- 講師の写真が、次のページへつながって動く（ページの切り替え） ----------
     トップのスライダー・講師の一覧・「ほかの講師」で押した人の写真が、講師ページの大きな写真へ移って広がる。
     style.css の @view-transition に対応したブラウザだけ（対応していなければ、いつもどおり切り替わる）。
     講師ページへ行くとき以外と、押した写真が画面に見えていないときは動かさない。動きを減らす設定の方にも出さない（style.css） */
  var tPhotos = function () { return document.querySelectorAll("[data-tphoto]"); };
  var clearT = function () { Array.prototype.forEach.call(tPhotos(), function (el) { el.style.viewTransitionName = ""; }); };
  window.addEventListener("pageswap", function (e) {
    if (!e.viewTransition) return;
    clearT();
    var to = e.activation && e.activation.entry ? e.activation.entry.url : "";
    var m = /\/teacher-([\w-]+)\.html/.exec(to);
    var el = m && document.querySelector('[data-tphoto="' + m[1] + '"]:not(.t-hero__img)');
    var r = el && el.getBoundingClientRect();
    if (!el || r.bottom < 0 || r.top > window.innerHeight) { e.viewTransition.skipTransition(); return; }
    var hero = document.querySelector(".t-hero__img");
    if (hero) hero.style.viewTransitionName = "none"; // 講師ページから別の講師へ行くときは、行き先の人の写真だけを動かす
    el.style.viewTransitionName = "tphoto";
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) clearT(); }); // 戻るボタンで戻ってきたとき

  /* ---------- スクロールで静かに出す（トップだけ。読む所は動かさない） ----------
     1つのまとまりは1回だけ。カードの並びは左から順に（style.css の reveal-group）。最初から画面に入っているものは動かさない */
  var targets = document.querySelectorAll(".is-top .concept, .is-top .tsec__head, .is-top .tslider, .is-top .office-band, .is-top .cta-band__card");
  var groups = document.querySelectorAll(".is-top .news-cards, .is-top .features, .is-top .rm-rows, .is-top .steps");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    var watch = function (t, cls) {
      // 最初から画面に入っているものは、そのまま見せる（読み込み直後にちらつかないように）
      if (t.getBoundingClientRect().top < window.innerHeight) return;
      t.classList.add(cls); io.observe(t);
    };
    targets.forEach(function (t) { watch(t, "reveal"); });
    groups.forEach(function (t) { watch(t, "reveal-group"); });
  }

  /* ---------- 申込みフォーム ---------- */
  var form = document.getElementById("entry-form");
  if (!form) return;

  // 送信先は data/config.js の formEndpoint（Google の仕組みの URL）。空のあいだは試作として送らない
  var ENDPOINT = (window.DAIGAKKO_CONFIG || {}).formEndpoint || "";
  var MSG_REQUIRED = "入力が必要な項目があります。赤い枠の項目と、必須の選択をご確認ください。";
  var MAX_PERSONS = Number(form.getAttribute("data-max-persons")) || 12;
  var DRAFT_KEY = "dg-entry-draft";
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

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

  /* --- 事業所・法人：受講する方を追加（2人目から。名前は name_2 のように番号をつけて送る） --- */
  var personsBox = form.querySelector("[data-persons]");
  var tpl = document.getElementById("person-tpl");
  var addB = form.querySelector("[data-add-person]");
  var p1Tag = form.querySelector("[data-p1-tag]");
  var SFX = /_\d+$/;
  var extras = function () { return personsBox ? personsBox.querySelectorAll("[data-person]") : []; };
  // いま送る対象になっている追加の人数（「個人」に戻すと隠れて、送らない）。
  // 確認の画面では入力の画面ごと隠れるので、出し分け（data-show-if）で隠れているかだけを見る
  var extrasActive = function () { return personsBox && !personsBox.closest("[data-show-if][hidden]") ? extras().length : 0; };
  var addPerson = function () {
    personsBox.insertAdjacentHTML("beforeend", tpl.innerHTML.replace(/__N__/g, String(extras().length + 2)));
    return personsBox.lastElementChild;
  };
  var readPerson = function (box) {
    var o = {};
    each(box.querySelectorAll("input, select, textarea"), function (el) { o[el.name.replace(SFX, "")] = el.value; });
    return o;
  };
  var writePerson = function (box, o) {
    each(box.querySelectorAll("input, select, textarea"), function (el) {
      var k = el.name.replace(SFX, "");
      if (o[k] != null) el.value = o[k];
    });
  };
  var updatePersons = function () {
    if (!personsBox) return;
    addB.hidden = extras().length + 1 >= MAX_PERSONS;
    p1Tag.hidden = extrasActive() === 0;
  };

  var applyConds = function () {
    // 入れ子になっていても正しく決まるよう、外側から順に2回まわす
    for (var pass = 0; pass < 2; pass++) {
      each(conds, function (box) {
        var p = box.getAttribute("data-show-if").split(":");
        var on = p[1].split("|").indexOf(valueOf(p[0])) >= 0;
        var parentHidden = box.parentElement.closest("[data-show-if][hidden]");
        box.hidden = !on || !!parentHidden;
      });
    }
    each(form.querySelectorAll("input, select, textarea"), function (el) {
      if (el.type === "hidden" || el.name === "website") return;
      el.disabled = !!el.closest("[hidden]");
    });
    updatePersons();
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
    each(groupOf(el), function (t) {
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
    each(groupOf(el), function (t) {
      t.removeAttribute("aria-invalid");
      var d = (t.getAttribute("aria-describedby") || "").split(" ").filter(function (x) { return x && x !== id; });
      if (d.length) t.setAttribute("aria-describedby", d.join(" ")); else t.removeAttribute("aria-describedby");
    });
  };
  var clearAllErr = function () {
    each(form.querySelectorAll("[aria-invalid]"), clearErr);
    each(form.querySelectorAll(".is-invalid"), function (el) { el.classList.remove("is-invalid"); });
    each(form.querySelectorAll(".is-invalid-group"), function (el) { el.classList.remove("is-invalid-group"); });
  };

  /* --- 入力の途中を、このタブの中だけに一時保存（タブを閉じると消える。同意のチェックは保存しない） --- */
  var draftNote = form.querySelector("[data-draft-note]");
  var saveDraft = function () {
    try {
      var d = { v: {}, extras: extras().length };
      each(form.querySelectorAll("input, select, textarea"), function (el) {
        if (!el.name || el.name === "website" || el.type === "hidden" || el.type === "checkbox") return;
        if (el.type === "radio") { if (el.checked) d.v[el.name] = el.value; return; }
        if (el.value) d.v[el.name] = el.value;
      });
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(d));
    } catch (e) {}
  };
  var dropDraft = function () { try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {} };
  var loadDraft = function () {
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null"); } catch (e) {}
    if (!d || typeof d.v !== "object" || !d.v) return false;
    var n = Math.min(Math.max(Number(d.extras) || 0, 0), MAX_PERSONS - 1);
    if (personsBox) for (var i = 0; i < n; i++) addPerson();
    var typed = false;
    Object.keys(d.v).forEach(function (k) {
      if (!/^[a-z_0-9]+$/.test(k)) return;
      var v = String(d.v[k]);
      each(form.querySelectorAll('[name="' + k + '"]'), function (el) {
        if (el.type === "radio") { el.checked = el.value === v; }
        else { el.value = v; typed = typed || v !== ""; }
      });
    });
    return typed;
  };

  form.addEventListener("change", function (e) {
    applyConds();
    var t = e.target;
    t.classList.remove("is-invalid");
    var chk = t.closest(".check"); if (chk) chk.classList.remove("is-invalid");
    var grp = t.closest(".choices"); if (grp) grp.classList.remove("is-invalid-group");
    clearErr(t);
    saveDraft();
  });
  form.addEventListener("input", function (e) { e.target.classList.remove("is-invalid"); clearErr(e.target); saveDraft(); });

  if (personsBox) {
    addB.addEventListener("click", function () {
      if (extras().length + 1 >= MAX_PERSONS) return;
      var box = addPerson();
      applyConds(); saveDraft();
      box.querySelector("input").focus();
    });
    personsBox.addEventListener("click", function (e) {
      var del = e.target.closest("[data-del-person]");
      if (!del) return;
      var box = del.closest("[data-person]");
      var list = Array.prototype.map.call(extras(), readPerson);
      var idx = Array.prototype.indexOf.call(extras(), box);
      var filled = Object.keys(list[idx]).some(function (k) { return list[idx][k]; });
      if (filled && !window.confirm((idx + 2) + "人目の方の入力内容を消します。よろしいですか？")) return;
      list.splice(idx, 1);
      // 番号を詰めて作り直す（3人目を消したら、4人目が3人目になる）
      personsBox.innerHTML = "";
      list.forEach(function (o) { writePerson(addPerson(), o); });
      applyConds(); saveDraft();
      var next = extras()[idx] || extras()[idx - 1];
      (next ? next.querySelector("h3") : addB).focus();
    });
  }

  if (loadDraft()) {
    draftNote.hidden = false;
    // 出したあとで文を入れると、読み上げでも伝わる
    setTimeout(function () { form.querySelector("[data-draft-msg]").textContent = "入力の途中だった内容を戻しました。"; }, 50);
  }
  applyConds();

  var steps = form.querySelectorAll("[data-step]");
  var bar = form.querySelectorAll(".step-bar li");
  var prevB = form.querySelector("[data-step-prev]");
  var nextB = form.querySelector("[data-step-next]");
  var submitB = form.querySelector("[data-submit]");
  var errEl = form.querySelector(".cform-error");
  var cur = 0;

  form.querySelector("[data-draft-clear]").addEventListener("click", function () {
    if (!window.confirm("入力した内容をすべて消して、最初から入力しますか？")) return;
    form.reset();
    if (personsBox) personsBox.innerHTML = "";
    clearAllErr();
    dropDraft();
    draftNote.hidden = true;
    errEl.hidden = true;
    applyConds();
    steps[0].querySelector("[data-step-h]").focus();
  });

  var okEmail = function (v) { return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v); };
  var okTel = function (v) { return /^[0-9０-９\-－ー‐（）()+＋\s]{10,}$/.test(v); };
  var check = function (box) {
    var bad = [], seen = {};
    each(box.querySelectorAll("[required]"), function (el) {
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
  // 送れなかったときは、その場で電話できるよう番号をリンクにして出す
  var showSendError = function () {
    var tel = form.getAttribute("data-tel") || "";
    errEl.textContent = "";
    errEl.appendChild(document.createTextNode("送信できませんでした。時間をおいてもう一度お試しいただくか、お電話（"));
    var a = document.createElement("a");
    a.href = "tel:" + tel; a.textContent = tel;
    errEl.appendChild(a);
    errEl.appendChild(document.createTextNode("）でご連絡ください。"));
    errEl.hidden = false;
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
    t = t.replace(/必須|任意/g, "").trim();
    // 何人かまとめて申し込むときは、1人目にも「1人目の」をつける（2人目以降はラベルに入っている）
    if (extrasActive() && el.closest("[data-person1]")) t = "1人目の" + t;
    return t;
  };
  var buildConfirm = function () {
    var dl = form.querySelector("[data-confirm]"), seen = {}, html = "";
    each(steps[0].querySelectorAll("input, select, textarea"), function (el) {
      if (el.disabled || !el.name || seen[el.name] || el.type === "hidden" || el.name === "website" || el.closest("[data-show-if][hidden]")) return;
      if (el.type === "checkbox") return; // 同意の印は確認に出さない
      seen[el.name] = true;
      var v;
      if (el.type === "radio") {
        var c = form.querySelector('input[name="' + el.name + '"]:checked');
        v = c ? c.value : "";
      } else { v = el.value.trim(); }
      if (!v) return;
      // 2人目以降は、その人の最初の行の上に区切りの線を入れる
      var cls = el.closest("[data-person]") && /^name_\d+$/.test(el.name) ? ' class="confirm-next"' : "";
      html += "<div" + cls + "><dt>" + esc(labelOf(el)) + "</dt><dd>" + esc(v).replace(/\n/g, "<br>") + "</dd></div>";
    });
    dl.innerHTML = html;
    // 何人かまとめて申し込むときは、学費に人数と合計を出す
    var total = form.querySelector("[data-fee-total]"), n = extrasActive() + 1;
    if (total) {
      total.hidden = n < 2;
      total.textContent = n < 2 ? "" : n + "名の合計 " + (Number(total.getAttribute("data-fee-total")) * n).toLocaleString("ja-JP") + "円（税込）";
    }
  };

  // 手順を切り替えたら、その手順の見出しに読み上げの位置を移す（画面のスクロールは別に行う）
  var show = function (n, scroll) {
    cur = n;
    each(steps, function (s, i) { s.hidden = i !== n; });
    each(bar, function (li, i) { li.classList.toggle("is-current", i === n); li.classList.toggle("is-done", i < n); });
    prevB.hidden = n !== 1;
    nextB.hidden = n !== 0;
    submitB.hidden = n !== 1;
    errEl.hidden = true;
    if (n === 1) buildConfirm();
    if (scroll) {
      var h = steps[n].querySelector("[data-step-h]");
      if (h) h.focus({ preventScroll: true });
      form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  };
  var done = function (text) {
    show(2, true);
    prevB.hidden = true; submitB.hidden = true;
    if (text) form.querySelector("[data-done-text]").textContent = text;
    dropDraft();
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
      done("（試作）入力内容のチェックは通りました。送信先の設定がすんだら、実際に送れるようになります。");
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
        done("");
      })
      .catch(function () { showSendError(); })
      .then(function () {
        submitB.disabled = false; prevB.disabled = false;
        submitB.textContent = "この内容で申し込む";
      });
  });

  show(0, false);
})();
