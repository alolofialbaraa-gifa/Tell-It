// js/register.js
import { supabase } from "../supabase.js";
import { showToast } from "../modules/toast.js";
import { redirectIfLoggedIn } from "./authCheck.js";

redirectIfLoggedIn();

const splashScreen = document.getElementById("splash-screen");
const appContent = document.querySelector(".login-container");
const form = document.getElementById("signup-form");
const spinner = document.querySelector(".spinner");
const btnText = document.querySelector(".btn-text");

splashScreen.style.opacity = "0";
setTimeout(() => {
  splashScreen.style.display = "none";
  appContent.style.display = "block";
}, 500);

// تسجيل الحساب
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  toggleLoading(true);

  try {
    const { name, email, password, confirmPassword } = getFormData();

    validateForm(name, email, password, confirmPassword);

    // 1. تسجيل الحساب
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name: name,
          avatar_url: "",
        },
      },
    });

    if (authError) {
      if (authError.message.toLowerCase().includes("user already registered")) {
        throw "هذا البريد الإلكتروني مسجل مسبقًا.";
      }
      throw "فشل في إنشاء الحساب: " + authError.message;
    }

    if (!user?.id) throw "فشل في إنشاء الحساب، يرجى المحاولة لاحقًا";

    console.log("user.id:", user?.id);


    // 4. حفظ في جدول profiles
    const { error: profileError } = await supabase.from("profiles").insert({
      id: user.id,
      name: name,
      avatar_url: "",
    });

    if (profileError) throw "خطأ في حفظ الملف الشخصي: " + profileError.message;

    showToast("تم التسجيل بنجاح! تحقق من بريدك الإلكتروني", "success");
    setTimeout(() => location.assign("login.html"), 3000);
  } catch (err) {
    const message = typeof err === "string" ? err : err?.message || "حدث خطأ غير متوقع";
    showToast(message, "error");
  } finally {
    toggleLoading(false);
  }
});

// دوال المساعدة

function getFormData() {
  return {
    name: document.getElementById("name").value.trim(),
    email: document.getElementById("email").value.trim(),
    password: document.getElementById("password").value,
    confirmPassword: document.getElementById("confirm-password").value,
  };
}

function validateForm(name, email, password, confirmPassword) {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
  const passwordRegex = /^(?=.*[a-zA-Z])(?=.*\d).{6,}$/;

  if (!name) throw "الاسم الكامل مطلوب";
  if (name.length < 3) throw "الاسم يجب أن يكون 3 أحرف على الأقل";
  if (!emailRegex.test(email)) throw "يجب استخدام بريد إلكتروني من Gmail فقط";
  if (password !== confirmPassword) throw "كلمات المرور غير متطابقة";
  if (!passwordRegex.test(password)) {
    throw `
      متطلبات كلمة المرور:
      - 6 أحرف على الأقل
      - حرف إنجليزي واحد على الأقل
      - رقم واحد على الأقل
    `;
  }
}

function toggleLoading(isLoading) {
  spinner.classList.toggle("hidden", !isLoading);
  btnText.classList.toggle("hidden", isLoading);
  form.querySelectorAll("input, button").forEach((el) => {
    el.disabled = isLoading;
  });
}