"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, MapPin, Pizza, Store } from "lucide-react"

import { Button } from "@/components/ui/button"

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

function priceLabel(price: number) {
  return `৳${Number(price).toLocaleString()}`
}

export function FeaturedMenu() {
  const [items, setItems] = React.useState<MenuItem[]>([])
  const [vendors, setVendors] = React.useState<Record<string, Vendor>>({})
  const [status, setStatus] = React.useState<Status>("loading")
  const [attempt, setAttempt] = React.useState(0)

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

        setVendors(
          Object.fromEntries(users.map((user) => [user._id, user]))
        )
        setItems(
          allItems
            .filter((item) => item.status === "approved" && item.isActive !== false)
            .slice(0, 6)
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

  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-xs font-semibold tracking-wide text-orange-600 uppercase dark:text-orange-400">
              Fresh picks
            </span>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Featured Menu Items
            </h2>
            <p className="mt-2 max-w-xl text-muted-foreground">
              Handpicked dishes from local kitchens, ready to be delivered hot
              to your door.
            </p>
          </div>

          <Button
            nativeButton={false}
            render={<Link href="/menu" />}
            variant="outline"
            className="w-fit gap-2"
          >
            View all items
            <ArrowRight className="size-4" />
          </Button>
        </div>

        {status === "loading" ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border bg-card"
              >
                <div className="aspect-[4/3] animate-pulse bg-muted" />
                <div className="flex flex-col gap-3 p-5">
                  <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
                  <div className="mt-2 h-9 w-full animate-pulse rounded-lg bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {status === "error" ? (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <Pizza className="size-6" />
            </span>
            <div>
              <p className="font-semibold">Could not load the menu</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Please check your connection and try again.
              </p>
            </div>
            <Button onClick={() => setAttempt((value) => value + 1)}>
              Try again
            </Button>
          </div>
        ) : null}

        {status === "ready" && items.length === 0 ? (
          <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <Pizza className="size-6" />
            </span>
            <div>
              <p className="font-semibold">No featured items yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                New dishes are on the way. Check back soon.
              </p>
            </div>
          </div>
        ) : null}

        {status === "ready" && items.length > 0 ? (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const vendor = vendors[item.vendorId ?? ""]
              const name = item.itemName ?? item.name ?? "Menu item"
              const image = item.images?.[0]
              const vendorName =
                vendor?.businessName ?? vendor?.name ?? "PizzaHub Vendor"

              return (
                <article
                  key={item._id}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-orange-950/10"
                >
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
                      nativeButton={false}
                      render={<Link href={`/menu/${item._id}`} />}
                      variant="outline"
                      className="mt-auto w-full justify-between border-orange-500/30 hover:border-orange-500/60 hover:bg-orange-500/5"
                    >
                      View Details
                      <ArrowRight className="size-4" />
                    </Button>
                  </div>
                </article>
              )
            })}
          </div>
        ) : null}
      </div>
    </section>
  )
}
