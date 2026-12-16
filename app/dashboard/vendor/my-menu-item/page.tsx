"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Eye,
  ImagePlus,
  Loader2,
  MapPin,
  Pause,
  Pencil,
  Pizza,
  Play,
  PlusCircle,
  RefreshCw,
  Tag,
  Trash2,
  Wallet,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { VendorGuard } from "@/components/vendor-guard"
import { useSession } from "@/lib/auth-client"
import { uploadToImgBB } from "@/lib/imgbb"
import { cn } from "@/lib/utils"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const MAX_FILE_SIZE = 5 * 1024 * 1024

const categories = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty / Gourmet Pizzas",
  "Sides & Appetizers",
  "Beverages & Desserts",
]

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
  updatedAt?: string | Date
}

type LoadState = "loading" | "ready" | "error"
type ItemFilter = "all" | "pending" | "approved" | "rejected"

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
  pending: "Pending approval",
  approved: "Approved",
  rejected: "Rejected",
  inactive: "Inactive",
}

const filterOptions: { value: ItemFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
]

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
  const style = statusStyles[status] ?? statusStyles.inactive
  const label = statusLabels[status] ?? status

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        style
      )}
    >
      {label}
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

function MyMenuItemsContent() {
  const { data: session } = useSession()
  const vendorId = session?.user?.id

  const [items, setItems] = React.useState<MenuItem[]>([])
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [filter, setFilter] = React.useState<ItemFilter>("all")

  const [selected, setSelected] = React.useState<MenuItem | null>(null)
  const [sheetMode, setSheetMode] = React.useState<"view" | "edit">("view")
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(
    null
  )

  const [togglingId, setTogglingId] = React.useState<string | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const [editFields, setEditFields] = React.useState({
    itemName: "",
    category: "",
    description: "",
    price: "",
    location: "",
  })
  const [editFile, setEditFile] = React.useState<File | null>(null)
  const [editFilePreview, setEditFilePreview] = React.useState<string | null>(
    null
  )
  const [editExistingImage, setEditExistingImage] = React.useState<
    string | null
  >(null)
  const [editError, setEditError] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)
  const editFileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    return () => {
      if (editFilePreview) URL.revokeObjectURL(editFilePreview)
    }
  }, [editFilePreview])

  React.useEffect(() => {
    if (!vendorId) return

    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const response = await fetch(`${API_URL}/menuItems`, {
          signal: controller.signal,
        })

        if (!response.ok) throw new Error("Failed to load menu items")

        const allItems: MenuItem[] = await response.json()
        setItems(
          allItems
            .filter((item) => item.vendorId === vendorId)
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

  const counts = React.useMemo<Record<ItemFilter, number>>(
    () => ({
      all: items.length,
      pending: items.filter((item) => item.status === "pending").length,
      approved: items.filter((item) => item.status === "approved").length,
      rejected: items.filter((item) => item.status === "rejected").length,
    }),
    [items]
  )

  const filteredItems = React.useMemo(
    () =>
      items.filter((item) => filter === "all" || item.status === filter),
    [items, filter]
  )

  function closeSheet() {
    setSelected(null)
    setSheetMode("view")
    setConfirmDeleteId(null)
    setEditError(null)
    setEditFile(null)
    setEditFilePreview(null)
    setEditExistingImage(null)
  }

  function openView(item: MenuItem) {
    setSelected(item)
    setSheetMode("view")
    setEditError(null)
    setConfirmDeleteId(null)
  }

  function openEdit(item: MenuItem) {
    setSelected(item)
    setSheetMode("edit")
    setEditError(null)
    setConfirmDeleteId(null)
    setEditFile(null)
    setEditFilePreview(null)
    setEditExistingImage(item.images?.[0] ?? null)
    setEditFields({
      itemName: getName(item),
      category: item.category ?? "",
      description: item.description ?? "",
      price: typeof item.price === "number" ? String(item.price) : "",
      location: item.location ?? "",
    })
  }

  function handleEditImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.add({
        type: "error",
        title: "Invalid image",
        description: "Please choose an image file.",
      })
      event.target.value = ""
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.add({
        type: "error",
        title: "Image too large",
        description: "Image must be smaller than 5 MB.",
      })
      event.target.value = ""
      return
    }

    if (editFilePreview) URL.revokeObjectURL(editFilePreview)
    setEditFile(file)
    setEditFilePreview(URL.createObjectURL(file))
  }

  function clearNewEditImage() {
    if (editFilePreview) URL.revokeObjectURL(editFilePreview)
    setEditFile(null)
    setEditFilePreview(null)
    if (editFileInputRef.current) editFileInputRef.current.value = ""
  }

  async function toggleAvailability(item: MenuItem) {
    if (!vendorId) return

    setTogglingId(item._id)
    const nextActive = item.isActive === false

    try {
      const response = await fetch(`${API_URL}/menuItems/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendorId, isActive: nextActive }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not update availability.")
      }

      setItems((prev) =>
        prev.map((entry) =>
          entry._id === item._id
            ? { ...entry, isActive: nextActive }
            : entry
        )
      )
      setSelected((prev) =>
        prev && prev._id === item._id
          ? { ...prev, isActive: nextActive }
          : prev
      )
      toast.add({
        type: "success",
        title: nextActive ? "Item activated" : "Item paused",
        description: nextActive
          ? "Customers can see this item again."
          : "Customers will no longer see this item.",
      })
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not update availability",
        description:
          err instanceof Error ? err.message : "Please try again later.",
      })
    } finally {
      setTogglingId(null)
    }
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected || !vendorId) return
    setEditError(null)

    const trimmedName = editFields.itemName.trim()
    const trimmedDescription = editFields.description.trim()
    const trimmedLocation = editFields.location.trim()
    const numericPrice = Number(editFields.price)

    if (
      !trimmedName ||
      !editFields.category ||
      !trimmedDescription ||
      !trimmedLocation
    ) {
      setEditError("Please fill in all required fields.")
      return
    }

    if (!editFields.price || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      setEditError("Please enter a valid price greater than 0.")
      return
    }

    setSaving(true)
    try {
      let images = selected.images ?? []
      if (editFile) {
        const imageUrl = await uploadToImgBB(editFile)
        images = [imageUrl, ...images.slice(1)]
      }

      const response = await fetch(`${API_URL}/menuItems/${selected._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId,
          itemName: trimmedName,
          category: editFields.category,
          description: trimmedDescription,
          price: numericPrice,
          location: trimmedLocation,
          images,
        }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not update this item.")
      }

      const updated: MenuItem =
        (result?.data as MenuItem | undefined) ?? {
          ...selected,
          itemName: trimmedName,
          category: editFields.category,
          description: trimmedDescription,
          price: numericPrice,
          location: trimmedLocation,
          images,
        }

      setItems((prev) =>
        prev.map((entry) =>
          entry._id === selected._id ? { ...entry, ...updated } : entry
        )
      )
      setSelected({ ...selected, ...updated })
      setSheetMode("view")
      setEditFile(null)
      setEditFilePreview(null)
      setEditExistingImage(updated.images?.[0] ?? null)
      toast.add({
        type: "success",
        title: "Menu item updated",
        description: "Your changes have been saved.",
      })
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not update this item."
      setEditError(message)
      toast.add({
        type: "error",
        title: "Could not update item",
        description: message,
      })
    } finally {
      setSaving(false)
    }
  }

  async function deleteItem(item: MenuItem) {
    if (!vendorId) return

    setDeletingId(item._id)
    try {
      const response = await fetch(
        `${API_URL}/menuItems/${item._id}?vendorId=${encodeURIComponent(vendorId)}`,
        { method: "DELETE" }
      )

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not delete this item.")
      }

      setItems((prev) => prev.filter((entry) => entry._id !== item._id))
      if (selected?._id === item._id) closeSheet()
      toast.add({
        type: "success",
        title: "Menu item deleted",
        description: "The item has been removed from your menu.",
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

  const editPreview = editFilePreview ?? editExistingImage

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
            My Menu Items
          </h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            View approval status, update details, manage availability or remove
            dishes from your menu.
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
            <p className="font-semibold">Could not load your menu items</p>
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
            <p className="font-semibold">
              {filter === "all"
                ? "You have not added any menu items yet"
                : `No ${filter} items`}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {filter === "all"
                ? "Add your first dish and submit it for approval."
                : "Try a different status filter."}
            </p>
          </div>
          {filter === "all" ? (
            <Button
              nativeButton={false}
              render={<Link href="/dashboard/vendor/add-menu-item" />}
              variant="outline"
              className="gap-2"
            >
              <PlusCircle className="size-4" />
              Add menu item
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => setFilter("all")}
            >
              Show all items
            </Button>
          )}
        </div>
      ) : null}

      {status === "ready" && filteredItems.length > 0 ? (
        <div className="mt-6 flex flex-col gap-4">
          {filteredItems.map((item) => {
            const name = getName(item)
            const image = item.images?.[0]
            const isToggling = togglingId === item._id
            const active = item.isActive !== false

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

                    <dl className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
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

                    {item.status === "rejected" ? (
                      <p className="flex items-start gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-400">
                        <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                        This item was rejected and is hidden from customers.
                      </p>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openView(item)}
                        className="gap-1.5"
                      >
                        <Eye className="size-3.5" />
                        View details
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(item)}
                        className="gap-1.5"
                      >
                        <Pencil className="size-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isToggling}
                        onClick={() => toggleAvailability(item)}
                        className="gap-1.5"
                      >
                        {isToggling ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : active ? (
                          <Pause className="size-3.5" />
                        ) : (
                          <Play className="size-3.5" />
                        )}
                        {active ? "Pause" : "Activate"}
                      </Button>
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
          if (!open) closeSheet()
        }}
      >
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-md"
        >
          {selected && sheetMode === "view" ? (
            <>
              <SheetHeader>
                <SheetTitle>Item details</SheetTitle>
                <SheetDescription>
                  Submitted on {formatDate(selected.createdAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-5 px-4 pb-6">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-muted">
                  {selected.images?.[0] ? (
                    <Image
                      src={selected.images[0]}
                      alt={getName(selected)}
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
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold tracking-tight">
                      {getName(selected)}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={selected.status} />
                      <AvailabilityBadge isActive={selected.isActive} />
                    </div>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Tag className="size-4" />
                    {selected.category}
                  </p>
                  <p className="mt-1 text-lg font-semibold text-orange-600 dark:text-orange-400">
                    {priceLabel(selected.price)}
                  </p>
                </div>

                <p className="text-sm leading-relaxed text-muted-foreground">
                  {selected.description ||
                    "No description was provided for this item."}
                </p>

                <dl className="flex flex-col gap-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <MapPin className="size-4" />
                    </span>
                    <div>
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Location
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {selected.location}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <Wallet className="size-4" />
                    </span>
                    <div>
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Price
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {priceLabel(selected.price)}
                      </dd>
                    </div>
                  </div>
                </dl>

                {selected.status === "rejected" ? (
                  <p className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-700 dark:text-rose-400">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    This item was rejected by an admin and is never shown to
                    customers.
                  </p>
                ) : null}

                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(selected)}
                      className="gap-1.5"
                    >
                      <Pencil className="size-3.5" />
                      Edit item
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={togglingId === selected._id}
                      onClick={() => toggleAvailability(selected)}
                      className="gap-1.5"
                    >
                      {togglingId === selected._id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : selected.isActive === false ? (
                        <Play className="size-3.5" />
                      ) : (
                        <Pause className="size-3.5" />
                      )}
                      {selected.isActive === false ? "Activate" : "Pause"}
                    </Button>
                  </div>

                  {confirmDeleteId === selected._id ? (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3">
                      <p className="w-full text-xs text-destructive">
                        Delete this item permanently?
                      </p>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={deletingId === selected._id}
                        onClick={() => deleteItem(selected)}
                        className="gap-1.5"
                      >
                        {deletingId === selected._id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5" />
                        )}
                        Confirm delete
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === selected._id}
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Keep item
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmDeleteId(selected._id)}
                      className="w-fit gap-1.5 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                      Delete item
                    </Button>
                  )}
                </div>
              </div>
            </>
          ) : null}

          {selected && sheetMode === "edit" ? (
            <>
              <SheetHeader>
                <SheetTitle>Edit item</SheetTitle>
                <SheetDescription>
                  Update the details customers will see once approved.
                </SheetDescription>
              </SheetHeader>

              <form
                onSubmit={saveEdit}
                className="flex flex-col gap-4 px-4 pb-6"
              >
                {editError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    <span>{editError}</span>
                  </div>
                ) : null}

                <div className="flex flex-col gap-2">
                  <Label htmlFor="edit-itemName">Item name</Label>
                  <Input
                    id="edit-itemName"
                    value={editFields.itemName}
                    onChange={(event) =>
                      setEditFields((prev) => ({
                        ...prev,
                        itemName: event.target.value,
                      }))
                    }
                    required
                    className="h-10"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="edit-category">Category</Label>
                  <div className="relative">
                    <select
                      id="edit-category"
                      value={editFields.category}
                      onChange={(event) =>
                        setEditFields((prev) => ({
                          ...prev,
                          category: event.target.value,
                        }))
                      }
                      required
                      className="h-10 w-full appearance-none rounded-lg border border-input bg-transparent px-3 pr-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                    >
                      <option value="">Select a category</option>
                      {categories.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-price">Price</Label>
                    <Input
                      id="edit-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={editFields.price}
                      onChange={(event) =>
                        setEditFields((prev) => ({
                          ...prev,
                          price: event.target.value,
                        }))
                      }
                      required
                      className="h-10"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <Label htmlFor="edit-location">Location</Label>
                    <Input
                      id="edit-location"
                      value={editFields.location}
                      onChange={(event) =>
                        setEditFields((prev) => ({
                          ...prev,
                          location: event.target.value,
                        }))
                      }
                      required
                      className="h-10"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="edit-description">Description</Label>
                  <textarea
                    id="edit-description"
                    rows={4}
                    value={editFields.description}
                    onChange={(event) =>
                      setEditFields((prev) => ({
                        ...prev,
                        description: event.target.value,
                      }))
                    }
                    required
                    className="w-full resize-none rounded-lg border border-input bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                  />
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Item image</Label>
                  {editPreview ? (
                    <div className="relative overflow-hidden rounded-2xl border bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={editPreview}
                        alt="Item preview"
                        className="aspect-[4/3] w-full object-cover"
                      />
                      {editFilePreview ? (
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon-sm"
                          onClick={clearNewEditImage}
                          aria-label="Remove new image"
                          className="absolute top-2 right-2"
                        >
                          <X />
                        </Button>
                      ) : null}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-8 text-center text-sm text-muted-foreground">
                      <ImagePlus className="size-5" />
                      No image yet
                    </div>
                  )}

                  <input
                    ref={editFileInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleEditImageChange}
                  />

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => editFileInputRef.current?.click()}
                    className="w-fit gap-2"
                  >
                    <ImagePlus className="size-4" />
                    {editPreview ? "Replace image" : "Upload image"}
                  </Button>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={saving}
                    className="gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="size-4" />
                        Save changes
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="lg"
                    disabled={saving}
                    onClick={() => setSheetMode("view")}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  )
}

export default function MyMenuItemPage() {
  return (
    <VendorGuard>
      <MyMenuItemsContent />
    </VendorGuard>
  )
}
