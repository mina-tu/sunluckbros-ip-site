/* =====================================================
   像素橫向前進場景（對應 css/hero.css 的 .pixel-scene）
   1) 離開可視範圍時暫停動畫，重新進入時繼續
   2) 進入畫面後六段文字自動輪播（停留時間依字數）
   ===================================================== */

/* 離開瀏覽器可視範圍時暫停動畫，重新進入時繼續 */
(function () {
  var scenes = document.querySelectorAll(".pixel-scene");
  if (!scenes.length || !("IntersectionObserver" in window)) return;

  var sceneObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      // 用 ratio 判斷：區塊與視窗僅「邊緣相切」時 isIntersecting 也會是 true
      var visible = entry.isIntersecting && entry.intersectionRatio > 0;
      entry.target.classList.toggle("is-paused", !visible);
    });
  }, { threshold: [0, 0.02] });

  scenes.forEach(function (scene) { sceneObserver.observe(scene); });
})();

/* 自動輪播：場景進入畫面後，六段文字依序自動出現並循環；離開畫面時停止，下次進入從第一段開始
   每段停留時間依字數計算（約每字 0.11 秒，最少 3.5 秒），字多的段落才讀得完 */
(function () {
  var story = document.querySelector(".pixel-scene-story");
  if (!story) return;
  var slides = story.querySelectorAll(".pixel-scene__slide");
  if (!slides.length) return;

  var MIN_MS = 3500;
  var MS_PER_CHAR = 110;
  var durations = Array.prototype.map.call(slides, function (s) {
    var chars = s.textContent.replace(/\s+/g, "").length;
    return Math.max(MIN_MS, chars * MS_PER_CHAR);
  });

  var idx = 0;
  var timer = null;
  var running = false;

  function show(i) {
    idx = i;
    slides.forEach(function (s, n) { s.classList.toggle("is-active", n === i); });
  }

  function next() {
    timer = setTimeout(function () {
      show((idx + 1) % slides.length);
      next();
    }, durations[idx]);
  }

  function start() {
    if (running) return;
    running = true;
    show(0);
    next();
  }

  function stop() {
    running = false;
    clearTimeout(timer);
    timer = null;
  }

  if (!("IntersectionObserver" in window)) { start(); return; }

  new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) start(); else stop();
    });
  }, { threshold: 0.3 }).observe(story);
})();

/* 第 6 段收尾句：把每個字母包成 span（逐字套像素色階與描邊）
   完整句子另外放一份在 .sr-only（視覺隱藏），螢幕閱讀器與搜尋引擎讀到的仍是整句；
   拆開的字母整組 aria-hidden，不會被一個字一個字念出來 */
(function () {
  document.querySelectorAll(".pixel-scene__closing").forEach(function (el) {
    var text = el.textContent.trim();
    el.textContent = "";
    var label = document.createElement("span");
    label.className = "sr-only";
    label.textContent = text;
    el.appendChild(label);
    var run = document.createElement("span");
    run.className = "run";
    run.setAttribute("aria-hidden", "true");
    el.appendChild(run);
    var i = 0;
    Array.prototype.forEach.call(text, function (c) {
      var span = document.createElement("span");
      if (c === " ") {
        span.className = "sp";
      } else {
        span.className = "ch";
        span.style.setProperty("--i", i++);
        span.textContent = c;
      }
      run.appendChild(span);
    });
  });
})();
