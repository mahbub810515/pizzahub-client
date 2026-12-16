"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  Pizza,
  ReceiptText,
  RefreshCw,
  Store,
  XCircle,
} from "lucide-react"

import { AdminGuard } from "@/components/admin-guard"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type Transaction = {
  _id: string
  vendorId: string
  plan?: string
  amount?: number
  currency?: string
  stripeSessionId?: string
  stripeSubscriptionId?: string
  status?: string
  createdAt?: string | Date
}

type Vendor = {
  _id: string
  name?: string
  email?: string
  businessName?: string
}

type LoadState = "loading" | "ready" | "error"
type StatusGroup = "success" | "pending" | "failed" | "other"

const groupStyles: Record<StatusGroup, string> = {
  success:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  failed:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  other: "border-border bg-muted text-muted-foreground",
}

function statusGroup(status?: string): StatusGroup {
  const value = (status ?? "").toLowerCase()

  if (["paid", "succeeded", "success", "completed", "active"].includes(value)) {
    return "success"
  }
  if (["pending", "processing"].includes(value)) {
    return "pending"
  }
  if (
    ["failed", "expired", "declined", "canceled", "cancelled"].includes(value)
  ) {
    return "failed"
  }
  return "other"
}

function statusLabel(status?: string) {
  if (!status) return "Unknown"
  return status.charAt(0).toUpperCase() + status.slice(1)
}

function timeValue(value?: string | Date) {
  if (!value) return 0
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function formatDate(value?: string | Date) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function amountLabel(amount?: number, currency?: string) {
  if (typeof amount !== "number") return "—"

  const code = (currency || "USD").toUpperCase()

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
    }).format(amount)
  } catch {
    return `${code} ${amount.toLocaleString()}`
  }
}

function StatusBadge({ status }: { status?: string }) {
  const group = statusGroup(status)

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        groupStyles[group]
      )}
    >
      {statusLabel(status)}
    </span>
  )
}

function TransactionsContent() {
  const [transactions, setTransactions] = React.useState<Transaction[]>([])
  const [vendors, setVendors] = React.useState<Record<string, Vendor>>({})
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [statusFilter, setStatusFilter] = React.useState("all")

  React.useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const [txRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/transactions`, { signal: controller.signal }),
          fetch(`${API_URL}/users`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!txRes.ok) throw new Error("Failed to load transactions")

        const allTransactions: Transaction[] = await txRes.json()
        const users: Vendor[] = usersRes?.ok ? await usersRes.json() : []

        setVendors(Object.fromEntries(users.map((user) => [user._id, user])))
        setTransactions(
          allTransactions.sort(
            (a, b) => timeValue(b.createdAt) - timeValue(a.createdAt)
          )
        )
        setStatus("ready")
      } catch {
        if (controller.signal.aborted) return
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [attempt])

  const summary = React.useMemo(() => {
    return {
      total: transactions.length,
      success: transactions.filter(
        (transaction) => statusGroup(transaction.status) === "success"
      ).length,
      pending: transactions.filter(
        (transaction) => statusGroup(transaction.status) === "pending"
      ).length,
      failed: transactions.filter(
        (transaction) => statusGroup(transaction.status) === "failed"
      ).length,
    }
  }, [transactions])

  const statusFilters = React.useMemo(() => {
    const unique = Array.from(
      new Set(
        transactions.map((transaction) =>
          (transaction.status ?? "unknown").toLowerCase()
        )
      )
    ).sort()

    return [
      { value: "all", label: "All", count: transactions.length },
      ...unique.map((value) => ({
        value,
        label: statusLabel(value),
        count: transactions.filter(
          (transaction) =>
            (transaction.status ?? "unknown").toLowerCase() === value
        ).length,
      })),
    ]
  }, [transactions])

  const filteredTransactions = React.useMemo(() => {
    if (statusFilter === "all") return transactions

    return transactions.filter(
      (transaction) =>
        (transaction.status ?? "unknown").toLowerCase() === statusFilter
    )
  }, [transactions, statusFilter])

  const summaryCards = [
    {
      label: "Total transactions",
      value: summary.total,
      icon: ReceiptText,
      accent: "from-orange-500 to-rose-500",
    },
    {
      label: "Successful",
      value: summary.success,
      icon: CheckCircle2,
      accent: "from-emerald-500 to-teal-500",
    },
    {
      label: "Pending",
      value: summary.pending,
      icon: Clock,
      accent: "from-amber-500 to-orange-500",
    },
    {
      label: "Failed",
      value: summary.failed,
      icon: XCircle,
      accent: "from-rose-500 to-red-600",
    },
  ]

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Button
        nativeButton={false}
        render={<Link href="/dashboard/admin" />}
        variant="ghost"
        className="mb-4 gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to overview
      </Button>

      <div>
        <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
          Admin dashboard
        </span>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Transactions
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          View vendor subscription payments and their confirmation status.
        </p>
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-orange-500/25 bg-orange-500/5 p-4 text-sm">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
          <Lock className="size-4" />
        </span>
        <div>
          <p className="font-semibold">Read-only payment records</p>
          <p className="mt-0.5 text-muted-foreground">
            For security, admins cannot edit payment amounts or statuses.
            Transactions are updated only through verified Stripe events.
          </p>
        </div>
      </div>

      {status === "loading" ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <Pizza className="size-6" />
          </span>
          <div>
            <p className="font-semibold">Could not load transactions</p>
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
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryCards.map((card) => (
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

          {transactions.length > 0 ? (
            <div className="mt-6 flex flex-wrap gap-2">
              {statusFilters.map((option) => {
                const isActive = statusFilter === option.value

                return (
                  <Button
                    key={option.value}
                    type="button"
                    size="sm"
                    variant={isActive ? "default" : "outline"}
                    onClick={() => setStatusFilter(option.value)}
                    className={cn(
                      "gap-1.5",
                      isActive &&
                        "bg-gradient-to-r from-orange-500 to-rose-500 text-white hover:from-orange-500/90 hover:to-rose-500/90"
                    )}
                  >
                    {option.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-xs",
                        isActive ? "bg-white/20" : "bg-muted"
                      )}
                    >
                      {option.count}
                    </span>
                  </Button>
                )
              })}
            </div>
          ) : null}

          {transactions.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <CreditCard className="size-6" />
              </span>
              <div>
                <p className="font-semibold">No transactions yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Vendor subscription payments will appear here once processed.
                </p>
              </div>
            </div>
          ) : null}

          {transactions.length > 0 && filteredTransactions.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
              <div>
                <p className="font-semibold">
                  No transactions with this status
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different payment status filter.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusFilter("all")}
              >
                Show all transactions
              </Button>
            </div>
          ) : null}

          {filteredTransactions.length > 0 ? (
            <div className="mt-4 flex flex-col gap-3">
              {filteredTransactions.map((transaction) => {
                const vendor = vendors[transaction.vendorId]
                const vendorName =
                  vendor?.businessName ?? vendor?.name ?? "Unknown vendor"

                return (
                  <article
                    key={transaction._id}
                    className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm">
                      <Store className="size-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold tracking-tight">
                          {vendorName}
                        </h2>
                        <span className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-xs font-semibold text-orange-700 capitalize dark:text-orange-400">
                          {transaction.plan ?? "—"}
                        </span>
                        <StatusBadge status={transaction.status} />
                      </div>
                      {vendor?.email ? (
                        <p className="mt-1 truncate text-sm text-muted-foreground">
                          {vendor.email}
                        </p>
                      ) : null}
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CalendarDays className="size-3.5 shrink-0" />
                        {formatDate(transaction.createdAt)}
                        {transaction.stripeSessionId ? (
                          <>
                            <span className="text-muted-foreground/50">·</span>
                            <span className="truncate font-mono">
                              {transaction.stripeSessionId}
                            </span>
                          </>
                        ) : null}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Amount
                      </p>
                      <p className="mt-0.5 text-lg font-semibold tracking-tight text-orange-600 dark:text-orange-400">
                        {amountLabel(transaction.amount, transaction.currency)}
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}

export default function AdminTransactionsPage() {
  return (
    <AdminGuard>
      <TransactionsContent />
    </AdminGuard>
  )
}
