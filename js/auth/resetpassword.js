import { supabase } from "../supabase.js";
import { showToast } from "../modules/toast.js";

const form = document.getElementById("reset-form");

// التحقق من وجود خطأ في الرابط (مثل انتهاء الصلاحية)
checkURLForErrors();

form.addEventListener("submit", async function (e) {
  e.preventDefault();

  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirm-password").value;

  try {
    validatePassword(password, confirmPassword); // تحقق من كلمة المرور

    const access_token = getAccessTokenFromURL();

    if (!access_token) {
      showToast("الرابط غير صالح أو منتهي", "error");
      return;
    }

    const { error: sessionError } = await setSession(access_token);

    if (sessionError) {
      showToast("فشل تسجيل الدخول المؤقت لتغيير كلمة المرور", "error");
      console.error(sessionError);
      return;
    }

    const { error } = await updatePassword(password);

    if (error) {
      showToast("حدث خطأ أثناء تحديث كلمة المرور", "error");
      console.error(error);
    } else {
      showToast("تم تحديث كلمة المرور بنجاح 🎉", "success");
      setTimeout(() => {
        window.location.href = "/index.html";
      }, 1500);
    }
  } catch (errorMsg) {
    showToast(errorMsg, "error");
    document.getElementById("password").animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-10px)" },
        { transform: "translateX(10px)" },
        { transform: "translateX(0)" },
      ],
      { duration: 300 }
    );
  }
});

// ✅ دالة التحقق من كلمة المرور
function validatePassword(password, confirmPassword) {
  const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;

  if (password !== confirmPassword) throw 'كلمات المرور غير متطابقة';
  
  if (!passwordRegex.test(password)) {
    throw `متطلبات كلمة المرور:
    - 6 أحرف على الأقل
    - حرف إنجليزي واحد على الأقل
    - رقم واحد على الأقل`;
  }
}

// ✅ دالة استخراج access_token من الرابط
function getAccessTokenFromURL() {
  const hash = window.location.hash;
  if (!hash.includes("access_token")) return null;

  const params = new URLSearchParams(hash.replace("#", "?"));
  return params.get("access_token");
}

// ✅ دالة التحقق من وجود خطأ في الرابط
function checkURLForErrors() {
  const hash = window.location.hash;
  const params = new URLSearchParams(hash.replace("#", "?"));
  const error = params.get("error");
  const description = params.get("error_description");
  const errorCode = params.get("error_code");

  if (errorCode === "otp_expired") {
    showToast("رابط إعادة تعيين كلمة المرور منتهي الصلاحية. الرجاء طلب رابط جديد.", "error");
  } else if (error) {
    showToast(`خطأ: ${description}`, "error");
  }
}

// ✅ دالة تعيين الجلسة باستخدام التوكن
async function setSession(access_token) {
  return await supabase.auth.setSession({
    access_token,
    refresh_token: "", // مطلوب حسب API لكن يمكن تركه فارغ هنا
  });
}

// ✅ دالة تحديث كلمة المرور
async function updatePassword(password) {
  return await supabase.auth.updateUser({ password });
}
