"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Ban,
  CalendarDays,
  CheckCircle2,
  Eye,
  Loader2,
  Mail,
  Pizza,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  UserRound,
} from "lucide-react"

import { AdminGuard } from "@/components/admin-guard"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"

type User = {
  _id: string
  name?: string
  email?: string
  image?: string
  role?: string
  isBlocked?: boolean
  businessName?: string
  subscriptionPlan?: string
  createdAt?: string | Date
}

type LoadState = "loading" | "ready" | "error"
type RoleFilter = "all" | "vendor" | "customer" | "admin"

const roleFilterOptions: { value: RoleFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "vendor", label: "Vendors" },
  { value: "customer", label: "Customers" },
  { value: "admin", label: "Admins" },
]

const roleStyles: Record<string, string> = {
  admin:
    "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-400",
  vendor:
    "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  customer:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
}

const roleLabels: Record<string, string> = {
  admin: "Admin",
  vendor: "Vendor",
  customer: "Customer",
}

function initials(name?: string) {
  if (!name) return "U"
  const parts = name.trim().split(/\s+/).slice(0, 2)
  const value = parts.map((part) => part[0]?.toUpperCase() ?? "").join("")
  return value || "U"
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

function RoleBadge({ role }: { role?: string }) {
  const key = role ?? "customer"
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        roleStyles[key] ?? "border-border bg-muted text-muted-foreground"
      )}
    >
      {roleLabels[key] ?? key}
    </span>
  )
}

function BlockedBadge({ isBlocked }: { isBlocked?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        isBlocked
          ? "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400"
          : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
      )}
    >
      {isBlocked ? "Blocked" : "Active"}
    </span>
  )
}

function ManageUsersContent() {
  const { data: session } = useSession()
  const adminId = session?.user?.id

  const [users, setUsers] = React.useState<User[]>([])
  const [status, setStatus] = React.useState<LoadState>("loading")
  const [attempt, setAttempt] = React.useState(0)
  const [search, setSearch] = React.useState("")
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all")
  const [selected, setSelected] = React.useState<User | null>(null)
  const [blockingId, setBlockingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    const controller = new AbortController()

    async function load() {
      setStatus("loading")
      try {
        const response = await fetch(`${API_URL}/users`, {
          signal: controller.signal,
        })

        if (!response.ok) throw new Error("Failed to load users")

        const allUsers: User[] = await response.json()
        setUsers(
          allUsers.sort(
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

  const counts = React.useMemo<Record<RoleFilter, number>>(
    () => ({
      all: users.length,
      vendor: users.filter((user) => user.role === "vendor").length,
      customer: users.filter((user) => user.role === "customer").length,
      admin: users.filter((user) => user.role === "admin").length,
    }),
    [users]
  )

  const filteredUsers = React.useMemo(() => {
    const query = search.trim().toLowerCase()

    return users.filter((user) => {
      const name = (user.name ?? "").toLowerCase()
      const email = (user.email ?? "").toLowerCase()
      const business = (user.businessName ?? "").toLowerCase()
      const matchesSearch =
        !query ||
        name.includes(query) ||
        email.includes(query) ||
        business.includes(query)
      const matchesRole = roleFilter === "all" || user.role === roleFilter

      return matchesSearch && matchesRole
    })
  }, [users, search, roleFilter])

  async function toggleBlock(user: User) {
    if (!adminId || !user._id) return

    const nextBlocked = !user.isBlocked
    setBlockingId(user._id)

    try {
      const response = await fetch(`${API_URL}/users/${user._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminId, isBlocked: nextBlocked }),
      })

      const result = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(result?.message ?? "Could not update this user.")
      }

      setUsers((prev) =>
        prev.map((entry) =>
          entry._id === user._id
            ? { ...entry, isBlocked: nextBlocked }
            : entry
        )
      )
      setSelected((prev) =>
        prev && prev._id === user._id
          ? { ...prev, isBlocked: nextBlocked }
          : prev
      )
      toast.add({
        type: "success",
        title: nextBlocked ? "User blocked" : "User unblocked",
        description: nextBlocked
          ? `${user.name ?? "This user"} can no longer use protected features.`
          : `${user.name ?? "This user"} can access their account again.`,
      })
    } catch (err) {
      toast.add({
        type: "error",
        title: "Could not update user",
        description:
          err instanceof Error ? err.message : "Please try again later.",
      })
    } finally {
      setBlockingId(null)
    }
  }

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
          Manage Users
        </h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          View every registered account, search by name or email, and block or
          unblock users.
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
              placeholder="Search by name or email..."
              className="h-10 pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {roleFilterOptions.map((option) => {
              const isActive = roleFilter === option.value

              return (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={isActive ? "default" : "outline"}
                  onClick={() => setRoleFilter(option.value)}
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
          Showing {filteredUsers.length}{" "}
          {filteredUsers.length === 1 ? "user" : "users"}
        </p>
      ) : null}

      {status === "loading" ? (
        <div className="mt-6 flex flex-col gap-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 rounded-2xl border bg-card p-4"
            >
              <Skeleton className="size-11 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-8 w-24 rounded-lg" />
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
            <p className="font-semibold">Could not load users</p>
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

      {status === "ready" && filteredUsers.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-muted/30 px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
            <UserRound className="size-6" />
          </span>
          <div>
            <p className="font-semibold">No users match your filters</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search term or role.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearch("")
              setRoleFilter("all")
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : null}

      {status === "ready" && filteredUsers.length > 0 ? (
        <div className="mt-4 flex flex-col gap-3">
          {filteredUsers.map((user) => {
            const isBusy = blockingId === user._id
            const isSelf = user._id === adminId
            const cantBlock = isSelf || user.role === "admin"

            return (
              <article
                key={user._id}
                className="flex flex-col gap-4 rounded-2xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:flex-row sm:items-center"
              >
                <Avatar className="size-11">
                  <AvatarImage
                    src={user.image ?? undefined}
                    alt={user.name ?? "User"}
                  />
                  <AvatarFallback>{initials(user.name)}</AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold tracking-tight">
                      {user.name ?? "Unnamed user"}
                    </h2>
                    <RoleBadge role={user.role} />
                    <BlockedBadge isBlocked={user.isBlocked} />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                    <Mail className="size-3.5 shrink-0" />
                    {user.email ?? "No email"}
                  </p>
                  {user.role === "vendor" ? (
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Store className="size-3.5" />
                        {user.businessName ?? "Restaurant"}
                      </span>
                      <span className="text-muted-foreground/50">·</span>
                      <span className="capitalize">
                        {user.subscriptionPlan ?? "free"} plan
                      </span>
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelected(user)}
                    className="gap-1.5"
                  >
                    <Eye className="size-3.5" />
                    View details
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isBusy || cantBlock}
                    title={
                      isSelf
                        ? "You cannot block your own account"
                        : user.role === "admin"
                          ? "Admin accounts cannot be blocked"
                          : undefined
                    }
                    onClick={() => toggleBlock(user)}
                    className={cn(
                      "gap-1.5",
                      user.isBlocked
                        ? "border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                        : "border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    )}
                  >
                    {isBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : user.isBlocked ? (
                      <CheckCircle2 className="size-3.5" />
                    ) : (
                      <Ban className="size-3.5" />
                    )}
                    {user.isBlocked ? "Unblock" : "Block"}
                  </Button>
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
                <SheetTitle>User details</SheetTitle>
                <SheetDescription>
                  Joined {formatDate(selected.createdAt)}
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-5 px-4 pb-6">
                <div className="flex items-center gap-3">
                  <Avatar className="size-14">
                    <AvatarImage
                      src={selected.image ?? undefined}
                      alt={selected.name ?? "User"}
                    />
                    <AvatarFallback>{initials(selected.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold tracking-tight">
                      {selected.name ?? "Unnamed user"}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <RoleBadge role={selected.role} />
                      <BlockedBadge isBlocked={selected.isBlocked} />
                    </div>
                  </div>
                </div>

                <dl className="flex flex-col gap-3 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <Mail className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Email
                      </dt>
                      <dd className="mt-0.5 font-medium break-words">
                        {selected.email ?? "—"}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <ShieldCheck className="size-4" />
                    </span>
                    <div>
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Role
                      </dt>
                      <dd className="mt-0.5 font-medium capitalize">
                        {selected.role ?? "customer"}
                      </dd>
                    </div>
                  </div>

                  {selected.role === "vendor" ? (
                    <>
                      <div className="flex items-start gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                          <Store className="size-4" />
                        </span>
                        <div>
                          <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            Business
                          </dt>
                          <dd className="mt-0.5 font-medium">
                            {selected.businessName ?? "—"}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                          <CheckCircle2 className="size-4" />
                        </span>
                        <div>
                          <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                            Subscription
                          </dt>
                          <dd className="mt-0.5 font-medium capitalize">
                            {selected.subscriptionPlan ?? "free"} plan
                          </dd>
                        </div>
                      </div>
                    </>
                  ) : null}

                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <CalendarDays className="size-4" />
                    </span>
                    <div>
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        Joined
                      </dt>
                      <dd className="mt-0.5 font-medium">
                        {formatDate(selected.createdAt)}
                      </dd>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                      <UserRound className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                        User ID
                      </dt>
                      <dd className="mt-0.5 font-mono text-xs break-all text-muted-foreground">
                        {selected._id}
                      </dd>
                    </div>
                  </div>
                </dl>

                {selected._id === adminId || selected.role === "admin" ? (
                  <p className="rounded-xl border bg-muted/30 px-3.5 py-3 text-xs text-muted-foreground">
                    {selected._id === adminId
                      ? "You cannot block your own account."
                      : "Admin accounts cannot be blocked."}
                  </p>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={blockingId === selected._id}
                    onClick={() => toggleBlock(selected)}
                    className={cn(
                      "w-fit gap-2",
                      selected.isBlocked
                        ? "border-emerald-500/30 text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                        : "border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                    )}
                  >
                    {blockingId === selected._id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : selected.isBlocked ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <Ban className="size-4" />
                    )}
                    {selected.isBlocked ? "Unblock user" : "Block user"}
                  </Button>
                )}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </section>
  )
}

export default function ManageUsersPage() {
  return (
    <AdminGuard>
      <ManageUsersContent />
    </AdminGuard>
  )
}
