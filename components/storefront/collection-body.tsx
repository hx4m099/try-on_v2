"use client"

import { PhotoRack } from "./photo-rack"
import { FeaturedLook } from "./featured-look"
import { CameraGuide } from "./camera-guide"
import { HomeCatalog } from "@/components/virtual-try-on/home-catalog"
import { HomeInventory } from "@/components/virtual-try-on/home-inventory"

export default function CollectionBody() {
  return <>
    <HomeInventory><PhotoRack /><HomeCatalog /></HomeInventory>
    <FeaturedLook />
    <CameraGuide />
  </>
}
