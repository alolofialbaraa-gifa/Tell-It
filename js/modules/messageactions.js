import { supabase } from "../supabase.js";
import { showToast } from "./toast.js";

export async function deleteMessage(messageId) {
  try {
    const modal = document.getElementById("deleteModal");
    modal.style.display = "flex";

    const confirmDelete = await new Promise((resolve) => {
      document.querySelector(".confirm-delete").onclick = () => resolve(true);
      document.querySelector(".cancel-delete").onclick = () => resolve(false);
    });

    modal.style.display = "none";
    if (!confirmDelete) return;

    const { error } = await supabase.from("messages").delete().eq("id", messageId);
    if (error) throw error;

    const el = document.querySelector(`.message[data-message-id="${messageId}"]`);
    if (el) el.remove();

    showToast("تم حذف الرسالة", "success");
  } catch (error) {
    console.error("Error deleting message:", error);
    showToast("حدث خطأ أثناء حذف الرسالة", "error");
  }
}

export async function reportMessage(messageId) {
  try {
    const modal = document.getElementById("reportModal");
    const customReasonContainer = document.getElementById("customReasonContainer");
    const customReasonInput = document.getElementById("customReasonInput");
    const submitCustomReason = document.getElementById("submitCustomReason");
    const cancelBtn = document.querySelector(".cancel-report");

    modal.style.display = "flex";
    customReasonContainer.style.display = "none";
    customReasonInput.value = "";

    const reason = await new Promise((resolve) => {
      document.querySelectorAll(".report-option").forEach((option) => {
        option.onclick = () => {
          const selected = option.dataset.reason;
          if (selected === "other") {
            customReasonContainer.style.display = "flex";
            submitCustomReason.onclick = () => {
              const custom = customReasonInput.value.trim();
              if (custom.length < 3) {
                showToast("الرجاء كتابة سبب واضح", "error");
              } else resolve(custom);
            };
          } else resolve(selected);
        };
      });
      cancelBtn.onclick = () => resolve(null);
    });

    modal.style.display = "none";
    if (!reason) return;

    const { error } = await supabase
      .from("reported_messages")
      .insert([{ message_id: messageId, reason }]);

    if (error) throw error;

    showToast("تم الإبلاغ عن الرسالة بنجاح", "success");
  } catch (error) {
    console.error("Error reporting message:", error);
    showToast("حدث خطأ أثناء الإبلاغ عن الرسالة", "error");
  }
}
