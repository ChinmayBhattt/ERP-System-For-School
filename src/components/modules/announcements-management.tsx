"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createAnnouncement } from "@/lib/actions/portal";
import { formatDate } from "@/lib/utils/helpers";

type Announcement = {
  id: string;
  title: string;
  content: string;
  publishedAt: Date | null;
  authorName: string | null;
};

export function AnnouncementsManagement({
  announcements,
}: {
  announcements: Announcement[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Post Announcement</CardTitle></CardHeader>
        <CardContent>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              startTransition(async () => {
                try {
                  await createAnnouncement({
                    title: form.get("title") as string,
                    content: form.get("content") as string,
                  });
                  toast.success("Announcement posted");
                  e.currentTarget.reset();
                  router.refresh();
                } catch {
                  toast.error("Failed to post announcement");
                }
              });
            }}
          >
            <Input name="title" placeholder="Title" required />
            <Textarea name="content" placeholder="Content" rows={4} required />
            <Button type="submit" disabled={isPending}>Publish</Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {announcements.map((a) => (
          <Card key={a.id}>
            <CardHeader>
              <CardTitle className="text-lg">{a.title}</CardTitle>
              <p className="text-muted-foreground text-sm">
                {a.authorName} · {a.publishedAt ? formatDate(a.publishedAt) : ""}
              </p>
            </CardHeader>
            <CardContent>
              <p className="text-sm whitespace-pre-wrap">{a.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
