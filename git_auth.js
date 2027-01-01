/**
 * SmartPOS – Basic | GitHub OAuth Login via Supabase Auth
 * Điền SUPABASE_URL & SUPABASE_ANON_KEY bên dưới HOẶC cấu hình trong tab Cài đặt.
 */
(function () {
  "use strict";

  const DEFAULT_SUPABASE_URL = "https://hcruqbzvlojoegdxgttg.supabase.co/";
  const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_qEPCdmvh-vpTpqVSKpXKAQ_qq851254";

  const loginBtn = document.getElementById("login-btn");
  const googleLoginBtn = document.getElementById("login-google-btn");
  const logoutBtn = document.getElementById("logout-btn");
  const userInfo = document.getElementById("user-info");
  const statusEl = document.getElementById("github-auth-status");

  function escText(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function safeAvatarUrl(url) {
    const s = String(url || "").trim();
    return s.startsWith("https://") ? escText(s) : "";
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    if (!msg) {
      statusEl.classList.add("hidden");
      statusEl.textContent = "";
      return;
    }
    statusEl.textContent = msg;
    statusEl.className = "text-xs mt-2 " + (isError ? "" : "text-muted");
    statusEl.style.color = isError ? "var(--danger-text)" : "";
    statusEl.classList.remove("hidden");
  }

  function getSupabaseCreds() {
    const cfg = (typeof SmartStorage !== "undefined" && SmartStorage.getConfig) ? SmartStorage.getConfig() : null;
    if (cfg && cfg.supabase && cfg.supabase.url && cfg.supabase.anonKey) {
      return {
        url: String(cfg.supabase.url).trim(),
        anonKey: String(cfg.supabase.anonKey).trim()
      };
    }
    return {
      url: DEFAULT_SUPABASE_URL,
      anonKey: DEFAULT_SUPABASE_ANON_KEY
    };
  }

  function isConfigured(creds) {
    return Boolean(
      creds &&
      creds.url &&
      creds.anonKey &&
      creds.url !== "YOUR_SUPABASE_URL" &&
      creds.anonKey !== "YOUR_SUPABASE_ANON_KEY" &&
      creds.url.startsWith("https://")
    );
  }

  let supabaseClient = null;
  function getClient() {
    const creds = getSupabaseCreds();
    if (!isConfigured(creds)) {
      setStatus("Chưa cấu hình SUPABASE_URL / SUPABASE_ANON_KEY trong git_auth.js hoặc mục Cài đặt.", true);
      return null;
    }
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      setStatus("Thư viện Supabase Auth chưa tải xong. Vui lòng kiểm tra kết nối mạng.", true);
      return null;
    }
    if (!supabaseClient) {
      try {
        supabaseClient = window.supabase.createClient(creds.url, creds.anonKey);
        window.supabaseClient = supabaseClient;
      } catch (err) {
        setStatus("Không thể khởi tạo Supabase Client: " + (err && err.message ? err.message : "lỗi cấu hình"), true);
        return null;
      }
    }
    return supabaseClient;
  }

  // Expose helper so auth_gg.js shares the exact same Supabase client
  window.getSmartPOSSupabaseClient = getClient;

  function renderSignedOut() {
    if (loginBtn) loginBtn.style.display = "inline-flex";
    if (googleLoginBtn) googleLoginBtn.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";
    if (userInfo) userInfo.innerHTML = "";
  }

  function renderSignedIn(session) {
    const user = (session && session.user) || {};
    const meta = user.user_metadata || {};
    const displayName = escText(meta.full_name || meta.user_name || user.email || "Tài khoản");
    const userName = escText(meta.user_name ? "@" + meta.user_name : (user.email || ""));
    const avatar = safeAvatarUrl(meta.avatar_url);

    if (loginBtn) loginBtn.style.display = "none";
    if (googleLoginBtn) googleLoginBtn.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-flex";
    if (userInfo) {
      userInfo.innerHTML = `
        <button type="button" id="github-continue-btn" class="flex items-center justify-between gap-2 w-full" style="padding:9px 12px;border:1px solid var(--border-strong);border-radius:var(--radius-md);background:var(--bg-subtle);margin-top:8px;text-align:left;cursor:pointer;transition:background-color 0.15s ease,border-color 0.15s ease;" title="Nhấn để tiếp tục đăng nhập bằng tài khoản GitHub này">
          <div class="flex items-center gap-2 min-w-0">
            ${avatar ? `<img src="${avatar}" alt="${displayName}" width="38" height="38" style="border-radius:50%;object-fit:cover;flex-shrink:0;" referrerpolicy="no-referrer">` : ""}
            <div class="text-xs min-w-0">
              <div class="font-semibold truncate" style="color:var(--text-main);font-size:13px;">${displayName}</div>
              <div class="text-muted truncate">${userName}</div>
            </div>
          </div>
          <span class="badge badge-primary" style="flex-shrink:0;">Tiếp tục &rarr;</span>
        </button>
      `;
      const continueBtn = document.getElementById("github-continue-btn");
      if (continueBtn) {
        continueBtn.addEventListener("mouseenter", () => {
          continueBtn.style.borderColor = "var(--primary-color)";
          continueBtn.style.backgroundColor = "var(--primary-soft)";
        });
        continueBtn.addEventListener("mouseleave", () => {
          continueBtn.style.borderColor = "var(--border-strong)";
          continueBtn.style.backgroundColor = "var(--bg-subtle)";
        });
        continueBtn.addEventListener("click", () => {
          if (typeof window.onSmartPOSGitHubLogin === "function") {
            window.onSmartPOSGitHubLogin(session.user, true);
          }
        });
      }
    }
    setStatus("", false);
  }

  if (loginBtn) {
    loginBtn.addEventListener("click", async () => {
      setStatus("", false);
      const client = getClient();
      if (!client) return;
      try {
        const { error } = await client.auth.signInWithOAuth({
          provider: "github",
          options: {
            redirectTo: window.location.origin + window.location.pathname
          }
        });
        if (error) {
          setStatus("Lỗi đăng nhập GitHub: " + error.message, true);
        }
      } catch (err) {
        setStatus("Không thể bắt đầu đăng nhập GitHub.", true);
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      const client = getClient();
      if (!client) {
        renderSignedOut();
        return;
      }
      try {
        await client.auth.signOut();
        renderSignedOut();
        setStatus("Đã đăng xuất khỏi GitHub.", false);
      } catch (err) {
        setStatus("Lỗi khi đăng xuất GitHub.", true);
      }
    });
  }

  // Only subscribe automatically if Supabase URL/key are already configured (avoids console errors)
  function initAuthListener() {
    const creds = getSupabaseCreds();
    if (!isConfigured(creds) || !window.supabase || typeof window.supabase.createClient !== "function") {
      renderSignedOut();
      return;
    }
    const client = getClient();
    if (!client || !client.auth) return;
    client.auth.onAuthStateChange((event, session) => {
      if (session && session.user) {
        renderSignedIn(session);
        let explicitLogout = false;
        try { explicitLogout = window.localStorage.getItem("smartpos_explicit_logout_v1") === "1"; } catch (e) { /* ignore */ }
        // Auto-enter only on fresh OAuth sign-in; after explicit logout, keep clickable account card on Login
        if (event === "SIGNED_IN" && !explicitLogout && typeof window.onSmartPOSGitHubLogin === "function") {
          window.onSmartPOSGitHubLogin(session.user, false);
        }
      } else {
        renderSignedOut();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAuthListener);
  } else {
    initAuthListener();
  }
})();
