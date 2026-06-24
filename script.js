/* =========================================================
   YAKABE'S ROOM - Retro Desktop  /  script.js
   ウィンドウ管理・ドラッグ・タスクバー・スタートメニュー
   ログイン・昼夜モード・アイコンの無造作配置＆ドラッグ
   ========================================================= */

(function () {
  "use strict";

  const desktop = document.getElementById("desktop");
  const iconList = document.getElementById("iconList");
  const taskTabs = document.getElementById("taskTabs");
  const startBtn = document.getElementById("startBtn");
  const startMenu = document.getElementById("startMenu");
  const welcome = document.getElementById("welcome");
  const login = document.getElementById("login");
  const loginForm = document.getElementById("loginForm");
  const loginId = document.getElementById("loginId");
  const loginPw = document.getElementById("loginPw");
  const loginError = document.getElementById("loginError");
  const modeBtn = document.getElementById("modeBtn");

  // ウィンドウのメタ情報
  const WINDOWS = {
    design:  { title: "🎨 Design.exe",        tpl: "tpl-design"  },
    illust:  { title: "🖌️ Illustration.exe",  tpl: "tpl-illust"  },
    fanart:  { title: "💖 FanArt.exe",         tpl: "tpl-fanart"  },
    profile: { title: "👾 Profile.exe",        tpl: "tpl-profile" },
  };

  const openWindows = {};   // key -> { el, tab }
  let zTop = 100;
  let cascade = 0;

  /* ---------------- ウィンドウを開く ---------------- */
  function openWindow(key) {
    const meta = WINDOWS[key];
    if (!meta) return;

    // すでに開いている → 復帰してフォーカス
    if (openWindows[key]) {
      const w = openWindows[key].el;
      w.classList.remove("minimized");
      focusWindow(key);
      return;
    }

    const win = document.createElement("section");
    win.className = "window";
    win.dataset.key = key;

    const offset = 36 + (cascade % 6) * 26;
    win.style.left = offset + "px";
    win.style.top = offset + "px";
    cascade++;

    win.innerHTML = `
      <header class="window__bar">
        <span class="window__title">${meta.title}</span>
        <div class="window__ctrls">
          <button class="min" title="最小化" aria-label="最小化">_</button>
          <button class="max" title="最大化" aria-label="最大化">▢</button>
          <button class="x"   title="閉じる" aria-label="閉じる">×</button>
        </div>
      </header>
      <div class="window__content"></div>
    `;

    const tplNode = document.getElementById(meta.tpl).content.cloneNode(true);
    win.querySelector(".window__content").appendChild(tplNode);
    desktop.appendChild(win);

    // タスクバータブ
    const tab = document.createElement("button");
    tab.className = "tasktab";
    tab.innerHTML = `<span>${meta.title.split(" ")[0]}</span> ${meta.title.split(" ").slice(1).join(" ")}`;
    tab.addEventListener("click", () => {
      if (win.classList.contains("minimized")) {
        win.classList.remove("minimized");
        focusWindow(key);
      } else if (openWindows[key] && openWindows[key].active) {
        win.classList.add("minimized");
        setActiveTab(null);
      } else {
        focusWindow(key);
      }
    });
    taskTabs.appendChild(tab);

    openWindows[key] = { el: win, tab, active: false };

    // コントロールボタン
    win.querySelector(".min").addEventListener("click", (e) => {
      e.stopPropagation();
      win.classList.add("minimized");
      setActiveTab(null);
    });
    win.querySelector(".max").addEventListener("click", (e) => {
      e.stopPropagation();
      win.classList.toggle("maximized");
      focusWindow(key);
    });
    win.querySelector(".x").addEventListener("click", (e) => {
      e.stopPropagation();
      closeWindow(key);
    });

    win.addEventListener("mousedown", () => focusWindow(key));
    makeDraggable(win, win.querySelector(".window__bar"));

    focusWindow(key);
  }

  /* ---------------- 閉じる ---------------- */
  function closeWindow(key) {
    const w = openWindows[key];
    if (!w) return;
    w.el.remove();
    w.tab.remove();
    delete openWindows[key];
  }

  function closeAll() {
    Object.keys(openWindows).forEach(closeWindow);
  }

  /* ---------------- フォーカス（最前面化） ---------------- */
  function focusWindow(key) {
    zTop++;
    Object.entries(openWindows).forEach(([k, w]) => {
      const isMe = k === key;
      w.el.style.zIndex = isMe ? zTop : w.el.style.zIndex;
      w.el.classList.toggle("inactive", !isMe);
      w.active = isMe;
    });
    setActiveTab(key);
  }

  function setActiveTab(key) {
    Object.entries(openWindows).forEach(([k, w]) => {
      w.tab.classList.toggle("active", k === key);
      if (k !== key) w.active = false;
    });
  }

  /* ---------------- ドラッグ移動 ---------------- */
  function makeDraggable(win, handle) {
    let sx, sy, ox, oy, dragging = false;

    function start(clientX, clientY) {
      if (win.classList.contains("maximized")) return;
      dragging = true;
      sx = clientX; sy = clientY;
      const r = win.getBoundingClientRect();
      ox = r.left; oy = r.top;
      document.body.style.userSelect = "none";
    }
    function move(clientX, clientY) {
      if (!dragging) return;
      let nx = ox + (clientX - sx);
      let ny = oy + (clientY - sy);
      // 画面内に収める（上は0以上、下はタスクバーまで）
      nx = Math.max(-win.offsetWidth + 60, Math.min(nx, window.innerWidth - 60));
      ny = Math.max(0, Math.min(ny, window.innerHeight - 80));
      win.style.left = nx + "px";
      win.style.top = ny + "px";
    }
    function end() { dragging = false; document.body.style.userSelect = ""; }

    handle.addEventListener("mousedown", (e) => { start(e.clientX, e.clientY); });
    window.addEventListener("mousemove", (e) => move(e.clientX, e.clientY));
    window.addEventListener("mouseup", end);

    handle.addEventListener("touchstart", (e) => {
      const t = e.touches[0]; start(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      if (!dragging) return;
      const t = e.touches[0]; move(t.clientX, t.clientY);
    }, { passive: true });
    window.addEventListener("touchend", end);
  }

  /* ---------------- デスクトップアイコン（無造作配置＋ドラッグ） ----------------
     PC では中央付近にバラバラに配置し、ドラッグで動かせる（配置は保存）。
     スマホ（<=600px）では CSS でグリッド整列に戻す。 */
  const MOBILE_MQ = window.matchMedia("(max-width: 600px)");
  const ICON_POS_KEY = "yakabe_icon_pos";
  // 参考画像（アイコン配置.jpg）に寄せた中央クラスタ。%＝デスクトップ基準
  const DEFAULT_POS = {
    profile: { left: 44, top: 18 },
    design:  { left: 60, top: 30 },
    illust:  { left: 35, top: 44 },
    fanart:  { left: 50, top: 54 },
  };

  function loadSavedPos() {
    try { return JSON.parse(localStorage.getItem(ICON_POS_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function savePos(key, leftPx, topPx) {
    const all = loadSavedPos();
    all[key] = { px: { left: leftPx, top: topPx } };
    try { localStorage.setItem(ICON_POS_KEY, JSON.stringify(all)); } catch (e) {}
  }

  function layoutIcons() {
    const saved = loadSavedPos();
    document.querySelectorAll(".icon").forEach((icon) => {
      const key = icon.dataset.window;
      if (MOBILE_MQ.matches) {
        // モバイルは CSS のグリッドに任せる（インライン位置はクリア）
        icon.style.left = "";
        icon.style.top = "";
        return;
      }
      if (saved[key] && saved[key].px) {
        icon.style.left = saved[key].px.left + "px";
        icon.style.top = saved[key].px.top + "px";
      } else {
        const d = DEFAULT_POS[key] || { left: 40, top: 30 };
        icon.style.left = d.left + "%";
        icon.style.top = d.top + "%";
      }
    });
  }
  layoutIcons();
  MOBILE_MQ.addEventListener("change", layoutIcons);

  document.querySelectorAll(".icon").forEach((icon) => {
    const key = icon.dataset.window;
    const select = () => {
      document.querySelectorAll(".icon").forEach((i) => i.classList.remove("selected"));
      icon.classList.add("selected");
    };

    // キーボード操作
    icon.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); openWindow(key); }
    });

    // ポインタでドラッグ。動いていなければ「クリック」として開く
    let dragging = false, moved = false, sx = 0, sy = 0, baseLeft = 0, baseTop = 0;

    icon.addEventListener("pointerdown", (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      select();
      hideStart();
      if (MOBILE_MQ.matches) return; // モバイルは移動しない（クリックで開く）
      dragging = true; moved = false;
      sx = e.clientX; sy = e.clientY;
      const cr = iconList.getBoundingClientRect();
      const ir = icon.getBoundingClientRect();
      baseLeft = ir.left - cr.left;
      baseTop = ir.top - cr.top;
      icon.setPointerCapture(e.pointerId);
      icon.classList.add("dragging");
    });

    icon.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) > 5) moved = true;
      if (!moved) return;
      const cr = iconList.getBoundingClientRect();
      let nx = baseLeft + dx, ny = baseTop + dy;
      nx = Math.max(0, Math.min(nx, cr.width - icon.offsetWidth));
      ny = Math.max(0, Math.min(ny, cr.height - icon.offsetHeight));
      icon.style.left = nx + "px";
      icon.style.top = ny + "px";
    });

    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      icon.classList.remove("dragging");
      try { icon.releasePointerCapture(e.pointerId); } catch (err) {}
      if (moved) {
        savePos(key, parseFloat(icon.style.left), parseFloat(icon.style.top));
      } else {
        openWindow(key); // 動いていなければ開く
      }
    }
    icon.addEventListener("pointerup", endDrag);
    icon.addEventListener("pointercancel", endDrag);

    // モバイル用：タップで開く（ドラッグ無効時）
    icon.addEventListener("click", () => {
      if (MOBILE_MQ.matches) { select(); openWindow(key); }
    });
  });

  // デスクトップ余白クリックで選択解除＆スタートメニューを閉じる
  desktop.addEventListener("mousedown", (e) => {
    if (e.target === desktop || e.target === iconList) {
      document.querySelectorAll(".icon").forEach((i) => i.classList.remove("selected"));
    }
    hideStart();
  });

  /* ---------------- スタートメニュー ---------------- */
  function toggleStart() {
    const willShow = startMenu.hidden;
    startMenu.hidden = !willShow;
    startBtn.classList.toggle("active", willShow);
  }
  function hideStart() {
    startMenu.hidden = true;
    startBtn.classList.remove("active");
  }
  startBtn.addEventListener("click", (e) => { e.stopPropagation(); toggleStart(); });
  startMenu.addEventListener("click", (e) => e.stopPropagation());
  startMenu.querySelectorAll("li").forEach((li) => {
    li.addEventListener("click", () => {
      if (li.dataset.window) openWindow(li.dataset.window);
      else if (li.dataset.action === "closeall") closeAll();
      hideStart();
    });
  });
  document.addEventListener("click", hideStart);

  /* ---------------- ウェルカムダイアログ ---------------- */
  function showWelcome() { welcome.classList.remove("hidden"); }
  document.querySelectorAll("[data-close-welcome]").forEach((b) =>
    b.addEventListener("click", () => welcome.classList.add("hidden"))
  );

  /* ---------------- ログイン（ID + パスワード） ----------------
     ※ これはフロント側のみの簡易チェックです。静的サイトのため
        ID/パスワードはソースから見えてしまい、本格的な認証ではありません。
        厳密な制限が必要な場合はサーバー側認証（SSO/Basic認証/IP制限）が必要です。 */
  const VALID_ID = "yakabepf-syanai";
  const VALID_PW = "tam-tam";
  const AUTH_KEY = "yakabe_room_auth";

  function grantAccess() {
    login.classList.add("hidden");
    showWelcome();
  }

  if (sessionStorage.getItem(AUTH_KEY) === "1") {
    grantAccess();
  }

  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const id = loginId.value.trim();
      const pw = loginPw.value;
      if (id === VALID_ID && pw === VALID_PW) {
        sessionStorage.setItem(AUTH_KEY, "1");
        loginError.hidden = true;
        grantAccess();
      } else {
        loginError.hidden = false;
        loginPw.value = "";
        loginId.focus();
      }
    });
  }

  /* ---------------- 昼／夜モード切り替え（手動） ---------------- */
  const MODE_KEY = "yakabe_room_mode";
  function applyMode(mode) {
    const night = mode === "night";
    document.body.classList.toggle("mode-night", night);
    document.body.classList.toggle("mode-day", !night);
    modeBtn.textContent = night ? "☀️" : "🌙";   // 押すと切り替わる先を表示
    modeBtn.title = night ? "昼モードにする" : "夜モードにする";
  }
  applyMode(localStorage.getItem(MODE_KEY) || "day");
  modeBtn.addEventListener("click", () => {
    const next = document.body.classList.contains("mode-night") ? "day" : "night";
    localStorage.setItem(MODE_KEY, next);
    applyMode(next);
  });

  /* ---------------- 時計 ---------------- */
  const clock = document.getElementById("clock");
  function tick() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    clock.textContent = `${hh}:${mm}`;
  }
  tick();
  setInterval(tick, 15000);

})();
