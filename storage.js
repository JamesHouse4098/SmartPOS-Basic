/**
 * SmartPOS – Basic | Storage Abstraction Layer
 * Hỗ trợ đồng bộ thống nhất giữa:
 *   1. LocalStorage (trình duyệt cục bộ)
 *   2. GitHub REST API (lưu file JSON trong repository)
 *   3. Supabase REST API (bảng key-value: smartpos_store)
 */
const SmartStorage = (function () {
  const CONFIG_KEY = "smartpos_basic_config_v1";
  const DATA_KEY = "smartpos_basic_data_v1";

  const DEFAULT_PRINT_TEMPLATE = `<div style="text-align:center;">
  <div style="font-size:1.25em;font-weight:700;line-height:1.25;">[TITLE]</div>
  <div style="font-size:0.88em;color:#475569;margin-top:2px;">[ADDRESS]</div>
  <div style="font-size:0.88em;color:#475569;">Ngày: [DD/MM/YY]</div>
</div>
<hr>
<div style="font-size:0.95em;margin-bottom:4px;">
  <b>KH:</b> [NAME_CUS]
</div>
<div>[TABLE_BUY]</div>
<hr>
<div style="text-align:right;font-size:0.95em;">
  <div>VAT: [VAT]</div>
  <div style="font-size:1.15em;font-weight:700;margin-top:3px;">TỔNG: [AMOUNT]</div>
</div>
<hr>
<div style="text-align:center;font-size:0.88em;color:#475569;">[FOOTER]</div>`;

  function getDefaultSettings() {
    return {
      storeName: "SmartPOS Minimart",
      address: "123 Nguyễn Huệ, Quận 1, TP. Hồ Chí Minh",
      phone: "0909 123 456",
      currency: "VNĐ",
      primaryColor: "#2563eb",
      units: ["cái", "hộp", "thùng", "ly", "chai", "gói"],
      vatRate: 8,
      footerText: "Cảm ơn quý khách đã mua hàng! Hẹn gặp lại.",
      printTemplate: DEFAULT_PRINT_TEMPLATE,
      printFontSize: 15,
      printPaperWidth: "80mm",
      printCustomWidthMm: 80,
      bankName: "VCB - Vietcombank",
      bankAccount: "0071001234567",
      bankOwner: "SMARTPOS MINIMART"
    };
  }

  function createMockData(settingsOverride) {
    const now = new Date();
    const fmtDate = (daysAgo, hour, minute) => {
      const d = new Date(now);
      d.setDate(d.getDate() - daysAgo);
      d.setHours(hour, minute, 0, 0);
      return d.toISOString();
    };
    const dateOnly = (offsetDays) => {
      const d = new Date(now);
      d.setDate(d.getDate() + offsetDays);
      return d.toISOString().slice(0, 10);
    };

    const products = [
      {
        id: "SP001",
        name: "Kem đánh răng P/S Bảo Vệ 123",
        category: "Chăm sóc cá nhân",
        costPrice: 6500,
        prices: [
          { unit: "hộp", price: 10000 },
          { unit: "thùng", price: 80000 }
        ]
      },
      {
        id: "SP002",
        name: "Nước suối Aquafina 500ml",
        category: "Đồ uống",
        costPrice: 3500,
        prices: [
          { unit: "chai", price: 6000 },
          { unit: "thùng", price: 125000 }
        ]
      },
      {
        id: "SP003",
        name: "Cà phê sữa đá SmartCafe",
        category: "Đồ uống",
        costPrice: 11000,
        prices: [
          { unit: "ly", price: 25000 }
        ]
      },
      {
        id: "SP004",
        name: "Mì gói Hảo Hảo Tôm Chua Cay",
        category: "Thực phẩm",
        costPrice: 3200,
        prices: [
          { unit: "gói", price: 5000 },
          { unit: "thùng", price: 135000 }
        ]
      },
      {
        id: "SP005",
        name: "Sữa tươi Vinamilk không đường 1L",
        category: "Thực phẩm",
        costPrice: 28000,
        prices: [
          { unit: "hộp", price: 36000 },
          { unit: "thùng", price: 410000 }
        ]
      },
      {
        id: "SP006",
        name: "Khăn giấy rút Bless You 250 tờ",
        category: "Gia dụng",
        costPrice: 14000,
        prices: [
          { unit: "gói", price: 22000 },
          { unit: "thùng", price: 195000 }
        ]
      },
      {
        id: "SP007",
        name: "Bánh quy bơ Danisa 454g",
        category: "Bánh kẹo",
        costPrice: 92000,
        prices: [
          { unit: "hộp", price: 125000 }
        ]
      },
      {
        id: "SP008",
        name: "Bàn chải đánh răng Colgate",
        category: "Chăm sóc cá nhân",
        costPrice: 9000,
        prices: [
          { unit: "cái", price: 16000 },
          { unit: "hộp", price: 170000 }
        ]
      }
    ];

    const customers = [
      {
        id: "KH001",
        name: "Nguyễn Minh Anh",
        type: "VIP",
        phone: "0901 234 567",
        address: "45 Lê Lợi, Quận 1, TP.HCM",
        note: "Khách quen mua định kỳ hàng tuần"
      },
      {
        id: "KH002",
        name: "Trần Văn Hùng",
        type: "Sỉ",
        phone: "0912 345 678",
        address: "18 CMT8, Quận 3, TP.HCM",
        note: "Chủ tạp hóa, hay lấy nguyên thùng"
      },
      {
        id: "KH003",
        name: "Lê Thu Thảo",
        type: "Thường",
        phone: "0988 765 432",
        address: "82 Hai Bà Trưng, Quận 1, TP.HCM",
        note: "Ưu tiên xuất hóa đơn điện tử"
      },
      {
        id: "KH004",
        name: "Phạm Quốc Bảo",
        type: "VIP",
        phone: "0933 111 222",
        address: "210 Điện Biên Phủ, Bình Thạnh",
        note: "Thích thanh toán chuyển khoản QR"
      }
    ];

    const discounts = [
      {
        id: "KM001",
        name: "Ưu đãi Khách VIP 10%",
        code: "VIP10",
        type: "percent",
        value: 10,
        targetType: "VIP",
        startDate: dateOnly(-30),
        endDate: dateOnly(60),
        active: true
      },
      {
        id: "KM002",
        name: "Chiết khấu Khách Sỉ",
        code: "SI50K",
        type: "fixed",
        value: 50000,
        targetType: "Sỉ",
        startDate: dateOnly(-15),
        endDate: dateOnly(90),
        active: true
      },
      {
        id: "KM003",
        name: "Giảm giá Khai trương",
        code: "HELLO15K",
        type: "fixed",
        value: 15000,
        targetType: "Tất cả",
        startDate: dateOnly(-10),
        endDate: dateOnly(30),
        active: true
      },
      {
        id: "KM004",
        name: "Tri ân Khách Thường 5%",
        code: "THUONG5",
        type: "percent",
        value: 5,
        targetType: "Thường",
        startDate: dateOnly(-20),
        endDate: dateOnly(45),
        active: true
      }
    ];

    const orders = [
      {
        id: "HD20261201",
        createdAt: fmtDate(0, 9, 15),
        customerId: "KH001",
        customerName: "Nguyễn Minh Anh",
        customerType: "VIP",
        paymentMethod: "QR Code",
        items: [
          { productId: "SP001", name: "Kem đánh răng P/S Bảo Vệ 123", unit: "thùng", qty: 1, unitPrice: 80000, costPrice: 6500 },
          { productId: "SP003", name: "Cà phê sữa đá SmartCafe", unit: "ly", qty: 2, unitPrice: 25000, costPrice: 11000 }
        ],
        subtotal: 130000,
        discountCode: "VIP10",
        discountAmount: 13000,
        vatRate: 8,
        vatAmount: 9360,
        total: 126360,
        profit: 130000 - 13000 - (6500 + 22000)
      },
      {
        id: "HD20261202",
        createdAt: fmtDate(0, 11, 40),
        customerId: "KH002",
        customerName: "Trần Văn Hùng",
        customerType: "Sỉ",
        paymentMethod: "Tiền mặt",
        items: [
          { productId: "SP002", name: "Nước suối Aquafina 500ml", unit: "thùng", qty: 3, unitPrice: 125000, costPrice: 84000 },
          { productId: "SP004", name: "Mì gói Hảo Hảo Tôm Chua Cay", unit: "thùng", qty: 2, unitPrice: 135000, costPrice: 96000 }
        ],
        subtotal: 645000,
        discountCode: "SI50K",
        discountAmount: 50000,
        vatRate: 8,
        vatAmount: 47600,
        total: 642600,
        profit: 645000 - 50000 - (252000 + 192000)
      },
      {
        id: "HD20261203",
        createdAt: fmtDate(0, 14, 10),
        customerId: "",
        customerName: "Khách lẻ",
        customerType: "Khách lẻ",
        paymentMethod: "Tiền mặt",
        items: [
          { productId: "SP003", name: "Cà phê sữa đá SmartCafe", unit: "ly", qty: 3, unitPrice: 25000, costPrice: 11000 },
          { productId: "SP006", name: "Khăn giấy rút Bless You 250 tờ", unit: "gói", qty: 2, unitPrice: 22000, costPrice: 14000 }
        ],
        subtotal: 119000,
        discountCode: "",
        discountAmount: 0,
        vatRate: 8,
        vatAmount: 9520,
        total: 128520,
        profit: 119000 - (33000 + 28000)
      },
      {
        id: "HD20261204",
        createdAt: fmtDate(1, 17, 25),
        customerId: "KH004",
        customerName: "Phạm Quốc Bảo",
        customerType: "VIP",
        paymentMethod: "QR Code",
        items: [
          { productId: "SP007", name: "Bánh quy bơ Danisa 454g", unit: "hộp", qty: 2, unitPrice: 125000, costPrice: 92000 },
          { productId: "SP005", name: "Sữa tươi Vinamilk không đường 1L", unit: "hộp", qty: 3, unitPrice: 36000, costPrice: 28000 }
        ],
        subtotal: 358000,
        discountCode: "VIP10",
        discountAmount: 35800,
        vatRate: 8,
        vatAmount: 25776,
        total: 347976,
        profit: 358000 - 35800 - (184000 + 84000)
      },
      {
        id: "HD20261205",
        createdAt: fmtDate(1, 18, 50),
        customerId: "KH003",
        customerName: "Lê Thu Thảo",
        customerType: "Thường",
        paymentMethod: "Tiền mặt",
        items: [
          { productId: "SP001", name: "Kem đánh răng P/S Bảo Vệ 123", unit: "hộp", qty: 3, unitPrice: 10000, costPrice: 6500 },
          { productId: "SP008", name: "Bàn chải đánh răng Colgate", unit: "cái", qty: 2, unitPrice: 16000, costPrice: 9000 }
        ],
        subtotal: 62000,
        discountCode: "THUONG5",
        discountAmount: 3100,
        vatRate: 8,
        vatAmount: 4712,
        total: 63612,
        profit: 62000 - 3100 - (19500 + 18000)
      }
    ];

    return {
      settings: Object.assign(getDefaultSettings(), settingsOverride || {}),
      products,
      customers,
      discounts,
      orders,
      drafts: [],
      updatedAt: new Date().toISOString()
    };
  }

  function safeLocalGet(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function safeLocalSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  function getConfig() {
    return safeLocalGet(CONFIG_KEY);
  }

  function saveConfig(config) {
    safeLocalSet(CONFIG_KEY, config);
  }

  // Test GitHub REST API connection
  async function testGitHub(cfg) {
    if (!cfg.token || !cfg.repo || !cfg.path) {
      return { ok: false, message: "Vui lòng nhập đầy đủ Token, Repository (owner/repo) và đường dẫn file JSON." };
    }
    const cleanRepo = cfg.repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
    const branch = (cfg.branch || "main").trim();
    const url = `https://api.github.com/repos/${cleanRepo}/branches/${encodeURIComponent(branch)}`;
    try {
      const res = await fetch(url, {
        headers: {
          "Authorization": `Bearer ${cfg.token.trim()}`,
          "Accept": "application/vnd.github+json"
        }
      });
      if (!res.ok) {
        return { ok: false, message: `Kết nối GitHub thất bại (HTTP ${res.status}). Kiểm tra lại Token, Repository hoặc Branch.` };
      }
      return { ok: true, message: `Kết nối thành công tới ${cleanRepo} (${branch}).` };
    } catch (err) {
      return { ok: false, message: "Không thể kết nối GitHub API (kiểm tra mạng hoặc CORS). Bạn vẫn có thể lưu cục bộ tạm thời." };
    }
  }

  // Test Supabase REST API connection
  async function testSupabase(cfg) {
    if (!cfg.url || !cfg.anonKey) {
      return { ok: false, message: "Vui lòng nhập đầy đủ Supabase Project URL và Anon Public Key." };
    }
    const baseUrl = cfg.url.trim().replace(/\/$/, "");
    const endpoint = `${baseUrl}/rest/v1/smartpos_store?select=id&limit=1`;
    try {
      const res = await fetch(endpoint, {
        headers: {
          "apikey": cfg.anonKey.trim(),
          "Authorization": `Bearer ${cfg.anonKey.trim()}`
        }
      });
      if (res.status === 404) {
        return { ok: false, message: "Kết nối tới Supabase thành công nhưng chưa có bảng 'smartpos_store'. Hãy tạo bảng key-value hoặc dùng LocalStorage." };
      }
      if (!res.ok) {
        return { ok: false, message: `Xác thực Supabase thất bại (HTTP ${res.status}). Kiểm tra URL và Anon Public Key.` };
      }
      return { ok: true, message: "Kết nối Supabase REST API thành công!" };
    } catch (err) {
      return { ok: false, message: "Không thể kết nối tới Supabase URL (vui lòng kiểm tra địa chỉ https://... và mạng)." };
    }
  }

  // Base64 UTF-8 helpers for GitHub API
  function encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return btoa(bin);
  }
  function decodeBase64Utf8(b64) {
    const bin = atob(b64.replace(/\s/g, ""));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function loadFromGitHub(cfg) {
    const cleanRepo = cfg.repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
    const branch = (cfg.branch || "main").trim();
    const path = cfg.path.trim().replace(/^\/+/, "");
    const url = `https://api.github.com/repos/${cleanRepo}/contents/${path}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, {
      headers: {
        "Authorization": `Bearer ${cfg.token.trim()}`,
        "Accept": "application/vnd.github+json"
      }
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub GET error ${res.status}`);
    const json = await res.json();
    const text = decodeBase64Utf8(json.content || "");
    return { data: JSON.parse(text), sha: json.sha };
  }

  async function saveToGitHub(cfg, data) {
    const cleanRepo = cfg.repo.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "");
    const branch = (cfg.branch || "main").trim();
    const path = cfg.path.trim().replace(/^\/+/, "");
    const url = `https://api.github.com/repos/${cleanRepo}/contents/${path}`;
    let sha = undefined;
    try {
      const existing = await loadFromGitHub(cfg);
      if (existing && existing.sha) sha = existing.sha;
    } catch (e) {
      // Ignore if file doesn't exist yet
    }
    const body = {
      message: `SmartPOS sync ${new Date().toISOString()}`,
      content: encodeBase64Utf8(JSON.stringify(data, null, 2)),
      branch
    };
    if (sha) body.sha = sha;
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        "Authorization": `Bearer ${cfg.token.trim()}`,
        "Accept": "application/vnd.github+json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error(`GitHub PUT error ${res.status}`);
    return true;
  }

  async function loadFromSupabase(cfg) {
    const baseUrl = cfg.url.trim().replace(/\/$/, "");
    const res = await fetch(`${baseUrl}/rest/v1/smartpos_store?id=eq.main&select=payload`, {
      headers: {
        "apikey": cfg.anonKey.trim(),
        "Authorization": `Bearer ${cfg.anonKey.trim()}`
      }
    });
    if (!res.ok) throw new Error(`Supabase GET error ${res.status}`);
    const rows = await res.json();
    if (!rows || !rows.length) return null;
    return rows[0].payload;
  }

  async function saveToSupabase(cfg, data) {
    const baseUrl = cfg.url.trim().replace(/\/$/, "");
    const res = await fetch(`${baseUrl}/rest/v1/smartpos_store`, {
      method: "POST",
      headers: {
        "apikey": cfg.anonKey.trim(),
        "Authorization": `Bearer ${cfg.anonKey.trim()}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
      },
      body: JSON.stringify({ id: "main", payload: data, updated_at: new Date().toISOString() })
    });
    if (!res.ok) throw new Error(`Supabase POST error ${res.status}`);
    return true;
  }

  async function loadData(settingsFallback) {
    const cfg = getConfig();
    let remoteData = null;

    if (cfg && cfg.engine === "github" && cfg.github) {
      try {
        const res = await loadFromGitHub(cfg.github);
        if (res && res.data) remoteData = res.data;
      } catch (e) {
        // Fall back to local cache gracefully
      }
    } else if (cfg && cfg.engine === "supabase" && cfg.supabase) {
      try {
        remoteData = await loadFromSupabase(cfg.supabase);
      } catch (e) {
        // Fall back to local cache gracefully
      }
    }

    const localData = safeLocalGet(DATA_KEY);
    const chosen = remoteData || localData || createMockData(settingsFallback);

    // Ensure schema completeness
    chosen.settings = Object.assign(getDefaultSettings(), chosen.settings || {});
    if (!Array.isArray(chosen.products)) chosen.products = [];
    if (!Array.isArray(chosen.customers)) chosen.customers = [];
    if (!Array.isArray(chosen.discounts)) chosen.discounts = [];
    if (!Array.isArray(chosen.orders)) chosen.orders = [];
    if (!Array.isArray(chosen.drafts)) chosen.drafts = [];

    safeLocalSet(DATA_KEY, chosen);
    return chosen;
  }

  async function saveData(data) {
    data.updatedAt = new Date().toISOString();
    // Always keep fast local cache
    safeLocalSet(DATA_KEY, data);

    const cfg = getConfig();
    if (!cfg || cfg.engine === "local") {
      return { ok: true, engine: "local" };
    }
    if (cfg.engine === "github" && cfg.github) {
      try {
        await saveToGitHub(cfg.github, data);
        return { ok: true, engine: "github" };
      } catch (e) {
        return { ok: false, engine: "github", message: "Đã lưu tạm trên trình duyệt (chưa đồng bộ được lên GitHub)." };
      }
    }
    if (cfg.engine === "supabase" && cfg.supabase) {
      try {
        await saveToSupabase(cfg.supabase, data);
        return { ok: true, engine: "supabase" };
      } catch (e) {
        return { ok: false, engine: "supabase", message: "Đã lưu tạm trên trình duyệt (chưa đồng bộ được lên Supabase)." };
      }
    }
    return { ok: true, engine: "local" };
  }

  function normalizeData(raw, settingsFallback) {
    const obj = raw && typeof raw === "object" ? Object.assign({}, raw) : createMockData(settingsFallback);
    obj.settings = Object.assign(getDefaultSettings(), settingsFallback || {}, obj.settings || {});
    if (!Array.isArray(obj.products)) obj.products = [];
    if (!Array.isArray(obj.customers)) obj.customers = [];
    if (!Array.isArray(obj.discounts)) obj.discounts = [];
    if (!Array.isArray(obj.orders)) obj.orders = [];
    if (!Array.isArray(obj.drafts)) obj.drafts = [];
    return obj;
  }

  // Prototype-pollution-safe JSON parse
  function safeJsonParse(text) {
    return JSON.parse(String(text || ""), (key, value) => {
      if (key === "__proto__" || key === "constructor" || key === "prototype") return undefined;
      return value;
    });
  }

  // Security level descriptions for storage backends
  const SECURITY_LEVELS = {
    local: {
      level: "Thấp",
      badgeClass: "badge-danger",
      detail: "Dễ tấn công (dữ liệu nằm trực tiếp trong trình duyệt, có thể mất khi xóa cache hoặc bị script độc hại đọc)."
    },
    github: {
      level: "Trung bình",
      badgeClass: "badge-warning",
      detail: "Nguy hiểm nếu để lộ repository. Cả tài khoản có thể bị tấn công."
    },
    supabase: {
      level: "An toàn",
      badgeClass: "badge-success",
      detail: "Không để lộ API cho bất kỳ ai kể cả support của chúng tôi."
    }
  };

  function bytesToB64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }

  function b64ToBytes(b64) {
    const bin = atob(String(b64 || "").replace(/\s/g, ""));
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function ensureWebCrypto() {
    if (!window.crypto || !window.crypto.subtle) {
      throw new Error("Trình duyệt không hỗ trợ Web Crypto API (cần mở qua HTTPS hoặc localhost).");
    }
    return window.crypto.subtle;
  }

  async function sha256Hex(text) {
    if (window.crypto && window.crypto.subtle) {
      const data = new TextEncoder().encode(String(text));
      const digest = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    // Minimal non-crypto fallback only if Web Crypto is unavailable
    let h = 2166136261;
    const s = String(text);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ("00000000" + (h >>> 0).toString(16)).slice(-8);
  }

  async function deriveAesKey(password, saltBytes, iterations) {
    const subtle = ensureWebCrypto();
    const baseKey = await subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveKey"]
    );
    return subtle.deriveKey(
      { name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" },
      baseKey,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"]
    );
  }

  async function encryptInvoicePackage(snapshot, password) {
    if (!password || String(password).length < 6) {
      throw new Error("Mật khẩu mã hóa phải có ít nhất 6 ký tự.");
    }
    const subtle = ensureWebCrypto();
    const iterations = 250000;
    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const payloadJson = JSON.stringify(snapshot);
    const integrityHash = await sha256Hex(payloadJson);
    const inner = JSON.stringify({
      readOnly: true,
      exportedAt: new Date().toISOString(),
      integrityHash,
      snapshot
    });
    const key = await deriveAesKey(String(password), salt, iterations);
    const ctBuf = await subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(inner));
    return {
      format: "SmartPOS-Encrypted-Invoice",
      version: 1,
      cipher: "AES-256-GCM",
      kdf: "PBKDF2-SHA256",
      iterations,
      readOnly: true,
      salt: bytesToB64(salt),
      iv: bytesToB64(iv),
      ciphertext: bytesToB64(new Uint8Array(ctBuf))
    };
  }

  async function decryptInvoicePackage(envelope, password) {
    if (!envelope || envelope.format !== "SmartPOS-Encrypted-Invoice" || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
      throw new Error("File JSON không phải hóa đơn chia sẻ mã hóa hợp lệ của SmartPOS.");
    }
    if (!password) {
      throw new Error("Vui lòng nhập mật khẩu để giải mã hóa đơn.");
    }
    const subtle = ensureWebCrypto();
    const iterations = Number(envelope.iterations) || 250000;
    const salt = b64ToBytes(envelope.salt);
    const iv = b64ToBytes(envelope.iv);
    const ct = b64ToBytes(envelope.ciphertext);
    const key = await deriveAesKey(String(password), salt, iterations);
    let plainBuf;
    try {
      plainBuf = await subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
    } catch (e) {
      throw new Error("Sai mật khẩu hoặc file hóa đơn đã bị chỉnh sửa / hỏng.");
    }
    const inner = safeJsonParse(new TextDecoder().decode(plainBuf));
    if (!inner || !inner.snapshot || !inner.snapshot.order) {
      throw new Error("Nội dung hóa đơn bên trong không hợp lệ.");
    }
    const recomputed = await sha256Hex(JSON.stringify(inner.snapshot));
    if (inner.integrityHash && recomputed !== inner.integrityHash) {
      throw new Error("Cảnh báo bảo mật: dữ liệu hóa đơn không khớp chữ ký toàn vẹn (SHA-256).");
    }
    return {
      readOnly: true,
      exportedAt: inner.exportedAt,
      snapshot: inner.snapshot
    };
  }

  function generateStrongPassword(len = 12) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*";
    const arr = new Uint8Array(len);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    let out = "";
    for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
    return out;
  }

  async function pullFromRemote(overrideCfg) {
    const cfg = overrideCfg || getConfig();
    if (!cfg || cfg.engine === "local") {
      return { ok: false, message: "Hãy chọn GitHub API hoặc Supabase Cloud trước khi tải dữ liệu từ xa." };
    }
    if (cfg.engine === "github") {
      const gh = cfg.github || {};
      if (!gh.token || !gh.repo || !gh.path) {
        return { ok: false, message: "Vui lòng nhập đủ Token, Repository và đường dẫn file JSON của GitHub." };
      }
      try {
        const res = await loadFromGitHub(gh);
        if (!res || !res.data) {
          return { ok: false, message: `Không tìm thấy file "${gh.path}" trên repository ${gh.repo}.` };
        }
        const normalized = normalizeData(res.data);
        safeLocalSet(DATA_KEY, normalized);
        return { ok: true, engine: "github", data: normalized, message: `Đã tải dữ liệu từ GitHub (${gh.repo}/${gh.path}).` };
      } catch (err) {
        return { ok: false, message: "Không thể tải dữ liệu từ GitHub Repository. Kiểm tra Token, Repo, Branch hoặc kết nối mạng." };
      }
    }
    if (cfg.engine === "supabase") {
      const sb = cfg.supabase || {};
      if (!sb.url || !sb.anonKey) {
        return { ok: false, message: "Vui lòng nhập đủ Supabase Project URL và Anon Public Key." };
      }
      try {
        const remote = await loadFromSupabase(sb);
        if (!remote) {
          return { ok: false, message: "Chưa có dữ liệu (id = 'main') trong bảng smartpos_store trên Supabase." };
        }
        const normalized = normalizeData(remote);
        safeLocalSet(DATA_KEY, normalized);
        return { ok: true, engine: "supabase", data: normalized, message: "Đã tải dữ liệu từ Supabase Cloud thành công!" };
      } catch (err) {
        return { ok: false, message: "Không thể tải dữ liệu từ Supabase Cloud. Kiểm tra URL, Anon Key và quyền bảng." };
      }
    }
    return { ok: false, message: "Phương thức lưu trữ không hợp lệ." };
  }

  function resetAllData(keepConfig) {
    try {
      window.localStorage.removeItem(DATA_KEY);
      if (!keepConfig) window.localStorage.removeItem(CONFIG_KEY);
    } catch (e) {
      // ignore
    }
  }

  return {
    DEFAULT_PRINT_TEMPLATE,
    SECURITY_LEVELS,
    getDefaultSettings,
    createMockData,
    normalizeData,
    safeJsonParse,
    sha256Hex,
    encryptInvoicePackage,
    decryptInvoicePackage,
    generateStrongPassword,
    getConfig,
    saveConfig,
    testGitHub,
    testSupabase,
    pullFromRemote,
    loadData,
    saveData,
    resetAllData
  };
})();
