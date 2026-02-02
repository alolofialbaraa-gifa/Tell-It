// تنسيق التاريخ
export function formatDate(dateString) {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000); // الفرق بالثواني

    if (diff < 60) return "الآن";

    const minutes = Math.floor(diff / 60);
    const hours = Math.floor(diff / 3600);
    const days = Math.floor(diff / 86400);
    const weeks = Math.floor(diff / 604800);
    const months = Math.floor(diff / 2592000);
    const years = Math.floor(diff / 31536000);

    if (minutes < 60) return `قبل ${arabicPlural(minutes, "دقيقة")}`;
    if (hours < 24) return `قبل ${arabicPlural(hours, "ساعة")}`;
    if (days < 7) return `قبل ${arabicPlural(days, "يوم")}`;
    if (weeks < 4) return `قبل ${arabicPlural(weeks, "أسبوع")}`;
    if (months < 12) return `قبل ${arabicPlural(months, "شهر")}`;
    return `قبل ${arabicPlural(years, "سنة")}`;
  } catch (error) {
    console.error("Error formatting date:", error);
    return dateString;
  }
}

function arabicPlural(n, unit) {
  if (n === 1) return ` ${unit} واحدة`;

  if (n === 2) return ` ${dualForm(unit)}`;

  if (n >= 3 && n <= 10) return ` ${n} ${pluralForm(unit)}`;

  return ` ${n} ${unit}`;
}

function dualForm(unit) {
  switch (unit) {
    case "دقيقة": return "دقيقتين";
    case "ساعة": return "ساعتين";
    case "يوم": return "يومين";
    case "أسبوع": return "أسبوعين";
    case "شهر": return "شهرين";
    case "سنة": return "سنتين";
    default: return unit + "ين"; // fallback
  }
}

function pluralForm(unit) {
  switch (unit) {
    case "دقيقة": return "دقائق";
    case "ساعة": return "ساعات";
    case "يوم": return "أيام";
    case "أسبوع": return "أسابيع";
    case "شهر": return "أشهر";
    case "سنة": return "سنوات";
    default: return unit + "ات";
  }
}