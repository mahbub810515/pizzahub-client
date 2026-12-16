"use client"

import Link from "next/link"
import { Ban } from "lucide-react"

import { Button } from "@/components/ui/button"

export function AccountBlocked() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <Ban className="size-6" />
      </span>
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          Account blocked
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your account has been blocked by an administrator. Please contact
          PizzaHub support if you think this is a mistake.
        </p>
      </div>
      <Button
        nativeButton={false}
        render={<Link href="/" />}
        variant="outline"
      >
        Back to home
      </Button>
    </div>
  )
}
