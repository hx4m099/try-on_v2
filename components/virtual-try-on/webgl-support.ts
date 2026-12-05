// model-viewer shares one WebGL2 renderer. Release the small test context before it starts.
let supported = false

export function canRenderModel() {
  if (supported) return true
  try {
    const context = document.createElement("canvas").getContext("webgl2")
    if (!context) return false
    context.getExtension("WEBGL_lose_context")?.loseContext()
    supported = true
    return true
  } catch {
    return false
  }
}
