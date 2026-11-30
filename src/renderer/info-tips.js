// Shared "(i)" info-tip primitive. Any screen can use it with this markup:
//
//   <span class="info-tip">
//     <button class="info-tip-button" type="button" aria-label="About ..."
//       aria-describedby="someTip" aria-controls="someTip" aria-expanded="false">i</button>
//     <span id="someTip" class="info-tip-panel" role="tooltip" hidden>Help text.</span>
//   </span>
//
// The help text stays in the DOM, so screen readers hear it through
// aria-describedby even while it is hidden. Hovering or focusing the button
// previews it, a click pins it open, and Escape, a click elsewhere, or moving
// focus away closes it. Keep the button outside any <label>, or its name ends
// up in the labelled field's name.
const infoTips = (() => {
  let current = null;
  let hideTimer = 0;

  function partsOf(node) {
    const tip = node instanceof Element ? node.closest(".info-tip") : null;
    if (!tip) return null;
    const button = tip.querySelector(".info-tip-button");
    const panel = tip.querySelector(".info-tip-panel");
    return button && panel ? { tip, button, panel } : null;
  }

  // The panel is position: fixed so a dialog's scroll frame never clips it or
  // grows a scrollbar because of it. It opens below the button, or above when
  // there is no room, and always stays inside the window. Inside a page it
  // also stays clear of the sidebar, which is drawn above the page.
  function place(button, panel) {
    const gap = 8;
    const margin = 12;
    const anchor = button.getBoundingClientRect();
    panel.style.left = "0px";
    panel.style.top = "0px";
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const page = button.closest(".view-panel")?.getBoundingClientRect();
    const minLeft = Math.max(margin, page ? page.left : 0);
    const maxLeft = Math.max(minLeft, innerWidth - width - margin);
    const left = Math.max(minLeft, Math.min(anchor.left + anchor.width / 2 - width / 2, maxLeft));
    let top = anchor.bottom + gap;
    if (top + height > innerHeight - margin && anchor.top - gap - height >= margin) top = anchor.top - gap - height;
    panel.style.left = `${Math.round(left)}px`;
    panel.style.top = `${Math.round(Math.max(margin, top))}px`;
  }

  function show(parts, pinned) {
    clearTimeout(hideTimer);
    if (current && current.button !== parts.button) close();
    const stayPinned = Boolean(current?.pinned);
    parts.panel.hidden = false;
    parts.button.setAttribute("aria-expanded", "true");
    place(parts.button, parts.panel);
    current = { ...parts, pinned: pinned || stayPinned };
  }

  function close() {
    clearTimeout(hideTimer);
    if (!current) return;
    current.panel.hidden = true;
    current.button.setAttribute("aria-expanded", "false");
    current = null;
  }

  function closeSoon() {
    if (!current || current.pinned) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(close, 120);
  }

  document.addEventListener("click", (event) => {
    const parts = partsOf(event.target);
    if (!parts || !parts.button.contains(event.target)) return;
    if (current?.button === parts.button && current.pinned) close();
    else show(parts, true);
  });

  document.addEventListener("mouseover", (event) => {
    const parts = partsOf(event.target);
    if (parts) show(parts, false);
  });

  document.addEventListener("mouseout", (event) => {
    if (!current || !current.tip.contains(event.target)) return;
    if (current.tip.contains(event.relatedTarget)) return;
    closeSoon();
  });

  document.addEventListener("focusin", (event) => {
    const parts = partsOf(event.target);
    if (parts && event.target === parts.button) show(parts, false);
  });

  document.addEventListener("focusout", (event) => {
    if (!current || event.target !== current.button) return;
    if (current.tip.contains(event.relatedTarget)) return;
    close();
  });

  document.addEventListener("pointerdown", (event) => {
    if (current && !current.tip.contains(event.target)) close();
  }, true);

  // Escape closes the tip only, not the dialog around it.
  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !current) return;
    const { button } = current;
    const hadFocus = current.tip.contains(document.activeElement);
    close();
    if (hadFocus) button.focus({ preventScroll: true });
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  document.addEventListener("scroll", () => {
    if (current) place(current.button, current.panel);
  }, true);
  window.addEventListener("resize", () => {
    if (current) place(current.button, current.panel);
  });
  // A dialog closing with a tip open must not leave it open for next time.
  // The close event arrives a moment later, so ignore one for another dialog
  // or for a dialog that has already been reopened.
  document.addEventListener("close", (event) => {
    const dialog = event.target;
    if (current && !dialog.open && dialog.contains(current.tip)) close();
  }, true);

  return { close };
})();
