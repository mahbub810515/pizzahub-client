"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Pizza,
  RefreshCw,
  UserRound,
  X,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { VendorGuard } from "@/components/vendor-guard"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import type { OrderStatus, OrderType } from "@/types/orderType"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type MenuItem = {
  _id: string
  itemName?: string
  name?: string
  category?: string
  price?: number
  images?: string[]
}

type Customer = {
  _id: string
  name?: string
  email?: string
  image?: string
}

type LoadState = "loading" | "ready" | "error"
type OrderFilter = "all" | OrderStatus
type Decision = "accepted" | "rejected"

const statusStyles: Record<OrderStatus, string> = {
  pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  accepted:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  rejected:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  cancelled: "border-border bg-muted text-muted-foreground",
}

const statusLabels: Record<OrderStatus, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
  cancelled: "Cancelled",
}

const filterOptions: { value: OrderFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
]

function getName(item?: MenuItem) {
  return item?.itemName ?? item?.name ?? "Menu item"
}

function priceLabel(price?: number) {
  if (typeof price !== "number") return null
  return `৳${price.toLocaleString()}`
}

function timeValue(value?: string | Date) {
  if (!value) return 0
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

function formatDate(value?: string | Date) {
  if (!value) return "—"

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number)
    return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

function initials(name?: string) {
  if (!name) return "C"
  const parts = name.trim().split(/\s+/).slice(0, 2)
  const value = parts.map((part) => part[0]?.toUpperCase() ?? "").join("")
  return value || "C"
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        statusStyles[status] ?? statusStyles.cancelled
      )}
    >
      {statusLabels[status] ?? status}
    </span>
  )
}

function CustomerOrdersContent() {
  const { data: session } = useSession()
  const vendorId = session?.user?.id

  const [orders, setOrders] = React.useState<OrderType[]>([])
  const [items, setItems] = React.useState<Record<string, MenuItem>>({})
  const [customers, setCustomers] = React.useState<Record<string, Customer>>(
    {}
  )
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [filter, setFilter] = React.useState<OrderFilter>("all")
  const [updating, setUpdating] = React.useState<{
    id: string
    status: Decision
  } | null>(null)

  React.useEffect(() => {
    if (!vendorId) return

    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const [ordersRes, itemsRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/order`, { signal: controller.signal }),
          fetch(`${API_URL}/menuItems`, { signal: controller.signal }).catch(
            () => null
          ),
          fetch(`${API_URL}/users`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!ordersRes.ok) throw new Error("Failed to load orders")

        const allOrders: OrderType[] = await ordersRes.json()
        const menuItems: MenuItem[] = itemsRes?.ok ? await itemsRes.json() : []
        const users: Customer[] = usersRes?.ok ? await usersRes.json() : []

        setItems(Object.fromEntries(menuItems.map((item) => [item._id, item])))
        setCustomers(
          Object.fromEntries(users.map((user) => [user._id, user]))
        )
        setOrders(
          allOrders
            .filter((order) => order.vendorId === vendorId)
            .sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt))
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

  const counts = React.useMemo<Record<OrderFilter, number>>(
    () => ({
      all: orders.length,
      pending: orders.filter((order) => order.status === "pending").length,
      accepted: orders.filter((order) => order.status === "accepted").length,
      rejected: orders.filter((order) => order.status === "rejected").length,
      cancelled: orders.filter((order) => order.status === "cancelled").length,
    }),
    [orders]
  )

  const filteredOrders = React.useMemo(
    () => orders.filter((order) => filter === "all" || order.status === filter),
    [orders, filter]
  )

  async function decideOrder(order: OrderType, decision: Decision) {
    if (!order._id || !vendorId) return

    setUpdating({ id: order._id, status: decision })
    try {
      const response = await fetch(`${API_URL}/order/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId, status: decision }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(
          result?.message ??
            `Could not ${decision === "accepted" ? "accept" : "reject"} this order.`
        )
      }

      setOrders((prev) =>
        prev.map((entry) =>
          entry._id === order._id
            ? { ...entry, status: decision as OrderStatus }
            : entry
        )
      )
      toast.add({
        type: "success",
        title: decision === "accepted" ? "Order accepted" : "Order rejected",
        description:
          decision === "accepted"
            ? "The customer will be notified that their order is confirmed."
            : "The customer will see that this order was rejected.",
      })
    } catch (err) {
      toast.add({
        type: "error",
        title:
          decision === "accepted"
            ? "Could not accept order"
            : "Could not reject order",
        description:
          err instanceof Error ? err.message : "Please try again later.",
      })
    } finally {
      setUpdating(null)
    }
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

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
            Vendor dashboard
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Customer Orders
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Review incoming orders and accept or reject each pending request.
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {filterOptions.map((option) => {
          const isActive = filter === option.value

          return (
            <Button
              key={option.value}
              type="button"
              size="sm"
              variant={isActive ? "default" : "outline"}
              onClick={() => setFilter(option.value)}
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
                {counts[option.value]}
              </span>
            </Button>
          )
        })}
      </div>

      {status === "loading" ? (
        <div className="mt-6 flex flex-col gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:flex-row"
            >
              <Skeleton className="aspect-[4/3] w-full rounded-xl sm:aspect-square sm:w-32" />
              <div className="flex flex-1 flex-col gap-3">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="mt-auto h-8 w-48" />
              </div>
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
            <p className="font-semibold">Could not load customer orders</p>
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

      {status === "ready" && filteredOrders.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <Pizza className="size-6" />
          </span>
          <div>
            <p className="font-semibold">
              {filter === "all"
                ? "No customer orders yet"
                : `No ${statusLabels[filter].toLowerCase()} orders`}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {filter === "all"
                ? "Orders placed by customers will appear here."
                : "Try a different status filter."}
            </p>
          </div>
          {filter !== "all" ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => setFilter("all")}
            >
              Show all orders
            </Button>
          ) : null}
        </div>
      ) : null}

      {status === "ready" && filteredOrders.length > 0 ? (
        <div className="mt-6 flex flex-col gap-4">
          {filteredOrders.map((order) => {
            const item = items[order.itemId]
            const customer = customers[order.customerId]
            const name = getName(item)
            const image = item?.images?.[0]
            const price = priceLabel(item?.price)
            const isPending = order.status === "pending"
            const isBusy = updating?.id === order._id
            const isAccepting = isBusy && updating?.status === "accepted"
            const isRejecting = isBusy && updating?.status === "rejected"

            return (
              <article
                key={order._id}
                className="overflow-hidden rounded-2xl border bg-card shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex flex-col gap-4 p-4 sm:flex-row">
                  <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:aspect-square sm:w-32">
                    {image ? (
                      <Image
                        src={image}
                        alt={name}
                        fill
                        sizes="(max-width: 640px) 100vw, 128px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-gradient-to-br from-orange-500/15 to-rose-500/10 text-orange-500">
                        <Pizza className="size-10" />
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-lg font-semibold tracking-tight">
                          {name}
                        </h2>
                        {price ? (
                          <p className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                            {price}
                          </p>
                        ) : null}
                      </div>
                      <StatusBadge status={order.status} />
                    </div>

                    <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3">
                      <Avatar className="size-9">
                        <AvatarImage
                          src={customer?.image ?? undefined}
                          alt={customer?.name ?? "Customer"}
                        />
                        <AvatarFallback>
                          {initials(customer?.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-medium">
                          <UserRound className="size-3.5 text-muted-foreground" />
                          <span className="truncate">
                            {customer?.name ?? "Customer"}
                          </span>
                        </p>
                        {customer?.email ? (
                          <p className="truncate text-xs text-muted-foreground">
                            {customer.email}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <dl className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="size-4 shrink-0" />
                        <dt className="sr-only">Delivery date</dt>
                        <dd>Delivery {formatDate(order.deliveryDate)}</dd>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 size-4 shrink-0" />
                        <dt className="sr-only">Delivery address</dt>
                        <dd className="line-clamp-1">{order.deliveryAddress}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="size-4 shrink-0" />
                        <dt className="sr-only">Requested on</dt>
                        <dd>Requested {formatDate(order.createdAt)}</dd>
                      </div>
                    </dl>

                    {order.message ? (
                      <div className="flex items-start gap-2 rounded-xl border border-orange-500/20 bg-orange-500/5 px-3 py-2 text-sm">
                        <MessageSquare className="mt-0.5 size-4 shrink-0 text-orange-600 dark:text-orange-400" />
                        <div>
                          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            Customer message
                          </p>
                          <p className="mt-0.5 break-words">{order.message}</p>
                        </div>
                      </div>
                    ) : null}

                    {isPending ? (
                      <div className="mt-auto flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => decideOrder(order, "accepted")}
                          className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-600/90"
                        >
                          {isAccepting ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Check className="size-3.5" />
                          )}
                          Accept order
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => decideOrder(order, "rejected")}
                          className="gap-1.5"
                        >
                          {isRejecting ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <X className="size-3.5" />
                          )}
                          Reject order
                        </Button>
                      </div>
                    ) : (
                      <p className="mt-auto text-xs text-muted-foreground">
                        This order is {statusLabels[order.status].toLowerCase()}{" "}
                        and can no longer be changed.
                      </p>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}
    </section>
  )
}

export default function CustomerOrdersPage() {
  return (
    <VendorGuard>
      <CustomerOrdersContent />
    </VendorGuard>
  )
}
