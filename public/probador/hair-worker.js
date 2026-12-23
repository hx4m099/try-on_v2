// Classic worker: the MediaPipe WASM loader uses importScripts.
async function start() {
  const { FilesetResolver, ImageSegmenter } = await import("/pose/vision_bundle.mjs")
  const files = await FilesetResolver.forVisionTasks("/pose/wasm")
  const segmenter = await ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: "/pose/hair.tflite", delegate: "CPU" },
    runningMode: "VIDEO",
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  })
  const hair = segmenter.getLabels().indexOf("hair")
  if (hair < 0) throw new Error("Falta la categoría de cabello")
  self.onmessage = ({ data: bitmap }) => {
    try {
      segmenter.segmentForVideo(bitmap, performance.now(), result => {
        const mask = result.confidenceMasks[hair]
        const confidence = mask.getAsFloat32Array()
        const bytes = new Uint8ClampedArray(confidence.length)
        for (let i = 0; i < bytes.length; i++) bytes[i] = confidence[i] * 255
        self.postMessage({ bytes, width: mask.width, height: mask.height }, [bytes.buffer])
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
