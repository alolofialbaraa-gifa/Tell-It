// supabase-auth-guard.js
import { supabase } from '../supabase.js';

let cachedUser = null;

/**
 * يحصل على المستخدم الحالي من الجلسة المحلية أو الكاش
 * حتى لو كان الجهاز أوفلاين
 */
export async function getCachedUser() {
  if (cachedUser !== null) return cachedUser;

  const { data: { session }, error } = await supabase.auth.getSession();

  if (error) {
    console.error('⚠️ فشل في الحصول على الجلسة:', error);
    return null;
  }

  if (!session || !session.user) return null;

  cachedUser = session.user;
  return cachedUser;
}

/**
 * يمنع دخول المستخدمين المسجلين إلى صفحات مثل login أو register
 */
export async function redirectIfLoggedIn(redirectTo = 'index.html') {
  const user = await getCachedUser();
  if (user) {
    console.log('✅ المستخدم مسجل دخول، تحويل إلى:', redirectTo);
    window.location.href = redirectTo;
  }
}

/**
 * يمنع دخول الزوار (غير المسجلين) إلى صفحات خاصة
 */
export async function redirectIfNotLoggedIn(redirectTo = 'login.html') {
  const user = await getCachedUser();
  if (!user) {
    console.warn('🚫 لم يتم تسجيل الدخول، تحويل إلى:', redirectTo);
    window.location.href = redirectTo;
  }
}

/**
 * تحديث المستخدم الحالي في الكاش
 * يُستخدم بعد تسجيل الدخول بنجاح
 */
export function updateCachedUser(user) {
  cachedUser = user;
}

/**
 * تصفير الكاش بعد تسجيل الخروج
 */
export function clearCachedUser() {
  cachedUser = null;
}

/**
 * التحقق من صلاحية الجلسة عند عودة الاتصال بالإنترنت (اختياري)
 */
export function verifySessionWhenOnline() {
  window.addEventListener('online', async () => {
    console.log('🔌 تم الاتصال بالإنترنت، التحقق من الجلسة...');
    const session = await supabase.auth.getSession();
    if (!session.data.session) {
      clearCachedUser();
      window.location.reload(); // أو إعادة التوجيه لصفحة login
    }
  });
}
