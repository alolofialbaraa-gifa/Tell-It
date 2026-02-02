// checkBan.js
import { supabase } from "../supabase.js";

export async function checkBanStatus() {
  const { data: { user } } = await supabase.auth.getUser();

  // إذا لم يوجد مستخدم
  if (!user) {
    return { status: "not_logged_in" };
  }

  const { data: banData, error: banError } = await supabase
    .from("banned_devices")
    .select("reason, banned_at")
    .eq("user_id", user.id)
    .maybeSingle();

  if (banError) {
    return { status: "error", error: banError.message };
  }

  if (banData) {
    return {
      status: "banned",
      reason: banData.reason,
      time: banData.banned_at,
    };
  }

  return {
    status: "allowed",
    userId: user.id,
  };
}
