import { showToast } from "./toast.js";
import { supabase } from "../supabase.js";

function simpleEncode(message) {
  return message
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) + 3))
    .join("");
}

function simpleDecode(encodedMessage) {
  return encodedMessage
    .split("")
    .map((c) => String.fromCharCode(c.charCodeAt(0) - 3))
    .join("");
}

// تهيئة أزرار الرد
export function setupReplyButtons() {
  document.querySelectorAll(".reply-button").forEach((button) => {
    button.addEventListener("click", async (event) => {
      const messageElement = event.target.closest(".message");
      const messageId = messageElement.dataset.messageId;
      const messageDate =
        messageElement.querySelector(".message-date").textContent;

      // جلب الرسالة الأصلية من قاعدة البيانات لفك تشفيرها
      const { data, error } = await supabase
        .from("messages")
        .select("content")
        .eq("id", messageId)
        .single();

      if (error || !data) {
        showToast("فشل في تحميل الرسالة الأصلية", "error");
        return;
      }

      const decodedOriginal = simpleDecode(data.content);
      createReplyPopup(messageId, decodedOriginal, messageDate);
    });
  });
}

async function createReplyPopup(messageId, originalMessage, messageDate) {
  const modal = document.getElementById("replyModal");
  const originalMsgBox = modal.querySelector(".original-message-text");
  const editor = document.getElementById("message");
  //const charCounter = modal.querySelector(".char-counter");

  // إعداد البيانات الأساسية
  modal.dataset.messageId = messageId;
  modal.dataset.messageDate = messageDate;
  originalMsgBox.innerHTML = originalMessage;
  editor.innerHTML = "";

  try {
    editor.setAttribute("data-placeholder", "اكتب ردك هنا...");
    const replies = await loadReplies(messageId);

    // بعد تحميل الرسائل، فعل الإيموجي
    twemoji.parse(document.getElementById("messages"), {
      base: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/",
      folder: "svg",
      ext: ".svg",
    });

    if (replies.length > 0) {
      editor.innerHTML = replies[0].content;
      //const remaining = 500 - editor.innerText.length;
      //charCounter.textContent = `${remaining} أحرف متبقية`;
    }
  } catch (error) {
    showToast("فشل في تحميل الرد", "error");
    console.error("خطأ أثناء تحميل الرد:", error);
  }

  /* عداد الأحرف
  editor.addEventListener("input", () => {
    const remaining = 500 - editor.innerText.length;
    charCounter.textContent = `${remaining} أحرف متبقية`;
  });*/

  // زر الإرسال
  const oldButton = document.getElementById("sendReplyButton");
  const newButton = oldButton.cloneNode(true);
  oldButton.parentNode.replaceChild(newButton, oldButton);

  newButton.addEventListener("click", async () => {
    const replyContent = editor.innerHTML.trim();
    const encodedReply = simpleEncode(replyContent);
    const id = modal.dataset.messageId;

    if (!replyContent || replyContent === "<br>") {
      return showToast("لا يمكن إرسال رد فارغ", "error");
    }

    try {
      const { error } = await supabase
        .from("messages")
        .update({ reply_content: encodedReply })
        .eq("id", id);

      if (error) throw error;

      showToast("تم إرسال الرد بنجاح", "success");
      setTimeout(() => {
        modal.style.display = "none";
      }, 700);

      const replyElement = document.querySelector(
        `.message[data-message-id="${id}"] .reply-content`
      );
      if (replyElement) {
        replyElement.innerHTML = replyContent; // ✅ عرض مفكك التشفير مباشرة

        // إعادة تفعيل الإيموجي في الرد
        twemoji.parse(replyElement, {
          base: "https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/",
          folder: "svg",
          ext: ".svg",
        });
      }
    } catch (err) {
      showToast("حدث خطأ أثناء إرسال الرد", "error");
    }
  });

  // زر الإغلاق
  const closeBtn = modal.querySelector(".close-reply");
  if (closeBtn) closeBtn.onclick = () => (modal.style.display = "none");

  modal.style.display = "flex";
}

async function loadReplies(messageId) {
  const { data, error } = await supabase
    .from("messages")
    .select("reply_content")
    .eq("id", messageId)
    .not("reply_content", "is", null);

  if (error) throw error;

  return data.map((item) => ({
    content: simpleDecode(item.reply_content), // ✅ فك التشفير
  }));
}
