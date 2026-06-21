import { PageHeader } from "@/components/layout/dashboard-shell";
import { AnnouncementsManagement } from "@/components/modules/announcements-management";
import { getAnnouncements } from "@/lib/actions/portal";

export default async function AnnouncementsPage() {
  const announcements = await getAnnouncements(false);

  return (
    <div>
      <PageHeader title="Announcements" description="Post updates for parents and students" />
      <AnnouncementsManagement announcements={announcements} />
    </div>
  );
}
