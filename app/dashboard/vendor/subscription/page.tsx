"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Crown,
  Pizza,
  RefreshCw,
  Sparkles,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { VendorGuard } from "@/components/vendor-guard"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type MenuItem = {
  _id: string
  vendorId: string
  status: string
  isActive?: boolean
}

type VendorUser = {
  _id: string
  subscriptionPlan?: string
  subscriptionExpiresAt?: string | Date
}

type LoadState = "loading" | "ready" | "error"

const freeFeatures = [
  "Max 3 active menu items",
  "Basic vendor dashboard",
  "Order management",
]

const premiumFeatures = [
  "Unlimited active items",
  "Premium vendor badge",
  "Featured menu placement",
  "All Free features",
]

function isPremiumPlan(vendor?: VendorUser) {
  if (vendor?.subscriptionPlan !== "premium") return false
  if (!vendor.subscriptionExpiresAt) return true
  return new Date(vendor.subscriptionExpiresAt).getTime() > Date.now()
}

function formatDate(value?: string | Date) {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function SubscriptionContent() {
  const router = useRouter()
  const { data: session } = useSession()
  const vendorId = session?.user?.id

  const [vendor, setVendor] = React.useState<VendorUser | undefined>(undefined)
  const [activeItems, setActiveItems] = React.useState(0)
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    if (!vendorId) return

    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const [usersRes, itemsRes] = await Promise.all([
          fetch(`${API_URL}/users`, { signal: controller.signal }),
          fetch(`${API_URL}/menuItems`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!usersRes.ok) throw new Error("Failed to load subscription")

        const users: VendorUser[] = await usersRes.json()
        const items: MenuItem[] = itemsRes?.ok ? await itemsRes.json() : []

        setVendor(users.find((user) => user._id === vendorId))
        setActiveItems(
          items.filter(
            (item) =>
              item.vendorId === vendorId &&
              item.status === "approved" &&
              item.isActive !== false
          ).length
        )
        setStatus("ready")
      } catch {
        if (controller.signal.aborted) return
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [vendorId, attempt])

  const isPremium = isPremiumPlan(vendor)
  const expiresOn = formatDate(vendor?.subscriptionExpiresAt)

  function handleUpgrade() {
    router.push("/payment")
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Button
        nativeButton={false}
        render={<Link href="/dashboard/vendor" />}
        variant="ghost"
        className="mb-4 gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to overview
      </Button>

      <div>
        <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
          Vendor dashboard
        </span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Subscription
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Choose the plan that fits your pizza shop. Upgrade to Premium for
          unlimited items and extra visibility.
        </p>
      </div>

      {status === "loading" ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="rounded-3xl border bg-card p-6">
              <Skeleton className="size-11 rounded-xl" />
              <Skeleton className="mt-4 h-6 w-28" />
              <Skeleton className="mt-2 h-4 w-48" />
              <div className="mt-6 flex flex-col gap-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/5" />
              </div>
              <Skeleton className="mt-8 h-10 w-full" />
            </div>
          ))}
        </div>
      ) : null}

      {status === "error" ? (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <Pizza className="size-6" />
          </span>
          <div>
            <p className="font-semibold">Could not load your subscription</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Please check your connection and try again.
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="gap-2"
          >
            <RefreshCw className="size-4" />
            Try again
          </Button>
        </div>
      ) : null}

      {status === "ready" ? (
        <>
          <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/10 via-card to-rose-500/10 p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  "flex size-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm",
                  isPremium
                    ? "bg-gradient-to-br from-amber-500 to-orange-500"
                    : "bg-gradient-to-br from-slate-500 to-slate-600"
                )}
              >
                {isPremium ? (
                  <BadgeCheck className="size-5" />
                ) : (
                  <Pizza className="size-5" />
                )}
              </span>
              <div>
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Current plan
                </p>
                <p className="mt-0.5 text-lg font-semibold tracking-tight">
                  {isPremium ? "Premium" : "Free"} plan
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isPremium
                    ? expiresOn
                      ? `Renews or expires on ${expiresOn}.`
                      : "Unlimited active menu items and premium benefits are active."
                    : `You have ${activeItems} active item${activeItems === 1 ? "" : "s"}. Free plan allows up to 3 active items.`}
                </p>
              </div>
            </div>

            <span
              className={cn(
                "w-fit rounded-full border px-3 py-1 text-xs font-semibold",
                isPremium
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                  : "border-border bg-muted text-muted-foreground"
              )}
            >
              {isPremium ? "Premium active" : "Free plan"}
            </span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col rounded-3xl border bg-card p-6 shadow-sm sm:p-7">
              <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-slate-500 to-slate-600 text-white shadow-sm">
                <Pizza className="size-5" />
              </span>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight">
                Free
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Everything you need to start selling your pizza.
              </p>

              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {freeFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Check className="size-3.5" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled
                className="mt-8 w-full"
              >
                {isPremium ? "Included in Premium" : "Current plan"}
              </Button>
            </div>

            <div className="relative flex flex-col overflow-hidden rounded-3xl border border-orange-500/40 bg-card p-6 shadow-lg shadow-orange-950/5 sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-orange-500/15 blur-3xl"
              />

              <div className="relative flex items-center justify-between gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                  <Crown className="size-5" />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-700 dark:text-orange-400">
                  <Sparkles className="size-3.5" />
                  Recommended
                </span>
              </div>

              <h2 className="relative mt-4 text-2xl font-semibold tracking-tight">
                Premium
              </h2>
              <p className="relative mt-1 text-sm text-muted-foreground">
                Grow without limits and stand out on PizzaHub.
              </p>

              <ul className="relative mt-6 flex flex-1 flex-col gap-3">
                {premiumFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm">
                    <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Check className="size-3.5" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {isPremium ? (
                <Button
                  type="button"
                  size="lg"
                  disabled
                  className="relative mt-8 w-full gap-2"
                >
                  <BadgeCheck className="size-4" />
                  Premium is active
                </Button>
              ) : (
                <Button
                  type="button"
                  size="lg"
                  onClick={handleUpgrade}
                  className="relative mt-8 w-full gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
                >
                  <Crown className="size-4" />
                  Upgrade to Premium
                </Button>
              )}
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Subscription payments are processed securely. Premium benefits
            activate only after your payment is confirmed.
          </p>
        </>
      ) : null}
    </section>
  )
}

export default function SubscriptionPage() {
  return (
    <VendorGuard>
      <SubscriptionContent />
    </VendorGuard>
  )
}
