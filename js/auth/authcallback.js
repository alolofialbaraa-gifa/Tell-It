// js/auth-callback.js
import { supabase } from "../supabase.js";

(async () => {
  try {
    // استرجاع الجلسة
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    if (!session || !session.user) throw new Error("تعذر استرجاع الجلسة");

    const user = session.user;

    // التحقق من وجود الملف الشخصي
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select()
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) throw profileError;

    // إذا لم يوجد ملف شخصي، أنشئ واحداً
    if (!profile) {
      const profileData = {
        id: user.id,
        name: user.user_metadata?.full_name || "مستخدم جوجل",
        avatar_url: user.user_metadata?.avatar_url || ""
      };

      const { error: insertError } = await supabase.from("profiles").insert(profileData);
      if (insertError) throw insertError;
    }

    // توجيه المستخدم
    window.location.href = "/index.html";

  } catch (err) {
    console.error("⚠️ خطأ أثناء معالجة تسجيل الدخول:", err);
    document.body.innerHTML = `
      <h1>❌ حدث خطأ أثناء تسجيل الدخول</h1>
      <p>${err.message}</p>
      <a href="/login.html">⬅️ العودة إلى صفحة تسجيل الدخول</a>
    `;
  }
})();
