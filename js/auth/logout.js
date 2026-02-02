const logoutBtn = document.getElementById("logout");

// تسجيل الخروج
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    try {
      await supabase.auth.signOut();
      localStorage.clear();
      window.location.href = "login.html";
    } catch (error) {
      console.error("خطأ في تسجيل الخروج:", error.message);
      showToast("حدث خطأ أثناء تسجيل الخروج", "error");
    }
  });
}