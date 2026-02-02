export function setupDropdowns(deleteMessage, reportMessage) {
  // إغلاق القوائم عند النقر خارجها
  document.addEventListener("click", (event) => {
    if (
      !event.target.closest(".dropdown") &&
      !event.target.closest(".menu-button")
    ) {
      closeAllDropdowns();
    }
  });

  // فتح القائمة عند الضغط على الزر
  document.querySelectorAll(".menu-button").forEach((button) => {
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      const dropdown =
        e.currentTarget.parentElement.querySelector(".dropdown-content");

      if (dropdown) {
        toggleDropdown(dropdown);

        // ضبط الموضع حسب المساحة المتوفرة
        const rect = dropdown.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;

        if (spaceBelow < 150 && spaceAbove > 150) {
          dropdown.style.top = "auto";
          dropdown.style.bottom = "100%";
        } else {
          dropdown.style.top = "100%";
          dropdown.style.bottom = "auto";
        }
      }
    });
  });

  // التبليغ أو الحذف
  document.addEventListener("click", (e) => {
    const target = e.target;
    const messageId = target.dataset.messageId;
    if (target.classList.contains("report-btn")) {
      reportMessage(messageId);
      closeAllDropdowns();
    }

    if (target.classList.contains("delete-btn")) {
      deleteMessage(messageId);
      closeAllDropdowns();
    }

    if (target.classList.contains("delete-button")) {
      deleteMessage(messageId);
    }
  });
}

function toggleDropdown(dropdown) {
  closeAllDropdowns();
  dropdown.classList.toggle("show");
}

function closeAllDropdowns() {
  document.querySelectorAll(".dropdown-content").forEach((dropdown) => {
    dropdown.classList.remove("show");
    dropdown.style.top = "";
    dropdown.style.bottom = "";
  });
}
