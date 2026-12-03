"use client"

import { useState } from "react"
import { GarmentStage } from "./garment-stage"

const samples = [
  { slug: "falda-plisada", name: "Falda plisada" },
  { slug: "capa-corta", name: "Capa corta" },
]

export function SampleCollection() {
  const [index, setIndex] = useState(0)
  const { slug, name } = samples[index]
  return <figure className="atelier-figure">
    <GarmentStage key={slug} src={`/prendas/${slug}.glb`} poster={`/prendas/${slug}.webp`} name={name} />
    <figcaption>
      <div className="flex gap-2" aria-label="Seleccionar prenda de muestra">
        {samples.map((sample, i) => <button key={sample.slug} type="button" aria-pressed={index === i}
          className="rounded-full border border-[#9c8c86] px-3 py-2 aria-pressed:bg-[#35282c] aria-pressed:text-white"
          onClick={() => setIndex(i)}>{sample.name}</button>)}
      </div>
      <span>Modelos de muestra · Blender</span>
    </figcaption>
  </figure>
}
