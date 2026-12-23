// Classic worker: the MediaPipe WASM loader uses importScripts.
async function start() {
  const { FilesetResolver, ImageSegmenter } =
    await import("/pose/vision_bundle.mjs")
  const { refineHair } = await import("./hair-edge.mjs")
  const files = await FilesetResolver.forVisionTasks("/pose/wasm")
  const segmenter = await ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/pose/hair.tflite", delegate: "CPU" },
    runningMode: "VIDEO",
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  })
  const hair = segmenter.getLabels().indexOf("hair")
  if (hair < 0) throw new Error("Falta la categoría de cabello")
  const surface = new OffscreenCanvas(1, 1)
  const ctx = surface.getContext("2d", { willReadFrequently: true })
  self.onmessage = ({ data: bitmap }) => {
    try {
      segmenter.segmentForVideo(bitmap, performance.now(), (result) => {
        const mask = result.confidenceMasks[hair]
        const confidence = mask.getAsFloat32Array()
        const { width, height } = mask
        if (surface.width !== width || surface.height !== height) {
          surface.width = width
          surface.height = height
        }
        ctx.drawImage(bitmap, 0, 0, width, height)
        const bytes = refineHair(
          confidence,
          ctx.getImageData(0, 0, width, height).data,
          width,
          height,
        )
        self.postMessage({ bytes, width: mask.width, height: mask.height }, [
          bytes.buffer,
        ])
      })
    } catch {
      self.postMessage({ failed: true })
    } finally {
      bitmap.close()
    }
  }
  self.postMessage({ ready: true })
}

start().catch(() => self.postMessage({ failed: true }))
