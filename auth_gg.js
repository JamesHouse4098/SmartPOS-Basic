/**
 * SmartPOS – Basic | Google OAuth Login via Supabase Auth
 * Dùng chung window.supabaseClient được khởi tạo từ git_auth.js.
 */
(function () {
  "use strict";

  const googleBtn = document.getElementById("login-google-btn");
  const statusEl = document.getElementById("github-auth-status");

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

  function getSharedClient() {
    if (window.supabaseClient) return window.supabaseClient;
    if (typeof window.getSmartPOSSupabaseClient === "function") {
      return window.getSmartPOSSupabaseClient();
    }
    return null;
  }

  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      setStatus("", false);
      const client = getSharedClient();
      if (!client) {
        setStatus("Chưa cấu hình SUPABASE_URL / SUPABASE_ANON_KEY trong git_auth.js hoặc mục Cài đặt.", true);
        return;
      }
      try {
        try { window.localStorage.removeItem("smartpos_explicit_logout_v1"); } catch (e) { /* ignore */ }
        const { error } = await client.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo: window.location.origin + window.location.pathname
          }
        });
        if (error) {
          setStatus("Lỗi đăng nhập Google: " + error.message, true);
        }
      } catch (err) {
        setStatus("Không thể bắt đầu đăng nhập Google.", true);
      }
    });
  }
})();
