"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowRight,
  ChefHat,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Mail,
  Pizza,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  User,
  UserRound,
  X,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { authClient } from "@/lib/auth-client"
import { useRouter } from "next/navigation"
import { uploadToImgBB } from "@/lib/imgbb"
import { toast } from "@/components/ui/toast"

type AccountRole = "customer" | "vendor"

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

const passwordRules = [
  {
    label: "At least 6 characters",
    test: (value: string) => value.length >= 6,
  },
  {
    label: "One uppercase letter",
    test: (value: string) => /[A-Z]/.test(value),
  },
  {
    label: "One lowercase letter",
    test: (value: string) => /[a-z]/.test(value),
  },
]

export default function SignUpPage() {
  const router = useRouter()
  const [role, setRole] = React.useState<AccountRole>("customer")
  const [showPassword, setShowPassword] = React.useState(false)
  const [password, setPassword] = React.useState("")
  const [imagePreview, setImagePreview] = React.useState<string | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) setImagePreview(URL.createObjectURL(file))
  }

  function removeImage() {
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const formData = new FormData(event.currentTarget)
    const values = {
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
      role: formData.get("role"),
      image: formData.get("image"),
    }
    try {
      let imageUrl: string | undefined

      if (values.image instanceof File && values.image.size > 0) {
        imageUrl = await uploadToImgBB(values.image)
      } else if (typeof values.image === "string") {
        imageUrl = values.image
      }


      const { data, error } = await authClient.signUp.email({
        name: values.name as string, // required, The name of the user.
        email: values.email as string, // required, The email address of the user.
        password: values.password as string, // required, The password of the user. It should be at least 8 characters long and max 128 by default.
        image: imageUrl as string,
        role: values.role as string,
        callbackURL: "/", // An optional URL to redirect to after the user signs up.
      })
      if (error) {
        return error.message
      }
      toast.add({
        type: "success",
        title: "Sign Up",
        description: "sin-Up successfully"
      })
      router.push("/")
      router.refresh()
    } catch (error) {
      console.error(error)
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
            Fresh from the oven
          </span>

          <h1 className="max-w-xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance xl:text-5xl">
            Your next favorite slice starts{" "}
            <span className="bg-gradient-to-r from-orange-500 to-rose-500 bg-clip-text text-transparent">
              right here.
            </span>
          </h1>

          <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
            Join a community of pizza lovers and local restaurants. Order in a
            few taps, or open your own shop and serve hungry customers near you.
          </p>

          <ul className="mt-8 flex flex-col gap-4">
            {[
              {
                icon: <Truck className="size-4" />,
                title: "Fast local delivery",
                description: "Hot pizza from trusted neighborhood vendors.",
              },
              {
                icon: <Star className="size-4" />,
                title: "Handpicked menus",
                description: "Curated classics, specialties and sides.",
              },
              {
                icon: <ShieldCheck className="size-4" />,
                title: "Secure ordering",
                description: "Your details stay protected at every step.",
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
              <p className="text-sm font-semibold">Own a restaurant?</p>
              <p className="text-xs text-muted-foreground">
                Create a vendor account and publish your menu in minutes.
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
                Create your account
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Sign up to order delicious pizza or start selling your own.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              className="mt-6 w-full gap-2.5"
              size="lg"
            >
              <GoogleIcon className="size-4" />
              Continue with Google
            </Button>

            <div className="my-6 flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                or sign up with email
              </span>
              <Separator className="flex-1" />
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="name">Full name</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jane Doe"
                    required
                    className="h-11 pl-10"
                  />
                </div>
              </div>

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
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    required
                    minLength={6}
                    pattern="(?=.*[a-z])(?=.*[A-Z]).{6,}"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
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

                <ul className="mt-0.5 flex flex-col gap-1">
                  {passwordRules.map((rule) => {
                    const passed = rule.test(password)
                    return (
                      <li
                        key={rule.label}
                        className={cn(
                          "flex items-center gap-2 text-xs transition-colors",
                          passed
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            passed ? "bg-emerald-500" : "bg-muted-foreground/40"
                          )}
                        />
                        {rule.label}
                      </li>
                    )
                  })}
                </ul>
              </div>

              <div className="flex flex-col gap-2">
                <Label>Profile image</Label>
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-border bg-muted/30 p-3">
                  <Avatar className="size-14">
                    <AvatarImage
                      src={imagePreview ?? undefined}
                      alt="Profile preview"
                    />
                    <AvatarFallback className="text-muted-foreground">
                      <ImagePlus className="size-5" />
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      Upload a profile photo
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Optional · JPG, PNG or WEBP
                    </p>
                  </div>
                  <input
                    ref={fileInputRef}
                    id="image"
                    name="image"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleImageChange}
                  />
                  {imagePreview ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={removeImage}
                      aria-label="Remove profile image"
                    >
                      <X />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Browse
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <Label>Account role</Label>
                <RadioGroup
                  name="role"
                  value={role}
                  onValueChange={(value) => setRole(value as AccountRole)}
                  className="grid gap-3 sm:grid-cols-2"
                >
                  <label
                    onClick={() => setRole("customer")}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-all",
                      role === "customer"
                        ? "border-orange-500/60 bg-orange-500/5 ring-1 ring-orange-500/20"
                        : "border-border hover:border-orange-500/30 hover:bg-muted/40"
                    )}
                  >
                    <RadioGroupItem value="customer" className="mt-0.5" />
                    <span className="flex flex-col gap-1">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <UserRound className="size-4 text-orange-500" />
                        Customer
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        Browse menus and order from local pizza shops.
                      </span>
                    </span>
                  </label>

                  <label
                    onClick={() => setRole("vendor")}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-all",
                      role === "vendor"
                        ? "border-orange-500/60 bg-orange-500/5 ring-1 ring-orange-500/20"
                        : "border-border hover:border-orange-500/30 hover:bg-muted/40"
                    )}
                  >
                    <RadioGroupItem value="vendor" className="mt-0.5" />
                    <span className="flex flex-col gap-1">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <Store className="size-4 text-orange-500" />
                        Vendor
                      </span>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        Restaurant owner ready to publish and sell pizzas.
                      </span>
                    </span>
                  </label>
                </RadioGroup>
              </div>

              <Button
                type="submit"
                size="lg"
                className="mt-1 w-full gap-2 bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md shadow-orange-500/25 transition-all hover:from-orange-500/90 hover:to-rose-500/90 hover:shadow-lg"
              >
                Create account
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                href="/sign-in"
                className="font-semibold text-orange-600 underline-offset-4 hover:underline dark:text-orange-400"
              >
                Sign in
              </Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  )
}
