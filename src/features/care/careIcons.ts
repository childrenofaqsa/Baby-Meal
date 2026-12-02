import {
  Apple,
  Baby,
  Bath,
  BedDouble,
  BookOpen,
  Droplets,
  Footprints,
  Heart,
  HeartHandshake,
  Leaf,
  Milk,
  Moon,
  Pill,
  Shirt,
  Smile,
  Sparkles,
  Stethoscope,
  Sun,
  Syringe,
  Thermometer,
  type LucideIcon,
} from 'lucide-react'

export const CARE_ICONS: Record<string, LucideIcon> = {
  Pill,
  Droplets,
  Bath,
  Sparkles,
  Smile,
  Moon,
  Sun,
  Milk,
  Apple,
  Leaf,
  Syringe,
  Thermometer,
  Stethoscope,
  Heart,
  Baby,
  Shirt,
  BedDouble,
  BookOpen,
  Footprints,
}

export const CARE_ICON_NAMES = Object.keys(CARE_ICONS)

export function careIcon(name: string | undefined): LucideIcon {
  return (name && CARE_ICONS[name]) || HeartHandshake
}
