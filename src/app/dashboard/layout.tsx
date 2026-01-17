"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { useAuth } from "@/providers/auth-provider";
import { PageLoading } from "@/components/common/loading";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.push("/login");
      } else if (user.role !== "kitchen") {
        router.push("/browse");
      }
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <PageLoading />
      </div>
    );
  }

  if (!user || user.role !== "kitchen") {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      {children}
    </div>
  );
}