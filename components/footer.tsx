import Link from "next/link"
import { Mail, MapPin, Phone, Pizza } from "lucide-react"

import { Button } from "@/components/ui/button"

const exploreLinks = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Browse Menu" },
]

const accountLinks = [
  { href: "/sign-in", label: "Sign In" },
  { href: "/sign-up", label: "Create Account" },
]

const contactItems = [
  {
    icon: Mail,
    label: "support@pizzahub.com",
    href: "mailto:support@pizzahub.com",
  },
  {
    icon: Phone,
    label: "+880 1700-000000",
    href: "tel:+8801700000000",
  },
  {
    icon: MapPin,
    label: "Gulshan, Dhaka, Bangladesh",
    href: "https://maps.google.com/?q=Gulshan,Dhaka,Bangladesh",
  },
]

function XIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  )
}

function FacebookIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  )
}

function InstagramIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

const socialLinks = [
  { label: "X", href: "https://x.com", icon: XIcon },
  { label: "Facebook", href: "https://facebook.com", icon: FacebookIcon },
  { label: "Instagram", href: "https://instagram.com", icon: InstagramIcon },
]

export function Footer() {
  return (
    <footer className="border-t bg-gradient-to-b from-background to-orange-500/5">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
          <div>
            <Link href="/" className="group flex w-fit items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-rose-500 to-red-600 text-white shadow-sm shadow-orange-500/30 transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-6">
                <Pizza className="size-5" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                Pizza<span className="text-orange-500">Hub</span>
              </span>
            </Link>

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Hot, fresh pizza from local kitchens, delivered to your door.
              Discover your next favourite slice with PizzaHub.
            </p>

            <div className="mt-6 flex items-center gap-2">
              {socialLinks.map((social) => (
                <Button
                  key={social.label}
                  nativeButton={false}
                  render={
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={social.label}
                    />
                  }
                  variant="outline"
                  size="icon"
                  className="rounded-full text-muted-foreground hover:text-orange-600 dark:hover:text-orange-400"
                >
                  <social.icon className="size-4" />
                </Button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-sm font-semibold">Explore</h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-orange-600 dark:hover:text-orange-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold">Account</h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-sm">
              {accountLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground transition-colors hover:text-orange-600 dark:hover:text-orange-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold">Contact</h2>
            <ul className="mt-4 flex flex-col gap-3 text-sm">
              {contactItems.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target={item.href.startsWith("http") ? "_blank" : undefined}
                    rel={
                      item.href.startsWith("http") ? "noreferrer" : undefined
                    }
                    className="flex items-start gap-2.5 text-muted-foreground transition-colors hover:text-orange-600 dark:hover:text-orange-400"
                  >
                    <item.icon className="mt-0.5 size-4 shrink-0" />
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t pt-6 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} PizzaHub. All rights reserved.</p>
          <p>Fresh pizza, delivered with care.</p>
        </div>
      </div>
    </footer>
  )
}
