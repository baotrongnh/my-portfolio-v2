"use server"

import { cookies } from "next/headers";

export async function setLocale(newLocale: string) {
     const locale = newLocale === "vi" ? "vi" : "en"
     ;(await cookies()).set("NHBT_LOCALE", locale, { path: "/" });
     return { success: true, message: "Updated new locale to " + locale };
}

export async function getLocale() {
     const locale = (await cookies()).get("NHBT_LOCALE")?.value
     return locale === "vi" ? "vi" : "en"
}