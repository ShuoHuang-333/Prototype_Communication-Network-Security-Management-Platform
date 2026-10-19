// Business-flow adapter for happy-dom, which has no browser-native G6 canvas.
// Renderer, pointer, routing and viewport acceptance live in network-topology-browser.test.cjs.
export function installTopologyDomBridge(win) {
  let callbacks = {}, view = { scale: 1, panX: 0, panY: 0 };
  const adapter = {
    focus: null,
    configure(value) { callbacks = value; }, bind() {},
    draw() {}, clear() {}, select() {}, filter() {}, confirmations() {}, setDomain() {},
    fit() { adapter.setView({ scale: 1, panX: 0, panY: 0 }); },
    focusIssue(value) { adapter.focus = value; },
    getGraph() { return null; }, getView() { return { ...view, scale: parseFloat(win.document.querySelector('[data-topology-scale]').textContent) / 100 }; },
    setView(value) { view = { ...value }; win.document.querySelector('[data-topology-scale]').textContent = Math.round(view.scale * 100) + '%'; },
    ready() { callbacks.ready?.(); }
  };
  win.NetworkTopology = adapter;
}
