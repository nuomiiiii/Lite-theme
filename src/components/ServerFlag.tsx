import { cn } from "@/lib/utils"
import { useEffect, useState, type ReactElement, type SVGProps } from "react"

const ALIASES: Record<string, string> = {
  UK: "GB",
  EN: "GB",
}

type FlagComponent = (props: SVGProps<SVGSVGElement>) => ReactElement
type FlagsModule = Record<string, FlagComponent | undefined>

let loadedFlagsModule: FlagsModule | null = null
let flagsModulePromise: Promise<FlagsModule | null> | null = null

function normalizeCountryCode(countryCode: string): string {
  const upper = countryCode.trim().toUpperCase()
  return ALIASES[upper] || upper
}

function loadFlagsModule(): Promise<FlagsModule | null> {
  if (loadedFlagsModule) return Promise.resolve(loadedFlagsModule)
  if (!flagsModulePromise) {
    flagsModulePromise = import("country-flag-icons/react/3x2")
      .then((mod) => {
        loadedFlagsModule = mod as unknown as FlagsModule
        return loadedFlagsModule
      })
      .catch(() => null)
      .finally(() => {
        flagsModulePromise = null
      })
  }
  return flagsModulePromise
}

export default function ServerFlag({
  country_code,
  className,
  size = "md",
}: {
  country_code: string
  className?: string
  size?: "md" | "lg"
}) {
  const code = country_code ? normalizeCountryCode(country_code) : ""
  const isValidCode = /^[A-Z]{2}$/.test(code)
  const [flags, setFlags] = useState<FlagsModule | null>(() => loadedFlagsModule)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    if (!isValidCode || flags) return
    let cancelled = false
    void loadFlagsModule().then((mod) => {
      if (cancelled) return
      if (mod) setFlags(mod)
      else setLoadFailed(true)
    })
    return () => {
      cancelled = true
    }
  }, [isValidCode, flags])

  if (!isValidCode) return null

  const activeFlags = flags ?? loadedFlagsModule
  const sizeClasses = size === "lg" ? "h-[18px] w-[27px]" : "h-[15px] w-[22px]"
  const flagClassName = cn(
    "lite-flag pointer-events-none block shrink-0 overflow-hidden",
    sizeClasses,
    className,
  )

  if (!activeFlags) {
    if (loadFailed) return null
    return <span aria-hidden className={flagClassName} />
  }

  const Flag = Object.prototype.hasOwnProperty.call(activeFlags, code)
    ? activeFlags[code]
    : undefined
  if (typeof Flag !== "function") return null

  return <Flag aria-hidden className={flagClassName} />
}
