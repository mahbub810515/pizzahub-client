"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  ChevronDown,
  FileText,
  ImagePlus,
  Loader2,
  MapPin,
  Pizza,
  PlusCircle,
  Tag,
  Wallet,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "@/components/ui/toast"
import { VendorGuard } from "@/components/vendor-guard"
import { useSession } from "@/lib/auth-client"
import { uploadToImgBB } from "@/lib/imgbb"
import { cn } from "@/lib/utils"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
const FREE_PLAN_LIMIT = 3
const MAX_FILE_SIZE = 5 * 1024 * 1024

const categories = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty / Gourmet Pizzas",
  "Sides & Appetizers",
  "Beverages & Desserts",
]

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

type MetaState = "loading" | "ready" | "error"

function isPremiumPlan(vendor?: VendorUser) {
  if (vendor?.subscriptionPlan !== "premium") return false
  if (!vendor.subscriptionExpiresAt) return true
  return new Date(vendor.subscriptionExpiresAt).getTime() > Date.now()
}

function AddMenuItemContent() {
  const router = useRouter()
  const { data: session } = useSession()
  const vendorId = session?.user?.id

  const [itemName, setItemName] = React.useState("")
  const [category, setCategory] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [price, setPrice] = React.useState("")
  const [location, setLocation] = React.useState("")

  const [file, setFile] = React.useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const [metaStatus, setMetaStatus] = React.useState<MetaState>("loading")
  const [isPremium, setIsPremium] = React.useState(false)
  const [usedSlots, setUsedSlots] = React.useState(0)
  const [attempt, setAttempt] = React.useState(0)

  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  React.useEffect(() => {
    if (!vendorId) return

    const controller = new AbortController()

    async function load() {
      setMetaStatus("loading")
      try {
        const [itemsRes, usersRes] = await Promise.all([
          fetch(`${API_URL}/menuItems`, { signal: controller.signal }),
          fetch(`${API_URL}/users`, { signal: controller.signal }).catch(
            () => null
          ),
        ])

        if (!itemsRes.ok) throw new Error("Failed to load menu items")

        const allItems: MenuItem[] = await itemsRes.json()
        const users: VendorUser[] = usersRes?.ok ? await usersRes.json() : []

        const ownItems = allItems.filter((item) => item.vendorId === vendorId)
        const vendor = users.find((user) => user._id === vendorId)

        setIsPremium(isPremiumPlan(vendor))
        setUsedSlots(
          ownItems.filter(
            (item) =>
              (item.status === "approved" || item.status === "pending") &&
              item.isActive !== false
          ).length
        )
        setMetaStatus("ready")
      } catch {
        if (controller.signal.aborted) return
        setMetaStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [vendorId, attempt])

  const limitReached =
    metaStatus === "ready" && !isPremium && usedSlots >= FREE_PLAN_LIMIT

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0]
    if (!selected) return

    if (!selected.type.startsWith("image/")) {
      toast.add({
        type: "error",
        title: "Invalid image",
        description: "Please choose an image file.",
      })
      event.target.value = ""
      return
    }

    if (selected.size > MAX_FILE_SIZE) {
      toast.add({
        type: "error",
        title: "Image too large",
        description: "Image must be smaller than 5 MB.",
      })
      event.target.value = ""
      return
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  function removeImage() {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(null)
    setPreviewUrl(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  function resetForm() {
    setItemName("")
    setCategory("")
    setDescription("")
    setPrice("")
    setLocation("")
    removeImage()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const trimmedName = itemName.trim()
    const trimmedDescription = description.trim()
    const trimmedLocation = location.trim()
    const numericPrice = Number(price)

    if (!trimmedName) {
      showError("Item name is required.")
      return
    }

    if (!category) {
      showError("Please choose a category.")
      return
    }

    if (!trimmedDescription) {
      showError("Description is required.")
      return
    }

    if (!price || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      showError("Please enter a valid price greater than 0.")
      return
    }

    if (!trimmedLocation) {
      showError("Location is required.")
      return
    }

    if (!file) {
      showError("Please upload an item image.")
      return
    }

    if (!vendorId) {
      showError("Please sign in again to add a menu item.")
      return
    }

    if (limitReached) {
      showError(
        `Your Free plan allows up to ${FREE_PLAN_LIMIT} active menu items. Upgrade to Premium to publish more.`
      )
      return
    }

    setIsSubmitting(true)
    try {
      const imageUrl = await uploadToImgBB(file)

      const response = await fetch(`${API_URL}/menuItems`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorId,
          itemName: trimmedName,
          category,
          description: trimmedDescription,
          price: numericPrice,
          location: trimmedLocation,
          images: [imageUrl],
          status: "pending",
          isActive: true,
          createdAt: new Date().toISOString(),
        }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not add this menu item.")
      }

      toast.add({
        type: "success",
        title: "Menu item submitted",
        description: "It will appear publicly once an admin approves it.",
      })
      resetForm()
      router.push("/dashboard/vendor/my-menu-item")
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not add this menu item."
      setError(message)
      toast.add({
        type: "error",
        title: "Could not add menu item",
        description: message,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  function showError(message: string) {
    setError(message)
    toast.add({
      type: "error",
      title: "Check your form",
      description: message,
    })
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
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
          Add Menu Item
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Publish a new dish for customers to discover. New items stay pending
          until an admin reviews them.
        </p>
      </div>

      {metaStatus === "loading" ? (
        <div className="mt-6 flex items-center gap-2 rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-orange-500" />
          Checking your subscription plan...
        </div>
      ) : null}

      {metaStatus === "error" ? (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4" />
            Could not check your subscription plan.
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {metaStatus === "ready" ? (
        <div
          className={cn(
            "mt-6 flex items-start gap-3 rounded-2xl border p-4 text-sm",
            limitReached
              ? "border-rose-500/30 bg-rose-500/10"
              : "border-orange-500/25 bg-orange-500/5"
          )}
        >
          <span
            className={cn(
              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg text-white",
              isPremium
                ? "bg-gradient-to-br from-amber-500 to-orange-500"
                : limitReached
                  ? "bg-rose-500"
                  : "bg-gradient-to-br from-orange-500 to-rose-500"
            )}
          >
            {isPremium ? (
              <BadgeCheck className="size-4" />
            ) : (
              <Pizza className="size-4" />
            )}
          </span>
          <div>
            <p className="font-semibold">
              {isPremium
                ? "Premium plan · unlimited active items"
                : limitReached
                  ? "Free plan limit reached"
                  : `Free plan · ${usedSlots}/${FREE_PLAN_LIMIT} items used`}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {isPremium
                ? "You can publish as many dishes as you like."
                : limitReached
                  ? `You have reached the ${FREE_PLAN_LIMIT} active item limit. Delete or pause an item, or upgrade to Premium to add more.`
                  : `The Free plan allows up to ${FREE_PLAN_LIMIT} active menu items.`}
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 rounded-3xl border bg-card/80 p-6 shadow-sm backdrop-blur sm:p-8">
        {error ? (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="itemName">Item name</Label>
              <div className="relative">
                <Pizza className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="itemName"
                  name="itemName"
                  type="text"
                  value={itemName}
                  onChange={(event) => setItemName(event.target.value)}
                  placeholder="Margherita Pizza"
                  required
                  className="h-11 pl-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="category">Category</Label>
              <div className="relative">
                <Tag className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  id="category"
                  name="category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  required
                  className="h-11 w-full appearance-none rounded-lg border border-input bg-transparent pr-9 pl-10 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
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
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="price">Price</Label>
              <div className="relative">
                <Wallet className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="450"
                  required
                  className="h-11 pl-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="location">Location (area / city)</Label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="location"
                  name="location"
                  type="text"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Dhanmondi, Dhaka"
                  required
                  className="h-11 pl-10"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description">Description</Label>
            <div className="relative">
              <FileText className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
              <textarea
                id="description"
                name="description"
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tell customers what makes this dish special..."
                required
                className="w-full resize-none rounded-lg border border-input bg-transparent py-2.5 pr-3 pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Item image</Label>
            {previewUrl ? (
              <div className="relative overflow-hidden rounded-2xl border bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt="Item preview"
                  className="aspect-[4/3] w-full object-cover"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  onClick={removeImage}
                  aria-label="Remove item image"
                  className="absolute top-2 right-2"
                >
                  <X />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
                  <ImagePlus className="size-6" />
                </span>
                <div>
                  <p className="text-sm font-medium">
                    Upload an item photo
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Required · JPG, PNG or WEBP · up to 5 MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Browse image
                </Button>
              </div>
            )}

            <input
              ref={fileInputRef}
              id="image"
              name="image"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handleImageChange}
            />

            {previewUrl ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="w-fit gap-2"
              >
                <ImagePlus className="size-4" />
                Replace image
              </Button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || limitReached || metaStatus === "loading"}
              className="gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <PlusCircle className="size-4" />
                  Submit for approval
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="lg"
              disabled={isSubmitting}
              onClick={resetForm}
            >
              Clear form
            </Button>
          </div>
        </form>
      </div>
    </section>
  )
}

function AddMenuSkeleton() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="mt-4 h-9 w-64" />
      <Skeleton className="mt-3 h-5 w-full max-w-md" />
      <div className="mt-6 rounded-3xl border bg-card p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
        <Skeleton className="mt-5 h-24 w-full" />
        <Skeleton className="mt-5 h-48 w-full" />
      </div>
    </section>
  )
}

export default function AddMenuItemPage() {
  return (
    <VendorGuard>
      <React.Suspense fallback={<AddMenuSkeleton />}>
        <AddMenuItemContent />
      </React.Suspense>
    </VendorGuard>
  )
}
