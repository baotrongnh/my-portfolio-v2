import profileData from "@/data/profile.json"

export type Profile = (typeof profileData)["en"]

export function getProfile(locale: string): Profile {
  if (locale === "vi") return profileData.vi
  return profileData.en
}
