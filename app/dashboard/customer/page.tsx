"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Pizza,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { CustomerGuard } from "@/components/customer-guard"
import { Skeleton } from "@/components/ui/skeleton"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { OrderType } from "@/types/orderType"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type LoadState = "loading" | "ready" | "error"

const breakdownRows = [
  { key: "pending", label: "Pending", barClass: "bg-amber-500" },
  { key: "accepted", label: "Accepted", barClass: "bg-emerald-500" },
  { key: "rejected", label: "Rejected", barClass: "bg-rose-500" },
  { key: "cancelled", label: "Cancelled", barClass: "bg-muted-foreground/40" },
] as const

function CustomerOverview() {
  const { data: session } = useSession()
  const customerId = session?.user?.id

  const [orders, setOrders] = React.useState<OrderType[]>([])
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    if (!customerId) return

    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const response = await fetch(`${API_URL}/order`, {
          signal: controller.signal,
        })

        if (!response.ok) throw new Error("Failed to load orders")

        const allOrders: OrderType[] = await response.json()
        setOrders(allOrders.filter((order) => order.customerId === customerId))
        setStatus("ready")
      } catch {
        if (controller.signal.aborted) return
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [customerId, attempt])

  const counts = React.useMemo(() => {
    return {
      total: orders.length,
      pending: orders.filter((order) => order.status === "pending").length,
      accepted: orders.filter((order) => order.status === "accepted").length,
      rejected: orders.filter((order) => order.status === "rejected").length,
      cancelled: orders.filter((order) => order.status === "cancelled").length,
    }
  }, [orders])

  const statCards = [
    {
      label: "Total orders",
      value: counts.total,
      icon: ShoppingBag,
      accent: "from-orange-500 to-rose-500",
    },
    {
      label: "Pending",
      value: counts.pending,
      icon: Clock,
      accent: "from-amber-500 to-orange-500",
    },
    {
      label: "Accepted",
      value: counts.accepted,
      icon: CheckCircle2,
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Rejected",
      value: counts.rejected,
      icon: XCircle,
      accent: "from-rose-500 to-red-600",
    },
  ]

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
            Customer dashboard
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Welcome back, {session?.user?.name ?? "Pizza lover"}
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Track your orders and see what is cooking at a glance.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href="/menu" />}
          className="w-fit gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
        >
          <Pizza className="size-4" />
          Order pizza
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
            <p className="font-semibold">Could not load your orders</p>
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
                    Order breakdown
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Status of all your orders.
                  </p>
                </div>
                <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  {counts.total} total
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-4">
                {breakdownRows.map((row) => {
                  const value = counts[row.key]
                  const percent =
                    counts.total > 0 ? (value / counts.total) * 100 : 0

                  return (
                    <div key={row.key}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{row.label}</span>
                        <span className="text-muted-foreground">
                          {value} ({Math.round(percent)}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            row.barClass
                          )}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/10 via-card to-rose-500/10 p-5 shadow-sm sm:p-6">
              <div>
                <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm">
                  <ShoppingBag className="size-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">
                  {counts.pending > 0
                    ? `${counts.pending} order${counts.pending === 1 ? "" : "s"} waiting`
                    : "No pending orders"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  View the full history, check delivery details and cancel
                  pending orders from My Orders.
                </p>
              </div>

              <Button
                nativeButton={false}
                render={<Link href="/dashboard/customer/my-orders" />}
                variant="outline"
                className="w-full justify-between border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
              >
                Go to My Orders
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}

export default function CustomerDashboardPage() {
  return (
    <CustomerGuard>
      <CustomerOverview />
    </CustomerGuard>
  )
}
