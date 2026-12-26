/* =========================================================
   真●西遊記 — 滾動視差引擎、滑鼠景深與互動控制
   ========================================================= */
(function () {
  "use strict";

  const header = document.getElementById("siteHeader");
  const progressBar = document.getElementById("scrollProgress");
  const backToTopBtn = document.getElementById("backToTop");
  const parallaxLayers = Array.from(document.querySelectorAll(".parallax-layer"));
  const parallaxChars = Array.from(document.querySelectorAll(".parallax-char"));
  const navLinks = Array.from(document.querySelectorAll(".main-nav a"));
  const sections = Array.from(document.querySelectorAll("section[id]"));

  // 滑鼠標準化座標 (-0.5 ~ 0.5)
  let mouseX = 0;
  let mouseY = 0;
  let smoothMouseX = 0;
  let smoothMouseY = 0;

  window.addEventListener(
    "mousemove",
    (e) => {
      mouseX = e.clientX / window.innerWidth - 0.5;
      mouseY = e.clientY / window.innerHeight - 0.5;
    },
    { passive: true }
  );

  // 1. 自動偵測圖片副檔名 (.png / .jpg / .jpeg / .webp)
  const exts = [".svg", ".png", ".jpg", ".jpeg", ".webp"];
  document.querySelectorAll("img.auto-img").forEach((img) => {
    const base = img.dataset.basename;
    if (!base) return;
    let attempt = 0;
    const currentSrc = img.getAttribute("src") || "";
    const candidates = exts
      .map((ext) => `images/${base}${ext}`)
      .filter((path) => path !== currentSrc);

    img.addEventListener("error", () => {
      if (attempt < candidates.length) {
        img.src = candidates[attempt++];
      } else {
        // 找不到圖檔時顯示優雅提示
        if (img.classList.contains("hero-bg-img")) {
          img.style.display = "none";
          return;
        }
        const box = document.createElement("div");
        box.className = "img-missing-box";
        box.innerHTML = `<span>請將下載好的圖片放入資料夾</span><code>images/${base}.png</code>`;
        img.replaceWith(box);
      }
    });
  });

  // 2. 滾動視差 + 滑鼠景深動畫迴圈
  function renderParallax() {
    const scrollY = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(100, Math.max(0, (scrollY / docHeight) * 100)) : 0;

    if (progressBar) {
      progressBar.style.width = `${progress}%`;
    }

    if (header) {
      header.classList.toggle("scrolled", scrollY > 40);
    }

    // 平滑插值滑鼠座標
    smoothMouseX += (mouseX - smoothMouseX) * 0.08;
    smoothMouseY += (mouseY - smoothMouseY) * 0.08;

    const vh = window.innerHeight;

    // 背景層與水印大字滾動視差
    parallaxLayers.forEach((el) => {
      const speed = parseFloat(el.dataset.speed || "0.2");
      const rect = el.parentElement.getBoundingClientRect();
      const centerOffset = rect.top + rect.height / 2 - vh / 2;

      if (el.classList.contains("hero-bg-wrap") || el.classList.contains("hero-fog") || el.classList.contains("hero-content")) {
        const y = scrollY * speed;
        el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      } else {
        const y = centerOffset * speed;
        el.style.transform = `translate3d(-50%, calc(-50% + ${y.toFixed(2)}px), 0)`;
      }
    });

    // 前景透明去背角色：滾動位移 + 微妙縮放 + 滑鼠 3D 浮動
    parallaxChars.forEach((el) => {
      const speed = parseFloat(el.dataset.speed || "-0.14");
      const mousePower = parseFloat(el.dataset.mouse || "16");
      const rect = el.getBoundingClientRect();
      const centerOffset = rect.top + rect.height / 2 - vh / 2;

      // 距離視窗中心越近，角色越接近原比例 1.03；遠離則微縮
      const distRatio = Math.min(1, Math.abs(centerOffset) / vh);
      const scale = 1.04 - distRatio * 0.08;

      const yScroll = centerOffset * speed;
      const xMouse = -smoothMouseX * mousePower;
      const yMouse = -smoothMouseY * (mousePower * 0.65);

      el.style.transform = `translate3d(${xMouse.toFixed(2)}px, ${(yScroll + yMouse).toFixed(2)}px, 0) scale(${scale.toFixed(3)})`;
    });

    requestAnimationFrame(renderParallax);
  }
  requestAnimationFrame(renderParallax);

  // 3. 區塊進入視窗淡入
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
        }
      });
    },
    { threshold: 0.16 }
  );

  document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

  // 4. 導覽列當前章節高亮
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
          });
        }
      });
    },
    { rootMargin: "-40% 0px -45% 0px" }
  );

  sections.forEach((sec) => sectionObserver.observe(sec));

  // 5. 右下角浮動「回到頂端」按鍵
  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
})();
