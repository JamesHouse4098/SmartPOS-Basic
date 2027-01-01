/**
 * SmartPOS – Basic | GitHub OAuth Login via Supabase Auth
 * Điền SUPABASE_URL & SUPABASE_ANON_KEY bên dưới HOẶC cấu hình trong tab Cài đặt.
 */
(function () {
  "use strict";

  const DEFAULT_SUPABASE_URL = "https://hcruqbzvlojoegdxgttg.supabase.co/rest/v1/";
  const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_qEPCdmvh-vpTpqVSKpXKAQ_qq851254";

  const loginBtn = document.getElementById("login-btn");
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
      } catch (err) {
        setStatus("Không thể khởi tạo Supabase Client: " + (err && err.message ? err.message : "lỗi cấu hình"), true);
        return null;
      }
    }
    return supabaseClient;
  }

  function renderSignedOut() {
    if (loginBtn) loginBtn.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";
    if (userInfo) userInfo.innerHTML = "";
  }

  function renderSignedIn(session) {
    const meta = (session && session.user && session.user.user_metadata) || {};
    const displayName = escText(meta.full_name || meta.user_name || "GitHub User");
    const userName = escText(meta.user_name || "github");
    const avatar = safeAvatarUrl(meta.avatar_url);

    if (loginBtn) loginBtn.style.display = "none";
    if (logoutBtn) logoutBtn.style.display = "inline-flex";
    if (userInfo) {
      userInfo.innerHTML = `
        <div class="flex items-center gap-2" style="padding:8px 10px;border:1px solid var(--border-color);border-radius:var(--radius-md);background:var(--bg-subtle);margin-top:8px;">
          ${avatar ? `<img src="${avatar}" alt="${displayName}" width="36" height="36" style="border-radius:50%;object-fit:cover;flex-shrink:0;" referrerpolicy="no-referrer">` : ""}
          <div class="text-xs min-w-0">
            <div class="font-semibold truncate">${displayName}</div>
            <div class="text-muted truncate">@${userName}</div>
          </div>
        </div>
      `;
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
        if (typeof window.onSmartPOSGitHubLogin === "function") {
          window.onSmartPOSGitHubLogin(session.user);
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
