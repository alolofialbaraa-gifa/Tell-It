import { supabase } from "./supabase.js";
import { showToast } from "./modules/toast.js";
import { redirectIfNotLoggedIn } from "./auth/authCheck.js";

redirectIfNotLoggedIn();

let compressedAvatarFile = null;

const appContent = document.querySelector(".container");
const navbar = document.querySelector(".navbar");
const splashScreen = document.getElementById("splash-screen");

// ✅ دالة ضغط الصورة
async function compressImage(file, maxSizeMB = 1, quality = 0.7) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const reader = new FileReader();

    reader.onload = function (e) {
      img.src = e.target.result;
    };

    img.onload = function () {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const MAX_WIDTH = 256; // تم تقليل العرض لتصغير الحجم
      const scaleSize = MAX_WIDTH / img.width;
      canvas.width = MAX_WIDTH;
      canvas.height = img.height * scaleSize;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("فشل تحويل الصورة إلى Blob"));
            return;
          }

          if (blob.size / (1024 * 1024) > maxSizeMB) {
            reject(new Error("الصورة بعد الضغط ما زالت أكبر من 1MB"));
          } else {
            const compressed = new File(
              [blob],
              `avatar.${blob.type.split("/").pop()}`,
              { type: blob.type }
            );
            resolve({
              file: compressed,
              previewUrl: URL.createObjectURL(blob),
            });
          }
        },
        "image/jpeg", // نحفظها دائمًا كـ JPEG
        quality
      );
    };

    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ✅ تحميل إعدادات المستخدم عند فتح الصفحة
document.addEventListener("DOMContentLoaded", async () => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user) return;

  const userId = user.id;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("accepting_messages, name, avatar_url")
    .eq("id", userId)
    .single();

  if (error || !profile) {
    showToast("فشل تحميل إعدادات المستخدم", "error");
    return;
  }

  document.getElementById("toggleMessages").checked =
    !profile.accepting_messages;
  document.getElementById("nameInput").value = profile.name || "";
  document.getElementById("avatarPreview").src =
    profile.avatar_url || "img/default-avatar.jpg";
  document.getElementById("email").value = user.email;

  // تدرج إخفاء شاشة التحميل
  splashScreen.style.opacity = "0";
  // بعد انتهاء الانتقال، أخفي الشاشة وأظهر المحتوى
  setTimeout(() => {
    splashScreen.style.display = "none";
    appContent.style.display = "block";
    navbar.style.display = "flex";
  }, 500);
});

// ✅ ضغط الصورة عند التغيير ومعاينتها
document
  .getElementById("avatarInput")
  .addEventListener("change", async function (e) {
    const file = e.target.files[0];
    if (!file) return;

    // ✅ التحقق من نوع الصورة
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      showToast(
        "نوع الصورة غير مدعوم. الرجاء اختيار JPEG أو PNG أو JPG فقط",
        "error"
      );
      e.target.value = ""; // إعادة تعيين الحقل
      return;
    }

    try {
      const { file: compressed, previewUrl } = await compressImage(file);
      compressedAvatarFile = compressed;
      document.getElementById("avatarPreview").src = previewUrl;
    } catch (err) {
      showToast("فشل ضغط الصورة: " + err.message, "error");
      e.target.value = ""; // إعادة تعيين الملف
    }
  });

// ✅ إرسال رابط إعادة تعيين كلمة المرور للمستخدم المسجل
document.getElementById("resetPasswordBtn").addEventListener("click", async function () {
  showToast("جارٍ العمل على هذا القسم","success");

  /*  const btn = document.getElementById("resetPasswordBtn");
    btn.disabled = true;
    const user = await supabase.auth.getUser();
    const email = user.data.user.email;

    document.getElementById("email").value = email;

    const { error } = await supabase.auth.resetPasswordForEmail(email, {});

    if (error) {
      showToast("فشل إرسال رابط إعادة التعيين: " + error.message, "error");
      btn.disabled = false;
    } else {
      showToast(
        "تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني",
        "success"
      );
    }*/
  });

// ✅ حفظ التغييرات
document
  .getElementById("saveSettings")
  .addEventListener("click", async function () {
    const name = document.getElementById("nameInput").value;
    const acceptingMessages =
      !document.getElementById("toggleMessages").checked;

    const user = await supabase.auth.getUser();
    if (!user || !user.data.user) {
      showToast("لم يتم تسجيل الدخول", "error");
      return;
    }

    const userId = user.data.user.id;
    let avatar_url = null;

    if (compressedAvatarFile) {
      const fileExt = compressedAvatarFile.type.split("/").pop(); // مثلا jpeg
      const filePath = `${userId}/avatar.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, compressedAvatarFile, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        showToast("فشل رفع الصورة", "error");
        return;
      }

      const { data, error: urlError } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);
      if (urlError || !data || !data.publicUrl) {
        showToast("فشل توليد رابط الصورة", "error");
        return;
      }

      avatar_url = `${data.publicUrl}?t=${Date.now()}`;
    }

    // ✅ تحديث البيانات في قاعدة البيانات
    const { error } = await supabase
      .from("profiles")
      .update({
        name,
        accepting_messages: acceptingMessages,
        ...(avatar_url && { avatar_url }), // لا يتم تحديث avatar_url إذا لم تُرفع صورة
      })
      .eq("id", userId);

    if (error) {
      showToast("فشل حفظ التغييرات", "error");
    } else {
      showToast("تم حفظ التغييرات", "success");
    }
  });
