// Owns inert browser resources; all Three.js geometry and mathematics stay real.
export const createBrowserEnvironment = () => {
  const elements = new Map()
  const createElement = () => ({
    children: [],
    style: {},
    dataset: {},
    clientWidth: 1000,
    clientHeight: 700,
    value: '100',
    checked: false,
    textContent: '',
    addEventListener() {},
    setPointerCapture() {},
    hasPointerCapture() { return false },
    removeEventListener() {},
    remove() {},
    click() {},
    appendChild(child) { this.children.push(child) },
    prepend(child) {
      child.remove = () => { this.children.splice(this.children.indexOf(child), 1) }
      this.children.unshift(child)
    },
    get lastElementChild() { return this.children.at(-1) },
    set innerHTML(value) { this.children.length = 0 },
    get innerHTML() { return '' }
  })
  const document = {
    createElement,
    querySelector(selector) {
      if (elements.has(selector) === false) {
        elements.set(selector, createElement())
      }
      return elements.get(selector)
    }
  }
  class HeadlessRenderer {
    domElement = createElement()
    shadowMap = {}
    info = { render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 } }
    dispose() {}
    forceContextLoss() {}
    setPixelRatio() {}
    setSize() {}
    render() {}
  }
  class DiagnosticBlob {
    constructor(parts) { this.parts = parts }
  }
  let exportedReport
  const globals = {
    document,
    AbortController,
    ResizeObserver: class { observe() {} disconnect() {} },
    cancelAnimationFrame() {},
    window: { addEventListener() {}, removeEventListener() {} },
    devicePixelRatio: 1,
    performance: { now: () => 0 },
    requestAnimationFrame() {},
    Blob: DiagnosticBlob,
    URL: {
      createObjectURL({ parts }) {
        exportedReport = JSON.parse(parts.join(''))
        return 'blob:regression'
      },
      revokeObjectURL() {}
    }
  }

  return { globals, HeadlessRenderer, getReport: () => exportedReport }
}
