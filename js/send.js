import { supabase } from "./supabase.js";
import { showToast } from "./modules/toast.js";
import { checkBanStatus } from "./api/checkBan.js";
import { loadMessages } from "./modules/messages.js";

const DOMPurify = window.DOMPurify; // لمكافحة هجمات XSS
let onlineHandler; // نستخدمه لاحقًا لإزالة المستمعين عند الخروج

// العناصر الثابتة
const DOM = {
  avatar: document.getElementById("recipient-avatar"),
  name: document.getElementById("recipient-name"),
  subname: document.getElementById("sub-recipient-name"),
  form: document.getElementById("messageForm"),
  messageInput: document.getElementById("message"),
  confirmation: document.getElementById("confirmation"),
  sendAnother: document.getElementById("sendAnother"),
  charCounter: document.getElementById("char-counter"),
  submitButton: document.querySelector("button[type='submit']"),
  authWarning: document.getElementById("auth-warning"),
  reasonElement: document.getElementById("ban-reason"),
  timeElement: document.getElementById("ban-date"),
  banElement: document.getElementById("ban-notification"),
  createdAtElement: document.getElementById("created"),
  splashScreen: document.getElementById("splash-screen"),
  appContent: document.querySelector(".message-container"),
  adminElement: document.getElementById("admin"),
};

// المتغيرات العامة
let recipientId;
let currentUserId;
const MAX_MESSAGE_LENGTH = 800;

// دالة التهيئة الرئيسية
async function init() {
  extractRecipientId();
  checkOnlineStatus();
  loadRecipientProfile();
  setupCharacterCounter();
  loadDraftIfExists();
  setupAvatarFallback();

  loadMessages(recipientId);

  const banResult = await checkBanStatus();
  switch (banResult.status) {
    case "not_logged_in":
      DOM.submitButton.classList.add("hidden");
      DOM.authWarning.classList.remove("hidden");
      break;

    case "banned":
      DOM.form.classList.add("hidden");
      DOM.banElement.style.display = "block";
      DOM.reasonElement.textContent = `السبب: انتهاك شروط الاستخدام وأذية المستخدمين`;
      DOM.timeElement.textContent = `وقت الحظر: ${new Date(
        banResult.time
      ).toLocaleString("ar-EG")}`;
      break;

    case "allowed":
      setupEventListeners();

      window.addEventListener("beforeunload", () => {
        window.removeEventListener("online", onlineHandler);
        window.removeEventListener("offline", onlineHandler);
      });
      currentUserId = banResult.userId;
      break;

    case "error":
      showToast("حدث خطأ ما", "error");
      console.error(banResult.error);
      break;
  }
}

// إدارة حالة الاتصال بالإنترنت
function checkOnlineStatus() {
  console.log("🧪 checkOnlineStatus > الحالة:", navigator.onLine);

  if (!navigator.onLine) {
    showOfflineWarning();
  }

  onlineHandler = () => handleConnectionChange();
  window.addEventListener("online", onlineHandler);
  window.addEventListener("offline", onlineHandler);
}

function handleConnectionChange() {
  if (navigator.onLine) {
    hideOfflineWarning();
    loadRecipientProfile();
  } else {
    showOfflineWarning();
  }
}

// استخراج ومعالجة المعرف
function extractRecipientId() {
  const urlParams = new URLSearchParams(window.location.search);
  recipientId = urlParams.get("to");

  if (!isValidUUID(recipientId)) {
    showFatalError("معرف المستلم غير صالح!");
    throw new Error("Invalid recipient ID");
  }
}

// تحقق من صيغة UUID
function isValidUUID(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    id
  );
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
  DOM.form.addEventListener("submit", handleSubmit);
  DOM.sendAnother.addEventListener("click", () =>
    DOM.confirmation.classList.remove("active")
  );
  DOM.messageInput.addEventListener("input", updateCharacterCounter);

  //حفظ المسودات
  DOM.messageInput.addEventListener("input", () => {
    saveDraftToLocalStorage();
  });
}

// تحميل بيانات المستلم مع معالجة الأخطاء
async function loadRecipientProfile() {
  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("name, avatar_url, accepting_messages, admin, created_at")
      .eq("id", recipientId)
      .single();

    if (error || !profile) throw error;

    updateProfileUI(profile);
  } catch (error) {
    console.error("Failed to load profile:", error);
    showErrorUI();
    showToast("فشل تحميل البيانات، يرجى المحاولة لاحقًا", "error");
  }
}

// تحديث واجهة المستخدم
function updateProfileUI(profile) {
  if (!profile || !profile.name) {
    DOM.name.textContent = "⚠️ لم يتم العثور على اسم المستلم";
    DOM.subname.textContent = "قد تكون البيانات ناقصة أو المعرف خاطئ";
    return;
  }

DOM.name.innerHTML = profile.admin
  ? `أرسل رسالة إلى ${profile.name} <i class="fas fa-shield-alt" id="admin" title="مشرف في TellIt"></i>`
  : `أرسل رسالة إلى ${profile.name}`;

  DOM.subname.textContent = `رسالتك ستكون مجهولة الهوية، ${profile.name} لن يعرف هويتك`;
  DOM.avatar.src = profile.avatar_url || "img/default-avatar.jpg";
  DOM.createdAtElement.textContent = `تاريخ إنشاء الحساب: ${profile.created_at} `;

  if (!profile.accepting_messages) {
    DOM.form.classList.add("hidden");
    DOM.subname.textContent = `${profile.name} لا يرغب في استقبال الرسائل حاليُا`;
    showToast("هذا المستخدم لا يستقبل الرسائل حاليًا", "info");
    removeSplashScreen();
    return;
  }

  removeSplashScreen();
}

function removeSplashScreen() {
  // تدرج إخفاء شاشة التحميل
  DOM.splashScreen.style.opacity = "0";

  // بعد انتهاء الانتقال، أخفي الشاشة وأظهر المحتوى
  setTimeout(() => {
    DOM.splashScreen.style.display = "none";
    DOM.appContent.style.display = "block";
    DOM.createdAtElement.style.display = "block";
  }, 500);
}

// معالجة إرسال النموذج
async function handleSubmit(e) {
  const showName = document.getElementById("showNameToggle").checked;
  e.preventDefault();

  const rawContent = DOM.messageInput.innerHTML
    .replace(/<div><br><\/div>/g, "<br>")
    .replace(/<div>/g, "<br>")
    .replace(/<\/div>/g, "")
    .trim();

  const sanitizedContent = DOMPurify.sanitize(rawContent, {
    ALLOWED_TAGS: ["b", "i", "blockquote", "br"],
    ALLOWED_ATTR: ["style"],
    FORBID_TAGS: ["script", "img", "iframe"], // تأكيد منع العناصر الخطيرة
  });

  if (!validateMessage(sanitizedContent)) return;

  // تشفير المحتوى قبل الإرسال
  const encodedContent = simpleEncode(sanitizedContent);

  try {
    toggleFormState(true);
    const displayValue = showName ? currentUserId : null;

    const { error } = await supabase.from("messages").insert([
      {
        content: encodedContent, // إرسال المحتوى المشوش
        recipient_id: recipientId,
        display: displayValue,
      },
    ]);

    if (error) throw error;

    showConfirmation();
    DOM.messageInput.innerHTML = "";
    updateCharacterCounter();
    DOM.form.reset();
    localStorage.removeItem(`draft_${recipientId}`);
  } catch (error) {
    console.error("Submission error:", error);
    showToast("فشل إرسال الرسالة، حاول مرة أخرى", "error");
  } finally {
    toggleFormState(false);
  }
}

// التحقق من صحة الرسالة
function validateMessage(content) {
  const rawText = DOM.messageInput.textContent;

  if (rawText.length < 5) {
    showToast("الرسالة قصيرة جدًا (الحد الأدنى 5 أحرف)", "error");
    return false;
  }

  if (rawText.length > MAX_MESSAGE_LENGTH) {
    showToast(`تجاوزت الحد الأقصى للأحرف (${MAX_MESSAGE_LENGTH})`, "error");
    return false;
  }

  return true;
}

// إدارة حالة النموذج
function toggleFormState(isSubmitting) {
  DOM.submitButton.disabled = isSubmitting;
  DOM.submitButton.innerHTML = isSubmitting
    ? `<span class="loading-spinner"></span> جاري الإرسال...`
    : `<i class="fas fa-paper-plane"></i> إرسال الرسالة`;
}

// اظهر خطأ عدم وجود اتصال انترنت
function showOfflineWarning() {
  showToast("أنت غير متصل بالإنترنت!", "error");
  toggleFormState(true);
  DOM.submitButton.disabled = true;
}

// عداد الأحرف
function setupCharacterCounter() {
  updateCharacterCounter();
}

function updateCharacterCounter() {
  const rawText = DOM.messageInput.textContent;
  const length = rawText.length;
  const remaining = MAX_MESSAGE_LENGTH - length;
  DOM.charCounter.textContent = `${remaining} أحرف متبقية`;
  DOM.charCounter.style.color = remaining < 10 ? "#ff4444" : "#666";
}

//المسودة
function saveDraftToLocalStorage() {
  const content = DOM.messageInput.innerHTML.trim();
  if (content) {
    localStorage.setItem(`draft_${recipientId}`, content);
  }
}

//اظهار المسودة عند الفتح
function loadDraftIfExists() {
  const draft = localStorage.getItem(`draft_${recipientId}`);
  if (draft) {
    DOM.messageInput.innerHTML = draft;
    updateCharacterCounter();
  }
}

//الصورة الشخصية
function setupAvatarFallback() {
  DOM.avatar.onerror = function () {
    this.src = "img/default-avatar.jpg";
    this.onerror = null; // منع التكرار
  };
}

function showConfirmation() {
  DOM.confirmation.classList.add("active");
}

function showErrorUI() {
  DOM.name.textContent = "حدث خطأ في التحميل";
  DOM.avatar.src = "img/default-avatar.jpg";
}

function showFatalError(message) {
  document.body.innerHTML = `
    <div class="error-container">
      <h1>⚠️ خطأ</h1>
      <p>${message}</p>
      <a href="/" class="btn">العودة للصفحة الرئيسية</a>
    </div>
  `;
}

// دالة التشفير
function simpleEncode(message) {
  return message
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) + 3))
    .join("");
}

// بدء التطبيق
document.addEventListener("DOMContentLoaded", init);
