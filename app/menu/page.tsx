"use client"

import * as React from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  ChevronDown,
  MapPin,
  Pizza,
  RotateCcw,
  Search,
  Store,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useSession } from "@/lib/auth-client"

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type MenuItem = {
  _id: string
  itemName?: string
  name?: string
  category: string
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
  businessName?: string
}

type Status = "loading" | "ready" | "error"

function getName(item: MenuItem) {
  return item.itemName ?? item.name ?? "Menu item"
}

function priceLabel(price: number) {
  return `৳${Number(price).toLocaleString()}`
}

function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div className="aspect-[4/3] animate-pulse bg-muted" />
      <div className="flex flex-col gap-3 p-5">
        <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-9 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  )
}

function MenuCard({
  item,
  vendorName,
  isSessionPending,
  onViewDetails,
}: {
  item: MenuItem
  vendorName: string
  isSessionPending: boolean
  onViewDetails: () => void
}) {
  const name = getName(item)
  const image = item.images?.[0]

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-950/10">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {image ? (
          <Image
            src={image}
            alt={name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-orange-500/15 to-rose-500/10 text-orange-500">
            <Pizza className="size-12" />
          </div>
        )}
        <span className="absolute top-3 left-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
          {item.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 text-lg font-semibold tracking-tight">
            {name}
          </h3>
          <span className="shrink-0 text-lg font-semibold text-orange-600 dark:text-orange-400">
            {priceLabel(item.price)}
          </span>
        </div>

        <div className="flex flex-col gap-1.5 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4 shrink-0" />
            <span className="line-clamp-1">{item.location}</span>
          </span>
          <span className="flex items-center gap-1.5">
            <Store className="size-4 shrink-0" />
            <span className="line-clamp-1">{vendorName}</span>
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={isSessionPending}
          onClick={onViewDetails}
          className="mt-auto w-full justify-between border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
        >
          View Details
          <ChevronDown className="size-4 -rotate-90" />
        </Button>
      </div>
    </article>
  )
}

export default function BrowseMenuPage() {
  const router = useRouter()
  const { data: session, isPending: isSessionPending } = useSession()

  const [items, setItems] = React.useState<MenuItem[]>([])
  const [vendors, setVendors] = React.useState<Record<string, Vendor>>({})
  const [status, setStatus] = React.useState<Status>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [search, setSearch] = React.useState("")
  const [category, setCategory] = React.useState("")
  const [location, setLocation] = React.useState("")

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
          allItems.filter(
            (item) => item.status === "approved" && item.isActive !== false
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

  const categories = React.useMemo(
    () => Array.from(new Set(items.map((item) => item.category))).sort(),
    [items]
  )

  const locations = React.useMemo(
    () => Array.from(new Set(items.map((item) => item.location))).sort(),
    [items]
  )

  const filteredItems = React.useMemo(() => {
    const query = search.trim().toLowerCase()

    return items.filter((item) => {
      const matchesSearch = getName(item).toLowerCase().includes(query)
      const matchesCategory = !category || item.category === category
      const matchesLocation = !location || item.location === location

      return matchesSearch && matchesCategory && matchesLocation
    })
  }, [items, search, category, location])

  const hasFilters = Boolean(search || category || location)

  function resetFilters() {
    setSearch("")
    setCategory("")
    setLocation("")
  }

  function handleViewDetails(itemId: string) {
    if (!session?.user) {
      router.push(
        `/sign-in?callbackUrl=${encodeURIComponent(`/menu/${itemId}`)}`
      )
      return
    }

    router.push(`/menu/${itemId}`)
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.97_0.03_60)_0%,transparent_45%),radial-gradient(100%_100%_at_100%_100%,oklch(0.96_0.04_20)_0%,transparent_50%)] dark:bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.25_0.06_40)_0%,transparent_45%),radial-gradient(100%_100%_at_100%_100%,oklch(0.23_0.05_20)_0%,transparent_50%)]">
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="max-w-2xl">
          <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
            Fresh from the oven
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            Browse the PizzaHub menu
          </h1>
          <p className="mt-3 text-muted-foreground">
            Search local kitchens, filter by category or area, and find your
            next favourite slice. No account needed to browse.
          </p>
        </div>

        <div className="mt-8 rounded-2xl border bg-card/80 p-4 shadow-sm backdrop-blur sm:p-5">
          <div className="grid gap-4 md:grid-cols-[1.5fr_1fr_1fr_auto] md:items-end">
            <div className="flex flex-col gap-2">
              <label htmlFor="menu-search" className="text-sm font-medium">
                Search by name
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="menu-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search pizzas, sides, drinks..."
                  className="h-10 pl-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="menu-category" className="text-sm font-medium">
                Category
              </label>
              <div className="relative">
                <select
                  id="menu-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-input bg-transparent px-3 pr-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                >
                  <option value="">All categories</option>
                  {categories.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="menu-location" className="text-sm font-medium">
                Location
              </label>
              <div className="relative">
                <select
                  id="menu-location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  className="h-10 w-full appearance-none rounded-lg border border-input bg-transparent px-3 pr-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                >
                  <option value="">All locations</option>
                  {locations.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="h-10 gap-2"
            >
              <RotateCcw className="size-4" />
              Reset
            </Button>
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
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <Pizza className="size-6" />
            </span>
            <div>
              <p className="font-semibold">Could not load the menu</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Please check your connection and try again.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
            >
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
                {hasFilters ? "No items match your filters" : "No items yet"}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {hasFilters
                  ? "Try a different search, category or location."
                  : "Vendors are still adding their dishes. Check back soon."}
              </p>
            </div>
            {hasFilters ? (
              <Button type="button" variant="outline" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : null}

        {status === "ready" && filteredItems.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => {
              const vendor = vendors[item.vendorId ?? ""]
              const vendorName =
                vendor?.businessName ?? vendor?.name ?? "PizzaHub Vendor"

              return (
                <MenuCard
                  key={item._id}
                  item={item}
                  vendorName={vendorName}
                  isSessionPending={isSessionPending}
                  onViewDetails={() => handleViewDetails(item._id)}
                />
              )
            })}
          </div>
        ) : null}
      </section>
    </main>
  )
}
