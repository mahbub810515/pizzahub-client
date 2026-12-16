"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  MapPin,
  Pizza,
  RefreshCw,
  Search,
  Store,
  Tag,
  Trash2,
  X,
} from "lucide-react"

import { AdminGuard } from "@/components/admin-guard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type ItemStatus = "pending" | "approved" | "rejected" | "inactive"

type MenuItem = {
  _id: string
  vendorId: string
  itemName?: string
  name?: string
  category: string
  description?: string
  price: number
  location: string
  images?: string[]
  status: ItemStatus
  isActive?: boolean
  createdAt?: string | Date
}

type Vendor = {
  _id: string
  name?: string
  email?: string
  businessName?: string
}

type LoadState = "loading" | "ready" | "error"
type ItemFilter = "all" | ItemStatus

const statusOptions: { value: ItemStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
]

const statusFilterOptions: { value: ItemFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "inactive", label: "Inactive" },
]

const statusStyles: Record<ItemStatus, string> = {
  pending:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  approved:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  rejected:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  inactive: "border-border bg-muted text-muted-foreground",
}

const statusLabels: Record<ItemStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  inactive: "Inactive",
}

function getName(item?: MenuItem) {
  return item?.itemName ?? item?.name ?? "Menu item"
}

function priceLabel(price?: number) {
  if (typeof price !== "number") return "—"
  return `৳${price.toLocaleString()}`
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

function StatusBadge({ status }: { status: ItemStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        statusStyles[status] ?? statusStyles.inactive
      )}
    >
      {statusLabels[status] ?? status}
    </span>
  )
}

function AvailabilityBadge({ isActive }: { isActive?: boolean }) {
  const active = isActive !== false

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        active
          ? "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400"
          : "border-border bg-muted text-muted-foreground"
      )}
    >
      {active ? "Active" : "Paused"}
    </span>
  )
}

function ManageMenuItemsContent() {
  const { data: session } = useSession()
  const adminId = session?.user?.id

  const [items, setItems] = React.useState<MenuItem[]>([])
  const [vendors, setVendors] = React.useState<Record<string, Vendor>>({})
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [search, setSearch] = React.useState("")
  const [filter, setFilter] = React.useState<ItemFilter>("all")

  const [updatingId, setUpdatingId] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  )

  React.useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const [itemsRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/menuItems`, { signal: controller.signal }),
          fetch(`${API_URL}/users`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!itemsRes.ok) throw new Error("Failed to load menu items")

        const allItems: MenuItem[] = await itemsRes.json()
        const users: Vendor[] = usersRes?.ok ? await usersRes.json() : []

        setVendors(Object.fromEntries(users.map((user) => [user._id, user])))
        setItems(
          allItems.sort(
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

  const counts = React.useMemo<Record<ItemFilter, number>>(
    () => ({
      all: items.length,
      pending: items.filter((item) => item.status === "pending").length,
      approved: items.filter((item) => item.status === "approved").length,
      rejected: items.filter((item) => item.status === "rejected").length,
      inactive: items.filter((item) => item.status === "inactive").length,
    }),
    [items]
  )

  const filteredItems = React.useMemo(() => {
    const query = search.trim().toLowerCase()

    return items.filter((item) => {
      const vendor = vendors[item.vendorId]
      const name = getName(item).toLowerCase()
      const vendorName = (
        vendor?.businessName ??
        vendor?.name ??
        ""
      ).toLowerCase()
      const location = (item.location ?? "").toLowerCase()
      const category = (item.category ?? "").toLowerCase()

      const matchesSearch =
        !query ||
        name.includes(query) ||
        vendorName.includes(query) ||
        location.includes(query) ||
        category.includes(query)
      const matchesStatus = filter === "all" || item.status === filter

      return matchesSearch && matchesStatus
    })
  }, [items, vendors, search, filter])

  async function updateStatus(item: MenuItem, nextStatus: ItemStatus) {
    if (!adminId) return

    setUpdatingId(item._id)
    try {
      const response = await fetch(`${API_URL}/menuItems/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, status: nextStatus }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not update item status.")
      }

      setItems((prev) =>
        prev.map((entry) =>
          entry._id === item._id ? { ...entry, status: nextStatus } : entry
        )
      )
      toast.add({
        type: "success",
        title: "Status updated",
        description: `${getName(item)} is now ${statusLabels[nextStatus].toLowerCase()}.`,
      })
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not update status",
        description:
          err instanceof Error ? err.message : "Please try again later.",
      })
    } finally {
      setUpdatingId(null)
    }
  }

  async function deleteItem(item: MenuItem) {
    if (!adminId) return

    setDeletingId(item._id)
    try {
      const response = await fetch(
        `${API_URL}/menuItems/${item._id}?adminId=${encodeURIComponent(adminId)}`,
        { method: "DELETE" }
      )

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not delete this item.")
      }

      setItems((prev) => prev.filter((entry) => entry._id !== item._id))
      setConfirmDeleteId(null)
      toast.add({
        type: "success",
        title: "Menu item deleted",
        description: `${getName(item)} has been removed from the platform.`,
      })
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not delete item",
        description:
          err instanceof Error ? err.message : "Please try again later.",
      })
    } finally {
      setDeletingId(null)
    }
  }

  const hasFilters = Boolean(search || filter !== "all")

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
          Manage Menu Items
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Review submitted dishes, approve or reject pending items, change
          published status, and remove inappropriate content. Only approved and
          active items appear on the public menu.
        </p>
      </div>

      <div className="mt-6 rounded-2xl border bg-card/80 p-4 shadow-sm backdrop-blur sm:p-5">
        <div className="flex flex-col gap-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by item, vendor, category or location..."
              className="h-10 pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {statusFilterOptions.map((option) => {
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
        </div>
      </div>

      {status === "ready" ? (
        <p className="mt-6 text-sm text-muted-foreground">
          Showing {filteredItems.length}{" "}
          {filteredItems.length === 1 ? "item" : "items"}
          {hasFilters ? " matching your filters" : ""}
        </p>
      ) : null}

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
                <Skeleton className="mt-auto h-8 w-56" />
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
            <p className="font-semibold">Could not load menu items</p>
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

      {status === "ready" && filteredItems.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <Pizza className="size-6" />
          </span>
          <div>
            <p className="font-semibold">No menu items match your filters</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search or status filter.
            </p>
          </div>
          {hasFilters ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch("")
                setFilter("all")
              }}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : null}

      {status === "ready" && filteredItems.length > 0 ? (
        <div className="mt-4 flex flex-col gap-4">
          {filteredItems.map((item) => {
            const name = getName(item)
            const image = item.images?.[0]
            const vendor = vendors[item.vendorId]
            const vendorName =
              vendor?.businessName ?? vendor?.name ?? "Unknown vendor"
            const isBusy =
              updatingId === item._id || deletingId === item._id

            return (
              <article
                key={item._id}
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
                          <Tag className="size-4 shrink-0" />
                          <span className="truncate">{item.category}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
                          {priceLabel(item.price)}
                        </span>
                        <StatusBadge status={item.status} />
                        <AvailabilityBadge isActive={item.isActive} />
                      </div>
                    </div>

                    {item.description ? (
                      <p className="line-clamp-2 text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    ) : null}

                    <dl className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                      <div className="flex items-center gap-1.5">
                        <Store className="size-4 shrink-0" />
                        <dt className="sr-only">Vendor</dt>
                        <dd className="truncate">
                          {vendorName}
                          {vendor?.email ? ` · ${vendor.email}` : ""}
                        </dd>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 size-4 shrink-0" />
                        <dt className="sr-only">Location</dt>
                        <dd className="line-clamp-1">{item.location}</dd>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="size-4 shrink-0" />
                        <dt className="sr-only">Submitted on</dt>
                        <dd>Submitted {formatDate(item.createdAt)}</dd>
                      </div>
                    </dl>

                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      {item.status === "pending" ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => updateStatus(item, "approved")}
                            className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-600/90"
                          >
                            {updatingId === item._id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Check className="size-3.5" />
                            )}
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => updateStatus(item, "rejected")}
                            className="gap-1.5"
                          >
                            {updatingId === item._id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <X className="size-3.5" />
                            )}
                            Reject
                          </Button>
                        </>
                      ) : (
                        <div className="relative">
                          <select
                            aria-label={`Change status for ${name}`}
                            value={item.status}
                            disabled={isBusy}
                            onChange={(event) =>
                              updateStatus(
                                item,
                                event.target.value as ItemStatus
                              )
                            }
                            className="h-8 appearance-none rounded-lg border border-input bg-transparent pr-8 pl-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 dark:bg-input/30"
                          >
                            {statusOptions.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute top-1/2 right-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                        </div>
                      )}

                      {updatingId === item._id ? (
                        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Loader2 className="size-3.5 animate-spin" />
                          Updating...
                        </span>
                      ) : null}

                      {confirmDeleteId === item._id ? (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-2.5 py-1.5">
                          <span className="text-xs text-destructive">
                            Delete permanently?
                          </span>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => deleteItem(item)}
                            className="gap-1.5"
                          >
                            {deletingId === item._id ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Check className="size-3.5" />
                            )}
                            Confirm
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Keep
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(item._id)}
                          className="gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : null}

      {status === "ready" && items.length > 0 ? (
        <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="size-3.5" />
          Pending items are hidden from customers until approved.
        </div>
      ) : null}
    </section>
  )
}

export default function AdminMenuItemsPage() {
  return (
    <AdminGuard>
      <ManageMenuItemsContent />
    </AdminGuard>
  )
}
