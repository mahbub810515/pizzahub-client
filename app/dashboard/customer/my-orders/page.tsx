"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  Ban,
  CalendarDays,
  Check,
  Clock,
  Eye,
  Loader2,
  MapPin,
  MessageSquare,
  Pizza,
  RefreshCw,
  Store,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { CustomerGuard } from "@/components/customer-guard"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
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

type Vendor = {
  _id: string
  name?: string
  email?: string
  businessName?: string
}

type LoadState = "loading" | "ready" | "error"
type OrderFilter = "all" | OrderStatus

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

function timeValue(value: string | Date) {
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

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        statusStyles[status]
      )}
    >
      {statusLabels[status]}
    </span>
  )
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          {label}
        </dt>
        <dd className="mt-0.5 font-medium break-words">{value}</dd>
      </div>
    </div>
  )
}

function CancelOrderButton({
  order,
  onCancel,
  isCancelling,
}: {
  order: OrderType
  onCancel: (order: OrderType) => void
  isCancelling: boolean
}) {
  const [confirming, setConfirming] = React.useState(false)

  if (order.status !== "pending") return null

  if (!confirming) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setConfirming(true)}
        className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
      >
        <Ban className="size-3.5" />
        Cancel order
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={isCancelling}
        onClick={() => onCancel(order)}
        className="gap-1.5"
      >
        {isCancelling ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <Check className="size-3.5" />
        )}
        Confirm cancel
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isCancelling}
        onClick={() => setConfirming(false)}
      >
        Keep order
      </Button>
    </div>
  )
}

function MyOrdersContent() {
  const { data: session } = useSession()
  const customerId = session?.user?.id

  const [orders, setOrders] = React.useState<OrderType[]>([])
  const [items, setItems] = React.useState<Record<string, MenuItem>>({})
  const [vendors, setVendors] = React.useState<Record<string, Vendor>>({})
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [filter, setFilter] = React.useState<OrderFilter>("all")
  const [selected, setSelected] = React.useState<OrderType | null>(null)
  const [cancellingId, setCancellingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!customerId) return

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
        const users: Vendor[] = usersRes?.ok ? await usersRes.json() : []

        setItems(Object.fromEntries(menuItems.map((item) => [item._id, item])))
        setVendors(Object.fromEntries(users.map((user) => [user._id, user])))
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

  const filteredOrders = React.useMemo(() => {
    return [...orders]
      .filter((order) => filter === "all" || order.status === filter)
      .sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt))
  }, [orders, filter])

  async function cancelOrder(order: OrderType) {
    if (!order._id || !customerId) return

    setCancellingId(order._id)
    try {
      const response = await fetch(`${API_URL}/order/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId, status: "cancelled" }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not cancel this order.")
      }

      setOrders((prev) =>
        prev.map((entry) =>
          entry._id === order._id
            ? { ...entry, status: "cancelled" as OrderStatus }
            : entry
        )
      )
      setSelected((prev) =>
        prev && prev._id === order._id
          ? { ...prev, status: "cancelled" as OrderStatus }
          : prev
      )
      toast.add({
        type: "success",
        title: "Order cancelled",
        description: "Your pending order has been cancelled.",
      })
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not cancel order",
        description:
          err instanceof Error ? err.message : "Please try again later.",
      })
    } finally {
      setCancellingId(null)
    }
  }

  const selectedItem = selected ? items[selected.itemId] : undefined
  const selectedVendor = selected ? vendors[selected.vendorId] : undefined
  const selectedName = getName(selectedItem)
  const selectedImage = selectedItem?.images?.[0]
  const selectedPrice = priceLabel(selectedItem?.price)
  const selectedVendorName =
    selectedVendor?.businessName ??
    selectedVendor?.name ??
    "PizzaHub Vendor"

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <Button
        nativeButton={false}
        render={<Link href="/dashboard/customer" />}
        variant="ghost"
        className="mb-4 gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to overview
      </Button>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
            Customer dashboard
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            My Orders
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Every order you have placed, with delivery details and its current
            status.
          </p>
        </div>

        <Button
          nativeButton={false}
          render={<Link href="/menu" />}
          className="w-fit gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
        >
          <Pizza className="size-4" />
          Browse menu
        </Button>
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
                <Skeleton className="mt-auto h-8 w-40" />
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

      {status === "ready" && filteredOrders.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <Pizza className="size-6" />
          </span>
          <div>
            <p className="font-semibold">
              {filter === "all"
                ? "You have not ordered yet"
                : `No ${statusLabels[filter]} orders`}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {filter === "all"
                ? "Find a pizza you love and place your first order."
                : "Try a different status filter."}
            </p>
          </div>
          {filter === "all" ? (
            <Button
              nativeButton={false}
              render={<Link href="/menu" />}
              variant="outline"
            >
              Browse menu
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setFilter("all")}
            >
              Show all orders
            </Button>
          )}
        </div>
      ) : null}

      {status === "ready" && filteredOrders.length > 0 ? (
        <div className="mt-6 flex flex-col gap-4">
          {filteredOrders.map((order) => {
            const item = items[order.itemId]
            const vendor = vendors[order.vendorId]
            const name = getName(item)
            const image = item?.images?.[0]
            const price = priceLabel(item?.price)
            const vendorName =
              vendor?.businessName ?? vendor?.name ?? "PizzaHub Vendor"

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
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Store className="size-4 shrink-0" />
                          <span className="truncate">{vendorName}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {price ? (
                          <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                            {price}
                          </span>
                        ) : null}
                        <StatusBadge status={order.status} />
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

                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setSelected(order)}
                        className="gap-1.5"
                      >
                        <Eye className="size-3.5" />
                        View details
                      </Button>
                      <CancelOrderButton
                        order={order}
                        onCancel={cancelOrder}
                        isCancelling={cancellingId === order._id}
                      />
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      <Sheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null)
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-md"
        >
          {selected ? (
            <>
              <SheetHeader>
                <SheetTitle>Order details</SheetTitle>
                <SheetDescription>
                  Requested on {formatDate(selected.createdAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-5 px-4 pb-6">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-muted">
                  {selectedImage ? (
                    <Image
                      src={selectedImage}
                      alt={selectedName}
                      fill
                      sizes="(max-width: 640px) 100vw, 448px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center bg-gradient-to-br from-orange-500/15 to-rose-500/10 text-orange-500">
                      <Pizza className="size-12" />
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-semibold tracking-tight">
                      {selectedName}
                    </h2>
                    <StatusBadge status={selected.status} />
                  </div>
                  {selectedItem?.category ? (
                    <p className="text-sm text-muted-foreground">
                      {selectedItem.category}
                    </p>
                  ) : null}
                  {selectedPrice ? (
                    <p className="mt-1 text-lg font-semibold text-orange-600 dark:text-orange-400">
                      {selectedPrice}
                    </p>
                  ) : null}
                </div>

                <dl className="flex flex-col gap-3 text-sm">
                  <DetailRow
                    icon={<Store className="size-4" />}
                    label="Vendor"
                    value={
                      selectedVendor?.email
                        ? `${selectedVendorName} · ${selectedVendor.email}`
                        : selectedVendorName
                    }
                  />
                  <DetailRow
                    icon={<CalendarDays className="size-4" />}
                    label="Delivery date"
                    value={formatDate(selected.deliveryDate)}
                  />
                  <DetailRow
                    icon={<MapPin className="size-4" />}
                    label="Delivery address"
                    value={selected.deliveryAddress}
                  />
                  <DetailRow
                    icon={<Clock className="size-4" />}
                    label="Requested on"
                    value={formatDate(selected.createdAt)}
                  />
                  {selected.message ? (
                    <DetailRow
                      icon={<MessageSquare className="size-4" />}
                      label="Special instructions"
                      value={selected.message}
                    />
                  ) : null}
                </dl>

                <CancelOrderButton
                  order={selected}
                  onCancel={cancelOrder}
                  isCancelling={cancellingId === selected._id}
                />
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  )
}

export default function MyOrderPage() {
  return (
    <CustomerGuard>
      <MyOrdersContent />
    </CustomerGuard>
  )
}
