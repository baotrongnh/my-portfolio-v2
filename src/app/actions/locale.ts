"use server"

import { cookies } from "next/headers"

export async function setLocale(newLocale: string) {
  const locale = newLocale === "vi" ? "vi" : "en"
  ;(await cookies()).set("NHBT_LOCALE", locale, { path: "/" })
  return { success: true, locale }
}
