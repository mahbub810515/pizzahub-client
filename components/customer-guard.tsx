"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

import { useSession } from "@/lib/auth-client"

export function CustomerGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { data: session, isPending } = useSession()
  const role = session?.user?.role

  React.useEffect(() => {
    if (isPending) return

    if (!session?.user) {
      router.replace(
        `/sign-in?callbackUrl=${encodeURIComponent(pathname ?? "/dashboard/customer")}`
      )
      return
    }

    if (role !== "customer") {
      router.replace(
        role === "admin"
          ? "/dashboard/admin"
          : role === "vendor"
            ? "/dashboard/vendor"
            : "/"
      )
    }
  }, [isPending, session, role, router, pathname])

  if (isPending || !session?.user || role !== "customer") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="size-6 animate-spin text-orange-500" />
        <p className="text-sm">Checking your account...</p>
      </div>
    )
  }

  return <>{children}</>
}
