// 首頁整頁縮放的換算倍率（index.html <head> 偵測後寫進 window.SLB_ZOOM；其他頁面沒有縮放 = 1）
//   layoutZoom()：innerWidth / innerHeight（螢幕像素）→ CSS 像素
//   coordZoom()：滑鼠 clientX/Y、getBoundingClientRect → CSS 像素（Safari 等瀏覽器座標已是 CSS 像素 = 1）
const layoutZoom = () => (window.SLB_ZOOM && window.SLB_ZOOM.layout) || 1;
const coordZoom = () => (window.SLB_ZOOM && window.SLB_ZOOM.coords) || 1;

// ── 防右鍵 / 防拷保護 ──────────────────────────────────
document.addEventListener("contextmenu", (e) => e.preventDefault());

document.addEventListener("keydown", (e) => {
  // 封鎖 F12、Ctrl+Shift+I/J/C/U、Ctrl+U、Ctrl+S、Ctrl+A
  if (
    e.key === "F12" ||
    (e.ctrlKey && e.shiftKey && ["I", "J", "C"].includes(e.key.toUpperCase())) ||
    (e.ctrlKey && ["U", "S", "A"].includes(e.key.toUpperCase()))
  ) {
    e.preventDefault();
  }
});

document.addEventListener("copy",  (e) => e.preventDefault());
document.addEventListener("cut",   (e) => e.preventDefault());
document.addEventListener("dragstart", (e) => e.preventDefault());

document.addEventListener("selectstart", (e) => e.preventDefault());
// ────────────────────────────────────────────────────────

const menuBtn = document.getElementById("menuBtn");
const menu = document.getElementById("menu");
const header = document.getElementById("header");
const hero = document.getElementById("hero");
const scrollTopBtn = document.getElementById("scrollTopBtn");

menuBtn?.addEventListener("click", () => {
  menuBtn.classList.toggle("active");
  menu?.classList.toggle("active");
});

const menuLinks = document.querySelectorAll("#menu a");

menuLinks.forEach((link) => {
  link.addEventListener("click", () => {
    menuBtn?.classList.remove("active");
    menu?.classList.remove("active");
  });
});

let heroBottom = 0;
let scrollUiTicking = false;
let scrollUiNeedsMeasure = true;
let isDesktopViewport = window.innerWidth >= 769;

function measureScrollUi() {
  isDesktopViewport = window.innerWidth >= 769;
  heroBottom = hero ? hero.offsetTop + hero.offsetHeight : 0;
}

function updateScrollUi() {
  // 量測集中在 rAF 內，一幀最多一次，避免 resize 連發時反覆強制重排。
  if (scrollUiNeedsMeasure) {
    scrollUiNeedsMeasure = false;
    measureScrollUi();
  }

  const scrollY = window.scrollY;
  const isPastHero = heroBottom > 0 && scrollY >= heroBottom;
  const isAnyScroll = scrollY > 0;

  // 所有頁面共用同一套 header 捲動狀態；沒有 hero 的頁面一捲動就出現玻璃條。
  if (header) {
    const isScrolled = hero ? isPastHero : isAnyScroll;
    header.classList.toggle("scrolled", isScrolled);

    // Keep desktop hero state clean: hide overlay menu when hamburger is hidden.
    if (!isScrolled && isDesktopViewport) {
      menuBtn?.classList.remove("active");
      menu?.classList.remove("active");
    }

    // Desktop nav mode: switch to compact hamburger as soon as user scrolls.
    header.classList.toggle("compact", isDesktopViewport && isAnyScroll);
  }

  if (scrollTopBtn) {
    const threshold = heroBottom > 0 ? heroBottom * 0.6 : 240;
    const shouldShow = !isDesktopViewport && scrollY > threshold;
    scrollTopBtn.classList.toggle("is-visible", shouldShow);
  }
}

function requestScrollUiUpdate() {
  if (scrollUiTicking) return;
  scrollUiTicking = true;
  window.requestAnimationFrame(() => {
    // finally：即使 updateScrollUi 拋錯也要放掉旗標，
    // 否則之後所有捲動更新都會被永久擋住。
    try {
      updateScrollUi();
    } finally {
      scrollUiTicking = false;
    }
  });
}

scrollTopBtn?.addEventListener("click", () => {
  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
});

window.addEventListener("load", () => {
  scrollUiNeedsMeasure = true;
  updateScrollUi();
});
window.addEventListener("scroll", requestScrollUiUpdate, { passive: true });

// 首次進站若瀏覽器還原了捲動位置，先把狀態算對一次。
// 這裡必須同步執行：在背景分頁開啟時 rAF 會被凍結，
// 用 requestScrollUiUpdate() 會讓旗標卡住、之後完全不更新。
updateScrollUi();

function initMarqueeComponents() {
  const marqueeRoots = document.querySelectorAll(".js-marquee-component");
  if (!marqueeRoots.length) return;

  marqueeRoots.forEach((root) => {
    const text = (root.dataset.marqueeText || "SLBROS").trim() || "SLBROS";
    const iconSrc = (root.dataset.marqueeIcon || "./image/marquee-icon.png").trim();
    const separator = (root.dataset.marqueeSeparator || "").trim();
    const groupCount = Math.max(2, Number.parseInt(root.dataset.marqueeGroups || "2", 10) || 2);
    const repeatCount = Math.max(1, Number.parseInt(root.dataset.marqueeRepeat || "4", 10) || 4);
    const isReverse = root.dataset.marqueeReverse === "true";

    const track = document.createElement("div");
    track.className = "marquee-track";
    if (isReverse) {
      track.classList.add("marquee-track--reverse");
    }

    for (let groupIndex = 0; groupIndex < groupCount; groupIndex += 1) {
      const group = document.createElement("div");
      group.className = "marquee-group";

      for (let i = 0; i < repeatCount; i += 1) {
        const label = document.createElement("span");
        label.className = "marquee-text";
        label.textContent = text;
        group.appendChild(label);

        if (separator) {
          const separatorNode = document.createElement("span");
          separatorNode.className = "marquee-separator";
          separatorNode.textContent = separator;
          group.appendChild(separatorNode);
        } else {
          const icon = document.createElement("img");
          icon.className = "marquee-icon";
          icon.src = iconSrc;
          icon.alt = "";
          icon.loading = "lazy";
          group.appendChild(icon);
        }
      }

      track.appendChild(group);
    }

    root.replaceChildren(track);
  });
}

initMarqueeComponents();

gsap.registerPlugin(ScrollTrigger);

/* =========================
   Stories in Motion：卡片進場、桌機欄位視差、影片進入畫面才播放
========================= */
function initMotionSection() {
  const section = document.querySelector(".motion");
  if (!section) return;

  const cols = Array.from(section.querySelectorAll(".motion__col"));
  const cards = Array.from(section.querySelectorAll(".motion__card"));
  const videos = Array.from(section.querySelectorAll(".motion__video"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduceMotion) {
    gsap.from(section.querySelectorAll(".motion__title, .motion__desc"), {
      opacity: 0,
      y: 30,
      duration: 0.8,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: { trigger: section, start: "top 80%", once: true }
    });

    gsap.from(cards, {
      opacity: 0,
      y: 60,
      duration: 0.9,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: section.querySelector(".motion__grid"), start: "top 85%", once: true }
    });

    // 桌機才做視差：每欄捲動速度不同，讓錯落感更明顯
    ScrollTrigger.matchMedia({
      "(min-width: 769px)": () => {
        const speeds = [40, -30, 60, -20];
        cols.forEach((col, i) => {
          gsap.fromTo(col, { y: speeds[i] }, {
            y: -speeds[i],
            ease: "none",
            scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true }
          });
        });
      }
    });
  }

  // 影片 preload="none"，進入畫面附近才載入播放，離開就暫停省資源
  if (!videos.length) return;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    if (!reduceMotion) videos.forEach((v) => v.play().catch(() => {}));
    return;
  }

  // 手機：一次只播「最靠近畫面」的一支，避免多支影片同時解碼造成捲動卡頓；
  // 桌機維持原本「整面同時播放」的呈現（老闆確認桌機沒問題）。
  const singleVideoMode = window.matchMedia("(max-width: 768px)").matches;
  const ratios = new Map();
  const inView = new Set();

  const applyPlayback = () => {
    if (singleVideoMode) {
      let best = null, bestRatio = 0;
      ratios.forEach((r, v) => { if (r > bestRatio) { best = v; bestRatio = r; } });
      inView.clear();
      videos.forEach((v) => {
        if (v === best && bestRatio > 0) { inView.add(v); v.play().catch(() => {}); }
        else if (!v.paused) { v.pause(); }
      });
    } else {
      videos.forEach((v) => {
        if ((ratios.get(v) || 0) > 0) { inView.add(v); v.play().catch(() => {}); }
        else { inView.delete(v); if (!v.paused) v.pause(); }
      });
    }
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => ratios.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
    applyPlayback();
  }, {
    // 手機用 0 邊界 → 比例反映「真的在畫面裡」，才能選到最該播的那支；桌機維持提前預備
    rootMargin: singleVideoMode ? "0px" : "200px 0px",
    threshold: [0, 0.25, 0.5, 0.75, 1]
  });

  videos.forEach((v) => observer.observe(v));

  // 切到別的分頁時瀏覽器會暫停影片，切回來把畫面內的補播
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) inView.forEach((v) => v.play().catch(() => {}));
  });
}

initMotionSection();

function initStakeOverscrollPin() {
  const stakePanel = document.querySelector(".stake-section");
  if (!stakePanel) return;

  stakePanel.style.marginBottom = "0px";
}

initStakeOverscrollPin();

const stakeSection = document.querySelector(".stake-section");

if (stakeSection) {
  const stakeInner = stakeSection.querySelector(".section-inner") || stakeSection;
  const stakeHead = stakeSection.querySelector(".stake-head");
  const stakeTitle = stakeSection.querySelector(".stake-title");
  const stakeDesc = stakeSection.querySelector(".stake-desc");
  const stakeGoBtn = stakeSection.querySelector(".stake-go-btn");

  gsap.set([stakeTitle, stakeDesc, stakeGoBtn], { opacity: 0, y: 34 });

  // 桌機：沿用原本跟著捲動的 scrub 進場（老闆確認桌機沒問題）
  // 手機：改成「進入畫面觸發一次」的淡入，不綁定每幀捲動，減少捲動時的卡頓
  ScrollTrigger.matchMedia({
    "(min-width: 769px)": () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: stakeHead || stakeInner,
          start: "top 90%",
          end: "+=220",
          scrub: true,
          invalidateOnRefresh: true
        }
      });
      tl.to(stakeTitle, { opacity: 1, y: 0, ease: "none", duration: 0.95 });
      tl.to(stakeDesc, { opacity: 1, y: 0, ease: "none", duration: 1.05 }, 0.14);
      tl.to(stakeGoBtn, { opacity: 1, y: 0, ease: "none", duration: 0.6 }, 0.2);
    },
    "(max-width: 768px)": () => {
      gsap.timeline({
        scrollTrigger: {
          trigger: stakeHead || stakeInner,
          start: "top 85%",
          once: true
        }
      })
        .to(stakeTitle, { opacity: 1, y: 0, ease: "power2.out", duration: 0.6 })
        .to(stakeDesc, { opacity: 1, y: 0, ease: "power2.out", duration: 0.6 }, 0.1)
        .to(stakeGoBtn, { opacity: 1, y: 0, ease: "power2.out", duration: 0.5 }, 0.2);
    }
  });

}

/* =========================
   Web3 平台場景：點右側按鈕切換場景圖與文字卡
========================= */
function initWeb3Showcase() {
  const root = document.querySelector("[data-web3-showcase]");
  if (!root) return;

  const tabs = Array.from(root.querySelectorAll("[data-web3-tab]"));
  const scenes = Array.from(root.querySelectorAll("[data-web3-scene]"));
  const panels = Array.from(root.querySelectorAll("[data-web3-panel]"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 進場：場景框從下方浮上來
  if (!reduceMotion && window.gsap && window.ScrollTrigger) {
    gsap.from(root, {
      opacity: 0,
      y: 60,
      duration: 0.9,
      ease: "power3.out",
      scrollTrigger: {
        trigger: root,
        start: "top 85%",
        once: true
      }
    });
  }

  // 只剩一個平台時就沒有切換行為了，後面的切換邏輯直接跳過
  if (!tabs.length) return;

  let activeKey = tabs[0].dataset.web3Tab;
  let panelTimeline = null;

  // 場景圖是 lazy 載入，捲到區塊附近時先把其他張也載好，切換時才不會閃黑。
  const preload = () => {
    scenes.forEach((scene) => {
      const img = scene.querySelector("img");
      if (img) img.loading = "eager";
    });
  };

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      preload();
      observer.disconnect();
    }, { rootMargin: "600px 0px" });
    observer.observe(root);
  } else {
    preload();
  }

  const goTo = (key, focusTab) => {
    if (key === activeKey) return;
    activeKey = key;

    tabs.forEach((tab) => {
      const selected = tab.dataset.web3Tab === key;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focusTab) tab.focus();
    });

    scenes.forEach((scene) => {
      scene.classList.toggle("is-active", scene.dataset.web3Scene === key);
    });

    const prevPanel = panels.find((panel) => !panel.hidden);
    const nextPanel = panels.find((panel) => panel.dataset.web3Panel === key);

    const showPanel = () => {
      panels.forEach((panel) => {
        const selected = panel === nextPanel;
        panel.hidden = !selected;
        panel.classList.toggle("is-active", selected);
        if (!selected && window.gsap) gsap.set(panel, { clearProps: "transform" });
      });
    };

    // 連續快速點擊時，先停掉上一段動畫並把卡片位置歸零
    if (panelTimeline) panelTimeline.kill();
    if (window.gsap) {
      gsap.set(panels, { clearProps: "transform,opacity" });
    }

    if (reduceMotion || !window.gsap || !prevPanel || !nextPanel || prevPanel === nextPanel) {
      showPanel();
      return;
    }

    // 遊戲機選單感：舊卡片往左滑出，新卡片從場景框右側滑進來、停下時微微回彈
    // 名稱標籤跟介紹卡片是同一個 panel，整塊一起移動，看起來是一體的卡片
    // 位移用整個場景框的寬度，框有 overflow: hidden，卡片會從框外滑進來
    const distance = () => root.offsetWidth;

    panelTimeline = gsap.timeline()
      .to(prevPanel, {
        x: () => -distance(),
        duration: 0.45,
        ease: "power2.in"
      })
      .add(showPanel)
      .fromTo(nextPanel, { x: distance }, {
        x: 0,
        duration: 0.9,
        ease: "back.out(1.2)"
      });
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => goTo(tab.dataset.web3Tab));

    // tablist 鍵盤操作：上下左右切換
    tab.addEventListener("keydown", (event) => {
      const offset = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (!offset) return;
      event.preventDefault();
      const next = tabs[(index + offset + tabs.length) % tabs.length];
      goTo(next.dataset.web3Tab, true);
    });
  });

}

initWeb3Showcase();

/* 只在 viewport 寬度改變時刷新，避免手機網址列伸縮造成跳動。 */
let lastViewportWidth = window.innerWidth;
let resizeRefreshTimer;

window.addEventListener("resize", () => {
  const nextWidth = window.innerWidth;
  scrollUiNeedsMeasure = true;
  requestScrollUiUpdate();

  if (nextWidth === lastViewportWidth) return;
  lastViewportWidth = nextWidth;
  window.clearTimeout(resizeRefreshTimer);
  resizeRefreshTimer = window.setTimeout(() => {
    ScrollTrigger.refresh();
  }, 250);
}, { passive: true });

/*stake section 滑鼠跟隨發光效果*/
document.querySelectorAll(".stake-card").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const inner = card.querySelector(".stake-card-inner");
    if (!inner) return;

    const rect = inner.getBoundingClientRect();
    const x = (e.clientX - rect.left) / coordZoom();
    const y = (e.clientY - rect.top) / coordZoom();

    inner.style.setProperty("--x", `${x}px`);
    inner.style.setProperty("--y", `${y}px`);
  });

  card.addEventListener("mouseleave", () => {
    const inner = card.querySelector(".stake-card-inner");
    if (!inner) return;

    inner.style.setProperty("--x", `50%`);
    inner.style.setProperty("--y", `50%`);
  });
});

/* =========================
   Poker Section Scroll Reveal
========================= */
function initPokerScrollReveal() {
  const pokerSection = document.getElementById("poker");
  if (!pokerSection) return;

  const pokerHead = pokerSection.querySelector(".poker__head");
  const pokerTitle = pokerSection.querySelector(".poker__title");
  const pokerIcon = pokerHead?.querySelector(".poker__toggle img");
  const pokerItems = gsap.utils.toArray(".poker__item", pokerSection);

  if (!pokerTitle || !pokerItems.length) return;

  // 初始化元素狀態
  gsap.set(pokerTitle, { opacity: 0, y: 40 });
  gsap.set(pokerIcon, { opacity: 0, scale: 0.8, rotationZ: 0 });
  gsap.set(pokerItems, { opacity: 0, y: 30 });

  // 先讓標題與 icon 在進入區塊時出現
  gsap.timeline({
    scrollTrigger: {
      trigger: pokerSection,
      start: "top 80%",
      toggleActions: "play none none reverse",
      invalidateOnRefresh: true
    }
  })
    .to(
      pokerTitle,
      {
        opacity: 1,
        y: 0,
        ease: "power2.out",
        duration: 0.6
      },
      0
    )
    .to(
      pokerIcon,
      {
        opacity: 1,
        scale: 1,
        ease: "power2.out",
        duration: 0.5
      },
      0.1
    );

  // 每張卡片各自觸發：滾到哪張就淡入哪張
  pokerItems.forEach((item) => {
    gsap.to(item, {
      opacity: 1,
      y: 0,
      ease: "power2.out",
      duration: 0.55,
      scrollTrigger: {
        trigger: item,
        start: "top 86%",
        toggleActions: "play none none reverse",
        invalidateOnRefresh: true
      }
    });
  });

  // Icon 持續旋轉（貫穿整個滾動過程）
  gsap.to(pokerIcon, {
    rotationZ: 360,
    duration: 8,
    repeat: -1,
    ease: "linear"
  });
}

initPokerScrollReveal();

/* =========================
   Adventure Content Storyboard
========================= */
function initAdventureStoryboard() {
  const section = document.getElementById("adventure");
  if (!section) return;

  const lines = gsap.utils.toArray(".adventure__line");
  const leftIcons = gsap.utils.toArray(".adventure__rail--left .adventure__icon");
  const rightIcons = gsap.utils.toArray(".adventure__rail--right .adventure__icon");

  if (!lines.length) return;

  const isDesktop = window.matchMedia("(min-width: 769px)").matches;

  // 自動播放：文字進場 0.45 秒、物件換位 0.8 秒，停留 2.1 秒後退場；
  // 最後一句（FINAL SCENE）配合太陽升起，多停一點
  const ADVENTURE_HOLD = 2.1;
  const ADVENTURE_FINAL_HOLD = 3.4;
  const lastIndex = lines.length - 1;

  // 品牌核心句（.adv-key）：文字進場後依序跑一次像素掃光，掃完才換下一句
  //   上句 0 秒開始、下句晚 0.5 秒，各 1.2 秒；掃完再停 0.8 秒才退場
  const SHINE_DURATION = 1.2;
  const SHINE_STAGGER = 0.5;
  const SHINE_AFTER = 0.8;
  const addShine = (tl, line) => {
    const keys = line.querySelectorAll(".adv-key");
    if (!keys.length) return 0;
    keys.forEach((key, k) => {
      tl.fromTo(key,
        { backgroundPosition: "160% 0%, 0% 0%" },
        { backgroundPosition: "-60% 0%, 0% 0%", duration: SHINE_DURATION, ease: "steps(10)", immediateRender: false },
        k === 0 ? ">" : `<${SHINE_STAGGER}`);
    });
    return SHINE_DURATION + SHINE_STAGGER * (keys.length - 1);
  };
  // 停留時間：有掃光的句子，掃光本身已經佔了時間軸，掃完再停 SHINE_AFTER 秒就退場
  const holdFor = (i, shine) => (shine ? SHINE_AFTER : i === lastIndex ? ADVENTURE_FINAL_HOLD : ADVENTURE_HOLD);

  // 太陽升起：最後一句出現時在 section 掛 is-sunrise，循環回第一句時拿掉
  const setSunrise = (on) => section.classList.toggle("is-sunrise", on);
  const addSunriseCues = (tl, i) => {
    if (i === 0) tl.call(setSunrise, [false]);
    if (i === lastIndex) tl.call(setSunrise, [true]);
  };

  // 區塊進入畫面後自動播放並循環，不需捲動；離開畫面就暫停，下次進入從第一句開始
  const autoplay = (tl) => {
    ScrollTrigger.create({
      trigger: section,
      start: "top 60%",
      end: "bottom 40%",
      onToggle: (self) => {
        // 重新播放時 restart 會略過第 0 秒的 callback，太陽在這裡先收回
        section.classList.remove("is-sunrise");
        self.isActive ? tl.restart() : tl.pause();
      }
    });
  };

  // 整句淡入＋往上浮，跟「關於晴天兄弟」一樣自動一句一句出現
  gsap.set(lines, {
    opacity: 0,
    y: 26,
    force3D: true
  });

  if (isDesktop) {
    // 輸送帶式排列：每一側同時只露出兩個物件（上、下兩個固定槽位），
    // 每換一句，整排往上推一格：下面的升到上面、上面的往上淡出、新的從下方浮入。
    // 槽位用 viewport 高度的比例計算，物件大小由 CSS 的大／中／小決定，所以不會互相重疊。
    //   slot 0 = 上方（顯示）  slot 1 = 下方（顯示）
    //   slot 2、3 = 在下方等待（隱藏）  slot 4 = 剛從上方離開（隱藏）
    const SLOT_COUNT = 5;
    const sides = [
      {
        icons: leftIcons,
        dir: 1,
        // 左右兩側槽位高度刻意錯開，畫面比較不呆板
        slots: [
          { y: -0.22, inset: 0,  rotate: -8, scale: 1,    opacity: 1 },
          { y: 0.16,  inset: 48, rotate: 6,  scale: 1,    opacity: 1 },
          { y: 0.62,  inset: 24, rotate: 10, scale: 0.85, opacity: 0 },
          { y: 0.62,  inset: 24, rotate: 10, scale: 0.85, opacity: 0 },
          { y: -0.62, inset: 24, rotate: -12, scale: 0.85, opacity: 0 }
        ]
      },
      {
        icons: rightIcons,
        dir: -1,
        slots: [
          { y: -0.23, inset: 40, rotate: 8,  scale: 1,    opacity: 1 },
          { y: 0.11,  inset: 0,  rotate: -6, scale: 1,    opacity: 1 },
          { y: 0.62,  inset: 24, rotate: -10, scale: 0.85, opacity: 0 },
          { y: 0.62,  inset: 24, rotate: -10, scale: 0.85, opacity: 0 },
          { y: -0.62, inset: 24, rotate: 12, scale: 0.85, opacity: 0 }
        ]
      }
    ];

    // 物件中心離螢幕邊緣的距離：至少半個物件寬＋邊距，不會被裁切
    const EDGE_GAP = 24;
    const slotState = (icon, side, slotIndex) => {
      const slot = side.slots[slotIndex];
      const rail = icon.parentElement;
      return {
        x: () => side.dir * (icon.offsetWidth / 2 - rail.offsetWidth / 2 + EDGE_GAP + slot.inset),
        y: () => slot.y * window.innerHeight / layoutZoom(),
        rotation: slot.rotate,
        scale: slot.scale,
        opacity: slot.opacity
      };
    };
    const slotFor = (k, sceneIndex) => ((k - sceneIndex) % SLOT_COUNT + SLOT_COUNT) % SLOT_COUNT;

    sides.forEach((side) => {
      side.icons.forEach((icon, k) => {
        gsap.set(icon, { xPercent: -50, yPercent: -50, ...slotState(icon, side, slotFor(k, 0)) });
      });
    });

    const tl = gsap.timeline({ paused: true, repeat: -1 });

    lines.forEach((line, i) => {
      addSunriseCues(tl, i);

      // 文字：整句進場
      tl.to(line, {
        opacity: 1,
        y: 0,
        duration: 0.45,
        ease: "none"
      });

      // 物件往上推一格（第一句維持初始位置）
      if (i > 0) {
        sides.forEach((side) => {
          side.icons.forEach((icon, k) => {
            const from = slotFor(k, i - 1);
            const to = slotFor(k, i);
            // 從最上面繞回最下面等待的那一格：隱藏狀態直接瞬移，不要飛過畫面
            if (from === 0 && to === SLOT_COUNT - 1) {
              tl.to(icon, { ...slotState(icon, side, to), duration: 0.8, ease: "sine.inOut" }, "<");
            } else if (from === SLOT_COUNT - 1) {
              tl.set(icon, slotState(icon, side, to), "<");
            } else {
              tl.to(icon, { ...slotState(icon, side, to), duration: 0.8, ease: "sine.inOut" }, "<");
            }
          });
        });
      }

      // 停留（秒）
      const shine = addShine(tl, line);
      tl.to({}, { duration: holdFor(i, shine) });

      // 退場（整句淡出往上；最後一句留到收尾）
      if (i !== lines.length - 1) {
        tl.to(line, {
          opacity: 0,
          y: -26,
          duration: 0.35,
          ease: "none"
        });
      }
    });

    // 最後一句也退場，循環回到第一句；物件同時回到第一句的位置
    tl.to(lines[lines.length - 1], {
      opacity: 0,
      y: -26,
      duration: 0.35,
      ease: "none"
    });
    sides.forEach((side) => {
      side.icons.forEach((icon, k) => {
        tl.to(icon, { ...slotState(icon, side, slotFor(k, 0)), duration: 0.35, ease: "sine.inOut" }, "<");
      });
    });

    // 視窗大小改變：重新計算槽位（位置是依 viewport 與物件寬度算的）
    let resizeTimer;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => tl.invalidate(), 200);
    }, { passive: true });

    autoplay(tl);
  } else {
    // mobile 簡化版：只做句子切換
    const tl = gsap.timeline({ paused: true, repeat: -1 });

    lines.forEach((line, i) => {
      addSunriseCues(tl, i);

      tl.to(line, {
        opacity: 1,
        y: 0,
        duration: 0.45,
        ease: "none"
      });

      const shine = addShine(tl, line);
      tl.to({}, { duration: holdFor(i, shine) });

      if (i !== lines.length - 1) {
        tl.to(line, {
          opacity: 0,
          y: -26,
          duration: 0.35,
          ease: "none"
        });
      }
    });

    // Mobile 同樣退掉最後一句，循環回到第一句。
    tl.to(lines[lines.length - 1], {
      opacity: 0,
      y: -26,
      duration: 0.35,
      ease: "none"
    });

    autoplay(tl);
  }
}

initAdventureStoryboard();

const ctaSection = document.querySelector(".cta-section");

if (ctaSection) {
  gsap.set(".cta-title", { opacity: 0, y: 30 });
  gsap.set(".cta-copy", { opacity: 0, y: 24 });
  gsap.set(".cta-btn", { opacity: 0, y: 20 });

  const ctaTl = gsap.timeline({
    scrollTrigger: {
      trigger: ".cta-section",
      start: "top 80%",
      toggleActions: "play none none reverse"
    }
  });

  ctaTl.to(".cta-title", {
    opacity: 1,
    y: 0,
    duration: 0.6,
    ease: "power3.out"
  });

  ctaTl.to(".cta-copy", {
    opacity: 1,
    y: 0,
    duration: 0.6,
    stagger: 0.12,
    ease: "power3.out"
  }, "-=0.25");

  ctaTl.to(".cta-btn", {
    opacity: 1,
    y: 0,
    duration: 0.5,
    stagger: 0.12,
    ease: "power3.out"
  }, "-=0.2");
}

// ── Footer BG Text Split on Scroll ──────────────────────────────
const siteFooter = document.querySelector('.site-footer');
const footerTopLine = siteFooter?.querySelector('.footer-top-line');
const footerContent = siteFooter?.querySelector('.footer-content');

if (siteFooter) {
  gsap.set(footerTopLine, { scaleX: 0, transformOrigin: 'left center' });
  gsap.set(footerContent, { opacity: 0, y: 32 });

  gsap.timeline({
    scrollTrigger: {
      trigger: siteFooter,
      start: 'top 82%',
      toggleActions: 'play none none none',
      onEnter: () => siteFooter.classList.add('is-visible')
    }
  })
    .to(footerTopLine, {
      scaleX: 1,
      duration: 0.5,
      ease: 'power2.out'
    })
    .to(footerContent, {
      opacity: 1,
      y: 0,
      duration: 0.8,
      ease: 'power3.out'
    }, '-=0.2');
}

const footerBgEl = document.querySelector('.footer-bg-text');
if (footerBgEl) {
  const chars = footerBgEl.textContent.trim().split('');
  footerBgEl.innerHTML = chars
    .map(c => `<span class="fbc">${c}</span>`)
    .join('');

  gsap.set('.fbc', {
    y: 60,
    opacity: 0
  });

  gsap.to('.fbc', {
    y: 0,
    opacity: 1,
    duration: 0.8,
    stagger: 0.07,
    ease: 'power3.out',
    scrollTrigger: {
      trigger: '.site-footer',
      start: 'top 82%',
      toggleActions: 'play none none none'
    }
  });
}

// ── Custom Cursor ───────────────────────────────────────────────
const customCursor = document.querySelector(".custom-cursor");
const rootEl = document.documentElement;

if (window.matchMedia("(min-width: 769px)").matches && customCursor) {
  const customCursorImgs = customCursor.querySelectorAll("img");

  if (customCursorImgs.length) {
    rootEl.classList.add("cursor-ready");

    const clickableSelector = [
      "a",
      "button",
      "[role='button']",
      "input[type='submit']",
      "input[type='button']"
    ].join(",");

    let targetScale = 1;
    let targetRotate = 0;

    let isHover = false;
    let isDown = false;
    let isCursorVisible = true;

    const setCursorX = gsap.quickSetter(customCursor, "x", "px");
    const setCursorY = gsap.quickSetter(customCursor, "y", "px");

    function showCursor() {
      if (isCursorVisible) return;
      isCursorVisible = true;
      gsap.to(customCursor, {
        opacity: 1,
        duration: 0.2,
        ease: "power2.out",
        overwrite: true
      });
    }

    gsap.set(customCursor, {
      x: window.innerWidth / 2 / layoutZoom(),
      y: window.innerHeight / 2 / layoutZoom(),
      xPercent: -16,
      yPercent: -16,
      opacity: 1
    });

    window.addEventListener("mousemove", (e) => {
      setCursorX(e.clientX / coordZoom());
      setCursorY(e.clientY / coordZoom());
      showCursor();
    }, { passive: true });

    window.addEventListener("mousedown", () => {
      isDown = true;
      updateCursorState(true);
    });

    window.addEventListener("mouseup", () => {
      isDown = false;
      updateCursorState(true);
    });

    document.addEventListener("mouseleave", () => {
      isCursorVisible = false;
      gsap.to(customCursor, {
        opacity: 0,
        duration: 0.2,
        ease: "power2.out",
        overwrite: true
      });
    });

    document.addEventListener("mouseenter", () => {
      showCursor();
    });

    function updateCursorState(animated = false) {
      if (isDown) {
        targetScale = 0.92;
      } else if (isHover) {
        targetScale = 1.18;
      } else {
        targetScale = 1;
      }

      targetRotate = 0;

      customCursor.classList.toggle("is-hover", isHover);

      gsap.to(customCursorImgs, {
        scale: targetScale,
        rotation: targetRotate,
        duration: animated ? 0.16 : 0,
        ease: "power2.out",
        overwrite: true
      });
    }

    const clickableElements = document.querySelectorAll(clickableSelector);
    clickableElements.forEach((el) => {
      el.addEventListener("mouseenter", () => {
        isHover = true;
        updateCursorState(true);
      });

      el.addEventListener("mouseleave", () => {
        isHover = false;
        updateCursorState(true);
      });
    });
  }
} else {
  rootEl.classList.remove("cursor-ready");
}
