"use client"

import dynamic from "next/dynamic"
import Image from "next/image"
import { useState } from "react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"

const ClothingRoom = dynamic(() => import("./clothing-room"), { ssr: false, loading: () => <p role="status">Preparando la sala…</p> })

const shirts = [
  { id: "blanca", name: "Blanca" },
  { id: "terracota", name: "Terracota" },
  { id: "negra", name: "Negra" },
  { id: "rosa", name: "Rosa" },
].map(shirt => ({
  ...shirt,
  name: "Camiseta " + shirt.name.toLowerCase(),
  photos: ["/editorial/perchero/" + shirt.id + "-mini.webp"],
  full: "/editorial/perchero/" + shirt.id + ".webp",
}))

export function PhotoRack() {
  const [room, setRoom] = useState(false)
  const [selected, setSelected] = useState<(typeof shirts)[number] | null>(null)
  return <section id="perchero" className="photo-rack" aria-labelledby="rack-title">
    <header><h2 id="rack-title">El perchero.</h2>
      <button aria-pressed={room} onClick={() => setRoom(value => !value)}>{room ? "Vista frontal" : "Explorar la sala"}</button>
    </header>
    {room ? <ClothingRoom products={shirts} onInspect={setSelected}/> :
      <div className="photo-rail">
        {shirts.map(shirt => <button key={shirt.id} className="rail-item" aria-label={"Ampliar " + shirt.name.toLowerCase()} onClick={() => setSelected(shirt)}>
          <span className="rail-print"><Image src={shirt.photos[0]} alt={shirt.name} fill sizes="(max-width: 700px) 42vw, 21vw" /></span>
        </button>)}
      </div>}
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null) }}>
      {selected && <DialogContent className="sm:max-w-3xl">
        <DialogTitle>{selected.name}</DialogTitle>
        <div className="rack-detail"><Image src={selected.full} alt={selected.name} fill sizes="(max-width: 700px) 90vw, 720px" /></div>
      </DialogContent>}
    </Dialog>
  </section>
}
