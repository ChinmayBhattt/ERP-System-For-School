import { PageHeader } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAnnouncements } from "@/lib/actions/portal";
import { formatDate } from "@/lib/utils/helpers";

export default async function PortalAnnouncementsPage() {
  const announcements = await getAnnouncements(true);

  return (
    <div>
      <PageHeader title="Announcements" description="School updates and notices" />
      <div className="space-y-4">
        {announcements.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground py-8 text-center">
              No announcements yet
            </CardContent>
          </Card>
        ) : (
          announcements.map((a) => (
            <Card key={a.id}>
              <CardHeader>
                <CardTitle className="text-lg">{a.title}</CardTitle>
                <p className="text-muted-foreground text-sm">
                  {a.authorName} · {a.publishedAt ? formatDate(a.publishedAt) : ""}
                </p>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap">{a.content}</p>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
