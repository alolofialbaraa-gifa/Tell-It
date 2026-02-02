import { supabase } from "../supabase.js";
import { formatDate } from "./formatDate.js";

// دالة لتحميل الرسائل
export async function loadMessages(userId) {
  const container = document.getElementById("messages");
  if (!container) return;

  try {
    container.innerHTML = '<div class="loading">جاري التحميل...</div>';

    const { data: messages, error } = await supabase
      .from("messages")
      .select("id, content, recipient_id, reply_content, created_at, display, profiles: display (name)")
      .eq("recipient_id", userId)
      .not("reply_content", "is", null)
      .order("created_at", { ascending: false });

    if (error) throw error;

    container.innerHTML = "";

    if (messages.length === 0) {
      container.innerHTML = '<div class="empty">لا يرغب هذا المستخدم في عرض أي صراحات</div>';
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
  } catch (error) {
    console.error("Error loading messages:", error);
    container.innerHTML =
      '<div class="error"> خطأ في تحميل الصراحات الرجاء، التحقق من اتصالك بالإنترنت...</div>';
  }
}

// دالة لفك التشفير
function simpleDecode(encodedMessage) {
  return encodedMessage.split('').map(c => String.fromCharCode(c.charCodeAt(0) - 3)).join('');
}

// إنشاء عنصر الرسالة
function createMessageElement(msg) {
  const div = document.createElement("div");
  div.className = "message";
  div.dataset.messageId = msg.id;

  const name = msg.profiles?.name || "مجهول";

  function createSenderLink(display, name) {
    return display ? `<a href="send.html?to=${display}">${name}</a>` : name;
  }

  // فك تشفير الرسائل
  const decodedContent = simpleDecode(msg.content);
  const decodedReplyContent = msg.reply_content ? simpleDecode(msg.reply_content) : "لم تقم بعد بالرد";

  div.innerHTML = `
    <div class="reply-container">
      <div class="reply-header">
        <span class="message-sender">${createSenderLink(msg.display, name)}</span>
        <span class="reply-date">${formatDate(msg.created_at)}</span>
      </div>
      <div class="reply-content">${decodedContent}</div>

      <div class="reply">
        <div class="reply-content">${decodedReplyContent}</div>
      </div>
    </div>
  `;
  return div;
}

// دالة تنسيق التاريخ
formatDate();
