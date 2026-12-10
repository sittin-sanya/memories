(function () {
  "use strict";

  var C = window.GIFT || {};
  var html = document.documentElement;
  var nf = new Intl.NumberFormat("ar-EG");
  var params = new URLSearchParams(location.search);
  var shot = params.has("shot");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function setText(id, v) { var el = document.getElementById(id); if (el && v) el.textContent = v; }
  function toDate(v) { if (!v) return null; var d = new Date(String(v) + "T00:00:00"); return isNaN(d.getTime()) ? null : d; }
  function fmtLong(d) { return d ? new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" }).format(d) : ""; }
  function fmtShort(d) { return d ? new Intl.DateTimeFormat("ar-EG", { month: "long", year: "numeric" }).format(d) : ""; }

  /* ---------- الهوية واللون ---------- */
  document.title = "هدية";   // اسم صاحبة الهدية بيظهر في العنوان بعد فتح القفل بس
  if (C.theme && C.theme.accent) html.style.setProperty("--gold", C.theme.accent);


  /* ---------- الهيرو ---------- */
  if (C.hero) {
    setText("heroKicker", C.hero.kicker);
    setText("heroSub", C.hero.subtitle);
    setText("heroNote", C.hero.note);
  }
  var nameEl = $("#heroName");
  if (nameEl && C.recipient) {
    var words = C.recipient.trim().split(/\s+/);
    words.forEach(function (word, i) {
      var s = document.createElement("span");
      s.textContent = word;
      s.style.animationDelay = (0.25 + i * 0.16) + "s";
      nameEl.appendChild(s);
      if (i < words.length - 1) nameEl.appendChild(document.createTextNode(" "));
    });
  }

  /* ---------- العداد ---------- */
  var start = toDate(C.since);
  var days = start ? Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000)) : 0;
  if (C.counter) {
    setText("counterLabel", C.counter.label);
    var sinceTpl = C.counter.since || "{date}";
    setText("sinceLine", sinceTpl.replace("{date}", fmtLong(start)));
  }
  var numEl = $("#daysNum"), unitEl = $("#counterUnit");

  function renderDays(n) {
    if (!numEl) return;
    if (n === 1) { numEl.textContent = "يوم واحد"; if (unitEl) unitEl.style.display = "none"; return; }
    if (n === 2) { numEl.textContent = "يومين"; if (unitEl) unitEl.style.display = "none"; return; }
    if (unitEl) { unitEl.style.display = ""; unitEl.textContent = (n >= 3 && n <= 10) ? "أيام" : "يوم"; }
    numEl.textContent = nf.format(n);
  }
  function animateDays() {
    if (!numEl || days < 3 || shot || reduce) { renderDays(days); return; }
    var t0 = null, dur = 1400;
    function frame(t) {
      if (!t0) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      renderDays(Math.max(1, Math.round(days * eased)));
      if (k < 1) window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }
  renderDays(days);

  /* ---------- بناء المحتوى (بيتنادى بعد فتح القفل بس) ---------- */
  var built = false;
  function buildContent() {
    if (built) return;
    built = true;
    buildGallery();
    buildTimeline();
    buildLetter();
    buildClosing();
    setupMusic();
    setupReveals();
  }

  /* ---------- المعرض ---------- */
  var imageSlots = [];

  /* نفس نسخة المحتوى بتتحط على ملفات الصور كـ ?v= عشان الكاش ما يخدمش نسخة قديمة */
  function withVersion(p) {
    var v = C.version ? "?v=" + C.version : "";
    return (v && p.indexOf("?") === -1) ? p + v : p;
  }

  function fillImages() {
    var map = window.MEMORY_IMAGES || {};
    imageSlots.forEach(function (slot) {
      var data = map[slot.key];
      if (!data) return;
      if (slot.img.getAttribute("src") !== data) slot.img.src = data;
      if (slot.img.parentNode) slot.img.parentNode.classList.remove("is-text");
    });
  }

  /* لو صورة ما وصلتش خالص: الكارت يظهر بالكلام بس، مش إطار مكسور */
  function settleImages() {
    var map = window.MEMORY_IMAGES || {};
    imageSlots.forEach(function (slot) {
      if (map[slot.key]) return;
      if (slot.img.parentNode) slot.img.parentNode.classList.add("is-text");
    });
  }

  function buildGallery() {
  var track = $("#galleryTrack");
  var dotsEl = $("#galleryDots");
  var dots = [];
  if (track) {
    var photos = (C.gallery && C.gallery.photos) || [];
    setText("galleryTitle", C.gallery && C.gallery.title);
    photos.forEach(function (p, i) {
      var fig = document.createElement("figure");
      fig.className = "shot reveal";
      fig.style.setProperty("--i", Math.min(i, 3));
      var img = document.createElement("img");
      var initial = p.src || (window.MEMORY_IMAGES || {})[p.key] || "";
      if (initial) img.src = initial;
      img.alt = p.caption || ("صورة " + (i + 1));
      img.loading = i < 2 ? "eager" : "lazy";
      img.width = 900; img.height = 1125;
      if (p.key) imageSlots.push({ img: img, key: p.key });
      var cap = document.createElement("figcaption");
      cap.className = "shot__cap";
      cap.textContent = p.caption || "";
      fig.appendChild(img);
      fig.appendChild(cap);
      track.appendChild(fig);

      var dot = document.createElement("span");
      if (i === 0) dot.className = "is-active";
      dotsEl.appendChild(dot);
      dots.push(dot);
    });
    if (photos.length < 2 && dotsEl) dotsEl.style.display = "none";

    var updateDots = function () {
      var mid = track.getBoundingClientRect().left + track.clientWidth / 2;
      var best = 0, bestD = Infinity;
      $$(".shot", track).forEach(function (el, i) {
        var r = el.getBoundingClientRect();
        var d = Math.abs(r.left + r.width / 2 - mid);
        if (d < bestD) { bestD = d; best = i; }
      });
      dots.forEach(function (d, i) { d.classList.toggle("is-active", i === best); });
    };
    track.addEventListener("scroll", function () {
      window.clearTimeout(track._t);
      track._t = window.setTimeout(updateDots, 90);
    }, { passive: true });
    window.addEventListener("resize", updateDots);
  }

  }

  /* ---------- التايم لاين ---------- */
  function buildTimeline() {
  var list = $("#timelineList");
  if (list) {
    setText("timelineTitle", C.timeline && C.timeline.title);
    ((C.timeline && C.timeline.moments) || []).forEach(function (m, i) {
      var li = document.createElement("li");
      li.className = "moment reveal";
      li.style.setProperty("--i", Math.min(i, 3));
      var d = toDate(m.date);
      if (d) {
        var dp = document.createElement("p");
        dp.className = "moment__date";
        dp.textContent = fmtLong(d);
        li.appendChild(dp);
      }
      var t = document.createElement("h3");
      t.className = "moment__title";
      t.textContent = m.title || "";
      li.appendChild(t);
      if (m.photo) {
        var im = document.createElement("img");
        im.className = "moment__photo";
        im.src = m.photo;
        im.alt = m.title || "";
        im.loading = "lazy";
        li.appendChild(im);
      }
      var x = document.createElement("p");
      x.className = "moment__text";
      x.textContent = m.text || "";
      li.appendChild(x);
      list.appendChild(li);
    });
  }

  }

  /* ---------- الجواب ---------- */
  function buildLetter() {
  if (C.letter) {
    setText("letterTitle", C.letter.title);
    var body = $("#letterBody");
    if (body) {
      if (C.letter.greeting) {
        var g = document.createElement("p");
        g.textContent = C.letter.greeting;
        body.appendChild(g);
      }
      (C.letter.paragraphs || []).forEach(function (p) {
        var el = document.createElement("p");
        el.textContent = p;
        body.appendChild(el);
      });
    }
    setText("letterSig", C.letter.signature);
  }

  }

  /* ---------- الخاتمة ---------- */
  function buildClosing() {
  if (C.closing) {
    setText("closingTitle", C.closing.title);
    setText("closingLine", C.closing.line);
    setText("closingFrom", [C.closing.fromLabel, C.sender].filter(Boolean).join(" "));
  }

  }

  /* ---------- الأغنية (مشغّل يوتيوب مخفي) ----------
     الصوت من يوتيوب، بس مفيش أي واجهة يوتيوب ظاهرة:
     المشغّل برّه الشاشة، وزرار الصفحة هو التحكم الوحيد. */
  function setupMusic() {
    var musicBtn = $("#musicBtn");
    var hostEl = $("#playerFrame");
    var song = C.song || {};
    var videoId = (song.provider === "youtube" && /^[\w-]{6,20}$/.test(song.id || "")) ? song.id : "";
    if (!videoId || !musicBtn || !hostEl) return;

    musicBtn.hidden = false;
    setText("musicLabel", song.title || "الأغنية");

    var player = null, creating = false, playing = false, wantPlay = false;

    function paint() {
      musicBtn.classList.toggle("is-playing", playing);
      musicBtn.setAttribute("aria-pressed", playing ? "true" : "false");
      musicBtn.setAttribute("aria-label", playing ? "اقفل الأغنية" : "شغّل الأغنية");
      var icon = musicBtn.querySelector(".music__icon");
      if (icon) icon.textContent = playing ? "\u275a\u275a" : "\u266a";
    }

    function create() {
      if (player || creating || !window.YT || !window.YT.Player) return;
      creating = true;
      player = new window.YT.Player(hostEl, {
        videoId: videoId,
        playerVars: {
          autoplay: 0, controls: 0, disablekb: 1, modestbranding: 1,
          rel: 0, playsinline: 1, loop: 1, playlist: videoId
        },
        events: {
          onReady: function (e) {
            creating = false;
            e.target.setVolume(65);
            if (wantPlay) { wantPlay = false; e.target.playVideo(); }
          },
          onStateChange: function (e) {
            playing = (e.data === 1);
            musicBtn.dataset.state = String(e.data);
            paint();
          }
        }
      });
    }

    function ensureApi() {
      if (window.YT && window.YT.Player) { create(); return; }
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); create(); };
      if (!document.getElementById("ytApi")) {
        var sc = document.createElement("script");
        sc.id = "ytApi";
        sc.src = "https://www.youtube.com/iframe_api";
        document.head.appendChild(sc);
      }
    }

    function toggle() {
      if (!player) {
        wantPlay = true;
        ensureApi();
        return;
      }
      if (playing) player.pauseVideo(); else player.playVideo();
    }

    musicBtn.addEventListener("click", toggle);
    paint();
    ensureApi();   // بنجهّز المشغّل بعد فتح الهدية، عشان أول ضغطة تشغّل الصوت على طول
  }

  /* ---------- القفل وفتح الهدية ---------- */
  var lockEl = $("#lock"), giftEl = $("#gift");
  var lockForm = $("#lockForm"), lockInput = $("#lockInput"), lockError = $("#lockError");
  var lockCfg = C.lock || {};
  var storeKey = "gift:unlocked:" + (C.recipient || "gift");
  var opened = false;

  if (lockCfg.kicker) setText("lockKicker", lockCfg.kicker);
  if (lockCfg.line) setText("lockLine", lockCfg.line);
  if (lockCfg.button) setText("lockBtn", lockCfg.button);
  if (lockCfg.hint) setText("lockHint", lockCfg.hint);
  setText("lockInitials", (C.recipient || "\u2665").trim().charAt(0));

  function loadImageScripts(cb) {
    var files = C.imageScripts || [];
    if (!files.length || window.MEMORY_IMAGES) { if (cb) cb(); return; }
    var i = 0, done = false;
    function finish() { if (done) return; done = true; fillImages(); settleImages(); if (cb) cb(); }
    function next() {
      if (done) return;
      if (i >= files.length) { finish(); return; }
      var sc = document.createElement("script");
      sc.src = withVersion(files[i++]);
      sc.onload = function () { fillImages(); next(); };   // كل ملف بيوصل بيملأ صوره فورًا
      sc.onerror = next;
      document.head.appendChild(sc);
    }
    next();
    // لو الشبكة بطيئة جدًا: المحتوى بيظهر خلاص، والصور بتتكمل لما توصل
    window.setTimeout(function () { fillImages(); finish(); }, 20000);
  }

  function openGift(instant) {
    if (opened) return;
    opened = true;
    giftEl.hidden = false;
    giftEl.removeAttribute("aria-hidden");
    html.classList.remove("is-locked");
    document.title = C.recipient ? "\u0647\u062f\u064a\u0629 \u0644\u0640 " + C.recipient : "\u0647\u062f\u064a\u0629";
    buildContent();
    loadImageScripts(fillImages);
    if (instant) { lockEl.style.transition = "none"; }
    lockEl.classList.add("is-open");
    window.requestAnimationFrame(function () { giftEl.classList.add("is-live"); });
    if (instant) {
      lockEl.style.display = "none";
    } else {
      window.setTimeout(function () { lockEl.style.display = "none"; }, 1000);
      animateDays();
    }
  }

  function unlockedThisSession() {
    try { return sessionStorage.getItem(storeKey) === "1"; } catch (e) { return false; }
  }

  function tryUnlock() {
    var given = (lockInput.value || "").trim();
    if (given && given === String(lockCfg.password || "")) {
      try { sessionStorage.setItem(storeKey, "1"); } catch (e) {}
      lockError.textContent = "";
      lockInput.blur();
      openGift(false);
    } else {
      lockError.textContent = lockCfg.error || "\u0627\u0644\u0628\u0627\u0633\u0648\u0631\u062f \u0645\u0634 \u0635\u062d";
      lockEl.classList.remove("is-wrong");
      void lockEl.offsetWidth;
      lockEl.classList.add("is-wrong");
      lockInput.select();
    }
  }

  if (lockForm) {
    lockForm.addEventListener("submit", function (e) { e.preventDefault(); tryUnlock(); });
  }

  /* ---------- الظهور عند التمرير (بيتظبط بعد بناء المحتوى) ---------- */
  function setupReveals() {
    var reveals = $$(".reveal:not(.in)");
    if (shot || reduce || !("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- وضع التصوير (للمعاينة بس) ---------- */
  if (shot) {
    if (params.has("lock")) { /* سيب شاشة القفل زي ما هي */ }
    else openGift(true);
    var only = params.get("only");
    if (only) {
      $$("main > section").forEach(function (sec) {
        if (sec.id !== only) sec.style.display = "none";
      });
      if (only !== "hero") $("#hero").style.display = "none";
    }
  } else if (lockCfg.enabled === false) {
    openGift(true);
  } else if (unlockedThisSession()) {
    openGift(false);
  } else {
    html.classList.add("is-locked");
  }
})();
