import { supabase } from "../supabase.js";
import { showToast } from "../modules/toast.js";
import { redirectIfLoggedIn } from "./authCheck.js";

redirectIfLoggedIn();

const form = document.getElementById("signup-form");
const splashScreen = document.getElementById("splash-screen");
const appContent = document.querySelector(".login-container");
const googleLoginButton = document.getElementById("google-login");

splashScreen.style.opacity = "0";
setTimeout(() => {
  splashScreen.style.display = "none";
  appContent.style.display = "block";
}, 500);

// خريطة أخطاء مترجمة
const errorMap = {
  "Invalid login credentials": "بيانات الدخول غير صحيحة",
  "Email not confirmed": "يرجى تأكيد بريدك الإلكتروني أولاً",
  "User already registered": "هذا البريد مسجل بالفعل",
  "To signup, please provide your email and password": "يرجى إدخال بريد إلكتروني وكلمة مرور صالحين",
  "Unable to validate email address: invalid format": "صيغة البريد الإلكتروني غير صالحة"
};

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = form.querySelector("button");
  const originalButtonText = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '<span class="spinner"></span> جاري تسجيل الدخول...';
  
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    const { error: loginError } = await supabase.auth.signInWithPassword({ email, password });
    
    if (!loginError) {
      await redirectToApp();
      return;
    }

    // إذا فشل تسجيل الدخول، لا تقم بإنشاء حساب
    throw loginError;

  } catch (err) {
    handleAuthError(err);
  } finally {
    button.disabled = false;
    button.innerHTML = originalButtonText;
  }
});


googleLoginButton.addEventListener("click", async () => {
  googleLoginButton.disabled = true;
  const originalButtonText = googleLoginButton.innerHTML;
  googleLoginButton.innerHTML = '<span class="spinner"></span> جاري التوجيه إلى جوجل...';
  
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        queryParams: {
          access_type: "offline",
          prompt: "consent",
        },
        redirectTo: window.location.origin + "/auth-callback.html"
      }
    });
    
    if (error) throw error;
  } catch (err) {
    handleAuthError(err);
    googleLoginButton.disabled = false;
    googleLoginButton.innerHTML = originalButtonText;
  }
});

async function handleAuthError(error) {
  const rawMessage = error?.message || String(error);
  console.error("الرسالة الأصلية للخطأ:", rawMessage);

  let errorMessage = "حدث خطأ غير متوقع";

  if (typeof rawMessage === "string") {
    errorMessage = errorMap[rawMessage] || rawMessage;
  }

  console.error("خطأ في المصادقة:", error);
  showToast(errorMessage, "error");
}


async function redirectToApp() {
  const { data: { user }, error } = await supabase.auth.getUser();
  
  if (error) {
    throw error;
  }
  
  // التحقق من وجود ملف تعريف
  const { data: profile } = await supabase
    .from("profiles")
    .select()
    .eq("id", user.id)
    .maybeSingle(); // استخدم maybeSingle لتجنب الأخطاء
    
  if (!profile) {
    await createUserProfile(user);
  }
  
  showToast("✅ تم تسجيل الدخول بنجاح!", "success");
  setTimeout(() => {
    window.location.href = "index.html";
  }, 800);
}

async function createUserProfile(user) {
  const profileData = {
    id: user.id,
    name: "مستخدم جديد",
    avatar_url: ""
  };
  
  // إذا كان المستخدم دخل عبر جوجل (أو أي OAuth) نأخذ بياناته
  if (user.app_metadata?.provider) {
    profileData.name = user.user_metadata?.full_name || "مستخدم جوجل";
    profileData.avatar_url = user.user_metadata?.avatar_url || "";
  }
  
  const { error } = await supabase.from("profiles").insert(profileData);
  if (error) {
    console.error("فشل إنشاء الملف الشخصي:", error);
    throw "فشل إنشاء الملف الشخصي";
  }
}