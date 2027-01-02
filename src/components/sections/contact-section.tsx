"use client"

import { useRef, useState } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"
import {
  Check,
  Copy,
  ExternalLink,
  Facebook,
  Github,
  Info,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react"
import { useTranslations } from "next-intl"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ASSET_CREDITS } from "@/lib/credits"

const EASE_UI = [0.16, 1, 0.3, 1] as const

export default function ContactSection() {
  const t = useTranslations("ContactSection")
  const ref = useRef<HTMLDivElement>(null)
  const isInView = useInView(ref, { once: true, amount: 0.25 })
  const prefersReducedMotion = useReducedMotion()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")
  const [copiedField, setCopiedField] = useState<"email" | "phone" | null>(null)
  const copyTimerRef = useRef<number | null>(null)

  const handleCopy = async (field: "email" | "phone", value: string) => {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      const textarea = document.createElement("textarea")
      textarea.value = value
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand("copy")
      document.body.removeChild(textarea)
    }
    setCopiedField(field)
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current)
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedField(null)
      copyTimerRef.current = null
    }, 2000)
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const subject = encodeURIComponent(
      name.trim() ? `Portfolio message from ${name.trim()}` : "Portfolio inquiry",
    )
    const body = encodeURIComponent(
      [
        name.trim() ? `Name: ${name.trim()}` : null,
        email.trim() ? `Email: ${email.trim()}` : null,
        "",
        message.trim(),
      ]
        .filter((line) => line !== null)
        .join("\n"),
    )
    window.location.href = `mailto:nhbaotrong@gmail.com?subject=${subject}&body=${body}`
  }

  return (
    <section id="contact" className="snap-section viewport-fit-section">
      <div ref={ref} className="section-inner">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
          transition={{ duration: 0.48, ease: EASE_UI }}
          className="grid grid-cols-1 items-center gap-3 sm:gap-5 md:grid-cols-12 md:gap-8 lg:gap-12"
        >
          {/* Left column: Contact info */}
          <div className="md:col-span-5">
            <h2 className="text-xl font-semibold tracking-[-0.025em] leading-[1.1] text-foreground sm:text-3xl lg:text-4xl">
              {t("titlePrefix")} {t("titleHighlight")}
            </h2>
            <p className="mt-1 max-w-[46ch] text-xs leading-relaxed text-muted-foreground sm:mt-2 sm:text-sm lg:text-base">
              {t("description")}
            </p>

            <div className="mt-2.5 divide-y divide-white/[0.08] border-y border-white/[0.08] sm:mt-4 lg:mt-6">
              <div className="flex items-center justify-between gap-2.5 py-1.5 sm:py-2 lg:py-3">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <Mail className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <p className="hidden text-xs text-muted-foreground md:block">{t("email")}</p>
                    <a
                      href="mailto:nhbaotrong@gmail.com"
                      className="block truncate text-xs font-medium text-foreground transition-colors hover:text-accent sm:text-sm"
                    >
                      nhbaotrong@gmail.com
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("email", "nhbaotrong@gmail.com")}
                  aria-label={`${t("copy")} ${t("email")}`}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:border-accent/45 hover:bg-accent/10 hover:text-foreground sm:h-8 sm:gap-1.5 sm:px-2.5"
                >
                  {copiedField === "email" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
                      <span className="text-accent">{t("copied")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="hidden lg:inline">{t("copy")}</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2.5 py-1.5 sm:gap-3 sm:py-2 lg:py-3">
                <MapPin className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                <div className="min-w-0">
                  <p className="hidden text-xs text-muted-foreground md:block">{t("location")}</p>
                  <p className="truncate text-xs font-medium text-foreground sm:text-sm">
                    {t("locationValue")}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2.5 py-1.5 sm:py-2 lg:py-3">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <Phone className="h-4 w-4 shrink-0 text-muted-foreground" strokeWidth={1.75} />
                  <div className="min-w-0">
                    <p className="hidden text-xs text-muted-foreground md:block">{t("phone")}</p>
                    <a
                      href="tel:+84332667829"
                      className="block truncate text-xs font-medium text-foreground transition-colors hover:text-accent sm:text-sm"
                    >
                      +84 332 667 829
                    </a>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopy("phone", "+84332667829")}
                  aria-label={`${t("copy")} ${t("phone")}`}
                  className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:border-accent/45 hover:bg-accent/10 hover:text-foreground sm:h-8 sm:gap-1.5 sm:px-2.5"
                >
                  {copiedField === "phone" ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-accent" strokeWidth={2} />
                      <span className="text-accent">{t("copied")}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span className="hidden lg:inline">{t("copy")}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:mt-4 sm:gap-2 lg:mt-5">
              <a
                href="https://github.com/baotrongnh"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-2.5 text-[11px] font-medium text-foreground/85 transition-colors hover:bg-white/[0.06] hover:text-foreground sm:h-9 sm:gap-2 sm:px-3 sm:text-xs"
              >
                <Github className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                <span>GitHub</span>
              </a>
              <a
                href="https://www.linkedin.com/in/baotrongnh"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-2.5 text-[11px] font-medium text-foreground/85 transition-colors hover:bg-white/[0.06] hover:text-foreground sm:h-9 sm:gap-2 sm:px-3 sm:text-xs"
              >
                <Linkedin className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                <span>LinkedIn</span>
              </a>
              <a
                href="https://www.facebook.com/baotrong.nguyenhuynh.52/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 px-2.5 text-[11px] font-medium text-foreground/85 transition-colors hover:bg-white/[0.06] hover:text-foreground sm:h-9 sm:gap-2 sm:px-3 sm:text-xs"
              >
                <Facebook className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
                <span>Facebook</span>
              </a>

              <Dialog>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 px-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-foreground sm:h-9 sm:px-3 sm:text-xs"
                  >
                    <Info className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{t("credits")}</span>
                  </button>
                </DialogTrigger>
                <DialogContent className="max-w-lg border-white/12 bg-[#141418] text-foreground">
                  <DialogHeader>
                    <DialogTitle className="text-base font-semibold">
                      {t("creditsTitle")}
                    </DialogTitle>
                    <DialogDescription className="text-xs leading-relaxed text-muted-foreground">
                      {t("creditsDescription")}
                    </DialogDescription>
                  </DialogHeader>

                  <div className="panel-scroll max-h-[55vh] space-y-2 overflow-y-auto pr-1">
                    {ASSET_CREDITS.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3 py-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-foreground transition-colors hover:text-accent"
                          >
                            <span>{item.modelName}</span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-65" />
                          </a>
                          <a
                            href={item.licenseUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 rounded-full border border-accent/35 bg-accent/10 px-2 py-0.5 font-mono text-[10px] font-medium text-accent transition-colors hover:bg-accent/20"
                          >
                            {item.license}
                          </a>
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.author}
                        </p>
                        {item.note && (
                          <p className="mt-0.5 text-[10px] text-muted-foreground/75">
                            {item.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <p className="border-t border-white/[0.08] pt-2.5 text-[11px] leading-relaxed text-muted-foreground/80">
                    {t("creditsDisclaimer")}
                  </p>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Right column: Message form */}
          <div className="md:col-span-7">
            <form
              onSubmit={handleSubmit}
              className="studio-surface flex flex-col gap-2 p-3 sm:gap-3 sm:p-5 lg:gap-3.5 lg:p-6"
            >
              <h3 className="text-sm font-semibold text-foreground sm:text-base lg:text-lg">
                {t("sendMessage")}
              </h3>

              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="space-y-1 sm:space-y-1.5">
                  <label
                    htmlFor="contact-name"
                    className="block text-[11px] font-medium text-muted-foreground sm:text-xs"
                  >
                    {t("name")}
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t("namePlaceholder")}
                    className="h-9 w-full rounded-lg border border-white/12 bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-accent focus:outline-none sm:h-10 sm:px-3 sm:text-sm"
                  />
                </div>

                <div className="space-y-1 sm:space-y-1.5">
                  <label
                    htmlFor="contact-email"
                    className="block text-[11px] font-medium text-muted-foreground sm:text-xs"
                  >
                    {t("email")}
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("emailPlaceholder")}
                    className="h-9 w-full rounded-lg border border-white/12 bg-background px-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-accent focus:outline-none sm:h-10 sm:px-3 sm:text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1 sm:space-y-1.5">
                <label
                  htmlFor="contact-message"
                  className="block text-[11px] font-medium text-muted-foreground sm:text-xs"
                >
                  {t("message")}
                </label>
                <textarea
                  id="contact-message"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t("messagePlaceholder")}
                  rows={2}
                  className="w-full resize-none rounded-lg border border-white/12 bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-accent focus:outline-none sm:px-3 sm:py-2 sm:text-sm lg:py-2.5"
                />
              </div>

              <Button
                type="submit"
                className="mt-0.5 h-9 w-full gap-2 rounded-lg text-xs font-medium transition-transform active:scale-[0.99] sm:mt-1 sm:h-10 sm:w-fit sm:px-6 sm:text-sm"
              >
                <span>{t("submit")}</span>
                <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.75} />
              </Button>
            </form>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
