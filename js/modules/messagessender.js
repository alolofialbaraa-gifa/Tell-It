import { supabase } from "../supabase.js";
import { formatDate } from "./formatDate.js";
import { showToast } from "./toast.js";
import { setupDropdowns } from "./dropdown.js";
import { deleteMessage, reportMessage } from "./messageActions.js";
import { setupReplyButtons } from "./replies.js";

function simpleDecode(encodedMessage) {
  return encodedMessage
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) - 3))
    .join("");
}

// تحميل الرسائل
export async function loadMessages(userId) {
  const container = document.getElementById("messages");
  if (!container) return [];

  try {
    container.innerHTML = '<div class="loading">جاري التحميل...</div>';

    const { data: messages, error } = await supabase
      .from("messages")
      .select(
        "id, content, recipient_id, reply_content, created_at, display, profiles: display (name, admin)"
      )
      .eq("recipient_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.replaceChildren();

    if (messages.length === 0) {
      container.innerHTML = '<div class="empty">لا توجد صراحات بعد</div>';
      return;
    }

    messages.forEach((msg) => {
      const messageEl = createMessageElement(msg);
      container.appendChild(messageEl);
    });

    // بعد تحميل الرسائل، فعل الإيموجي
    twemoji.parse(document.getElementById("messages"), {
      base: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/",
      folder: "svg",
      ext: ".svg",
    });

    // إعادة تهيئة القوائم المنسدلة بعد تحميل الرسائل
    setupDropdowns(deleteMessage, reportMessage);
    setupReplyButtons();
    return messages;
  } catch (error) {
    console.error("Error loading messages:", error);
    container.innerHTML =
      '<div class="error"> خطأ في تحميل الصراحات الرجاء، التحقق من اتصالك بالإنترنت...</div>';
    return [];
  }
}

// إنشاء عنصر الرسالة
function createMessageElement(msg) {
  const div = document.createElement("div");
  div.className = "message";
  div.dataset.messageId = msg.id;

  const name = msg.profiles?.name || "مجهول";

  // فك تشفير المحتوى والرد
  const decodedContent = simpleDecode(msg.content);
  const decodedReplyContent = msg.reply_content
    ? simpleDecode(msg.reply_content)
    : "لم تقم بعد بالرد";

  function createSenderLink(display, name, isAdmin) {
    const badge = isAdmin
      ? `<i class="fas fa-shield-alt" style="color: #6c63ff; margin-right: 4px;" title="مشرف في TellIt"></i>`
      : "";
    const link = display
      ? `<a href="send.html?to=${display}">${name}</a>`
      : name;
    return `${link} ${badge}`;
  }

  div.innerHTML = `
    <div class="message-container" data-message-id="${msg.id}">
      <div class="message-header">
        <div class="message-meta">
          <span class="message-sender">
            ${createSenderLink(msg.display, name, msg.profiles?.admin)} 
          </span>

          <span class="message-date" title="${msg.created_at}">
            ${formatDate(msg.created_at)}
          </span>
        </div>

        <div class="message-actions">
          <!-- زر الرد منفصل -->
          <button class="reply-button" aria-label="رد على الرسالة">
            رد
          </button>

          <!-- القائمة المنسدلة -->
          <div class="dropdown">
            <button class="menu-button" aria-label="خيارات">
              •••
            </button>
            <div class="dropdown-content" role="menu">
              <button class="dropdown-item delete-btn" role="menuitem" data-message-id="${
                msg.id
              }">
                <i class="fas fa-trash"></i> حذف
              </button>
              <button class="dropdown-item report-btn" role="menuitem" data-message-id="${
                msg.id
              }">
                <i class="fas fa-flag"></i> إبلاغ
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="message-content">
        ${decodedContent}
      </div>

      <div class="reply">
        <div class="reply-content">
          ${decodedReplyContent}
        </div>
      </div>
    </div>
  `;

  return div;
}

// تحميل الرسائل المرسله
export async function loadMessagesSender(userId) {
  const container = document.getElementById("messages");
  if (!container) return [];

  try {
    container.innerHTML = '<div class="loading">جاري التحميل...</div>';

    const { data: messages, error } = await supabase
      .from("messages")
      .select(
        "id, content, sender_id, recipient_id, created_at, profiles:recipient_id (name)"
      )
      .eq("sender_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.replaceChildren();

    if (messages.length === 0) {
      container.innerHTML = '<div class="empty">لم تقم بإرسال صراحات بعد</div>';
      return;
    }

    messages.forEach((msgS) => {
      const messageSenderEl = createMessageSenderElement(msgS);
      container.appendChild(messageSenderEl);
    });

    // بعد تحميل الرسائل، فعل الإيموجي
    twemoji.parse(document.getElementById("messages"), {
      base: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/",
      folder: "svg",
      ext: ".svg",
    });

    return messages;
  } catch (error) {
    console.error("Error loading messages:", error);
    container.innerHTML =
      '<div class="error"> خطأ في تحميل الصراحات المرسلة الرجاء، التحقق من اتصالك بالإنترنت...</div>';
    return [];
  }
}

// إنشاء عنصر الرسالة المرسلة
function createMessageSenderElement(msgS) {
  const div = document.createElement("div");
  div.className = "message";
  div.dataset.messageId = msgS.id;

  const recipientName = msgS.profiles?.name || "غير معروف";

  const decodedContent = simpleDecode(msgS.content);

  div.innerHTML = `
    <div class="message-container">
      <div class="message-header">
        <div>
          <span class="message-sender">أنت</span>
          <span class="message-date">${formatDate(msgS.created_at)}</span>
        </div>
        <button class="delete-button" data-message-id="${msgS.id}">
            <i class="fas fa-trash"></i> إلغاء الإرسال
          </button>
      </div>
      <a href="send.html?to=${msgS.recipient_id}">
        <span class="message-sender">إلى: ${recipientName}</span>
      </a>
      <div class="message-content">${decodedContent}</div>
    </div>
  `;

  return div;
}

// إضافة مراقبة عالمية للأخطاء
window.addEventListener("error", function (e) {
  showToast(`حدث خطأ غير متوقع: ${e.message}`, "error");
});
