"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChefHat,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Pizza,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { authClient, signIn } from "@/lib/auth-client"
import { useRouter } from "next/navigation"
import { toast } from "@/components/ui/toast"

function GoogleIcon(props: React.ComponentProps<"svg">) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.86c2.26-2.08 3.59-5.15 3.59-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.86-3c-1.07.72-2.44 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.29v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58v-3.1H1.29a12 12 0 0 0 0 10.78l3.98-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.98 3.1C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  )
}

export default function SignInPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get("email") ?? "").trim()
    const password = String(formData.get("password") ?? "")

    if (!email || !password) {
      setError("Please enter your email and password.")
      return
    }

    setIsSubmitting(true)
    try {
      // TODO: implement credential login here.
      const { data, error } = await authClient.signIn.email({
        email: email.trim().toLowerCase() as string, // required, The email address of the user.
        password:password.trim(), // required, The password of the user. It should be at least 8 characters long and max 128 by default.
        rememberMe: true, // If false, the user will be signed out when the browser is closed. (optional) (default: true)
        callbackURL: "/", // An optional URL to redirect to after the user signs in. (optional)
      });
      
      if(error){
        return error.message
      }
      // const { data: session } = await authClient.getSession()
      // const role = session?.user?.role
      // router.push(role === "admin" ? "/admin" : role === "vendor" ? "/dashboard" : "/dashboard")
      toast.add({
        type:"success",
        title:"Sign in",
        description:"sin-in successfully"
      })
      router.push("/")
      router.refresh()

     
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong. Try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleGoogleLogin() {
    setError(null)
    setSuccess(null)

    try {
      // TODO: implement Google login here.
      // await signIn.social({ provider: "google", callbackURL: "/" })
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google sign in failed. Try again."
      )
    }
  }

  return (
    <div className="relative min-h-[calc(100svh-4rem)] overflow-hidden bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.97_0.03_60)_0%,transparent_45%),radial-gradient(100%_100%_at_100%_100%,oklch(0.96_0.04_20)_0%,transparent_50%)] dark:bg-[radial-gradient(120%_120%_at_0%_0%,oklch(0.25_0.06_40)_0%,transparent_45%),radial-gradient(100%_100%_at_100%_100%,oklch(0.23_0.05_20)_0%,transparent_50%)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 size-72 rounded-full bg-orange-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 size-80 rounded-full bg-rose-500/10 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-16">
        <aside className="hidden flex-col justify-center lg:flex">
          <span className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-orange-500/20 bg-orange-500/10 px-3 py-1 text-xs font-medium text-orange-600 dark:text-orange-400">
            <Sparkles className="size-3.5" />
            Welcome back
          </span>

          <h1 className="max-w-xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-5xl">
            Your favorite slice is just{" "}
            <span className="bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">
              one login away.
            </span>
          </h1>

          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
            Sign in to track orders, manage your menu, or keep your pizza shop
            running smoothly — all from one warm, simple place.
          </p>

          <ul className="mt-8 flex flex-col gap-4">
            {[
              {
                icon: <Truck className="size-4" />,
                title: "Track every order",
                description: "Follow your pizza from oven to doorstep.",
              },
              {
                icon: <Star className="size-4" />,
                title: "Curated menus",
                description: "Classics, specialties and sides near you.",
              },
              {
                icon: <ShieldCheck className="size-4" />,
                title: "Secure by default",
                description: "Your account and details stay protected.",
              },
            ].map((item) => (
              <li key={item.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-orange-600 dark:text-orange-400">
                  {item.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10 flex items-center gap-4 rounded-2xl border bg-background/60 p-4 backdrop-blur">
            <span className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-rose-500 text-white shadow-sm">
              <ChefHat className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Running a restaurant?</p>
              <p className="text-xs text-muted-foreground">
                Sign in to manage orders and grow your pizza business.
              </p>
            </div>
          </div>
        </aside>

        <main className="w-full">
          <div className="rounded-3xl border border-border/70 bg-card/80 p-6 shadow-xl shadow-orange-950/5 backdrop-blur-xl sm:p-8">
            <div className="flex items-center gap-3 lg:hidden">
              <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 via-rose-500 to-red-600 text-white">
                <Pizza className="size-5" />
              </span>
              <span className="text-lg font-semibold tracking-tight">
                Pizza<span className="text-orange-500">Hub</span>
              </span>
            </div>

            <div className="mt-6 lg:mt-0">
              <h2 className="text-2xl font-semibold tracking-tight">
                Sign in to your account
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Enter your details to continue ordering or managing your shop.
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-6 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {success ? (
              <div
                role="status"
                className="mt-6 flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                <span>{success}</span>
              </div>
            ) : null}

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="mt-6 w-full gap-2.5"
              onClick={handleGoogleLogin}
              disabled={isSubmitting}
            >
              <GoogleIcon className="size-4" />
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                or sign in with email
              </span>
              <Separator className="flex-1" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="email">Email address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="jane@example.com"
                    required
                    className="h-11 pl-10"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="/forgot-password"
                    className="text-xs font-medium text-orange-600 underline-offset-4 hover:underline dark:text-orange-400"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                    minLength={6}
                    className="h-11 pr-11 pl-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={isSubmitting}
                className="mt-1 w-full gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="size-4" />
                  </>
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                href="/sign-up"
                className="font-semibold text-orange-600 underline-offset-4 hover:underline dark:text-orange-400"
              >
                Sign up
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
