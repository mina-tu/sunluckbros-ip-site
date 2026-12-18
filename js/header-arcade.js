/* Arcade Header（新款遊戲開場 header）
   - 漢堡按鈕代理原本的 #menuBtn，沿用 script.js 的全螢幕選單
   - 音樂按鈕由 home-music.js 一起控制（data-music-toggle）
   - 捲動到哪一區，選單上的 ▶ 游標就停在哪一項 */
(() => {
  'use strict';
  const root = document.querySelector('.ah');
  if (!root) return;

  // 開機動畫：首頁 hero 開場會先把 header 藏起來（hero.js），等它真正出現才播
  const header = document.getElementById('header');
  const boot = () => root.classList.add('is-booted');
  const isShown = () => header && getComputedStyle(header).visibility !== 'hidden';
  if (!header || isShown()) boot();
  else {
    const mo = new MutationObserver(() => { if (isShown()) { mo.disconnect(); boot(); } });
    mo.observe(header, { attributes: true, attributeFilter: ['style', 'class'] });
  }

  // 漢堡：點新款按鈕 = 點原本的 #menuBtn，狀態同步回來
  const burger = root.querySelector('.ah__burger');
  const menuBtn = document.getElementById('menuBtn');
  if (burger && menuBtn) {
    burger.addEventListener('click', () => menuBtn.click());
    const sync = () => {
      const open = menuBtn.classList.contains('active');
      burger.classList.toggle('is-active', open);
      burger.setAttribute('aria-expanded', String(open));
    };
    new MutationObserver(sync).observe(menuBtn, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  // 目前所在區塊 → aria-current
  const links = [...root.querySelectorAll('.ah__nav a[href^="#"]')];
  const sections = links
    .map((a) => [a, document.querySelector(a.getAttribute('href'))])
    .filter(([, el]) => el);
  if (!sections.length || !('IntersectionObserver' in window)) return;

  const visible = new Map();
  const paint = () => {
    let best = null;
    let bestRatio = 0;
    visible.forEach((ratio, a) => { if (ratio > bestRatio) { best = a; bestRatio = ratio; } });
    links.forEach((a) => (a === best ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const pair = sections.find(([, el]) => el === entry.target);
      if (!pair) return;
      if (entry.isIntersecting) visible.set(pair[0], entry.intersectionRatio);
      else visible.delete(pair[0]);
    });
    paint();
  }, { rootMargin: '-35% 0px -45% 0px', threshold: [0, .25, .5, .75, 1] });
  sections.forEach(([, el]) => io.observe(el));
})();
