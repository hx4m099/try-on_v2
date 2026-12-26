import { redirect } from "next/navigation"
import { getAuthenticatedUser } from "@/lib/auth/session"
import { OrdersWorkspace } from "./orders-workspace"
import "./orders.css"

export default async function OrdersPage() {
  const user = await getAuthenticatedUser()
  if (user?.role !== "admin") redirect("/")
  return <OrdersWorkspace />
}
