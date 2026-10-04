"use server";

import { actionError, actionOk, revalidateApp } from "@/app/components/action-result";
import { requireAppUser } from "@/lib/auth/session";
import { textField } from "@/lib/db/form";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/db/animal-notifications";

export async function openNotification(formData: FormData) {
  const id = textField(formData, "notificationId");
  try {
    const user = await requireAppUser();
    const href = await markNotificationRead(user.id, id);
    revalidateApp("/notifications", "/settings");
    return actionOk(href);
  } catch (error) {
    return actionError(error, "通知を開けませんでした。");
  }
}

export async function markAllRead() {
  try {
    const user = await requireAppUser();
    await markAllNotificationsRead(user.id);
  } catch (error) {
    return actionError(error, "既読にできませんでした。");
  }
  revalidateApp("/notifications", "/settings");
  return actionOk();
}
