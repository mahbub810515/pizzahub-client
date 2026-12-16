"use client"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useSession } from "@/lib/auth-client"

import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  GraduationCap,
  Users,
  BookOpen,
  ClipboardList,
  CreditCard,
  Crown,
} from "lucide-react"
import Link from "next/link"

export const dashboardMenuItem = {
  customer: [
    {
      name: "Overview",
      link: "/dashboard/customer",
      icon: LayoutDashboard,
    },
    {
      name: "My Orders",
      link: "/dashboard/customer/my-orders",
      icon: FileText,
    },
  ],

  vendor: [
    {
      name: "Overview",
      link: "/dashboard/vendor",
      icon: LayoutDashboard,
    },
    {
      name: "Add Menu Item",
      link: "/dashboard/vendor/add-menu-item",
      icon: PlusCircle,
    },
    {
      name: "My Menu Item",
      link: "/dashboard/vendor/my-menu-item",
      icon: BookOpen,
    },
    {
      name: "Customer Orders",
      link: "/dashboard/vendor/customer-orders",
      icon: ClipboardList,
    },
    {
      name: "Subscription",
      link: "/dashboard/vendor/subscription",
      icon: Crown,
    },
  ],

  admin: [
    {
      name: "Overview",
      link: "/dashboard/admin",
      icon: LayoutDashboard,
    },
    {
      name: "Manage Users",
      link: "/dashboard/admin/manage-users",
      icon: Users,
    },
    {
      name: "Manage Menu Items",
      link: "/dashboard/admin/menu-item",
      icon: GraduationCap,
    },
    {
      name: "Transactions",
      link: "/dashboard/admin/transactions",
      icon: CreditCard,
    },
  ],
}
export function DashboardSideBar() {
  const { data: session, isPending } = useSession()
  if (isPending) return <p>Loading...</p>
  const role =
    (session?.user?.role as keyof typeof dashboardMenuItem) || "customer"
    
  const menuItems = dashboardMenuItem[role] ?? []

  return (
    <Sidebar>
      <SidebarHeader />
      <SidebarContent className="pt-10">
        <SidebarGroup />
        <SidebarMenu>
          {menuItems.map((item, index) => (
            <SidebarMenuItem key={index}>
              <SidebarMenuButton render={<Link href={item.link} />}>
                <item.icon />
                <span>{item.name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
        <SidebarGroup />
      </SidebarContent>
      <SidebarFooter />
    </Sidebar>
  )
}
