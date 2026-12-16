"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Crown,
  Pizza,
  PlusCircle,
  RefreshCw,
  Store,
  UtensilsCrossed,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { VendorGuard } from "@/components/vendor-guard"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { OrderType } from "@/types/orderType"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const FREE_PLAN_LIMIT = 3

type MenuItem = {
  _id: string
  vendorId: string
  itemName?: string
  name?: string
  category: string
  price: number
  images?: string[]
  status: string
  isActive?: boolean
}

type VendorUser = {
  _id: string
  subscriptionPlan?: string
  subscriptionExpiresAt?: string | Date
}

type LoadState = "loading" | "ready" | "error"

function isPremiumPlan(vendor?: VendorUser) {
  if (vendor?.subscriptionPlan !== "premium") return false
  if (!vendor.subscriptionExpiresAt) return true
  return new Date(vendor.subscriptionExpiresAt).getTime() > Date.now()
}

const itemBreakdown = [
  { key: "approved", label: "Approved", barClass: "bg-emerald-500" },
  { key: "pending", label: "Pending review", barClass: "bg-amber-500" },
  { key: "rejected", label: "Rejected", barClass: "bg-rose-500" },
] as const

function VendorOverview() {
  const { data: session } = useSession()
  const vendorId = session?.user?.id

  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [orders, setOrders] = React.useState<OrderType[]>([])
  const [vendor, setVendor] = React.useState<VendorUser | undefined>(undefined)
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    if (!vendorId) return

    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const [itemsRes, ordersRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/menuItems`, { signal: controller.signal }),
          fetch(`${API_URL}/order`, { signal: controller.signal }),
          fetch(`${API_URL}/users`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!itemsRes.ok) throw new Error("Failed to load menu items")
        if (!ordersRes.ok) throw new Error("Failed to load orders")

        const allItems: MenuItem[] = await itemsRes.json()
        const allOrders: OrderType[] = await ordersRes.json()
        const users: VendorUser[] = usersRes?.ok ? await usersRes.json() : []

        setMenuItems(allItems.filter((item) => item.vendorId === vendorId))
        setOrders(allOrders.filter((order) => order.vendorId === vendorId))
        setVendor(users.find((user) => user._id === vendorId))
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

  const activeItems = menuItems.filter(
    (item) => item.status === "approved" && item.isActive !== false
  ).length
  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  ).length
  const acceptedOrders = orders.filter(
    (order) => order.status === "accepted"
  ).length
  const itemsTowardLimit = menuItems.filter(
    (item) =>
      (item.status === "approved" || item.status === "pending") &&
      item.isActive !== false
  ).length

  const statCards = [
    {
      label: "Total menu items",
      value: menuItems.length,
      icon: UtensilsCrossed,
      accent: "from-orange-500 to-rose-500",
    },
    {
      label: "Active menu items",
      value: activeItems,
      icon: CheckCircle2,
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Pending orders",
      value: pendingOrders,
      icon: Clock,
      accent: "from-amber-500 to-orange-500",
    },
    {
      label: "Accepted orders",
      value: acceptedOrders,
      icon: ClipboardList,
      accent: "from-sky-500 to-blue-600",
    },
  ]

  const breakdown = itemBreakdown.map((row) => {
    const value = menuItems.filter((item) => item.status === row.key).length
    return {
      ...row,
      value,
      percent:
        menuItems.length > 0 ? (value / menuItems.length) * 100 : 0,
    }
  })

  const planProgress = isPremium
    ? 100
    : Math.min((itemsTowardLimit / FREE_PLAN_LIMIT) * 100, 100)

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
            Vendor dashboard
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Welcome back, {session?.user?.name ?? "Vendor"}
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Manage your menu, review incoming orders and keep your shop running
            smoothly.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href="/dashboard/vendor/add-menu-item" />}
          className="w-fit gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
        >
          <PlusCircle className="size-4" />
          Add menu item
        </Button>
      </div>

      {status === "loading" ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-2xl border bg-card p-5">
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="mt-4 h-8 w-20" />
              <Skeleton className="mt-2 h-4 w-24" />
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
            <p className="font-semibold">Could not load your dashboard</p>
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
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border bg-card p-5 shadow-sm"
              >
                <span
                  className={cn(
                    "flex size-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm",
                    card.accent
                  )}
                >
                  <card.icon className="size-5" />
                </span>
                <p className="mt-4 text-3xl font-semibold tracking-tight">
                  {card.value}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {card.label}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight">
                    Menu item status
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Approval progress of your dishes.
                  </p>
                </div>
                <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  {menuItems.length} total
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-4">
                {breakdown.map((row) => (
                  <div key={row.key}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{row.label}</span>
                      <span className="text-muted-foreground">
                        {row.value} ({Math.round(row.percent)}%)
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          row.barClass
                        )}
                        style={{ width: `${row.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Button
                  nativeButton={false}
                  render={<Link href="/dashboard/vendor/my-menu-item" />}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                >
                  Manage menu
                  <ArrowRight className="size-3.5" />
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/dashboard/vendor/customer-orders" />}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                >
                  View orders
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/10 via-card to-rose-500/10 p-5 shadow-sm sm:p-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl text-white shadow-sm",
                      isPremium
                        ? "bg-gradient-to-br from-amber-500 to-orange-500"
                        : "bg-gradient-to-br from-slate-500 to-slate-600"
                    )}
                  >
                    {isPremium ? (
                      <BadgeCheck className="size-5" />
                    ) : (
                      <Store className="size-5" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-semibold",
                      isPremium
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                        : "border-border bg-muted text-muted-foreground"
                    )}
                  >
                    {isPremium ? "Premium" : "Free"} plan
                  </span>
                </div>

                <h2 className="mt-4 text-lg font-semibold tracking-tight">
                  {isPremium ? "Premium subscription" : "Free subscription"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {isPremium
                    ? "Unlimited active menu items, featured placement and a Premium badge."
                    : `You can publish up to ${FREE_PLAN_LIMIT} active menu items on the Free plan.`}
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      {isPremium
                        ? "Active items"
                        : `${itemsTowardLimit} of ${FREE_PLAN_LIMIT} items used`}
                    </span>
                    <span className="text-muted-foreground">
                      {isPremium ? `${activeItems} live` : `${activeItems} active`}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all",
                        isPremium
                          ? "bg-gradient-to-r from-amber-500 to-orange-500"
                          : itemsTowardLimit >= FREE_PLAN_LIMIT
                            ? "bg-rose-500"
                            : "bg-orange-500"
                      )}
                      style={{ width: `${planProgress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                {!isPremium ? (
                  <Button
                    nativeButton={false}
                    render={
                      <Link href="/dashboard/vendor/subscription" />
                    }
                    className="w-full justify-between gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
                  >
                    <span className="flex items-center gap-2">
                      <Crown className="size-4" />
                      Upgrade to Premium
                    </span>
                    <ArrowRight className="size-4" />
                  </Button>
                ) : null}
                <Button
                  nativeButton={false}
                  render={<Link href="/dashboard/vendor/add-menu-item" />}
                  variant="outline"
                  className="w-full justify-between border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                >
                  Add a new dish
                  <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}

export default function VendorDashboardPage() {
  return (
    <VendorGuard>
      <VendorOverview />
    </VendorGuard>
  )
}
