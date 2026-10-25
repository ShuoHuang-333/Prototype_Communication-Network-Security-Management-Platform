/* Compact table filters stay in their owning view while the native top layer escapes clipping. */
(function () {
  "use strict";
  const opened = new Set(), states = new WeakMap();
  function rectOf(element) {
    if (!element || typeof element.getBoundingClientRect !== "function") return null;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 ? rect : null;
  }
  function boundsOf(panel, boundary) {
    const doc = panel.ownerDocument, win = doc.defaultView;
    const width = doc.documentElement.clientWidth || win.innerWidth || 1024;
    const height = doc.documentElement.clientHeight || win.innerHeight || 768;
    const rect = rectOf(boundary || panel.closest('[role="dialog"]'));
    const bounds = { left:8, top:8, right:width-8, bottom:height-8 };
    if (rect) { bounds.left=Math.max(bounds.left,rect.left+6); bounds.top=Math.max(bounds.top,rect.top+6); bounds.right=Math.min(bounds.right,rect.right-6); bounds.bottom=Math.min(bounds.bottom,rect.bottom-6); }
    if (bounds.right <= bounds.left || bounds.bottom <= bounds.top) return {left:8,top:8,right:width-8,bottom:height-8};
    return bounds;
  }
  function position(panel, anchor, options) {
    if (!panel || !anchor) return;
    const settings = options || states.get(panel)?.options || {};
    const bounds = boundsOf(panel,settings.boundary), reference = anchor.getBoundingClientRect();
    const width = Math.max(0,Math.min(Number(settings.width || panel.dataset.popoverWidth || 300),bounds.right-bounds.left));
    const below = Math.max(0,bounds.bottom-reference.bottom-6), above = Math.max(0,reference.top-bounds.top-6);
    panel.style.position="fixed"; panel.style.inset="auto"; panel.style.margin="0"; panel.style.transform="none";
    panel.style.width=width+"px"; panel.style.maxWidth=(bounds.right-bounds.left)+"px";
    panel.style.maxHeight=Math.min(Number(settings.maxHeight || 340),Math.max(above,below),bounds.bottom-bounds.top)+"px";
    const measured = panel.getBoundingClientRect(), height = measured.height || Math.min(280,Math.max(above,below));
    const useBelow = below >= height || below >= above;
    const x = Math.max(bounds.left,Math.min(reference.right-width,bounds.right-width));
    const y = Math.max(bounds.top,Math.min(useBelow ? reference.bottom+6 : reference.top-height-6,bounds.bottom-height));
    panel.style.left=Math.round(x)+"px"; panel.style.top=Math.round(y)+"px";
    panel.dataset.popoverPlacement=useBelow?"bottom":"top";
  }
  function open(panel, anchor, options) {
    if (!panel || !anchor) return;
    opened.forEach(function (previous) { if (!previous.isConnected) close(previous); });
    states.set(panel,{anchor:anchor,options:options||{}}); opened.add(panel);
    panel.setAttribute("popover","manual"); panel.setAttribute("data-table-popover-open","");
    if (typeof panel.showPopover === "function") { try { if (!panel.matches(":popover-open")) panel.showPopover(); } catch (_) {} }
    else panel.setAttribute("data-table-popover-fallback","");
    position(panel,anchor,options);
  }
  function close(panel) {
    if (!panel) return;
    if (typeof panel.hidePopover === "function") { try { panel.hidePopover(); } catch (_) {} }
    panel.removeAttribute("data-table-popover-open"); panel.removeAttribute("data-table-popover-fallback");
    opened.delete(panel); states.delete(panel);
  }
  function reposition() {
    opened.forEach(function (panel) {
      const state=states.get(panel);
      if (!panel.isConnected || !state || !state.anchor.isConnected) { close(panel); return; }
      position(panel,state.anchor,state.options);
    });
  }
  window.addEventListener("resize",reposition);
  window.addEventListener("scroll",reposition,true);
  window.TableFilterPopover=Object.freeze({open:open,close:close,position:position,isOpen:function (panel) { return !!panel&&opened.has(panel); }});
})();
