// Supabase auth lives only in the (offline) student portal, not in the public site bundle.
import { AuthProvider } from "@/lib/auth";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AuthProvider>{children}</AuthProvider>;
}
