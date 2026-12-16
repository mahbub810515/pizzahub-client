"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams, useRouter } from "next/navigation"
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Pizza,
  ShoppingBag,
  Store,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"
import { OrderType } from "@/types/orderType"
import { toast } from "@/components/ui/toast"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type MenuItem = {
  _id: string
  itemName?: string
  name?: string
  category: string
  description?: string
  price: number
  location: string
  images?: string[]
  status: string
  vendorId?: string
  isActive?: boolean
}

type Vendor = {
  _id: string
  name?: string
  email?: string
  businessName?: string
}

type SessionUser = {
  id: string
  name?: string | null
  email?: string | null
  role?: string | null
}

type Status = "loading" | "ready" | "error"

function getName(item: MenuItem) {
  return item.itemName ?? item.name ?? "Menu item"
}

function priceLabel(price: number) {
  return `৳${Number(price).toLocaleString()}`
}

function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.97_0.03_60)_0%,transparent_45%),radial-gradient(100%_100%_at_100%_100%,oklch(0.96_0.04_20)_0%,transparent_50%)] dark:bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.25_0.06_40)_0%,transparent_45%),radial-gradient(100%_100%_at_100%_100%,oklch(0.23_0.05_20)_0%,transparent_50%)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </div>
    </main>
  )
}

function StatePanel({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-card/70 px-6 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
        {icon}
      </span>
      <div>
        <p className="text-lg font-semibold">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  )
}

function DetailsSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="aspect-[4/3] animate-pulse rounded-3xl bg-muted" />
      <div className="flex flex-col gap-4">
        <div className="h-5 w-28 animate-pulse rounded bg-muted" />
        <div className="h-9 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-24 w-full animate-pulse rounded-xl bg-muted" />
        <div className="h-10 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-40 w-full animate-pulse rounded-2xl bg-muted" />
      </div>
    </div>
  )
}

function MenuGallery({ images, name }: { images: string[]; name: string }) {
  const [activeImage, setActiveImage] = React.useState(0)
  const currentImage = images[activeImage]

  return (
    <div className="flex flex-col gap-3">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border bg-muted">
        {currentImage ? (
          <Image
            src={currentImage}
            alt={name}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
            priority
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-orange-500/15 to-rose-500/10 text-orange-500">
            <Pizza className="size-16" />
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-4 gap-3">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActiveImage(index)}
              aria-label={`View ${name} image ${index + 1}`}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border transition-all",
                activeImage === index
                  ? "ring-2 ring-orange-500 ring-offset-2 ring-offset-background"
                  : "opacity-70 hover:opacity-100"
              )}
            >
              <Image
                src={image}
                alt={`${name} image ${index + 1}`}
                fill
                sizes="25vw"
                className="object-cover"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function OrderForm({ item }: { item: MenuItem }) {
  const router = useRouter();
  const { data: session } = useSession()
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)

  const today = new Date().toLocaleDateString("en-CA")

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    const form = event.currentTarget
    const formData = new FormData(form)
    const deliveryDate = String(formData.get("deliveryDate") ?? "")
    const deliveryAddress = String(formData.get("deliveryAddress") ?? "").trim()
    const message = String(formData.get("message") ?? "").trim()
    const customerId = session?.user?.id
    const vendorId = item.vendorId

    if (!deliveryDate || !deliveryAddress) {
      setError("Please choose a delivery date and enter your address.")
      return
    }

    if (deliveryDate < today) {
      setError("The delivery date cannot be in the past.")
      return
    }

    if (!customerId) {
      setError("Please sign in again to place your order.")
      return
    }

    if (!vendorId) {
      setError("This item is missing vendor information.")
      return
    }

    const orderData: OrderType = {
      itemId: item._id,
      customerId,
      vendorId,
      deliveryDate,
      deliveryAddress,
      message,
      status: "pending",
      createdAt: new Date().toISOString(),
    }

    setIsSubmitting(true)
    try {
      const response = await fetch(`${API_URL}/order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      })
      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not place your order.")
      }

      toast.add({
        type:"success",
        title:"order menu item",
        description:"Order placed successfully. The vendor will review it shortly."
      })      
      router.push("/menu")    
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not place your order."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="rounded-3xl border bg-card/80 p-6 shadow-sm backdrop-blur sm:p-8">
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm">
          <ShoppingBag className="size-5" />
        </span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">
            Place an order
          </h2>
          <p className="text-sm text-muted-foreground">
            Choose a delivery date and tell the vendor where to send it.
          </p>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {success ? (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          <span>{success}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="deliveryDate">Delivery date</Label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="deliveryDate"
                name="deliveryDate"
                type="date"
                min={today}
                required
                className="h-11 pl-10"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="deliveryAddress">Delivery address</Label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="deliveryAddress"
                name="deliveryAddress"
                type="text"
                placeholder="House, road, area, city"
                required
                className="h-11 pl-10"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="message">
            Additional message{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </Label>
          <div className="relative">
            <MessageSquare className="pointer-events-none absolute top-3 left-3 size-4 text-muted-foreground" />
            <textarea
              id="message"
              name="message"
              rows={4}
              placeholder="Special instructions, extra toppings, landmark..."
              className="w-full resize-none rounded-lg border border-input bg-transparent py-2.5 pr-3 pl-10 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
            />
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isSubmitting}
          className="w-full gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg sm:w-fit"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Placing order...
            </>
          ) : (
            <>
              Place order
              <ShoppingBag className="size-4" />
            </>
          )}
        </Button>
      </form>
    </div>
  )
}

export default function MenuItemDetailsPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { data: session, isPending: isSessionPending } = useSession()

  const id = params.id
  const [item, setItem] = React.useState<MenuItem | null>(null)
  const [vendor, setVendor] = React.useState<Vendor | null>(null)
  const [status, setStatus] = React.useState<Status>("loading")
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    if (!isSessionPending && !session?.user) {
      router.replace(
        `/sign-in?callbackUrl=${encodeURIComponent(`/menu/${id}`)}`
      )
    }
  }, [isSessionPending, session, router, id])

  React.useEffect(() => {
    if (!id) return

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
        const foundItem = allItems.find((entry) => entry._id === id) ?? null

        setItem(foundItem)
        setVendor(
          foundItem
            ? (users.find((user) => user._id === foundItem.vendorId) ?? null)
            : null
        )
        setStatus("ready")
      } catch {
        if (controller.signal.aborted) return
        setStatus("error")
      }
    }

    load()

    return () => controller.abort()
  }, [id, attempt])

  if (isSessionPending || !session?.user) {
    return (
      <PageShell>
        <StatePanel
          icon={<Loader2 className="size-6 animate-spin" />}
          title="Checking your account"
          description="You need to sign in to view this menu item."
        />
      </PageShell>
    )
  }

  if (status === "loading") {
    return (
      <PageShell>
        <DetailsSkeleton />
      </PageShell>
    )
  }

  if (status === "error") {
    return (
      <PageShell>
        <StatePanel
          icon={<Pizza className="size-6" />}
          title="Could not load this item"
          description="Please check your connection and try again."
          action={
            <Button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
            >
              Try again
            </Button>
          }
        />
      </PageShell>
    )
  }

  if (!item) {
    return (
      <PageShell>
        <StatePanel
          icon={<Pizza className="size-6" />}
          title="Menu item not found"
          description="This item may have been removed, or the link is incorrect."
          action={
            <Button
              nativeButton={false}
              render={<Link href="/menu" />}
              variant="outline"
              className="gap-2"
            >
              <ArrowLeft className="size-4" />
              Back to menu
            </Button>
          }
        />
      </PageShell>
    )
  }

  const isAvailable = item.status === "approved" && item.isActive !== false

  if (!isAvailable) {
    return (
      <PageShell>
        <StatePanel
          icon={<Lock className="size-6" />}
          title="This item is not available"
          description="It has not been approved yet, or the vendor has paused it."
          action={
            <Button
              nativeButton={false}
              render={<Link href="/menu" />}
              variant="outline"
              className="gap-2"
            >
              <ArrowLeft className="size-4" />
              Browse other items
            </Button>
          }
        />
      </PageShell>
    )
  }

  const user = session.user as SessionUser
  const isAdmin = user.role === "admin"
  const isOwner = item.vendorId === user.id
  const canOrder = !isAdmin && !isOwner
  const name = getName(item)
  const images = (item.images ?? []).filter(Boolean)
  const vendorName = vendor?.businessName ?? vendor?.name ?? "PizzaHub Vendor"

  return (
    <PageShell>
      <Button
        nativeButton={false}
        render={<Link href="/menu" />}
        variant="ghost"
        className="mb-6 gap-2 text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Back to menu
      </Button>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <MenuGallery key={item._id} images={images} name={name} />

        <div className="flex flex-col">
          <span className="w-fit rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-600 dark:text-orange-400">
            {item.category}
          </span>

          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            {name}
          </h1>

          <p className="mt-3 text-2xl font-semibold text-orange-600 dark:text-orange-400">
            {priceLabel(item.price)}
          </p>

          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            {item.description ||
              "A freshly prepared dish from a local PizzaHub kitchen."}
          </p>

          <dl className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border bg-card/70 p-4">
              <dt className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <MapPin className="size-4" />
                Location
              </dt>
              <dd className="mt-1 font-medium">{item.location}</dd>
            </div>

            <div className="rounded-2xl border bg-card/70 p-4">
              <dt className="flex items-center gap-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <Store className="size-4" />
                Vendor
              </dt>
              <dd className="mt-1">
                <span className="font-medium">{vendorName}</span>
                {vendor?.email ? (
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {vendor.email}
                  </span>
                ) : null}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-4" />
            Available for orders
          </div>
        </div>
      </div>

      <div className="mt-10">
        {canOrder ? (
          <OrderForm item={item} />
        ) : (
          <div className="flex items-start gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/5 p-5 text-sm">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-orange-600 dark:text-orange-400" />
            <div>
              <p className="font-semibold">Ordering is not available</p>
              <p className="mt-1 text-muted-foreground">
                {isAdmin
                  ? "Admins cannot place customer orders."
                  : "You cannot order your own menu item."}
              </p>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  )
}
