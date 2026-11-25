import type { Metadata } from "next";
import { Workspace } from "@/components/workspace";
import { VideoStoreProvider } from "@/components/video-store-provider";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Studio",
  robots: { index: false, follow: false },
};

export default async function StudioPage() {
  const user = await getCurrentUser();
  return (
    <VideoStoreProvider key={user?.id ?? "guest"}>
      <Workspace email={user ? user.email || "Your account" : null} />
    </VideoStoreProvider>
  );
}
