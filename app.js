/**
 * SmartPOS – Basic | Main Application Logic (Vanilla JS)
 */
(function () {
  "use strict";

  const SESSION_KEY = "smartpos_basic_session_v1";
  const AUTH_MODE_KEY = "smartpos_basic_auth_mode_v1";
  const DEMO_ORDERS_KEY = "smartpos_basic_demo_orders_v1";
  const EXPLICIT_LOGOUT_KEY = "smartpos_explicit_logout_v1";
  const TAB_TITLES = {
    pos: "Bán hàng (POS)",
    products: "Quản lý sản phẩm",
    customers: "Quản lý khách hàng",
    discounts: "Chương trình giảm giá",
    analytics: "Báo cáo & Thống kê",
    settings: "Cài đặt hệ thống",
    "print-preview": "Xem trước khi in"
  };

  let appState = {
    data: null,
    currentTab: "pos",
    prevTab: "pos",
    posCategory: "Tất cả",
    cart: [],
    selectedCustomerId: "",
    selectedDiscountId: "",
    paymentMethod: "Tiền mặt",
    printOrder: null,
    sharedInvoiceSnapshot: null,
    sharedReturnToLogin: false,
    onboardingEngine: "local",
    onboardingStep: 1,
    onboardingColor: "#2563eb",
    chartTopProducts: null,
    chartPeakHours: null
  };

  // ========================
  // HELPERS
  // ========================
  const $ = (id) => document.getElementById(id);
  const esc = (str) => String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

  // XSS Sanitizer for user-editable HTML templates & received shared invoices
  function sanitizeHtml(rawHtml) {
    const template = document.createElement("template");
    template.innerHTML = String(rawHtml || "");
    const blockedTags = ["script", "iframe", "object", "embed", "link", "meta", "base", "form", "style"];
    blockedTags.forEach((tag) => {
      template.content.querySelectorAll(tag).forEach((el) => el.remove());
    });
    template.content.querySelectorAll("*").forEach((el) => {
      Array.from(el.attributes).forEach((attr) => {
        const name = attr.name.toLowerCase();
        const val = String(attr.value || "").trim().toLowerCase();
        if (name.startsWith("on") || name === "srcdoc") {
          el.removeAttribute(attr.name);
        } else if ((name === "href" || name === "src" || name === "action") && (val.startsWith("javascript:") || val.startsWith("data:text/html"))) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return template.innerHTML;
  }

  function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
  }
  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) { /* ignore */ }
    ta.remove();
  }

  function safeIcons() {
    if (window.lucide && typeof window.lucide.createIcons === "function") {
      window.lucide.createIcons();
    }
  }

  function formatMoney(amount) {
    const currency = (appState.data && appState.data.settings && appState.data.settings.currency) || "VNĐ";
    const num = Number(amount) || 0;
    if (currency === "USD") {
      return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    if (currency === "EUR") {
      return num.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    }
    return Math.round(num).toLocaleString("vi-VN") + " " + currency;
  }

  function formatDateTime(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso || "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDateShort(dateObj) {
    const d = dateObj ? new Date(dateObj) : new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)}`;
  }

  function hexToDarker(hex, factor = 0.84) {
    const clean = (hex || "#2563eb").replace("#", "");
    if (clean.length !== 6) return "#1d4ed8";
    const r = Math.max(0, Math.floor(parseInt(clean.slice(0, 2), 16) * factor));
    const g = Math.max(0, Math.floor(parseInt(clean.slice(2, 4), 16) * factor));
    const b = Math.max(0, Math.floor(parseInt(clean.slice(4, 6), 16) * factor));
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
  }

  function hexToSoft(hex) {
    const clean = (hex || "#2563eb").replace("#", "");
    if (clean.length !== 6) return "#eff6ff";
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    const mix = (c) => Math.round(c + (255 - c) * 0.9);
    return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
  }

  function applyPrimaryColor(color) {
    const c = /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#2563eb";
    document.documentElement.style.setProperty("--primary-color", c);
    document.documentElement.style.setProperty("--primary-hover", hexToDarker(c));
    document.documentElement.style.setProperty("--primary-soft", hexToSoft(c));
  }

  function engineDisplayName(engine) {
    if (engine === "github") return "GitHub API";
    if (engine === "supabase") return "Supabase";
    return "LocalStorage";
  }

  function showToast(message, type = "info") {
    const container = $("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = `toast ${type !== "info" ? "toast-" + type : ""}`;
    const iconName = type === "success" ? "check-circle" : type === "danger" ? "alert-circle" : type === "warning" ? "alert-triangle" : "info";
    toast.innerHTML = `<i data-lucide="${iconName}" class="icon-sm"></i><span>${esc(message)}</span>`;
    container.appendChild(toast);
    safeIcons();
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function openModal({ title, bodyHtml, footerHtml = "", size = "" }) {
    const root = $("modal-root");
    root.classList.remove("hidden");
    root.innerHTML = `
      <div class="modal-overlay" id="active-modal-overlay">
        <div class="modal-box ${size}">
          <div class="modal-header">
            <h3 class="modal-title">${esc(title)}</h3>
            <button type="button" class="btn-icon" id="modal-close-x" aria-label="Đóng">
              <i data-lucide="x"></i>
            </button>
          </div>
          <div class="modal-body">${bodyHtml}</div>
          ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
        </div>
      </div>
    `;
    safeIcons();
    $("modal-close-x").addEventListener("click", closeModal);
    $("active-modal-overlay").addEventListener("click", (e) => {
      if (e.target.id === "active-modal-overlay") closeModal();
    });
  }

  function closeModal() {
    const root = $("modal-root");
    root.classList.add("hidden");
    root.innerHTML = "";
  }

  function confirmModal(message, onConfirm, confirmLabel = "Xác nhận xóa") {
    openModal({
      title: "Xác nhận thao tác",
      size: "modal-sm",
      bodyHtml: `<p style="color:var(--text-secondary);">${esc(message)}</p>`,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="cfm-cancel">Hủy</button>
        <button type="button" class="btn btn-danger" id="cfm-ok">${esc(confirmLabel)}</button>
      `
    });
    $("cfm-cancel").addEventListener("click", closeModal);
    $("cfm-ok").addEventListener("click", () => {
      closeModal();
      onConfirm();
    });
  }

  function getSession() {
    try {
      return window.localStorage.getItem(SESSION_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function setSession(active, mode) {
    try {
      if (active) {
        window.localStorage.setItem(SESSION_KEY, "1");
        window.localStorage.removeItem(EXPLICIT_LOGOUT_KEY);
        if (mode) window.localStorage.setItem(AUTH_MODE_KEY, mode);
      } else {
        window.localStorage.removeItem(SESSION_KEY);
        window.localStorage.removeItem(AUTH_MODE_KEY);
        window.localStorage.setItem(EXPLICIT_LOGOUT_KEY, "1");
      }
    } catch (e) {
      // ignore
    }
  }

  function getAuthMode() {
    try { return window.localStorage.getItem(AUTH_MODE_KEY) || "demo"; } catch (e) { return "demo"; }
  }

  function isDemoMode() {
    return getAuthMode() === "demo";
  }

  function getDemoOrdersUsed() {
    try { return Number(window.localStorage.getItem(DEMO_ORDERS_KEY) || "0") || 0; } catch (e) { return 0; }
  }

  function incDemoOrdersUsed() {
    try { window.localStorage.setItem(DEMO_ORDERS_KEY, String(getDemoOrdersUsed() + 1)); } catch (e) { /* ignore */ }
  }

  function syncDemoBanner() {
    const banner = $("demo-limit-banner");
    if (!banner) return;
    const demo = isDemoMode();
    banner.classList.toggle("hidden", !demo);
    if (demo) {
      const used = getDemoOrdersUsed();
      const rem = Math.max(0, 1 - used);
      const textEl = $("demo-limit-banner-text");
      if (textEl) {
        textEl.innerHTML = rem > 0
          ? `<b>Tài khoản mẫu (Demo):</b> Còn <b>${rem}/1</b> đơn bán dùng thử. Không thể thêm/sửa/xóa sản phẩm hoặc khách hàng.`
          : `<b>Đã hết lượt dùng thử (1/1 đơn):</b> Vui lòng đăng nhập tài khoản GitHub để tiếp tục bán hàng và quản lý cửa hàng.`;
      }
    }
  }

  function showLoginRequiredModal(reason) {
    openModal({
      title: "Yêu cầu đăng nhập để tiếp tục",
      size: "modal-sm",
      bodyHtml: `
        <div class="alert alert-warning mb-3">
          <i data-lucide="lock" class="icon-sm"></i>
          <div>${esc(reason)}</div>
        </div>
        <p class="text-sm text-secondary">Tài khoản mẫu (Demo) chỉ cho phép tạo <b>1 đơn bán duy nhất</b> và không được thêm/sửa/xóa sản phẩm hay khách hàng. Hãy đăng nhập bằng tài khoản GitHub của bạn để mở khóa toàn bộ tính năng.</p>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="lreq-cancel">Đóng</button>
        <button type="button" class="btn btn-primary" id="lreq-go-login">
          <i data-lucide="log-in" class="icon-sm"></i>
          <span>Đến trang đăng nhập</span>
        </button>
      `
    });
    $("lreq-cancel").addEventListener("click", closeModal);
    $("lreq-go-login").addEventListener("click", () => {
      closeModal();
      setSession(false);
      showRootView("view-login");
    });
  }

  async function persist() {
    const res = await SmartStorage.saveData(appState.data);
    if (!res.ok && res.message) {
      showToast(res.message, "warning");
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // Generate crisp SVG QR illustration (flat, deterministic)
  function generateQrSvg(seedText) {
    const size = 21;
    let hash = 0;
    for (let i = 0; i < seedText.length; i++) {
      hash = ((hash << 5) - hash + seedText.charCodeAt(i)) | 0;
    }
    const isFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
    const finderBit = (r, c) => {
      const lr = r >= size - 7 ? r - (size - 7) : r;
      const lc = c >= size - 7 ? c - (size - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };
    let rects = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let dark = false;
        if (isFinder(r, c)) {
          dark = finderBit(r, c);
        } else {
          hash = (hash * 1664525 + 1013904223) | 0;
          dark = ((hash >>> 24) & 1) === 1;
        }
        if (dark) {
          rects += `<rect x="${c * 8 + 8}" y="${r * 8 + 8}" width="8" height="8" fill="#0f172a"/>`;
        }
      }
    }
    const dim = size * 8 + 16;
    return `<svg viewBox="0 0 ${dim} ${dim}" width="196" height="196" xmlns="http://www.w3.org/2000/svg" style="border:1px solid #e2e8f0;border-radius:8px;background:#ffffff;display:block;margin:0 auto;">${rects}</svg>`;
  }

  // ========================
  // VIEW ROUTING
  // ========================
  function showRootView(viewId) {
    ["view-onboarding", "view-login", "view-app"].forEach((id) => {
      const el = $(id);
      if (el) el.classList.toggle("hidden", id !== viewId);
    });
    safeIcons();
  }

  function switchTab(tabName) {
    const validTabs = ["pos", "products", "customers", "discounts", "analytics", "settings", "print-preview"];
    if (!validTabs.includes(tabName)) tabName = "pos";

    if (tabName !== "print-preview" && appState.currentTab !== tabName) {
      appState.prevTab = appState.currentTab;
    }
    appState.currentTab = tabName;

    validTabs.forEach((t) => {
      const sec = $(`tab-${t}`);
      if (sec) sec.classList.toggle("hidden", t !== tabName);
    });

    // Update sidebar active state
    document.querySelectorAll("#sidebar-nav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    $("header-page-title").textContent = TAB_TITLES[tabName] || "SmartPOS – Basic";
    closeMobileSidebar();

    if (tabName === "pos") renderPOS();
    if (tabName === "products") renderProducts();
    if (tabName === "customers") renderCustomers();
    if (tabName === "discounts") renderDiscounts();
    if (tabName === "analytics") renderAnalytics();
    if (tabName === "settings") renderSettings();
    if (tabName === "print-preview") renderPrintPreview();

    safeIcons();
  }

  function openMobileSidebar() {
    $("sidebar").classList.add("open");
    $("sidebar-backdrop").classList.remove("hidden");
  }
  function closeMobileSidebar() {
    $("sidebar").classList.remove("open");
    $("sidebar-backdrop").classList.add("hidden");
  }

  function syncBrandUI() {
    const s = (appState.data && appState.data.settings) || SmartStorage.getDefaultSettings();
    const cfg = SmartStorage.getConfig();
    applyPrimaryColor(s.primaryColor);
    $("login-store-name").textContent = s.storeName;
    $("sidebar-store-name").textContent = s.storeName;
    const label = engineDisplayName(cfg ? cfg.engine : "local");
    $("sidebar-engine-badge").textContent = label;
  }

  // ========================
  // 1. ONBOARDING WIZARD
  // ========================
  function initOnboarding() {
    const setEngine = (engine) => {
      appState.onboardingEngine = engine;
      document.querySelectorAll(".storage-option").forEach((b) => {
        b.classList.toggle("selected", b.dataset.engine === engine);
      });
      $("ob-panel-local").classList.toggle("hidden", engine !== "local");
      $("ob-panel-github").classList.toggle("hidden", engine !== "github");
      $("ob-panel-supabase").classList.toggle("hidden", engine !== "supabase");
    };

    document.querySelectorAll(".storage-option").forEach((btn) => {
      btn.addEventListener("click", () => setEngine(btn.dataset.engine));
    });

    $("ob-gh-test-btn").addEventListener("click", async () => {
      const status = $("ob-gh-status");
      status.textContent = "Đang kiểm tra...";
      const res = await SmartStorage.testGitHub({
        token: $("ob-gh-token").value,
        repo: $("ob-gh-repo").value,
        branch: $("ob-gh-branch").value,
        path: $("ob-gh-path").value
      });
      status.textContent = res.message;
      status.style.color = res.ok ? "var(--success-text)" : "var(--danger-text)";
    });

    $("ob-sb-test-btn").addEventListener("click", async () => {
      const status = $("ob-sb-status");
      status.textContent = "Đang kiểm tra...";
      const res = await SmartStorage.testSupabase({
        url: $("ob-sb-url").value,
        anonKey: $("ob-sb-key").value
      });
      status.textContent = res.message;
      status.style.color = res.ok ? "var(--success-text)" : "var(--danger-text)";
    });

    // Color swatches & picker
    const setObColor = (hex) => {
      appState.onboardingColor = hex;
      $("ob-color-picker").value = hex;
      $("ob-color-hex").textContent = hex;
      applyPrimaryColor(hex);
      document.querySelectorAll("#ob-palette .swatch").forEach((sw) => {
        sw.classList.toggle("active", sw.dataset.color.toLowerCase() === hex.toLowerCase());
      });
    };
    document.querySelectorAll("#ob-palette .swatch").forEach((sw) => {
      sw.addEventListener("click", () => setObColor(sw.dataset.color));
    });
    $("ob-color-picker").addEventListener("input", (e) => setObColor(e.target.value));

    const showStep = (step) => {
      appState.onboardingStep = step;
      $("ob-step-1").classList.toggle("hidden", step !== 1);
      $("ob-step-2").classList.toggle("hidden", step !== 2);
      $("ob-prev-btn").classList.toggle("hidden", step === 1);
      $("ob-next-btn").classList.toggle("hidden", step === 2);
      $("ob-finish-btn").classList.toggle("hidden", step !== 2);

      $("ob-step-ind-1").className = "step-item " + (step === 1 ? "active" : "done");
      $("ob-step-ind-2").className = "step-item " + (step === 2 ? "active" : "");
      safeIcons();
    };

    $("ob-next-btn").addEventListener("click", () => {
      if (appState.onboardingEngine === "github") {
        if (!$("ob-gh-token").value.trim() || !$("ob-gh-repo").value.trim() || !$("ob-gh-path").value.trim()) {
          showToast("Vui lòng nhập đủ Token, Repository và đường dẫn file JSON.", "warning");
          return;
        }
      }
      if (appState.onboardingEngine === "supabase") {
        if (!$("ob-sb-url").value.trim() || !$("ob-sb-key").value.trim()) {
          showToast("Vui lòng nhập đủ Supabase Project URL và Anon Public Key.", "warning");
          return;
        }
      }
      showStep(2);
    });

    $("ob-prev-btn").addEventListener("click", () => showStep(1));

    $("ob-finish-btn").addEventListener("click", async () => {
      const storeName = $("ob-store-name").value.trim() || "SmartPOS Minimart";
      const units = $("ob-units").value.split(",").map((u) => u.trim()).filter(Boolean);
      const cfg = {
        engine: appState.onboardingEngine,
        configuredAt: new Date().toISOString(),
        github: appState.onboardingEngine === "github" ? {
          token: $("ob-gh-token").value.trim(),
          repo: $("ob-gh-repo").value.trim(),
          branch: $("ob-gh-branch").value.trim() || "main",
          path: $("ob-gh-path").value.trim()
        } : null,
        supabase: appState.onboardingEngine === "supabase" ? {
          url: $("ob-sb-url").value.trim(),
          anonKey: $("ob-sb-key").value.trim()
        } : null
      };

      SmartStorage.saveConfig(cfg);
      const settingsOverride = {
        storeName,
        phone: $("ob-store-phone").value.trim(),
        address: $("ob-store-address").value.trim(),
        currency: $("ob-currency").value,
        primaryColor: appState.onboardingColor,
        units: units.length ? units : ["cái", "hộp", "thùng", "ly"]
      };

      appState.data = await SmartStorage.loadData(settingsOverride);
      appState.data.settings = Object.assign(appState.data.settings, settingsOverride);
      await persist();
      syncBrandUI();
      showToast("Thiết lập ban đầu hoàn tất!", "success");
      showRootView("view-login");
    });
  }

  // ========================
  // 2. LOGIN
  // ========================
  function initLogin() {
    $("login-fill-demo").addEventListener("click", () => {
      $("login-username").value = "admin";
      $("login-password").value = "123456";
      $("login-error").classList.add("hidden");
    });

    $("login-open-setup").addEventListener("click", () => {
      showRootView("view-onboarding");
    });

    $("login-open-shared-btn").addEventListener("click", () => {
      appState.sharedReturnToLogin = true;
      $("shared-invoice-file-input").click();
    });

    let failedAttempts = 0;
    let lockoutUntil = 0;

    $("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = $("login-error");
      const now = Date.now();
      if (now < lockoutUntil) {
        const secs = Math.ceil((lockoutUntil - now) / 1000);
        errBox.querySelector("span").textContent = `Đã khóa tạm đăng nhập. Vui lòng thử lại sau ${secs} giây.`;
        errBox.classList.remove("hidden");
        return;
      }

      const u = $("login-username").value.trim();
      const p = $("login-password").value;
      const defaultHash = await SmartStorage.sha256Hex("123456");
      const savedHash = (appState.data && appState.data.settings && appState.data.settings.authPasswordHash) || defaultHash;
      const inputHash = await SmartStorage.sha256Hex(p);

      if (u === "admin" && inputHash === savedHash) {
        failedAttempts = 0;
        errBox.classList.add("hidden");
        setSession(true, "demo");
        syncBrandUI();
        syncDemoBanner();
        showRootView("view-app");
        switchTab("pos");
        showToast("Đang dùng Tài khoản mẫu (giới hạn 1 đơn bán).", "warning");
      } else {
        failedAttempts += 1;
        if (failedAttempts >= 5) {
          lockoutUntil = Date.now() + 30000;
          failedAttempts = 0;
          errBox.querySelector("span").textContent = "Nhập sai 5 lần liên tiếp. Khóa tạm 30 giây để bảo vệ tài khoản.";
        } else {
          errBox.querySelector("span").textContent = `Sai tên đăng nhập hoặc mật khẩu (${failedAttempts}/5).`;
        }
        errBox.classList.remove("hidden");
      }
    });
  }

  // ========================
  // 3. POS MODULE
  // ========================
  function getCartTotals() {
    const subtotal = appState.cart.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
    const customer = appState.data.customers.find((c) => c.id === appState.selectedCustomerId);
    const customerType = customer ? customer.type : "Khách lẻ";
    const discount = appState.data.discounts.find((d) => d.id === appState.selectedDiscountId);

    let discountAmount = 0;
    let appliedCode = "";
    if (discount && isDiscountEligible(discount, customerType)) {
      appliedCode = discount.code || discount.name;
      if (discount.type === "percent") {
        discountAmount = (subtotal * Number(discount.value || 0)) / 100;
      } else {
        discountAmount = Number(discount.value || 0);
      }
      if (discountAmount > subtotal) discountAmount = subtotal;
    }

    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const vatRate = Number(appState.data.settings.vatRate || 0);
    const vatAmount = (afterDiscount * vatRate) / 100;
    const total = afterDiscount + vatAmount;
    const costTotal = appState.cart.reduce((sum, item) => sum + item.qty * (Number(item.costPrice) || 0), 0);
    const profit = afterDiscount - costTotal;

    return { subtotal, discountAmount, appliedCode, vatRate, vatAmount, total, profit, customer, customerType };
  }

  function isDiscountEligible(disc, customerType) {
    if (!disc || !disc.active) return false;
    const today = new Date().toISOString().slice(0, 10);
    if (disc.startDate && today < disc.startDate) return false;
    if (disc.endDate && today > disc.endDate) return false;
    if (disc.targetType && disc.targetType !== "Tất cả" && disc.targetType !== customerType) return false;
    return true;
  }

  function addProductToCart(product, unitIndex = 0) {
    if (!product || !product.prices || !product.prices.length) return;
    const priceObj = product.prices[unitIndex] || product.prices[0];
    const key = `${product.id}__${priceObj.unit}`;
    const existing = appState.cart.find((item) => item.key === key);
    if (existing) {
      existing.qty += 1;
    } else {
      appState.cart.push({
        key,
        productId: product.id,
        name: product.name,
        unit: priceObj.unit,
        unitPrice: Number(priceObj.price) || 0,
        costPrice: Number(product.costPrice) || 0,
        qty: 1
      });
    }
    renderPOSCart();
  }

  function renderPOS() {
    const products = appState.data.products;
    const cats = ["Tất cả", ...Array.from(new Set(products.map((p) => p.category || "Khác")))];

    const pills = $("pos-cat-pills");
    pills.innerHTML = cats.map((cat) => `
      <button type="button" class="cat-pill ${appState.posCategory === cat ? "active" : ""}" data-cat="${esc(cat)}">${esc(cat)}</button>
    `).join("");
    pills.querySelectorAll(".cat-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        appState.posCategory = btn.dataset.cat;
        renderPOS();
      });
    });

    const q = ($("pos-search-input").value || "").trim().toLowerCase();
    const filtered = products.filter((p) => {
      const matchCat = appState.posCategory === "Tất cả" || (p.category || "Khác") === appState.posCategory;
      const matchQ = !q || p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
      return matchCat && matchQ;
    });

    const grid = $("pos-product-grid");
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>Không tìm thấy sản phẩm phù hợp.</p></div>`;
    } else {
      grid.innerHTML = filtered.map((p) => {
        const firstPrice = p.prices && p.prices[0] ? p.prices[0] : { unit: "cái", price: 0 };
        const unitList = (p.prices || []).map((x) => `${x.unit}: ${formatMoney(x.price)}`).join(" | ");
        return `
          <button type="button" class="pos-product-card" data-pid="${esc(p.id)}">
            <span class="pos-product-id">${esc(p.id)}</span>
            <div class="pos-product-name">${esc(p.name)}</div>
            <div class="pos-product-price">${formatMoney(firstPrice.price)} <span class="text-xs text-muted font-medium">/${esc(firstPrice.unit)}</span></div>
            <div class="pos-product-units truncate" title="${esc(unitList)}">${esc(p.prices.length > 1 ? `${p.prices.length} đơn vị: ${p.prices.map((x) => x.unit).join(", ")}` : `Đơn vị: ${firstPrice.unit}`)}</div>
          </button>
        `;
      }).join("");

      grid.querySelectorAll(".pos-product-card").forEach((card) => {
        card.addEventListener("click", () => {
          const prod = products.find((p) => p.id === card.dataset.pid);
          addProductToCart(prod, 0);
        });
      });
    }

    // Customers select
    const custSel = $("pos-customer-select");
    custSel.innerHTML = `<option value="">Khách lẻ (mặc định)</option>` + appState.data.customers.map((c) => `
      <option value="${esc(c.id)}" ${appState.selectedCustomerId === c.id ? "selected" : ""}>${esc(c.name)} (${esc(c.type)})</option>
    `).join("");

    renderPOSCart();
  }

  function renderPOSCart() {
    const itemsEl = $("pos-cart-items");
    const totalQty = appState.cart.reduce((s, i) => s + i.qty, 0);
    $("pos-cart-count").textContent = totalQty;
    const draftBadge = $("pos-draft-count");
    if (draftBadge) draftBadge.textContent = String((appState.data.drafts || []).length);

    if (!appState.cart.length) {
      itemsEl.innerHTML = `<div class="empty-state"><i data-lucide="shopping-cart" class="icon-lg"></i><p>Chưa có sản phẩm nào trong giỏ.</p></div>`;
    } else {
      itemsEl.innerHTML = appState.cart.map((item, idx) => {
        const product = appState.data.products.find((p) => p.id === item.productId);
        const unitOptions = (product && product.prices ? product.prices : [{ unit: item.unit, price: item.unitPrice }])
          .map((u) => `<option value="${esc(u.unit)}" ${u.unit === item.unit ? "selected" : ""}>${esc(u.unit)} - ${formatMoney(u.price)}</option>`).join("");
        return `
          <div class="cart-item" data-idx="${idx}">
            <div class="flex items-start justify-between gap-2">
              <div class="min-w-0">
                <div class="font-semibold text-sm truncate">${esc(item.name)}</div>
                <div class="text-xs text-muted">${esc(item.productId)}</div>
              </div>
              <button type="button" class="btn-icon" data-act="rm" data-idx="${idx}" style="width:26px;height:26px;" title="Xóa">
                <i data-lucide="x" class="icon-sm"></i>
              </button>
            </div>
            <div class="flex items-center justify-between gap-2 mt-2 flex-wrap">
              <select class="form-control cart-unit-select" data-idx="${idx}" style="padding:4px 8px;font-size:12px;width:auto;max-width:155px;">
                ${unitOptions}
              </select>
              <div class="cart-qty-ctrl">
                <button type="button" data-act="dec" data-idx="${idx}">-</button>
                <span>${item.qty}</span>
                <button type="button" data-act="inc" data-idx="${idx}">+</button>
              </div>
              <div class="font-semibold text-sm">${formatMoney(item.qty * item.unitPrice)}</div>
            </div>
          </div>
        `;
      }).join("");

      itemsEl.querySelectorAll("[data-act]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.idx);
          const act = btn.dataset.act;
          if (!appState.cart[idx]) return;
          if (act === "inc") appState.cart[idx].qty += 1;
          else if (act === "dec") {
            appState.cart[idx].qty -= 1;
            if (appState.cart[idx].qty <= 0) appState.cart.splice(idx, 1);
          } else if (act === "rm") {
            appState.cart.splice(idx, 1);
          }
          renderPOSCart();
        });
      });

      itemsEl.querySelectorAll(".cart-unit-select").forEach((sel) => {
        sel.addEventListener("change", () => {
          const idx = Number(sel.dataset.idx);
          const item = appState.cart[idx];
          const prod = appState.data.products.find((p) => p.id === item.productId);
          if (!prod) return;
          const unitObj = prod.prices.find((u) => u.unit === sel.value);
          if (unitObj) {
            item.unit = unitObj.unit;
            item.unitPrice = Number(unitObj.price) || 0;
            item.key = `${item.productId}__${item.unit}`;
          }
          renderPOSCart();
        });
      });
    }

    // Discount select filtered / annotated by customer type
    const cust = appState.data.customers.find((c) => c.id === appState.selectedCustomerId);
    const custType = cust ? cust.type : "Khách lẻ";
    const discSel = $("pos-discount-select");
    const eligible = appState.data.discounts.filter((d) => isDiscountEligible(d, custType));
    if (appState.selectedDiscountId && !eligible.some((d) => d.id === appState.selectedDiscountId)) {
      appState.selectedDiscountId = "";
    }
    discSel.innerHTML = `<option value="">Không áp dụng</option>` + eligible.map((d) => {
      const label = d.type === "percent" ? `-${d.value}%` : `-${formatMoney(d.value)}`;
      return `<option value="${esc(d.id)}" ${appState.selectedDiscountId === d.id ? "selected" : ""}>${esc(d.name)} (${label})</option>`;
    }).join("");

    const hint = $("pos-discount-hint");
    if (!eligible.length) {
      hint.textContent = `Hiện chưa có khuyến mãi áp dụng cho loại khách "${custType}".`;
      hint.classList.remove("hidden");
    } else {
      hint.classList.add("hidden");
    }

    // Summary numbers
    const totals = getCartTotals();
    $("pos-subtotal").textContent = formatMoney(totals.subtotal);
    $("pos-discount-amount").textContent = "-" + formatMoney(totals.discountAmount);
    $("pos-vat-label").textContent = `VAT (${totals.vatRate}%)`;
    $("pos-vat-amount").textContent = formatMoney(totals.vatAmount);
    $("pos-total").textContent = formatMoney(totals.total);

    const cashGiven = Number($("pos-cash-given").value || 0);
    const change = Math.max(0, cashGiven - totals.total);
    $("pos-cash-change").textContent = formatMoney(change);

    safeIcons();
  }

  async function finalizeOrder(shouldPrint) {
    if (isDemoMode() && getDemoOrdersUsed() >= 1) {
      showLoginRequiredModal("Tài khoản mẫu đã sử dụng hết giới hạn 1 đơn bán hàng duy nhất.");
      return;
    }
    if (!appState.cart.length) {
      showToast("Giỏ hàng đang trống!", "warning");
      return;
    }
    const totals = getCartTotals();
    const order = {
      id: "HD" + Date.now().toString().slice(-8),
      createdAt: new Date().toISOString(),
      customerId: totals.customer ? totals.customer.id : "",
      customerName: totals.customer ? totals.customer.name : "Khách lẻ",
      customerType: totals.customerType,
      paymentMethod: appState.paymentMethod,
      items: appState.cart.map((i) => Object.assign({}, i)),
      subtotal: totals.subtotal,
      discountCode: totals.appliedCode,
      discountAmount: totals.discountAmount,
      vatRate: totals.vatRate,
      vatAmount: totals.vatAmount,
      total: totals.total,
      profit: totals.profit
    };

    const doSave = async () => {
      appState.data.orders.unshift(order);
      appState.cart = [];
      appState.selectedDiscountId = "";
      $("pos-cash-given").value = "";
      if (isDemoMode()) {
        incDemoOrdersUsed();
        syncDemoBanner();
      }
      await persist();
      showToast(`Đã lưu đơn hàng ${order.id}!`, "success");
      if (shouldPrint) {
        appState.printOrder = order;
        switchTab("print-preview");
      } else {
        renderPOSCart();
      }
    };

    if (appState.paymentMethod === "QR Code") {
      const s = appState.data.settings;
      const qrSvg = generateQrSvg(`${s.bankAccount}|${order.id}|${Math.round(order.total)}`);
      openModal({
        title: "Thanh toán Chuyển khoản / QR Code",
        size: "modal-sm",
        bodyHtml: `
          <div class="text-center">
            ${qrSvg}
            <div class="mt-3 font-bold" style="font-size:19px;color:var(--primary-color);">${formatMoney(order.total)}</div>
            <div class="text-xs text-muted mt-1">Mã đơn: <b>${esc(order.id)}</b></div>
            <div class="card mt-3 text-left" style="padding:12px;background:var(--bg-subtle);">
              <div class="text-xs text-muted">Ngân hàng</div>
              <div class="font-semibold text-sm">${esc(s.bankName || "Vietcombank")}</div>
              <div class="text-xs text-muted mt-2">Số tài khoản</div>
              <div class="font-semibold text-sm">${esc(s.bankAccount || "0071001234567")}</div>
              <div class="text-xs text-muted mt-2">Chủ tài khoản</div>
              <div class="font-semibold text-sm">${esc(s.bankOwner || s.storeName)}</div>
            </div>
            <p class="text-xs text-muted mt-2">Mã QR minh họa phục vụ kiểm thử thanh toán tại quầy.</p>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="qr-cancel">Hủy</button>
          <button type="button" class="btn btn-primary" id="qr-confirm">
            <i data-lucide="check" class="icon-sm"></i>
            <span>Đã nhận chuyển khoản</span>
          </button>
        `
      });
      $("qr-cancel").addEventListener("click", closeModal);
      $("qr-confirm").addEventListener("click", () => {
        closeModal();
        doSave();
      });
    } else {
      await doSave();
    }
  }

  function initPOS() {
    $("pos-search-input").addEventListener("input", renderPOS);

    // Direct ID entry: auto-add on Enter or exact match
    $("pos-id-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        const code = e.target.value.trim().toLowerCase();
        if (!code) return;
        const found = appState.data.products.find((p) => p.id.toLowerCase() === code);
        if (found) {
          addProductToCart(found, 0);
          showToast(`Đã thêm "${found.name}" vào giỏ`, "success");
          e.target.value = "";
        } else {
          showToast(`Không tìm thấy mã sản phẩm "${e.target.value}"`, "warning");
        }
      }
    });

    $("pos-clear-cart-btn").addEventListener("click", () => {
      appState.cart = [];
      renderPOSCart();
    });

    $("pos-customer-select").addEventListener("change", (e) => {
      appState.selectedCustomerId = e.target.value;
      renderPOSCart();
    });

    $("pos-discount-select").addEventListener("change", (e) => {
      appState.selectedDiscountId = e.target.value;
      renderPOSCart();
    });

    $("pos-cash-given").addEventListener("input", renderPOSCart);

    document.querySelectorAll(".pay-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        appState.paymentMethod = tab.dataset.method;
        document.querySelectorAll(".pay-tab").forEach((t) => t.classList.toggle("active", t === tab));
        $("pos-cash-box").classList.toggle("hidden", appState.paymentMethod !== "Tiền mặt");
      });
    });

    $("pos-save-draft-btn").addEventListener("click", async () => {
      if (!appState.cart.length) {
        showToast("Giỏ hàng trống, không thể lưu nháp!", "warning");
        return;
      }
      const totals = getCartTotals();
      const draft = {
        id: "NHAP-" + Date.now().toString().slice(-6),
        savedAt: new Date().toISOString(),
        customerId: appState.selectedCustomerId,
        customerName: totals.customer ? totals.customer.name : "Khách lẻ",
        discountId: appState.selectedDiscountId,
        paymentMethod: appState.paymentMethod,
        cashGiven: $("pos-cash-given").value,
        total: totals.total,
        items: appState.cart.map((i) => Object.assign({}, i))
      };
      if (!Array.isArray(appState.data.drafts)) appState.data.drafts = [];
      appState.data.drafts.unshift(draft);
      appState.cart = [];
      appState.selectedDiscountId = "";
      $("pos-cash-given").value = "";
      await persist();
      renderPOSCart();
      showToast(`Đã lưu đơn nháp ${draft.id}!`, "success");
    });

    $("pos-open-drafts-btn").addEventListener("click", openDraftsModal);

    $("pos-checkout-btn").addEventListener("click", () => finalizeOrder(false));
    $("pos-checkout-print-btn").addEventListener("click", () => finalizeOrder(true));
  }

  function openDraftsModal() {
    const drafts = appState.data.drafts || [];
    const renderBody = () => {
      if (!drafts.length) {
        return `<div class="empty-state"><i data-lucide="file-clock" class="icon-lg"></i><p>Chưa có đơn hàng nháp nào.</p></div>`;
      }
      return drafts.map((dr) => `
        <div class="draft-item-card">
          <div class="min-w-0">
            <div class="font-semibold text-sm">${esc(dr.id)} &bull; ${esc(dr.customerName || "Khách lẻ")}</div>
            <div class="text-xs text-muted">${formatDateTime(dr.savedAt)} &bull; ${(dr.items || []).length} món &bull; <b>${formatMoney(dr.total || 0)}</b></div>
          </div>
          <div class="flex gap-1">
            <button type="button" class="btn btn-primary btn-sm" data-restore-draft="${esc(dr.id)}">Tiếp tục bán</button>
            <button type="button" class="btn-icon" data-del-draft="${esc(dr.id)}" style="color:var(--danger-text);" title="Xóa nháp"><i data-lucide="trash-2" class="icon-sm"></i></button>
          </div>
        </div>
      `).join("");
    };

    openModal({
      title: `Danh sách đơn nháp (${drafts.length})`,
      bodyHtml: renderBody(),
      footerHtml: `<button type="button" class="btn btn-secondary" id="draft-modal-close">Đóng</button>`
    });
    $("draft-modal-close").addEventListener("click", closeModal);
    const modalRoot = $("modal-root");
    modalRoot.querySelectorAll("[data-restore-draft]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = drafts.findIndex((d) => d.id === btn.dataset.restoreDraft);
        if (idx < 0) return;
        const dr = drafts[idx];
        appState.cart = (dr.items || []).map((i) => Object.assign({}, i));
        appState.selectedCustomerId = dr.customerId || "";
        appState.selectedDiscountId = dr.discountId || "";
        appState.paymentMethod = dr.paymentMethod || "Tiền mặt";
        $("pos-cash-given").value = dr.cashGiven || "";
        document.querySelectorAll(".pay-tab").forEach((t) => t.classList.toggle("active", t.dataset.method === appState.paymentMethod));
        $("pos-cash-box").classList.toggle("hidden", appState.paymentMethod !== "Tiền mặt");
        drafts.splice(idx, 1);
        await persist();
        closeModal();
        renderPOS();
        showToast(`Đã mở lại đơn nháp ${dr.id}!`, "success");
      });
    });
    modalRoot.querySelectorAll("[data-del-draft]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = drafts.findIndex((d) => d.id === btn.dataset.delDraft);
        if (idx >= 0) {
          drafts.splice(idx, 1);
          await persist();
          renderPOSCart();
          openDraftsModal();
        }
      });
    });
  }

  // ========================
  // 4. PRODUCTS MODULE (MULTI-UNIT + EXCEL)
  // ========================
  function renderProducts() {
    const q = ($("prod-search-input").value || "").trim().toLowerCase();
    const list = appState.data.products.filter((p) =>
      !q || p.id.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q)
    );
    const tbody = $("prod-table-body");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding:28px;">Chưa có sản phẩm nào.</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((p) => {
      const badges = (p.prices || []).map((pr) => `<span class="badge badge-neutral">${esc(pr.unit)}: <b>${formatMoney(pr.price)}</b></span>`).join(" ");
      return `
        <tr>
          <td class="font-semibold">${esc(p.id)}</td>
          <td><div class="font-medium">${esc(p.name)}</div></td>
          <td><span class="badge badge-primary">${esc(p.category || "Khác")}</span></td>
          <td class="text-right">${formatMoney(p.costPrice)}</td>
          <td><div class="flex flex-wrap gap-1">${badges}</div></td>
          <td class="text-right">
            <div class="flex justify-end gap-1">
              <button type="button" class="btn-icon" data-edit="${esc(p.id)}" title="Sửa"><i data-lucide="edit-2" class="icon-sm"></i></button>
              <button type="button" class="btn-icon" data-del="${esc(p.id)}" title="Xóa" style="color:var(--danger-text);"><i data-lucide="trash-2" class="icon-sm"></i></button>
            </div>
          </td>
        </tr>
      `;
    }).join("");

    tbody.querySelectorAll("[data-edit]").forEach((b) => {
      b.addEventListener("click", () => openProductModal(appState.data.products.find((x) => x.id === b.dataset.edit)));
    });
    tbody.querySelectorAll("[data-del]").forEach((b) => {
      b.addEventListener("click", () => {
        if (isDemoMode()) {
          showLoginRequiredModal("Tài khoản mẫu không thể xóa sản phẩm.");
          return;
        }
        const prod = appState.data.products.find((x) => x.id === b.dataset.del);
        if (!prod) return;
        confirmModal(`Xóa sản phẩm "${prod.name}" (${prod.id})?`, async () => {
          appState.data.products = appState.data.products.filter((x) => x.id !== prod.id);
          await persist();
          renderProducts();
          showToast("Đã xóa sản phẩm.", "success");
        });
      });
    });
    safeIcons();
  }

  function openProductModal(existing = null) {
    if (isDemoMode()) {
      showLoginRequiredModal("Tài khoản mẫu không thể thêm hoặc chỉnh sửa sản phẩm.");
      return;
    }
    const isEdit = Boolean(existing);
    const unitsList = appState.data.settings.units || ["cái", "hộp", "thùng"];
    const prices = existing && existing.prices && existing.prices.length
      ? existing.prices.map((x) => Object.assign({}, x))
      : [{ unit: unitsList[0] || "cái", price: 10000 }];

    const renderUnitRows = () => {
      const container = $("modal-unit-rows");
      container.innerHTML = prices.map((u, idx) => `
        <div class="unit-price-row">
          <input type="text" class="form-control u-name" data-idx="${idx}" value="${esc(u.unit)}" list="unit-suggestions" placeholder="Đơn vị (hộp, thùng...)">
          <input type="number" class="form-control u-price" data-idx="${idx}" value="${esc(u.price)}" min="0" placeholder="Giá bán">
          <button type="button" class="btn-icon u-rm" data-idx="${idx}" ${prices.length <= 1 ? "disabled" : ""} style="color:var(--danger-text);">
            <i data-lucide="x" class="icon-sm"></i>
          </button>
        </div>
      `).join("");
      container.querySelectorAll(".u-name").forEach((inp) => inp.addEventListener("input", () => { prices[inp.dataset.idx].unit = inp.value; }));
      container.querySelectorAll(".u-price").forEach((inp) => inp.addEventListener("input", () => { prices[inp.dataset.idx].price = Number(inp.value) || 0; }));
      container.querySelectorAll(".u-rm").forEach((btn) => btn.addEventListener("click", () => {
        if (prices.length > 1) {
          prices.splice(Number(btn.dataset.idx), 1);
          renderUnitRows();
        }
      }));
      safeIcons();
    };

    const nextId = `SP${String(appState.data.products.length + 1).padStart(3, "0")}`;
    openModal({
      title: isEdit ? `Sửa sản phẩm: ${existing.id}` : "Thêm sản phẩm mới",
      bodyHtml: `
        <datalist id="unit-suggestions">${unitsList.map((u) => `<option value="${esc(u)}"></option>`).join("")}</datalist>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Mã ID *</label>
            <input type="text" id="mp-id" class="form-control" value="${esc(isEdit ? existing.id : nextId)}" ${isEdit ? "readonly" : ""}>
          </div>
          <div class="form-group">
            <label class="form-label">Danh mục</label>
            <input type="text" id="mp-cat" class="form-control" value="${esc(isEdit ? (existing.category || "") : "Chung")}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Tên sản phẩm *</label>
          <input type="text" id="mp-name" class="form-control" value="${esc(isEdit ? existing.name : "")}" placeholder="VD: Kem đánh răng P/S">
        </div>
        <div class="form-group">
          <label class="form-label">Giá nhập (tính lợi nhuận)</label>
          <input type="number" id="mp-cost" class="form-control" min="0" value="${esc(isEdit ? existing.costPrice : 0)}">
        </div>
        <div class="flex items-center justify-between mb-2">
          <label class="form-label" style="margin:0;">Đa đơn vị tính &amp; Mức giá bán *</label>
          <button type="button" class="btn btn-secondary btn-sm" id="mp-add-unit">
            <i data-lucide="plus" class="icon-sm"></i><span>Thêm đơn vị</span>
          </button>
        </div>
        <div id="modal-unit-rows"></div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="mp-cancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="mp-save">Lưu sản phẩm</button>
      `
    });

    renderUnitRows();
    $("mp-add-unit").addEventListener("click", () => {
      prices.push({ unit: "thùng", price: 0 });
      renderUnitRows();
    });
    $("mp-cancel").addEventListener("click", closeModal);
    $("mp-save").addEventListener("click", async () => {
      const id = $("mp-id").value.trim();
      const name = $("mp-name").value.trim();
      const cleanPrices = prices.map((u) => ({ unit: (u.unit || "").trim(), price: Number(u.price) || 0 })).filter((u) => u.unit);
      if (!id || !name || !cleanPrices.length) {
        showToast("Vui lòng nhập Mã ID, Tên và ít nhất 1 đơn vị tính.", "warning");
        return;
      }
      if (!isEdit && appState.data.products.some((p) => p.id.toLowerCase() === id.toLowerCase())) {
        showToast("Mã ID sản phẩm đã tồn tại!", "danger");
        return;
      }
      const record = {
        id,
        name,
        category: $("mp-cat").value.trim() || "Khác",
        costPrice: Number($("mp-cost").value) || 0,
        prices: cleanPrices
      };
      if (isEdit) {
        const idx = appState.data.products.findIndex((p) => p.id === existing.id);
        if (idx >= 0) appState.data.products[idx] = record;
      } else {
        appState.data.products.push(record);
      }
      await persist();
      closeModal();
      renderProducts();
      showToast(isEdit ? "Đã cập nhật sản phẩm!" : "Đã thêm sản phẩm mới!", "success");
    });
  }

  function exportProductsExcel(isTemplate = false) {
    if (!window.XLSX) {
      showToast("Thư viện SheetJS chưa tải xong, thử lại sau.", "warning");
      return;
    }
    const rows = isTemplate
      ? [
          { MaID: "SP100", TenSanPham: "Kem đánh răng mẫu", DanhMuc: "Chăm sóc cá nhân", GiaNhap: 6500, BangGia: "hộp:10000;thùng:80000" },
          { MaID: "SP101", TenSanPham: "Nước ngọt lon mẫu", DanhMuc: "Đồ uống", GiaNhap: 7000, BangGia: "lon:10000;thùng:220000" }
        ]
      : appState.data.products.map((p) => ({
          MaID: p.id,
          TenSanPham: p.name,
          DanhMuc: p.category || "",
          GiaNhap: Number(p.costPrice) || 0,
          BangGia: (p.prices || []).map((x) => `${x.unit}:${x.price}`).join(";")
        }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "SanPham");
    XLSX.writeFile(wb, isTemplate ? "SmartPOS_Mau_SanPham.xlsx" : "SmartPOS_SanPham.xlsx");
    showToast(isTemplate ? "Đã tải file Excel mẫu!" : "Đã xuất danh sách sản phẩm!", "success");
  }

  function importProductsExcel(file) {
    if (isDemoMode()) {
      showLoginRequiredModal("Tài khoản mẫu không thể nhập sản phẩm từ Excel.");
      return;
    }
    if (!file || !window.XLSX) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws);
        let added = 0;
        rows.forEach((r) => {
          const id = String(r.MaID || r.id || "").trim();
          const name = String(r.TenSanPham || r.name || "").trim();
          if (!id || !name) return;
          const rawPrices = String(r.BangGia || r.prices || "cái:0");
          const prices = rawPrices.split(";").map((pair) => {
            const [u, pr] = pair.split(":");
            return { unit: (u || "cái").trim(), price: Number(pr) || 0 };
          }).filter((x) => x.unit);
          const rec = {
            id,
            name,
            category: String(r.DanhMuc || r.category || "Khác").trim(),
            costPrice: Number(r.GiaNhap || r.costPrice) || 0,
            prices: prices.length ? prices : [{ unit: "cái", price: 0 }]
          };
          const idx = appState.data.products.findIndex((p) => p.id.toLowerCase() === id.toLowerCase());
          if (idx >= 0) appState.data.products[idx] = rec;
          else appState.data.products.push(rec);
          added++;
        });
        await persist();
        renderProducts();
        showToast(`Đã nhập ${added} sản phẩm từ Excel!`, "success");
      } catch (err) {
        showToast("Không đọc được file Excel. Hãy kiểm tra cấu trúc file mẫu.", "danger");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function initProducts() {
    $("prod-search-input").addEventListener("input", renderProducts);
    $("prod-add-btn").addEventListener("click", () => openProductModal(null));
    $("prod-tpl-btn").addEventListener("click", () => exportProductsExcel(true));
    $("prod-export-btn").addEventListener("click", () => exportProductsExcel(false));
    $("prod-import-input").addEventListener("change", (e) => {
      importProductsExcel(e.target.files[0]);
      e.target.value = "";
    });
  }

  // ========================
  // 5. CUSTOMERS MODULE (+ EXCEL)
  // ========================
  function renderCustomers() {
    const q = ($("cust-search-input").value || "").trim().toLowerCase();
    const typeFilter = $("cust-type-filter").value;
    const list = appState.data.customers.filter((c) => {
      const matchType = !typeFilter || c.type === typeFilter;
      const matchQ = !q || c.id.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || (c.phone || "").toLowerCase().includes(q);
      return matchType && matchQ;
    });
    const tbody = $("cust-table-body");
    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:28px;">Chưa có khách hàng nào.</td></tr>`;
      return;
    }
    const badgeClass = (t) => t === "VIP" ? "badge-warning" : t === "Sỉ" ? "badge-primary" : "badge-neutral";
    tbody.innerHTML = list.map((c) => `
      <tr>
        <td class="font-semibold">${esc(c.id)}</td>
        <td class="font-medium">${esc(c.name)}</td>
        <td><span class="badge ${badgeClass(c.type)}">${esc(c.type)}</span></td>
        <td>${esc(c.phone || "—")}</td>
        <td style="max-width:210px;">${esc(c.address || "—")}</td>
        <td class="text-sm text-muted">${esc(c.note || "—")}</td>
        <td class="text-right">
          <div class="flex justify-end gap-1">
            <button type="button" class="btn-icon" data-cedit="${esc(c.id)}" title="Sửa"><i data-lucide="edit-2" class="icon-sm"></i></button>
            <button type="button" class="btn-icon" data-cdel="${esc(c.id)}" title="Xóa" style="color:var(--danger-text);"><i data-lucide="trash-2" class="icon-sm"></i></button>
          </div>
        </td>
      </tr>
    `).join("");

    tbody.querySelectorAll("[data-cedit]").forEach((b) => {
      b.addEventListener("click", () => openCustomerModal(appState.data.customers.find((x) => x.id === b.dataset.cedit)));
    });
    tbody.querySelectorAll("[data-cdel]").forEach((b) => {
      b.addEventListener("click", () => {
        if (isDemoMode()) {
          showLoginRequiredModal("Tài khoản mẫu không thể xóa khách hàng.");
          return;
        }
        const c = appState.data.customers.find((x) => x.id === b.dataset.cdel);
        if (!c) return;
        confirmModal(`Xóa khách hàng "${c.name}" (${c.id})?`, async () => {
          appState.data.customers = appState.data.customers.filter((x) => x.id !== c.id);
          await persist();
          renderCustomers();
          showToast("Đã xóa khách hàng.", "success");
        });
      });
    });
    safeIcons();
  }

  function openCustomerModal(existing = null) {
    if (isDemoMode()) {
      showLoginRequiredModal("Tài khoản mẫu không thể thêm hoặc chỉnh sửa khách hàng.");
      return;
    }
    const isEdit = Boolean(existing);
    const nextId = `KH${String(appState.data.customers.length + 1).padStart(3, "0")}`;
    openModal({
      title: isEdit ? `Sửa khách hàng: ${existing.id}` : "Thêm khách hàng mới",
      bodyHtml: `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Mã KH *</label>
            <input type="text" id="mc-id" class="form-control" value="${esc(isEdit ? existing.id : nextId)}" ${isEdit ? "readonly" : ""}>
          </div>
          <div class="form-group">
            <label class="form-label">Loại khách hàng</label>
            <select id="mc-type" class="form-control">
              ${["Thường", "VIP", "Sỉ"].map((t) => `<option value="${t}" ${isEdit && existing.type === t ? "selected" : ""}>${t}</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Tên khách hàng *</label>
          <input type="text" id="mc-name" class="form-control" value="${esc(isEdit ? existing.name : "")}">
        </div>
        <div class="form-group">
          <label class="form-label">Số điện thoại</label>
          <input type="text" id="mc-phone" class="form-control" value="${esc(isEdit ? (existing.phone || "") : "")}">
        </div>
        <div class="form-group">
          <label class="form-label">Địa chỉ</label>
          <input type="text" id="mc-addr" class="form-control" value="${esc(isEdit ? (existing.address || "") : "")}">
        </div>
        <div class="form-group">
          <label class="form-label">Ghi chú</label>
          <textarea id="mc-note" class="form-control">${esc(isEdit ? (existing.note || "") : "")}</textarea>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="mc-cancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="mc-save">Lưu khách hàng</button>
      `
    });
    $("mc-cancel").addEventListener("click", closeModal);
    $("mc-save").addEventListener("click", async () => {
      const id = $("mc-id").value.trim();
      const name = $("mc-name").value.trim();
      if (!id || !name) {
        showToast("Vui lòng nhập Mã KH và Tên khách hàng.", "warning");
        return;
      }
      const rec = {
        id,
        name,
        type: $("mc-type").value,
        phone: $("mc-phone").value.trim(),
        address: $("mc-addr").value.trim(),
        note: $("mc-note").value.trim()
      };
      if (isEdit) {
        const idx = appState.data.customers.findIndex((c) => c.id === existing.id);
        if (idx >= 0) appState.data.customers[idx] = rec;
      } else {
        appState.data.customers.push(rec);
      }
      await persist();
      closeModal();
      renderCustomers();
      showToast(isEdit ? "Đã cập nhật khách hàng!" : "Đã thêm khách hàng!", "success");
    });
  }

  function exportCustomersExcel(isTemplate = false) {
    if (!window.XLSX) {
      showToast("Thư viện SheetJS chưa tải xong.", "warning");
      return;
    }
    const rows = isTemplate
      ? [{ MaKH: "KH100", TenKhachHang: "Nguyễn Văn Mẫu", LoaiKH: "VIP", SoDienThoai: "0909000111", DiaChi: "TP.HCM", GhiChu: "Khách mẫu" }]
      : appState.data.customers.map((c) => ({
          MaKH: c.id,
          TenKhachHang: c.name,
          LoaiKH: c.type,
          SoDienThoai: c.phone || "",
          DiaChi: c.address || "",
          GhiChu: c.note || ""
        }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "KhachHang");
    XLSX.writeFile(wb, isTemplate ? "SmartPOS_Mau_KhachHang.xlsx" : "SmartPOS_KhachHang.xlsx");
    showToast(isTemplate ? "Đã tải file mẫu khách hàng!" : "Đã xuất danh sách khách hàng!", "success");
  }

  function importCustomersExcel(file) {
    if (isDemoMode()) {
      showLoginRequiredModal("Tài khoản mẫu không thể nhập khách hàng từ Excel.");
      return;
    }
    if (!file || !window.XLSX) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const wb = XLSX.read(new Uint8Array(e.target.result), { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(ws);
        let added = 0;
        rows.forEach((r) => {
          const id = String(r.MaKH || r.id || "").trim();
          const name = String(r.TenKhachHang || r.name || "").trim();
          if (!id || !name) return;
          const rec = {
            id,
            name,
            type: String(r.LoaiKH || r.type || "Thường").trim(),
            phone: String(r.SoDienThoai || r.phone || "").trim(),
            address: String(r.DiaChi || r.address || "").trim(),
            note: String(r.GhiChu || r.note || "").trim()
          };
          const idx = appState.data.customers.findIndex((c) => c.id.toLowerCase() === id.toLowerCase());
          if (idx >= 0) appState.data.customers[idx] = rec;
          else appState.data.customers.push(rec);
          added++;
        });
        await persist();
        renderCustomers();
        showToast(`Đã nhập ${added} khách hàng từ Excel!`, "success");
      } catch (err) {
        showToast("Lỗi đọc file Excel khách hàng.", "danger");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function initCustomers() {
    $("cust-search-input").addEventListener("input", renderCustomers);
    $("cust-type-filter").addEventListener("change", renderCustomers);
    $("cust-add-btn").addEventListener("click", () => openCustomerModal(null));
    $("cust-tpl-btn").addEventListener("click", () => exportCustomersExcel(true));
    $("cust-export-btn").addEventListener("click", () => exportCustomersExcel(false));
    $("cust-import-input").addEventListener("change", (e) => {
      importCustomersExcel(e.target.files[0]);
      e.target.value = "";
    });
  }

  // ========================
  // 6. DISCOUNTS MODULE
  // ========================
  function renderDiscounts() {
    const grid = $("disc-grid");
    if (!appState.data.discounts.length) {
      grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><p>Chưa có chương trình giảm giá nào.</p></div>`;
      return;
    }
    grid.innerHTML = appState.data.discounts.map((d) => {
      const valueText = d.type === "percent" ? `${d.value}%` : formatMoney(d.value);
      return `
        <div class="discount-card">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="font-bold" style="font-size:15px;">${esc(d.name)}</div>
              <div class="text-xs text-muted mt-1">Mã: <b>${esc(d.code || "—")}</b></div>
            </div>
            <span class="badge ${d.active ? "badge-success" : "badge-neutral"}">${d.active ? "Đang chạy" : "Tạm dừng"}</span>
          </div>
          <div style="font-size:24px;font-weight:700;color:var(--primary-color);">-${valueText}</div>
          <div class="flex flex-wrap gap-2 text-xs">
            <span class="badge badge-primary">Áp dụng: ${esc(d.targetType)}</span>
            <span class="badge badge-neutral">${esc(d.startDate || "...")} &rarr; ${esc(d.endDate || "...")}</span>
          </div>
          <div class="flex justify-end gap-1 mt-2" style="border-top:1px solid var(--border-color);padding-top:10px;">
            <button type="button" class="btn btn-secondary btn-sm" data-dtoggle="${esc(d.id)}">${d.active ? "Tạm dừng" : "Kích hoạt"}</button>
            <button type="button" class="btn-icon" data-dedit="${esc(d.id)}" title="Sửa"><i data-lucide="edit-2" class="icon-sm"></i></button>
            <button type="button" class="btn-icon" data-ddel="${esc(d.id)}" title="Xóa" style="color:var(--danger-text);"><i data-lucide="trash-2" class="icon-sm"></i></button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-dtoggle]").forEach((b) => {
      b.addEventListener("click", async () => {
        const d = appState.data.discounts.find((x) => x.id === b.dataset.dtoggle);
        if (d) {
          d.active = !d.active;
          await persist();
          renderDiscounts();
        }
      });
    });
    grid.querySelectorAll("[data-dedit]").forEach((b) => {
      b.addEventListener("click", () => openDiscountModal(appState.data.discounts.find((x) => x.id === b.dataset.dedit)));
    });
    grid.querySelectorAll("[data-ddel]").forEach((b) => {
      b.addEventListener("click", () => {
        const d = appState.data.discounts.find((x) => x.id === b.dataset.ddel);
        if (!d) return;
        confirmModal(`Xóa chương trình "${d.name}"?`, async () => {
          appState.data.discounts = appState.data.discounts.filter((x) => x.id !== d.id);
          await persist();
          renderDiscounts();
          showToast("Đã xóa khuyến mãi.", "success");
        });
      });
    });
    safeIcons();
  }

  function openDiscountModal(existing = null) {
    const isEdit = Boolean(existing);
    const today = new Date().toISOString().slice(0, 10);
    openModal({
      title: isEdit ? "Sửa chương trình giảm giá" : "Tạo chương trình giảm giá",
      bodyHtml: `
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Tên chương trình *</label>
            <input type="text" id="md-name" class="form-control" value="${esc(isEdit ? existing.name : "")}">
          </div>
          <div class="form-group">
            <label class="form-label">Mã code</label>
            <input type="text" id="md-code" class="form-control" value="${esc(isEdit ? (existing.code || "") : "")}" placeholder="VD: SALE10">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Hình thức giảm</label>
            <select id="md-type" class="form-control">
              <option value="percent" ${isEdit && existing.type === "percent" ? "selected" : ""}>Phần trăm (%)</option>
              <option value="fixed" ${isEdit && existing.type === "fixed" ? "selected" : ""}>Số tiền cố định</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Mức giảm *</label>
            <input type="number" id="md-value" class="form-control" min="0" value="${esc(isEdit ? existing.value : 10)}">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Áp dụng cho loại khách hàng</label>
          <select id="md-target" class="form-control">
            ${["Tất cả", "Khách lẻ", "Thường", "VIP", "Sỉ"].map((t) => `<option value="${t}" ${isEdit && existing.targetType === t ? "selected" : ""}>${t}</option>`).join("")}
          </select>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Ngày bắt đầu</label>
            <input type="date" id="md-start" class="form-control" value="${esc(isEdit ? (existing.startDate || today) : today)}">
          </div>
          <div class="form-group">
            <label class="form-label">Ngày kết thúc</label>
            <input type="date" id="md-end" class="form-control" value="${esc(isEdit ? (existing.endDate || "") : "")}">
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="md-cancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="md-save">Lưu khuyến mãi</button>
      `
    });
    $("md-cancel").addEventListener("click", closeModal);
    $("md-save").addEventListener("click", async () => {
      const name = $("md-name").value.trim();
      if (!name) {
        showToast("Vui lòng nhập tên chương trình.", "warning");
        return;
      }
      const rec = {
        id: isEdit ? existing.id : "KM" + Date.now().toString().slice(-5),
        name,
        code: $("md-code").value.trim().toUpperCase(),
        type: $("md-type").value,
        value: Number($("md-value").value) || 0,
        targetType: $("md-target").value,
        startDate: $("md-start").value,
        endDate: $("md-end").value,
        active: isEdit ? existing.active : true
      };
      if (isEdit) {
        const idx = appState.data.discounts.findIndex((d) => d.id === existing.id);
        if (idx >= 0) appState.data.discounts[idx] = rec;
      } else {
        appState.data.discounts.push(rec);
      }
      await persist();
      closeModal();
      renderDiscounts();
      showToast("Đã lưu chương trình giảm giá!", "success");
    });
  }

  function initDiscounts() {
    $("disc-add-btn").addEventListener("click", () => openDiscountModal(null));
  }

  // ========================
  // 7. ANALYTICS MODULE (EXPORT ONLY)
  // ========================
  function getFilteredOrders() {
    const from = $("ana-date-from").value;
    const to = $("ana-date-to").value;
    const custId = $("ana-customer-filter").value;
    const pay = $("ana-payment-filter").value;

    return appState.data.orders.filter((o) => {
      const day = (o.createdAt || "").slice(0, 10);
      if (from && day < from) return false;
      if (to && day > to) return false;
      if (custId === "__retail__" && o.customerId) return false;
      if (custId && custId !== "__retail__" && o.customerId !== custId) return false;
      if (pay && o.paymentMethod !== pay) return false;
      return true;
    });
  }

  function renderAnalytics() {
    // Populate customer filter preserving selection
    const cFilter = $("ana-customer-filter");
    const prevVal = cFilter.value;
    cFilter.innerHTML = `<option value="">Tất cả khách hàng</option><option value="__retail__">Khách lẻ</option>` +
      appState.data.customers.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("");
    cFilter.value = prevVal;

    const orders = getFilteredOrders();
    const revenue = orders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const profit = orders.reduce((s, o) => s + (Number(o.profit) || 0), 0);
    const margin = revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : "0.0";
    const aov = orders.length ? revenue / orders.length : 0;

    // Product counts & hourly counts
    const prodMap = {};
    const hourMap = {};
    orders.forEach((o) => {
      const hr = new Date(o.createdAt).getHours();
      if (!Number.isNaN(hr)) {
        hourMap[hr] = (hourMap[hr] || 0) + 1;
      }
      (o.items || []).forEach((it) => {
        prodMap[it.name] = (prodMap[it.name] || 0) + (Number(it.qty) || 0);
      });
    });

    const sortedProds = Object.entries(prodMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const topProd = sortedProds[0] ? `${sortedProds[0][0]} (${sortedProds[0][1]})` : "—";

    const sortedHours = Object.entries(hourMap).sort((a, b) => b[1] - a[1]);
    const peakHour = sortedHours[0] ? `${sortedHours[0][0]}:00 (${sortedHours[0][1]} đơn)` : "—";

    $("kpi-revenue").textContent = formatMoney(revenue);
    $("kpi-revenue-sub").textContent = `Từ ${orders.length} đơn hàng`;
    $("kpi-profit").textContent = formatMoney(profit);
    $("kpi-profit-margin").textContent = `Biên lợi nhuận: ${margin}%`;
    $("kpi-orders").textContent = String(orders.length);
    $("kpi-aov").textContent = `TB/đơn: ${formatMoney(aov)}`;
    $("kpi-top-product").textContent = topProd;
    $("kpi-peak-hour").textContent = `Giờ cao điểm: ${peakHour}`;

    // Orders Table
    const tbody = $("ana-orders-body");
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted" style="padding:28px;">Không có đơn hàng nào khớp bộ lọc.</td></tr>`;
    } else {
      tbody.innerHTML = orders.map((o) => `
        <tr>
          <td class="font-semibold">${esc(o.id)}</td>
          <td class="text-sm">${formatDateTime(o.createdAt)}</td>
          <td>${esc(o.customerName || "Khách lẻ")}</td>
          <td><span class="badge ${o.paymentMethod === "QR Code" ? "badge-primary" : "badge-neutral"}">${esc(o.paymentMethod)}</span></td>
          <td class="text-right">${formatMoney(o.discountAmount || 0)}</td>
          <td class="text-right font-semibold">${formatMoney(o.total || 0)}</td>
          <td class="text-right" style="color:var(--success-text);font-weight:600;">${formatMoney(o.profit || 0)}</td>
          <td class="text-right no-print">
            <div class="flex justify-end gap-1">
              <button type="button" class="btn-icon" data-share-ord="${esc(o.id)}" title="Chia sẻ hóa đơn mã hóa (.json)">
                <i data-lucide="share-2" class="icon-sm"></i>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" data-print-ord="${esc(o.id)}">
                <i data-lucide="printer" class="icon-sm"></i><span>In</span>
              </button>
            </div>
          </td>
        </tr>
      `).join("");

      tbody.querySelectorAll("[data-print-ord]").forEach((b) => {
        b.addEventListener("click", () => {
          const found = appState.data.orders.find((x) => x.id === b.dataset.printOrd);
          if (found) {
            appState.sharedInvoiceSnapshot = null;
            appState.printOrder = found;
            switchTab("print-preview");
          }
        });
      });
      tbody.querySelectorAll("[data-share-ord]").forEach((b) => {
        b.addEventListener("click", () => {
          const found = appState.data.orders.find((x) => x.id === b.dataset.shareOrd);
          if (found) openShareInvoiceModal(found);
        });
      });
    }

    // Charts
    const primary = getComputedStyle(document.documentElement).getPropertyValue("--primary-color").trim() || "#2563eb";
    if (window.Chart) {
      if (appState.chartTopProducts) appState.chartTopProducts.destroy();
      const ctx1 = $("chart-top-products").getContext("2d");
      appState.chartTopProducts = new Chart(ctx1, {
        type: "bar",
        data: {
          labels: sortedProds.map((x) => x[0].length > 22 ? x[0].slice(0, 22) + "…" : x[0]),
          datasets: [{
            label: "Số lượng bán",
            data: sortedProds.map((x) => x[1]),
            backgroundColor: primary,
            borderRadius: 4
          }]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });

      if (appState.chartPeakHours) appState.chartPeakHours.destroy();
      const ctx2 = $("chart-peak-hours").getContext("2d");
      const hourLabels = Object.keys(hourMap).map(Number).sort((a, b) => a - b);
      appState.chartPeakHours = new Chart(ctx2, {
        type: "bar",
        data: {
          labels: hourLabels.map((h) => `${h}:00`),
          datasets: [{
            label: "Số đơn hàng",
            data: hourLabels.map((h) => hourMap[h]),
            backgroundColor: "#0f172a",
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
    }

    safeIcons();
  }

  function exportAnalytics(format) {
    const orders = getFilteredOrders();
    if (!orders.length) {
      showToast("Không có dữ liệu đơn hàng để xuất.", "warning");
      return;
    }
    const rows = orders.map((o) => ({
      MaDon: o.id,
      ThoiGian: formatDateTime(o.createdAt),
      KhachHang: o.customerName || "Khách lẻ",
      LoaiKH: o.customerType || "Khách lẻ",
      ThanhToan: o.paymentMethod,
      GiamGia: Number(o.discountAmount) || 0,
      VAT: Number(o.vatAmount) || 0,
      TongTien: Number(o.total) || 0,
      LoiNhuan: Number(o.profit) || 0
    }));

    if (format === "csv") {
      const headers = Object.keys(rows[0]);
      const csv = [headers.join(","), ...rows.map((r) => headers.map((h) => `"${String(r[h]).replace(/"/g, '""')}"`).join(","))].join("\n");
      downloadFile("SmartPOS_BaoCao.csv", "\uFEFF" + csv, "text/csv;charset=utf-8;");
      showToast("Đã xuất báo cáo CSV!", "success");
    } else if (format === "xlsx") {
      if (!window.XLSX) return;
      const ws = XLSX.utils.json_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "BaoCao");
      XLSX.writeFile(wb, "SmartPOS_BaoCao.xlsx");
      showToast("Đã xuất báo cáo Excel!", "success");
    } else if (format === "pdf") {
      window.print();
    }
  }

  function initAnalytics() {
    ["ana-date-from", "ana-date-to", "ana-customer-filter", "ana-payment-filter"].forEach((id) => {
      $(id).addEventListener("change", renderAnalytics);
    });
    $("ana-reset-filter-btn").addEventListener("click", () => {
      $("ana-date-from").value = "";
      $("ana-date-to").value = "";
      $("ana-customer-filter").value = "";
      $("ana-payment-filter").value = "";
      renderAnalytics();
    });
    $("ana-export-csv-btn").addEventListener("click", () => exportAnalytics("csv"));
    $("ana-export-xlsx-btn").addEventListener("click", () => exportAnalytics("xlsx"));
    $("ana-export-pdf-btn").addEventListener("click", () => exportAnalytics("pdf"));
  }

  // ========================
  // 8. SETTINGS & PRINT TEMPLATE EDITOR
  // ========================
  function renderSettings() {
    const s = appState.data.settings;
    const cfg = SmartStorage.getConfig() || { engine: "local" };

    $("set-color-picker").value = s.primaryColor || "#2563eb";
    document.querySelectorAll("#set-palette .swatch").forEach((sw) => {
      sw.classList.toggle("active", sw.dataset.color.toLowerCase() === (s.primaryColor || "").toLowerCase());
    });
    $("set-store-name").value = s.storeName || "";
    $("set-store-phone").value = s.phone || "";
    $("set-store-address").value = s.address || "";
    $("set-currency").value = s.currency || "VNĐ";
    $("set-vat").value = String(s.vatRate ?? 8);
    $("set-bank-name").value = s.bankName || "";
    $("set-bank-account").value = s.bankAccount || "";
    $("set-units").value = (s.units || []).join(", ");
    $("set-footer-text").value = s.footerText || "";

    $("set-storage-engine").value = cfg.engine || "local";
    $("set-engine-label").textContent = engineDisplayName(cfg.engine || "local");
    toggleSettingsStorageFields(cfg.engine || "local");
    if (cfg.github) {
      $("set-gh-token").value = cfg.github.token || "";
      $("set-gh-repo").value = cfg.github.repo || "";
      $("set-gh-branch").value = cfg.github.branch || "main";
      $("set-gh-path").value = cfg.github.path || "data/smartpos.json";
    }
    if (cfg.supabase) {
      $("set-sb-url").value = cfg.supabase.url || "";
      $("set-sb-key").value = cfg.supabase.anonKey || "";
    }

    const fontSize = Math.min(24, Math.max(11, Number(s.printFontSize) || 15));
    const paperWidth = s.printPaperWidth || "80mm";
    $("tpl-font-size").value = String(fontSize);
    $("tpl-paper-size").value = ["58mm", "80mm", "148mm", "210mm", "custom"].includes(paperWidth) ? paperWidth : "custom";
    $("tpl-custom-width").value = String(Number(s.printCustomWidthMm) || 80);
    $("tpl-custom-width").classList.toggle("hidden", $("tpl-paper-size").value !== "custom");
    $("tpl-editor").style.fontSize = `${fontSize}px`;
    $("tpl-editor").innerHTML = sanitizeHtml(s.printTemplate || SmartStorage.DEFAULT_PRINT_TEMPLATE);
  }

  function getResolvedPaperWidth(s) {
    const pw = (s && s.printPaperWidth) || "80mm";
    if (pw === "custom") {
      const mm = Math.min(300, Math.max(40, Number(s && s.printCustomWidthMm) || 80));
      return `${mm}mm`;
    }
    return ["58mm", "80mm", "148mm", "210mm"].includes(pw) ? pw : "80mm";
  }

  function getDraftStorageConfigFromSettings() {
    const engine = $("set-storage-engine").value;
    return {
      engine,
      configuredAt: new Date().toISOString(),
      github: engine === "github" ? {
        token: $("set-gh-token").value.trim(),
        repo: $("set-gh-repo").value.trim(),
        branch: $("set-gh-branch").value.trim() || "main",
        path: $("set-gh-path").value.trim()
      } : null,
      supabase: engine === "supabase" ? {
        url: $("set-sb-url").value.trim(),
        anonKey: $("set-sb-key").value.trim()
      } : null
    };
  }

  function toggleSettingsStorageFields(engine) {
    $("set-local-warn").classList.toggle("hidden", engine !== "local");
    $("set-gh-fields").classList.toggle("hidden", engine !== "github");
    $("set-sb-fields").classList.toggle("hidden", engine !== "supabase");

    const info = SmartStorage.SECURITY_LEVELS[engine] || SmartStorage.SECURITY_LEVELS.local;
    const box = $("set-security-level-box");
    const txt = $("set-security-level-text");
    if (box && txt) {
      box.className = "alert mb-3 " + (engine === "supabase" ? "alert-success" : engine === "github" ? "alert-warning" : "alert-danger");
      txt.innerHTML = `<strong>Mức độ an toàn: ${esc(info.level)}.</strong> ${esc(info.detail)}`;
    }
  }

  function initSettings() {
    const applySetColor = (hex) => {
      appState.data.settings.primaryColor = hex;
      $("set-color-picker").value = hex;
      applyPrimaryColor(hex);
      document.querySelectorAll("#set-palette .swatch").forEach((sw) => {
        sw.classList.toggle("active", sw.dataset.color.toLowerCase() === hex.toLowerCase());
      });
    };
    document.querySelectorAll("#set-palette .swatch").forEach((sw) => {
      sw.addEventListener("click", () => applySetColor(sw.dataset.color));
    });
    $("set-color-picker").addEventListener("input", (e) => applySetColor(e.target.value));

    $("set-save-store-btn").addEventListener("click", async () => {
      const units = $("set-units").value.split(",").map((u) => u.trim()).filter(Boolean);
      appState.data.settings = Object.assign(appState.data.settings, {
        storeName: $("set-store-name").value.trim() || "SmartPOS Minimart",
        phone: $("set-store-phone").value.trim(),
        address: $("set-store-address").value.trim(),
        currency: $("set-currency").value,
        vatRate: Number($("set-vat").value) || 0,
        bankName: $("set-bank-name").value.trim(),
        bankAccount: $("set-bank-account").value.trim(),
        units: units.length ? units : ["cái", "hộp", "thùng", "ly"],
        footerText: $("set-footer-text").value.trim()
      });
      await persist();
      syncBrandUI();
      showToast("Đã lưu cài đặt cửa hàng!", "success");
    });

    $("set-storage-engine").addEventListener("change", (e) => toggleSettingsStorageFields(e.target.value));

    $("set-test-storage-btn").addEventListener("click", async () => {
      const engine = $("set-storage-engine").value;
      const st = $("set-storage-status");
      if (engine === "local") {
        st.textContent = "LocalStorage luôn sẵn sàng trên trình duyệt này.";
        st.style.color = "var(--success-text)";
        return;
      }
      st.textContent = "Đang kiểm tra kết nối...";
      const res = engine === "github"
        ? await SmartStorage.testGitHub({
            token: $("set-gh-token").value,
            repo: $("set-gh-repo").value,
            branch: $("set-gh-branch").value,
            path: $("set-gh-path").value
          })
        : await SmartStorage.testSupabase({
            url: $("set-sb-url").value,
            anonKey: $("set-sb-key").value
          });
      st.textContent = res.message;
      st.style.color = res.ok ? "var(--success-text)" : "var(--danger-text)";
    });

    $("set-save-storage-btn").addEventListener("click", async () => {
      const cfg = getDraftStorageConfigFromSettings();
      SmartStorage.saveConfig(cfg);
      await persist();
      syncBrandUI();
      $("set-engine-label").textContent = engineDisplayName(cfg.engine);
      showToast("Đã cập nhật cấu hình lưu trữ!", "success");
    });

    $("set-pull-remote-btn").addEventListener("click", async () => {
      const cfg = getDraftStorageConfigFromSettings();
      const st = $("set-storage-status");
      if (cfg.engine === "local") {
        showToast("Hãy chọn GitHub API hoặc Supabase Cloud để tải dữ liệu từ xa.", "warning");
        return;
      }
      st.textContent = "Đang tải dữ liệu từ " + engineDisplayName(cfg.engine) + "...";
      st.style.color = "var(--text-muted)";
      const res = await SmartStorage.pullFromRemote(cfg);
      st.textContent = res.message;
      st.style.color = res.ok ? "var(--success-text)" : "var(--danger-text)";
      if (!res.ok) {
        showToast(res.message, "danger");
        return;
      }
      SmartStorage.saveConfig(cfg);
      appState.data = res.data;
      syncBrandUI();
      renderSettings();
      showToast(res.message, "success");
    });

    $("set-import-json-input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = SmartStorage.safeJsonParse(String(reader.result || "{}"));
          if (parsed && parsed.format === "SmartPOS-Encrypted-Invoice") {
            showToast("Đây là file hóa đơn chia sẻ mã hóa. Hãy mở bằng nút 'Mở HĐ chia sẻ'.", "warning");
            return;
          }
          if (!parsed || typeof parsed !== "object" || (!Array.isArray(parsed.products) && !Array.isArray(parsed.orders) && !parsed.settings)) {
            showToast("File JSON không đúng định dạng dữ liệu của SmartPOS.", "danger");
            return;
          }
          const summary = `${(parsed.products || []).length} sản phẩm, ${(parsed.customers || []).length} khách hàng, ${(parsed.orders || []).length} đơn hàng`;
          confirmModal(`Nhập dữ liệu từ "${file.name}" (${summary})? Dữ liệu hiện tại sẽ được thay thế.`, async () => {
            appState.data = SmartStorage.normalizeData(parsed);
            await persist();
            syncBrandUI();
            renderSettings();
            showToast(`Đã nhập dữ liệu thành công (${summary})!`, "success");
          }, "Nhập dữ liệu");
        } catch (err) {
          showToast("Không đọc được file JSON. Hãy kiểm tra cú pháp tệp.", "danger");
        }
      };
      reader.readAsText(file, "UTF-8");
    });

    $("set-backup-json-btn").addEventListener("click", () => {
      downloadFile(`SmartPOS_Backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(appState.data, null, 2), "application/json");
      showToast("Đã tải bản sao lưu JSON!", "success");
    });

    $("set-reset-mock-btn").addEventListener("click", () => {
      confirmModal("Khôi phục toàn bộ sản phẩm, khách hàng, đơn hàng về dữ liệu mẫu ban đầu?", async () => {
        appState.data = SmartStorage.createMockData(appState.data.settings);
        await persist();
        renderSettings();
        showToast("Đã khôi phục dữ liệu mẫu!", "success");
      }, "Khôi phục ngay");
    });

    $("set-change-pw-btn").addEventListener("click", async () => {
      const newPw = $("set-new-pw").value;
      if (!newPw || newPw.length < 6) {
        showToast("Mật khẩu mới phải có ít nhất 6 ký tự.", "warning");
        return;
      }
      appState.data.settings.authPasswordHash = await SmartStorage.sha256Hex(newPw);
      await persist();
      $("set-new-pw").value = "";
      showToast("Đã cập nhật mật khẩu đăng nhập (SHA-256)!", "success");
    });

    $("set-rerun-ob-btn").addEventListener("click", () => {
      showRootView("view-onboarding");
    });

    // Template Editor toolbar
    $("editor-toolbar").querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("tpl-editor").focus();
        document.execCommand(btn.dataset.cmd, false, null);
      });
    });

    // Click placeholder token to insert
    $("tpl-placeholders").querySelectorAll(".placeholder-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const token = chip.dataset.token;
        const editor = $("tpl-editor");
        editor.focus();
        try {
          if (!document.execCommand("insertText", false, token)) {
            editor.innerHTML += " " + token;
          }
        } catch (e) {
          editor.innerHTML += " " + token;
        }
        showToast(`Đã chèn biến ${token}`, "info");
      });
    });

    // Font size & paper width controls inside Print Template Editor
    const applyTplFontSize = (val) => {
      const clamped = Math.min(24, Math.max(11, Number(val) || 15));
      appState.data.settings.printFontSize = clamped;
      $("tpl-font-size").value = String(clamped);
      $("tpl-editor").style.fontSize = `${clamped}px`;
    };
    $("tpl-font-dec").addEventListener("click", () => applyTplFontSize(Number($("tpl-font-size").value) - 1));
    $("tpl-font-inc").addEventListener("click", () => applyTplFontSize(Number($("tpl-font-size").value) + 1));
    $("tpl-font-size").addEventListener("input", (e) => applyTplFontSize(e.target.value));

    $("tpl-paper-size").addEventListener("change", (e) => {
      const val = e.target.value;
      appState.data.settings.printPaperWidth = val;
      $("tpl-custom-width").classList.toggle("hidden", val !== "custom");
    });
    $("tpl-custom-width").addEventListener("input", (e) => {
      appState.data.settings.printCustomWidthMm = Math.min(300, Math.max(40, Number(e.target.value) || 80));
    });

    const saveTplState = () => {
      appState.data.settings.printTemplate = $("tpl-editor").innerHTML;
      appState.data.settings.printFontSize = Math.min(24, Math.max(11, Number($("tpl-font-size").value) || 15));
      appState.data.settings.printPaperWidth = $("tpl-paper-size").value;
      appState.data.settings.printCustomWidthMm = Math.min(300, Math.max(40, Number($("tpl-custom-width").value) || 80));
    };

    $("tpl-reset-btn").addEventListener("click", () => {
      $("tpl-editor").innerHTML = SmartStorage.DEFAULT_PRINT_TEMPLATE;
      applyTplFontSize(15);
      $("tpl-paper-size").value = "80mm";
      $("tpl-custom-width").classList.add("hidden");
      appState.data.settings.printPaperWidth = "80mm";
    });
    $("tpl-save-btn").addEventListener("click", async () => {
      appState.data.settings.printTemplate = sanitizeHtml($("tpl-editor").innerHTML);
      appState.data.settings.printFontSize = Math.min(24, Math.max(11, Number($("tpl-font-size").value) || 15));
      appState.data.settings.printPaperWidth = $("tpl-paper-size").value;
      appState.data.settings.printCustomWidthMm = Math.min(300, Math.max(40, Number($("tpl-custom-width").value) || 80));
      await persist();
      showToast("Đã lưu mẫu in, cỡ chữ và khổ giấy!", "success");
    });
    $("tpl-preview-btn").addEventListener("click", () => {
      appState.sharedInvoiceSnapshot = null;
      appState.data.settings.printTemplate = sanitizeHtml($("tpl-editor").innerHTML);
      appState.data.settings.printFontSize = Math.min(24, Math.max(11, Number($("tpl-font-size").value) || 15));
      appState.data.settings.printPaperWidth = $("tpl-paper-size").value;
      appState.data.settings.printCustomWidthMm = Math.min(300, Math.max(40, Number($("tpl-custom-width").value) || 80));
      appState.printOrder = appState.data.orders[0] || null;
      switchTab("print-preview");
    });
  }

  // ========================
  // 9. ENCRYPTED SHARE & PRINT PREVIEW (HIDDEN FROM SIDEBAR)
  // ========================
  function formatMoneyWithCurrency(amount, currency) {
    const cur = currency || (appState.data && appState.data.settings && appState.data.settings.currency) || "VNĐ";
    const num = Number(amount) || 0;
    if (cur === "USD") return "$" + num.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    if (cur === "EUR") return num.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
    return Math.round(num).toLocaleString("vi-VN") + " " + cur;
  }

  function openShareInvoiceModal(order) {
    if (!order) {
      showToast("Chưa có hóa đơn để chia sẻ.", "warning");
      return;
    }
    openModal({
      title: `Chia sẻ hóa đơn mã hóa (${order.id})`,
      size: "modal-sm",
      bodyHtml: `
        <div class="alert alert-info mb-3">
          <i data-lucide="shield-check" class="icon-sm"></i>
          <div>File <b>.json</b> sẽ được mã hóa chuẩn <b>AES-256-GCM</b> (PBKDF2-SHA256, 250.000 vòng) kèm toàn bộ sản phẩm, KH thanh toán và bố cục trang in. Máy nhận mở lên ở chế độ <b>chỉ xem &amp; in</b>, không thể thêm hàng.</div>
        </div>
        <div class="form-group">
          <label class="form-label" for="share-pw-input">Mật khẩu giải mã (tối thiểu 6 ký tự) *</label>
          <div class="flex gap-2">
            <input type="text" id="share-pw-input" class="form-control" placeholder="Nhập hoặc tạo mật khẩu mạnh...">
            <button type="button" class="btn btn-secondary btn-sm" id="share-gen-pw">Tạo MK</button>
          </div>
        </div>
      `,
      footerHtml: `
        <button type="button" class="btn btn-secondary" id="share-cancel">Hủy</button>
        <button type="button" class="btn btn-primary" id="share-export-btn">
          <i data-lucide="lock" class="icon-sm"></i>
          <span>Mã hóa &amp; Tải file .json</span>
        </button>
      `
    });
    $("share-gen-pw").addEventListener("click", () => {
      const pw = SmartStorage.generateStrongPassword(12);
      $("share-pw-input").value = pw;
      copyTextSafe(pw);
      showToast("Đã tạo & sao chép mật khẩu mạnh!", "info");
    });
    $("share-cancel").addEventListener("click", closeModal);
    $("share-export-btn").addEventListener("click", async () => {
      const pw = $("share-pw-input").value;
      if (!pw || pw.length < 6) {
        showToast("Vui lòng nhập mật khẩu ít nhất 6 ký tự.", "warning");
        return;
      }
      const s = appState.data.settings;
      const cust = order.customerId ? appState.data.customers.find((c) => c.id === order.customerId) : null;
      const snapshot = {
        order: JSON.parse(JSON.stringify(order)),
        customer: cust ? JSON.parse(JSON.stringify(cust)) : { id: "", name: order.customerName || "Khách lẻ", type: order.customerType || "Khách lẻ", phone: "", address: "" },
        store: {
          storeName: s.storeName,
          address: s.address,
          phone: s.phone,
          currency: s.currency,
          footerText: s.footerText,
          vatRate: s.vatRate
        },
        layout: {
          printTemplate: sanitizeHtml(s.printTemplate || SmartStorage.DEFAULT_PRINT_TEMPLATE),
          printFontSize: Math.min(24, Math.max(11, Number(s.printFontSize) || 15)),
          printPaperWidth: s.printPaperWidth || "80mm",
          printCustomWidthMm: Number(s.printCustomWidthMm) || 80
        }
      };
      try {
        const envelope = await SmartStorage.encryptInvoicePackage(snapshot, pw);
        downloadFile(`SmartPOS_HD_${order.id}.encrypted.json`, JSON.stringify(envelope, null, 2), "application/json");
        closeModal();
        showToast(`Đã xuất hóa đơn mã hóa ${order.id}! Gửi kèm mật khẩu qua kênh riêng.`, "success");
      } catch (err) {
        showToast(err.message || "Không thể mã hóa hóa đơn.", "danger");
      }
    });
  }

  function handleSharedInvoiceFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      let envelope;
      try {
        envelope = SmartStorage.safeJsonParse(String(reader.result || "{}"));
      } catch (err) {
        showToast("File JSON không hợp lệ hoặc bị hỏng.", "danger");
        return;
      }
      if (!envelope || envelope.format !== "SmartPOS-Encrypted-Invoice") {
        showToast("Đây không phải file hóa đơn chia sẻ mã hóa của SmartPOS.", "warning");
        return;
      }
      openModal({
        title: "Giải mã hóa đơn chia sẻ",
        size: "modal-sm",
        bodyHtml: `
          <p class="text-sm text-secondary mb-3">Nhập mật khẩu từ bên gửi để giải mã tệp <b>${esc(file.name)}</b> (AES-256-GCM).</p>
          <div class="form-group">
            <label class="form-label" for="dec-pw-input">Mật khẩu giải mã *</label>
            <input type="password" id="dec-pw-input" class="form-control" placeholder="Nhập mật khẩu...">
          </div>
          <div id="dec-error" class="alert alert-danger hidden" style="padding:8px 10px;">
            <i data-lucide="alert-circle" class="icon-sm"></i>
            <span></span>
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="dec-cancel">Hủy</button>
          <button type="button" class="btn btn-primary" id="dec-ok">
            <i data-lucide="unlock" class="icon-sm"></i>
            <span>Mở xem &amp; In</span>
          </button>
        `
      });
      $("dec-cancel").addEventListener("click", closeModal);
      $("dec-ok").addEventListener("click", async () => {
        const pw = $("dec-pw-input").value;
        try {
          const decoded = await SmartStorage.decryptInvoicePackage(envelope, pw);
          closeModal();
          appState.sharedInvoiceSnapshot = decoded.snapshot;
          showRootView("view-app");
          switchTab("print-preview");
          showToast("Đã giải mã thành công! Đang mở ở chế độ chỉ đọc.", "success");
        } catch (err) {
          const eBox = $("dec-error");
          eBox.querySelector("span").textContent = err.message || "Sai mật khẩu.";
          eBox.classList.remove("hidden");
        }
      });
    };
    reader.readAsText(file, "UTF-8");
  }

  function renderPrintPreview() {
    const isReadOnly = Boolean(appState.sharedInvoiceSnapshot);
    const snap = appState.sharedInvoiceSnapshot;
    const s = isReadOnly ? Object.assign({}, snap.store, snap.layout) : appState.data.settings;
    const order = isReadOnly ? snap.order : (appState.printOrder || appState.data.orders[0] || {
      id: "DEMO-001",
      createdAt: new Date().toISOString(),
      customerName: "Khách lẻ",
      items: [{ name: "Kem đánh răng P/S", unit: "hộp", qty: 2, unitPrice: 10000 }],
      vatRate: s.vatRate,
      vatAmount: 1600,
      total: 21600
    });

    // Enforce strict read-only lock when viewing shared encrypted invoice
    $("print-readonly-banner").classList.toggle("hidden", !isReadOnly);
    $("print-edit-tpl-btn").classList.toggle("hidden", isReadOnly);
    $("print-share-btn").classList.toggle("hidden", isReadOnly);
    $("print-paper-size").disabled = isReadOnly;
    $("print-font-dec").disabled = isReadOnly;
    $("print-font-inc").disabled = isReadOnly;

    const fontSize = Math.min(24, Math.max(11, Number(s.printFontSize) || 15));
    const widthCss = getResolvedPaperWidth(s);
    const receiptEl = $("print-receipt-content");
    receiptEl.style.setProperty("--receipt-font-size", `${fontSize}px`);
    receiptEl.style.setProperty("--receipt-width", widthCss);

    $("print-font-label").textContent = `${fontSize}px`;
    const paperSel = $("print-paper-size");
    if (["58mm", "80mm", "148mm", "210mm"].includes(s.printPaperWidth || "80mm")) {
      paperSel.value = s.printPaperWidth || "80mm";
    }

    // Dynamic @page size for accurate POS thermal printing
    let pageStyle = $("dynamic-print-page-style");
    if (!pageStyle) {
      pageStyle = document.createElement("style");
      pageStyle.id = "dynamic-print-page-style";
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = `@media print { @page { size: ${widthCss} auto; margin: 2mm; } }`;

    const cur = s.currency || "VNĐ";
    const fmt = (v) => formatMoneyWithCurrency(v, cur);
    const tableRows = (order.items || []).map((it) => `
      <tr>
        <td>${esc(it.name)} <span style="font-size:0.82em;color:#64748b;white-space:nowrap;">(${esc(it.unit)})</span></td>
        <td class="col-num" style="text-align:center;">${it.qty}</td>
        <td class="col-num" style="text-align:right;">${fmt(it.unitPrice)}</td>
        <td class="col-num" style="text-align:right;font-weight:600;">${fmt(it.qty * it.unitPrice)}</td>
      </tr>
    `).join("");

    const tableHtml = `
      <table>
        <thead>
          <tr>
            <th>Món</th>
            <th class="col-num" style="text-align:center;">SL</th>
            <th class="col-num" style="text-align:right;">Giá</th>
            <th class="col-num" style="text-align:right;">Tổng</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    `;

    const custLabel = isReadOnly && snap.customer && snap.customer.phone
      ? `${order.customerName || "Khách lẻ"} (${snap.customer.phone})`
      : (order.customerName || "Khách lẻ");

    let html = sanitizeHtml(s.printTemplate || SmartStorage.DEFAULT_PRINT_TEMPLATE);
    html = html
      .replaceAll("[TITLE]", esc(s.storeName || "SmartPOS – Basic"))
      .replaceAll("[ADDRESS]", esc(s.address || ""))
      .replaceAll("[DD/MM/YY]", formatDateShort(order.createdAt))
      .replaceAll("[NAME_CUS]", esc(custLabel))
      .replaceAll("[TABLE_BUY]", tableHtml)
      .replaceAll("[VAT]", `${fmt(order.vatAmount || 0)} (${order.vatRate ?? s.vatRate}%)`)
      .replaceAll("[AMOUNT]", fmt(order.total || 0))
      .replaceAll("[FOOTER]", esc(s.footerText || "Cảm ơn quý khách!"));

    receiptEl.innerHTML = html;
  }

  function initPrintPreview() {
    $("print-back-btn").addEventListener("click", () => {
      if (appState.sharedInvoiceSnapshot) {
        appState.sharedInvoiceSnapshot = null;
        if (appState.sharedReturnToLogin || !getSession()) {
          appState.sharedReturnToLogin = false;
          showRootView("view-login");
          return;
        }
      }
      switchTab(appState.prevTab && appState.prevTab !== "print-preview" ? appState.prevTab : "pos");
    });
    $("print-share-btn").addEventListener("click", () => {
      if (appState.sharedInvoiceSnapshot) return;
      openShareInvoiceModal(appState.printOrder || appState.data.orders[0]);
    });
    $("print-paper-size").addEventListener("change", async (e) => {
      if (appState.sharedInvoiceSnapshot) return;
      appState.data.settings.printPaperWidth = e.target.value;
      await persist();
      renderPrintPreview();
    });
    $("print-font-dec").addEventListener("click", async () => {
      if (appState.sharedInvoiceSnapshot) return;
      appState.data.settings.printFontSize = Math.max(11, (Number(appState.data.settings.printFontSize) || 15) - 1);
      await persist();
      renderPrintPreview();
    });
    $("print-font-inc").addEventListener("click", async () => {
      if (appState.sharedInvoiceSnapshot) return;
      appState.data.settings.printFontSize = Math.min(24, (Number(appState.data.settings.printFontSize) || 15) + 1);
      await persist();
      renderPrintPreview();
    });
    $("print-edit-tpl-btn").addEventListener("click", () => {
      if (appState.sharedInvoiceSnapshot) return;
      switchTab("settings");
    });
    $("print-now-btn").addEventListener("click", () => window.print());
  }

  // ========================
  // 10. HEADER & NAVIGATION
  // ========================
  function initShell() {
    document.querySelectorAll("#sidebar-nav .nav-item").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });
    $("sidebar-open-btn").addEventListener("click", openMobileSidebar);
    $("sidebar-close-btn").addEventListener("click", closeMobileSidebar);
    $("sidebar-backdrop").addEventListener("click", closeMobileSidebar);

    $("header-open-shared-btn").addEventListener("click", () => {
      appState.sharedReturnToLogin = false;
      $("shared-invoice-file-input").click();
    });

    $("shared-invoice-file-input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      handleSharedInvoiceFile(file);
    });

    $("header-support-btn").addEventListener("click", () => {
      openModal({
        title: "Hỗ trợ — SmartPOS Basic",
        size: "modal-sm",
        bodyHtml: `
          <div class="flex flex-col gap-3 text-sm">
            <p>Ứng dụng chạy thuần HTML, CSS và Vanilla JS, tối ưu cho thiết bị bán hàng nhẹ và bảo mật.</p>
            <div class="card" style="padding:12px;background:var(--bg-subtle);">
              <div class="font-semibold mb-1">Liên hệ hỗ trợ kỹ thuật:</div>
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <a href="mailto:long.npn@outlook.com.vn" class="font-semibold" style="word-break:break-all;">long.npn@outlook.com.vn</a>
                <button type="button" class="btn btn-secondary btn-sm" id="sup-copy-email">Sao chép email</button>
              </div>
              <div class="text-xs text-muted mt-1">Lưu ý: Không gửi API Key / Token / mật khẩu cho bất kỳ ai, kể cả đội ngũ hỗ trợ.</div>
            </div>
            <div class="card" style="padding:12px;background:var(--bg-subtle);">
              <div class="font-semibold mb-1">Mẹo thao tác nhanh:</div>
              <ul style="padding-left:18px;color:var(--text-secondary);">
                <li>Ở POS, gõ mã <code>SP001</code> rồi nhấn <b>Enter</b> để thêm ngay vào giỏ.</li>
                <li>Dùng <b>Lưu nháp</b> nếu đơn chưa thanh toán xong và mở lại từ nút <b>Nháp</b>.</li>
                <li>Sau khi xuất hóa đơn, bấm <b>Chia sẻ (.json)</b> để gửi file mã hóa AES-256-GCM sang máy khác in.</li>
              </ul>
            </div>
          </div>
        `,
        footerHtml: `<button type="button" class="btn btn-primary" id="sup-ok">Đã hiểu</button>`
      });
      $("sup-copy-email").addEventListener("click", () => {
        copyTextSafe("long.npn@outlook.com.vn");
        showToast("Đã sao chép email long.npn@outlook.com.vn!", "success");
      });
      $("sup-ok").addEventListener("click", closeModal);
    });

    $("header-quick-settings-btn").addEventListener("click", () => {
      const s = appState.data.settings;
      openModal({
        title: "Cài đặt nhanh",
        size: "modal-sm",
        bodyHtml: `
          <div class="form-group">
            <label class="form-label">Thuế VAT mặc định</label>
            <select id="qs-vat" class="form-control">
              ${[0, 5, 8, 10].map((v) => `<option value="${v}" ${Number(s.vatRate) === v ? "selected" : ""}>${v}%</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Màu sắc chủ đạo</label>
            <input type="color" id="qs-color" class="color-picker-input" value="${esc(s.primaryColor || "#2563eb")}">
          </div>
        `,
        footerHtml: `
          <button type="button" class="btn btn-secondary" id="qs-full">Mở Cài đặt đầy đủ</button>
          <button type="button" class="btn btn-primary" id="qs-save">Áp dụng</button>
        `
      });
      $("qs-full").addEventListener("click", () => {
        closeModal();
        switchTab("settings");
      });
      $("qs-save").addEventListener("click", async () => {
        appState.data.settings.vatRate = Number($("qs-vat").value) || 0;
        appState.data.settings.primaryColor = $("qs-color").value;
        await persist();
        syncBrandUI();
        if (appState.currentTab === "pos") renderPOSCart();
        closeModal();
        showToast("Đã cập nhật cài đặt nhanh!", "success");
      });
    });

    $("demo-banner-login-btn").addEventListener("click", () => {
      setSession(false);
      showRootView("view-login");
    });

    $("header-logout-btn").addEventListener("click", () => {
      setSession(false);
      syncDemoBanner();
      showRootView("view-login");
      showToast("Đã đăng xuất. Nhấn vào tài khoản GitHub để đăng nhập lại nhanh.", "info");
    });
  }

  // ========================
  // BOOTSTRAP
  // ========================
  async function boot() {
    initOnboarding();
    initLogin();
    initShell();
    initPOS();
    initProducts();
    initCustomers();
    initDiscounts();
    initAnalytics();
    initSettings();
    initPrintPreview();

    const cfg = SmartStorage.getConfig();
    if (!cfg) {
      applyPrimaryColor("#2563eb");
      showRootView("view-onboarding");
      return;
    }

    appState.data = await SmartStorage.loadData();
    syncBrandUI();

    if (getSession()) {
      syncDemoBanner();
      showRootView("view-app");
      switchTab("pos");
    } else {
      showRootView("view-login");
    }
  }

  window.onSmartPOSGitHubLogin = async function (user) {
    if (!appState.data) {
      appState.data = await SmartStorage.loadData();
    }
    setSession(true, "github");
    syncBrandUI();
    syncDemoBanner();
    showRootView("view-app");
    switchTab("pos");
    const name = (user && ((user.user_metadata && (user.user_metadata.full_name || user.user_metadata.user_name)) || user.email)) || "tài khoản";
    showToast(`Đăng nhập thành công với tài khoản ${name}!`, "success");
  };

  document.addEventListener("DOMContentLoaded", boot);
})();
