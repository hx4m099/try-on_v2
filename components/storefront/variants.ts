import type { Variants } from "framer-motion"

export const reveal: Variants = {
  resting: { opacity: 0.65, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.42, ease: "easeOut" } },
}
export const sequence: Variants = {
  visible: { transition: { staggerChildren: 0.09 } },
}
