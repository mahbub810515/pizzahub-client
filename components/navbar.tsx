"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Pizza,
  Settings,
  ShoppingBag,
  Store,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { authClient, useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type Role = "customer" | "vendor" | "admin"

type NavLink = {
  href: string
  label: string
  icon: React.ReactNode
}

const publicLinks: NavLink[] = [
  { href: "/", label: "Home", icon: <Pizza /> },
  { href: "/menu", label: "Browse Menu", icon: <ShoppingBag /> },
]

const roleLinks: Record<Role, NavLink[]> = {
  customer: [{ href: "/orders", label: "My Orders", icon: <ClipboardList /> }],
  vendor: [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    {
      href: "/dashboard/orders",
      label: "Orders",
      icon: <ClipboardList />,
    },
  ],
  admin: [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    { href: "/dashboard/menu", label: "Manage Menu", icon: <Store /> },
    {
      href: "/dashboard/orders",
      label: "Orders",
      icon: <ClipboardList />,
    },
  ],
}

function resolveRole(role: string | null | undefined): Role {
  return role === "admin" || role === "vendor" ? role : "customer"
}

function getInitials(name: string | null | undefined) {
  if (!name) return "U"

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase()
}

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

function Brand({ onClick }: { onClick?: () => void }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="group flex shrink-0 items-center gap-2.5"
    >
      <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-rose-500 to-red-600 text-white shadow-sm shadow-orange-500/30 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-6">
        <Pizza className="size-5" />
      </span>
      <span className="text-lg font-semibold tracking-tight">
        Pizza<span className="text-orange-500">Hub</span>
      </span>
    </Link>
  )
}

function DesktopLink({
  href,
  label,
  icon,
  pathname,
}: NavLink & { pathname: string }) {
  const active = isActive(pathname, href)

  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-orange-500/10 text-orange-600 dark:text-orange-400"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <span className="[&_svg]:size-4">{icon}</span>
      {label}
    </Link>
  )
}

function MobileLink({
  href,
  label,
  icon,
  pathname,
  onNavigate,
}: NavLink & { pathname: string; onNavigate: () => void }) {
  const active = isActive(pathname, href)

  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
        active
          ? "bg-orange-500/10 text-orange-600 dark:text-orange-400"
          : "text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      <span className="[&_svg]:size-4">{icon}</span>
      {label}
    </Link>
  )
}

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [signingOut, setSigningOut] = React.useState(false)

  const user = session?.user as
    | {
        name?: string | null
        email?: string | null
        image?: string | null
        role?: string | null
      }
    | undefined

  const role = resolveRole(session?.user?.role)  
  const links = user ? [...publicLinks, ...roleLinks[role]] : publicLinks

  async function handleSignOut() {
    setSigningOut(true)
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            setMobileOpen(false)
            router.refresh()
          },
        },
      })
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl supports-backdrop-filter:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Brand />

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <DesktopLink key={link.href} {...link} pathname={pathname} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {isPending ? (
            <div className="size-9 animate-pulse rounded-full bg-muted" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    className="h-10 gap-2 rounded-full pr-3 pl-1.5 hover:bg-muted"
                  />
                }
              >
                <Avatar size="sm">
                  <AvatarImage
                    src={user.image ?? undefined}
                    alt={user.name ?? "Profile"}
                  />
                  <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-32 truncate text-sm font-medium lg:inline">
                  {user.name}
                </span>
                <ChevronDown className="size-4 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-64 p-2"
              >
                <div className="flex items-center gap-3 p-2">
                  <Avatar size="lg">
                    <AvatarImage
                      src={user.image ?? undefined}
                      alt={user.name ?? "Profile"}
                    />
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {user.name ?? "PizzaHub user"}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </p>
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="capitalize">
                    {role} account
                  </DropdownMenuLabel>
                  <DropdownMenuItem render={<Link href={`dashboard/${role}`} />}>
                    <LayoutDashboard />
                    Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem render={<Link href="/profile/settings" />}>
                    <Settings />
                    Profile Settings
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={signingOut}
                  onClick={handleSignOut}
                >
                  <LogOut />
                  {signingOut ? "Logging out..." : "Logout"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button
              nativeButton={false}
                render={<Link href="/sign-in" />}
                variant="ghost"
                className="hidden sm:inline-flex"
              >
                Sign In
              </Button>
              <Button
              nativeButton={false}
                render={<Link href="/sign-up" />}
                className="hidden bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-sm shadow-orange-500/25 hover:from-orange-500/90 hover:to-rose-500/90 sm:inline-flex"
              >
                Sign Up
              </Button>
            </>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open menu"
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-sm">
              <SheetHeader className="border-b">
                <SheetTitle>
                  <Brand onClick={() => setMobileOpen(false)} />
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-1 px-4">
                {links.map((link) => (
                  <MobileLink
                    key={link.href}
                    {...link}
                    pathname={pathname}
                    onNavigate={() => setMobileOpen(false)}
                  />
                ))}
              </nav>
              <div className="mt-auto border-t p-4">
                {isPending ? (
                  <div className="h-10 animate-pulse rounded-full bg-muted" />
                ) : user ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-3">
                      <Avatar>
                        <AvatarImage
                          src={user.image ?? undefined}
                          alt={user.name ?? "Profile"}
                        />
                        <AvatarFallback>
                          {getInitials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {user.name ?? "PizzaHub user"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <Button
                      render={<Link href="/profile/settings" />}
                      variant="outline"
                      className="justify-start"
                      onClick={() => setMobileOpen(false)}
                    >
                      <Settings />
                      Profile Settings
                    </Button>
                    <Button
                      variant="destructive"
                      className="justify-start"
                      disabled={signingOut}
                      onClick={handleSignOut}
                    >
                      <LogOut />
                      {signingOut ? "Logging out..." : "Logout"}
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <Button
                      render={<Link href="/sign-in" />}
                      variant="outline"
                      onClick={() => setMobileOpen(false)}
                    >
                      Sign In
                    </Button>
                    <Button
                      render={<Link href="/sign-up" />}
                      className="bg-gradient-to-r from-orange-500 to-rose-500 text-white"
                      onClick={() => setMobileOpen(false)}
                    >
                      Sign Up
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
