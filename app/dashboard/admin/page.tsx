"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  Clock,
  CreditCard,
  Pizza,
  RefreshCw,
  Store,
  UserRound,
  Users,
  UtensilsCrossed,
} from "lucide-react"

import { AdminGuard } from "@/components/admin-guard"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type User = {
  _id: string
  role?: string
}

type MenuItem = {
  _id: string
  status: string
}

type Transaction = {
  _id: string
}

type LoadState = "loading" | "ready" | "error"

const roleBreakdownRows = [
  {
    key: "vendor",
    countKey: "vendors",
    label: "Vendors",
    barClass: "bg-orange-500",
  },
  {
    key: "customer",
    countKey: "customers",
    label: "Customers",
    barClass: "bg-sky-500",
  },
  {
    key: "admin",
    countKey: "admins",
    label: "Admins",
    barClass: "bg-violet-500",
  },
] as const

function AdminOverview() {
  const { data: session } = useSession()

  const [users, setUsers] = React.useState<User[]>([])
  const [menuItems, setMenuItems] = React.useState<MenuItem[]>([])
  const [transactions, setTransactions] = React.useState<Transaction[]>([])
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const [usersRes, itemsRes, txRes] = await Promise.all([
          fetch(`${API_URL}/users`, { signal: controller.signal }),
          fetch(`${API_URL}/menuItems`, { signal: controller.signal }),
          fetch(`${API_URL}/transactions`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!usersRes.ok) throw new Error("Failed to load users")
        if (!itemsRes.ok) throw new Error("Failed to load menu items")

        const allUsers: User[] = await usersRes.json()
        const allItems: MenuItem[] = await itemsRes.json()
        const allTransactions: Transaction[] = txRes?.ok
          ? await txRes.json()
          : []

        setUsers(allUsers)
        setMenuItems(allItems)
        setTransactions(allTransactions)
        setStatus("ready")
      } catch {
        if (controller.signal.aborted) return
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [attempt])

  const counts = React.useMemo(() => {
    return {
      users: users.length,
      vendors: users.filter((user) => user.role === "vendor").length,
      customers: users.filter((user) => user.role === "customer").length,
      admins: users.filter((user) => user.role === "admin").length,
      menuItems: menuItems.length,
      pendingItems: menuItems.filter((item) => item.status === "pending")
        .length,
      transactions: transactions.length,
    }
  }, [users, menuItems, transactions])

  const statCards = [
    {
      label: "Total registered users",
      value: counts.users,
      icon: Users,
      accent: "from-orange-500 to-rose-500",
    },
    {
      label: "Total vendors",
      value: counts.vendors,
      icon: Store,
      accent: "from-violet-500 to-purple-600",
    },
    {
      label: "Total customers",
      value: counts.customers,
      icon: UserRound,
      accent: "from-sky-500 to-blue-600",
    },
    {
      label: "Total menu items",
      value: counts.menuItems,
      icon: UtensilsCrossed,
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Pending menu items",
      value: counts.pendingItems,
      icon: Clock,
      accent: "from-amber-500 to-orange-500",
    },
    {
      label: "Total transactions",
      value: counts.transactions,
      icon: CreditCard,
      accent: "from-fuchsia-500 to-pink-600",
    },
  ]

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
            Admin dashboard
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Welcome back, {session?.user?.name ?? "Admin"}
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Monitor users, review menu items and keep an eye on platform
            activity.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href="/dashboard/admin/menu-item" />}
          className="w-fit gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
        >
          <Clock className="size-4" />
          Review pending items
        </Button>
      </div>

      {status === "loading" ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="rounded-2xl border bg-card p-5">
              <Skeleton className="size-10 rounded-xl" />
              <Skeleton className="mt-4 h-8 w-20" />
              <Skeleton className="mt-2 h-4 w-28" />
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
            <p className="font-semibold">Could not load dashboard data</p>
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
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                    User breakdown
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Registered accounts by role.
                  </p>
                </div>
                <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
                  {counts.users} total
                </span>
              </div>

              <div className="mt-6 flex flex-col gap-4">
                {roleBreakdownRows.map((row) => {
                  const value = counts[row.countKey]
                  const percent =
                    counts.users > 0 ? (value / counts.users) * 100 : 0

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

              <div className="mt-6 flex flex-wrap gap-2">
                <Button
                  nativeButton={false}
                  render={<Link href="/dashboard/admin/manage-users" />}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                >
                  Manage users
                  <ArrowRight className="size-3.5" />
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/dashboard/admin/menu-item" />}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                >
                  Manage menu items
                  <ArrowRight className="size-3.5" />
                </Button>
                <Button
                  nativeButton={false}
                  render={<Link href="/dashboard/admin/transactions" />}
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                >
                  Transactions
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-orange-500/20 bg-gradient-to-br from-orange-500/10 via-card to-rose-500/10 p-5 shadow-sm sm:p-6">
              <div>
                <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                  <Clock className="size-5" />
                </span>
                <h2 className="mt-4 text-lg font-semibold tracking-tight">
                  {counts.pendingItems > 0
                    ? `${counts.pendingItems} item${counts.pendingItems === 1 ? "" : "s"} awaiting review`
                    : "All caught up"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {counts.pendingItems > 0
                    ? "Approve or reject pending submissions so customers can see them."
                    : "There are no pending menu items right now."}
                </p>
              </div>

              <Button
                nativeButton={false}
                render={<Link href="/dashboard/admin/menu-item" />}
                variant="outline"
                className="w-full justify-between border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
              >
                {counts.pendingItems > 0 ? "Review now" : "Open menu items"}
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}

export default function AdminDashboardPage() {
  return (
    <AdminGuard>
      <AdminOverview />
    </AdminGuard>
  )
}
