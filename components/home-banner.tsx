import Link from "next/link"
import { ArrowRight, Clock3, Sparkles, Star, Store, Truck } from "lucide-react"

import { Button } from "@/components/ui/button"

function PizzaIllustration() {
  return (
    <svg
      viewBox="0 0 520 520"
      role="img"
      aria-label="Illustration of a freshly baked pizza"
      className="h-auto w-full max-w-[30rem] drop-shadow-[0_30px_60px_rgba(124,45,18,0.25)]"
    >
      <defs>
        <radialGradient id="cheese" cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#FFE7A3" />
          <stop offset="70%" stopColor="#FBC65A" />
          <stop offset="100%" stopColor="#F2A93B" />
        </radialGradient>
        <linearGradient id="crust" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#EAA85B" />
          <stop offset="55%" stopColor="#D98A3C" />
          <stop offset="100%" stopColor="#B96B26" />
        </linearGradient>
        <radialGradient id="pepperoni" cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#D8433A" />
          <stop offset="100%" stopColor="#9E231D" />
        </radialGradient>
        <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#4D9B4A" />
          <stop offset="100%" stopColor="#2F6F33" />
        </linearGradient>
      </defs>

      <ellipse cx="262" cy="468" rx="168" ry="24" fill="#7C2D12" opacity="0.12" />

      <circle cx="260" cy="260" r="206" fill="url(#crust)" />
      <circle cx="260" cy="260" r="190" fill="#F1B453" opacity="0.55" />
      <circle cx="260" cy="260" r="176" fill="#DD4A3C" />
      <circle cx="260" cy="260" r="166" fill="url(#cheese)" />

      <g fill="#FFDD8A" opacity="0.85">
        <circle cx="205" cy="205" r="26" />
        <circle cx="330" cy="230" r="30" />
        <circle cx="255" cy="330" r="28" />
        <circle cx="185" cy="310" r="20" />
        <circle cx="340" cy="330" r="18" />
      </g>

      <g stroke="#E0A32E" strokeWidth="2.5" strokeLinecap="round" opacity="0.55">
        <path d="M260 260 414 174" />
        <path d="M260 260 386 360" />
        <path d="M260 260 134 356" />
        <path d="M260 260 108 190" />
      </g>

      <g fill="url(#pepperoni)">
        <circle cx="206" cy="196" r="23" />
        <circle cx="318" cy="184" r="21" />
        <circle cx="356" cy="272" r="20" />
        <circle cx="276" cy="298" r="22" />
        <circle cx="184" cy="292" r="21" />
        <circle cx="214" cy="362" r="19" />
        <circle cx="338" cy="356" r="17" />
      </g>

      <g fill="#7F1D1D" opacity="0.35">
        <circle cx="200" cy="190" r="5" />
        <circle cx="312" cy="178" r="4" />
        <circle cx="351" cy="267" r="4" />
        <circle cx="271" cy="292" r="5" />
        <circle cx="179" cy="287" r="4" />
        <circle cx="209" cy="357" r="4" />
        <circle cx="334" cy="352" r="4" />
      </g>

      <g fill="url(#leaf)">
        <ellipse cx="252" cy="154" rx="17" ry="9" transform="rotate(-32 252 154)" />
        <ellipse cx="372" cy="222" rx="15" ry="8" transform="rotate(28 372 222)" />
        <ellipse cx="150" cy="246" rx="15" ry="8" transform="rotate(-18 150 246)" />
        <ellipse cx="300" cy="372" rx="16" ry="8" transform="rotate(24 300 372)" />
        <ellipse cx="176" cy="352" rx="13" ry="7" transform="rotate(-40 176 352)" />
      </g>

      <g fill="none" stroke="#FDE68A" strokeWidth="6" strokeLinecap="round" opacity="0.7">
        <path d="M164 118c14-18 34-30 56-36" />
        <path d="M318 106c22 6 41 20 54 38" />
      </g>
    </svg>
  )
}

export function HomeBanner() {
  return (
    <section className="relative isolate overflow-hidden border-b border-border/60 bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.97_0.035_65)_0%,transparent_50%),radial-gradient(110%_110%_at_100%_100%,oklch(0.96_0.045_25)_0%,transparent_55%)] dark:bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.24_0.05_45)_0%,transparent_50%),radial-gradient(110%_110%_at_100%_100%,oklch(0.23_0.05_25)_0%,transparent_55%)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 size-96 rounded-full bg-orange-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-32 size-[28rem] rounded-full bg-rose-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(circle_at_1px_1px,currentColor_1px,transparent_0)] [background-size:26px_26px]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-24">
        <div className="flex min-w-0 flex-col items-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/25 bg-orange-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-orange-700 uppercase dark:text-orange-300">
            <Sparkles className="size-3.5" />
            Fresh out of the oven
          </span>

          <h1 className="mt-6 max-w-2xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Hot &amp; Fresh Pizza{" "}
            <span className="bg-gradient-to-r from-orange-500 via-rose-500 to-red-600 bg-clip-text text-transparent">
              Delivered to Your Door
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Discover local pizza shops, build your perfect slice, and track every
            order from the oven to your doorstep. Real dough, real toppings, real
            fast.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-center">
            <Button
              nativeButton={false}
              render={<Link href="/menu" />}
              size="lg"
              className="h-12 gap-2 bg-gradient-to-r from-orange-500 to-rose-500 px-6 text-base text-white shadow-lg shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-xl"
            >
              Explore Pizza Menu
              <ArrowRight className="size-4" />
            </Button>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock3 className="size-4 text-orange-500" />
              Delivery in 30 minutes or less
            </div>
          </div>

          <dl className="mt-10 grid w-full max-w-md grid-cols-3 gap-4 border-t border-border/70 pt-6">
            {[
              { value: "4.9", label: "Average rating", icon: <Star className="size-3.5" /> },
              { value: "120+", label: "Local vendors", icon: <Store className="size-3.5" /> },
              { value: "30 min", label: "Fast delivery", icon: <Clock3 className="size-3.5" /> },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col gap-1">
                <dt className="flex items-center gap-1.5 text-lg font-semibold tracking-tight">
                  <span className="text-orange-500">{stat.icon}</span>
                  {stat.value}
                </dt>
                <dd className="text-xs text-muted-foreground">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto flex w-full min-w-0 max-w-md items-center justify-center lg:max-w-none">
          <div
            aria-hidden="true"
            className="absolute inset-6 rounded-full bg-gradient-to-br from-orange-500/25 via-rose-500/15 to-transparent blur-2xl"
          />
          <div className="relative w-full animate-in duration-700 fade-in">
            <PizzaIllustration />

            <div className="absolute -top-2 -left-2 flex items-center gap-2 rounded-2xl border border-border/70 bg-background/90 px-3.5 py-2.5 shadow-lg shadow-orange-950/10 backdrop-blur-sm sm:top-4 sm:-left-4">
              <span className="flex size-8 items-center justify-center rounded-full bg-amber-400/15 text-amber-500">
                <Star className="size-4 fill-current" />
              </span>
              <div>
                <p className="text-sm font-semibold leading-none">4.9 / 5</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  2k+ happy foodies
                </p>
              </div>
            </div>

            <div className="absolute -right-2 bottom-6 flex items-center gap-2 rounded-2xl border border-border/70 bg-background/90 px-3.5 py-2.5 shadow-lg shadow-orange-950/10 backdrop-blur-sm sm:-right-4 sm:bottom-12">
              <span className="flex size-8 items-center justify-center rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400">
                <Truck className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold leading-none">Free delivery</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  On orders over $25
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
