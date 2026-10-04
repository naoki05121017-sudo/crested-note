import { PageHeader } from "@/app/components/ui";
import { MutationForm } from "@/app/components/mutation-form";
import { PendingSubmitButton } from "@/app/components/pending-submit-button";
import {
  markAllRead,
  openNotification,
} from "@/app/(app)/notifications/actions";
import { requireAppUser } from "@/lib/auth/session";
import {
  countUnreadNotifications,
  listOwnNotifications,
  notificationMessage,
} from "@/lib/db/animal-notifications";

export const dynamic = "force-dynamic";
export const metadata = { title: "通知" };

export default async function NotificationsPage() {
  const user = await requireAppUser();
  const [items, unread] = await Promise.all([
    listOwnNotifications(user.id),
    countUnreadNotifications(user.id),
  ]);

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-8">
      <PageHeader
        kicker="NOTICE"
        title="通知"
        description="自分の個体へのいいねとコメントです。"
        actions={
          unread > 0 ? (
            <MutationForm action={markAllRead}>
              <PendingSubmitButton pendingLabel="更新中…" className="nc-btn-ghost min-h-11">
                すべて既読
              </PendingSubmitButton>
            </MutationForm>
          ) : null
        }
      />
      <p className="text-sm tabular-nums text-white/45">
        未読 {unread}件
      </p>
      {items.length === 0 ? (
        <p className="text-sm leading-6 text-white/40">まだ通知はありません。</p>
      ) : (
        <ul className="flex min-w-0 flex-col">
          {items.map((item) => (
            <li key={item.id} className="min-w-0 border-b border-white/8">
              <MutationForm action={openNotification}>
                <input type="hidden" name="notificationId" value={item.id} />
                <PendingSubmitButton
                  pendingLabel="開いています…"
                  className="flex min-h-14 w-full min-w-0 items-start gap-3 py-4 text-left"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.isRead ? "bg-white/15" : "nc-tone-blush bg-current"}`}
                    aria-hidden
                  />
                  <span className="min-w-0">
                    <span className={`block text-[15px] leading-6 ${item.isRead ? "text-white/50" : "text-white"}`}>
                      {notificationMessage(item.type, item.actorName, item.animalName)}
                    </span>
                  </span>
                </PendingSubmitButton>
              </MutationForm>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
