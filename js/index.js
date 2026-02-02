// main.js
import { supabase } from "./supabase.js";
import { showToast } from "./modules/toast.js";
import { redirectIfNotLoggedIn, getCachedUser } from "./auth/authCheck.js";
import { loadMessages, loadMessagesSender } from "./modules/messagesSender.js";

// تأكد من تسجيل الدخول أولاً
redirectIfNotLoggedIn();

// عناصر واجهة المستخدم
const userNameEl = document.querySelector(".user-profile span");
const userImgEl = document.querySelector(".user-profile img");
const linkInput = document.getElementById("share-link");
const appContent = document.querySelector(".container");
const navbar = document.querySelector(".navbar");
const splashScreen = document.getElementById("splash-screen");

// تحميل بيانات الملف الشخصي
async function loadProfile(userId) {
  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("name, avatar_url")
      .eq("id", userId)
      .single();

    if (error) throw error;

    userNameEl.textContent = `مرحبًا، ${profile.name}`;

    const avatarUrl = profile.avatar_url
      ? `${profile.avatar_url}?width=100&quality=80`
      : "img/default-avatar.jpg";

    userImgEl.src = avatarUrl;

    userImgEl.onerror = () => {
      userImgEl.src = "img/default-avatar.jpg";
    };

    userImgEl.alt = profile.name;

    splashScreen.style.opacity = "0";
    setTimeout(() => {
      splashScreen.style.display = "none";
      appContent.style.display = "block";
      navbar.style.display = "flex";
    }, 500);
  } catch (error) {
    console.error("خطأ في جلب البروفايل:", error.message);
    showToast("حدث خطأ في تحميل الملف الشخصي", "error");
  }
}

// تهيئة الصفحة
document.addEventListener("DOMContentLoaded", async () => {
  const user = await getCachedUser();
  if (!user) return;

  const userId = user.id;

  loadProfile(userId);
  loadMessages(userId);

  const baseUrl = window.location.origin;
  const myLink = `${baseUrl}/send.html?to=${userId}`;
  if (linkInput) {
    linkInput.value = myLink;
  }

  window.copyLink = function () {
    const textToCopy = linkInput.value;

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard
        .writeText(textToCopy)
        .then(() => showToast("تم نسخ الرابط", "success"))
        .catch(() => fallbackCopy(textToCopy));
    } else {
      fallbackCopy(textToCopy);
    }
  };

  function fallbackCopy(text) {
    try {
      const tempInput = document.createElement("input");
      tempInput.value = text;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand("copy");
      document.body.removeChild(tempInput);

      showToast("تم النسخ باستخدام الطريقة القديمة", "success");
    } catch (err) {
      showToast("فشل في نسخ الرابط. انسخه يدويًا.", "error");
    }
  }

  const sentTab = document.getElementById("sent-tab");
  const receivedTab = document.getElementById("received-tab");
  const slider = document.querySelector(".slider");

  function updateSliderPosition() {
    const activeTab = document.querySelector(".segment.active");
    if (activeTab) {
      slider.style.width = `${activeTab.offsetWidth}px`;
      slider.style.left = `${activeTab.offsetLeft}px`;
    }
  }

  function setActiveTab(tab) {
    sentTab.classList.toggle("active", tab === "sent");
    receivedTab.classList.toggle("active", tab === "received");
    updateSliderPosition();

    if (tab === "sent") {
      loadMessagesSender(userId);
    } else {
      loadMessages(userId);
    }
  }

  sentTab.addEventListener("click", () => setActiveTab("sent"));
  receivedTab.addEventListener("click", () => setActiveTab("received"));
  window.addEventListener("resize", updateSliderPosition);

  updateSliderPosition();

  const modals = document.querySelectorAll(".modal");
  modals.forEach((modal) => {
    window.addEventListener("click", (event) => {
      if (event.target === modal) {
        modal.style.display = "none";
      }
    });
  });
});

// مراقبة الأخطاء العامة
window.addEventListener("error", function (e) {
  showToast(`حدث خطأ غير متوقع: ${e.message}`, "error");
});
