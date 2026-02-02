// admin.js
import { supabase } from "./supabase.js";
import { formatDate } from "./modules/formatDate.js";
import { showToast } from "./modules/toast.js";

// دالة فك تشفير بسيطة تقلل الكود الرقمي لكل حرف بـ 3
function simpleDecode(encodedMessage) {
  if (!encodedMessage) return "[لا توجد رسالة]";
  return encodedMessage
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) - 3))
    .join("");
}

// دالة تشفير بسيطة تزيد الكود الرقمي لكل حرف بـ 3
function simpleEncode(message) {
  if (!message) return "";
  return message
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) + 3))
    .join("");
}

// توليد رابط للمستخدم المرسل أو المستقبل
function createSenderLink(userId, name) {
  if (!userId || !name) return "<span>غير معروف</span>";
  return `<a href="send.html?to=${userId}">${name}</a>`;
}

let messagesOffset = 0; // عدد الرسائل التي تم تحميلها
const pageSize = 10; // عدد الرسائل في كل صفحة
let loading = false; // هل هناك تحميل جارٍ؟
let allLoaded = false; // هل تم تحميل جميع الرسائل؟
let observer; // مراقب العناصر للتحميل الكسول

// التحقق من صلاحية الدخول كمشرف
(async function checkAdmin() {
  const splashScreen = document.getElementById("splash-screen");
  const navbar = document.querySelector(".navbar");

  try {
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) throw new Error("تعذر الحصول على المستخدم");

    // التأكد من أن المستخدم مشرف
    const { data: admin, error: roleError } = await supabase
      .from("admins")
      .select("admin_id")
      .eq("admin_id", user.id)
      .single();

    if (roleError || !admin) {
      showToast("لا توجد لديك الصلاحية للدخول", "error");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 2000);
      return;
    }

    // عرض الشريط العلوي وتخفي شاشة التحميل
    navbar.style.display = "flex";
    splashScreen.style.display = "none";
    loadMessages();
  } catch (e) {
    console.error("فشل التحقق من المشرف:", e);
    showToast("حدث خطأ أثناء التحقق من الصلاحيات", "error");
    setTimeout(() => {
      window.location.href = "index.html";
    }, 2000);
  }
})();

// تحميل البلاغات من قاعدة البيانات وعرضها
export async function loadMessages() {
  const container = document.querySelector(".messages");
  if (!container || loading || allLoaded) return;
  loading = true;

  if (messagesOffset === 0) {
    container.innerHTML = '<div class="loading">جاري التحميل...</div>';
  }

  try {
    // جلب قائمة الأجهزة المحظورة
    const { data: bannedList } = await supabase
      .from("banned_devices")
      .select("user_id, banned_by:banned_by(name)");

    const bannedMap = {};
    bannedList?.forEach((b) => {
      bannedMap[b.user_id] = b.banned_by?.name || "غير معروف";
    });

    // جلب البلاغات مع بيانات المرسل والمستقبل
    const { data: messages, error } = await supabase
      .from("reported_messages")
      .select(`
        id, content, reason,
        sender_id, recipient_id,
        sender:sender_id(name), recipient:recipient_id(name),
        created_at
      `)
      .order("created_at", { ascending: false })
      .range(messagesOffset, messagesOffset + pageSize - 1);

    if (error) throw error;

    if (messages.length < pageSize) allLoaded = true;
    if (messagesOffset === 0) container.replaceChildren();
    if (!messages.length && messagesOffset === 0) {
      container.innerHTML = '<div class="empty">لا توجد بلاغات بعد</div>';
      return;
    }

    messages.forEach((msg, index) => {
      const messageEl = createMessageElement(msg, bannedMap);
      container.appendChild(messageEl);

      // تفعيل التحميل الكسول عندما يظهر آخر عنصر
      if (index === messages.length - 1) {
        if (observer) observer.disconnect();
        observer = new IntersectionObserver((entries) => {
          if (entries[0].isIntersecting) {
            loadMessages();
          }
        });
        observer.observe(messageEl);
      }
    });

    messagesOffset += messages.length;
  } catch (error) {
    console.error("Error loading messages:", error);
    container.innerHTML =
      '<div class="error">⚠️ خطأ في تحميل البلاغات، تأكد من اتصال الإنترنت...</div>';
  } finally {
    loading = false;
  }
}

// إنشاء عنصر DOM يمثل رسالة بلاغ
function createMessageElement(msg, bannedMap = {}) {
  const div = document.createElement("div");
  div.className = "message";
  div.dataset.messageId = msg.id;

  const decodedContent = simpleDecode(msg.content); // فك التشفير
  const isBanned = msg.sender_id in bannedMap; // تحقق هل المرسل محظور
  const bannedByName = bannedMap[msg.sender_id];

  // زر الحظر أو النص الذي يشير إلى أن المستخدم محظور
  const banButton = isBanned
    ? `<button class="btn" disabled>🚫 تم الحظر بواسطة ${bannedByName}</button>`
    : `<button class="delete-button" data-user-id="${msg.sender_id}">حظر</button>`;

  div.innerHTML = `
    <div class="message-container" data-message-id="${msg.id}">
      <div class="message-header">
        <div class="message-meta">
          <span class="message-sender">من: ${createSenderLink(
            msg.sender_id,
            msg.sender?.name
          )}</span>
          <span class="message-sender">إلى: ${createSenderLink(
            msg.recipient_id,
            msg.recipient?.name
          )}</span>
          <span class="message-date" title="${msg.created_at}">
            ${formatDate(msg.created_at)}
          </span>
        </div>
      </div>
      <div class="message-content">${decodedContent}</div>
      <div class="message-content">السبب: ${msg.reason}</div>
      <div class="message-actions" style="margin-top: 10px;">
        ${banButton}
      </div>
    </div>
  `;

  return div;
}

let selectedUserId = null;

// التعامل مع النقرات: فتح المودال أو إلغاءه أو تأكيد الحظر
document.addEventListener("click", (e) => {
  if (e.target.matches(".delete-button")) {
    selectedUserId = e.target.dataset.userId;
    document.getElementById("banReason").value = "";
    document.getElementById("banModal").style.display = "flex";
  }

  if (e.target.id === "cancelBan") {
    selectedUserId = null;
    document.getElementById("banModal").style.display = "none";
  }

  if (e.target.id === "confirmBan") {
    const reason = document.getElementById("banReason").value.trim();
    if (!reason) {
      showToast("الرجاء إدخال سبب الحظر", "error");
      return;
    }
    banUser(selectedUserId, reason);
    document.getElementById("banModal").style.display = "none";
  }
});

// تنفيذ عملية الحظر وإرسال إشعار للمستخدم
async function banUser(userId, reason) {
  if (!userId) return;

  const {
    data: { user: currentUser },
    error: userError
  } = await supabase.auth.getUser();

  if (userError || !currentUser) {
    showToast("يجب تسجيل الدخول كمشرف", "error");
    return;
  }

  const adminId = currentUser.id;

  // إدراج المستخدم في جدول الأجهزة المحظورة
  const { error: banError } = await supabase.from("banned_devices").insert({
    user_id: userId,
    reason,
    banned_by: adminId
  });

  if (banError) {
    console.error("فشل الحظر:", banError);
    showToast("حدث خطأ أثناء تنفيذ الحظر", "error");
    return;
  }

  // إرسال إشعار للمستخدم بأنه تم حظره
  const encodedReason = simpleEncode("تم حظرك بسبب: " + reason);
  const { error: messageError } = await supabase.from("messages").insert({
    sender_id: adminId,
    recipient_id: userId,
    content: encodedReason,
    display: adminId
  });

  if (messageError) {
    console.error("فشل إرسال إشعار الحظر:", messageError);
    showToast("تم الحظر ولكن فشل إرسال الإشعار", "warning");
  } else {
    showToast("تم حظر المستخدم بنجاح ✅", "success");
  }

  // إعادة تحميل البلاغات من البداية
  messagesOffset = 0;
  allLoaded = false;
  loadMessages();
}

// تفعيل اختيار سبب الحظر عند النقر على أحد الخيارات
document.querySelectorAll(".reason-option").forEach((option) => {
  option.addEventListener("click", () => {
    document.getElementById("banReason").value = option.textContent;
  });
});
