// Shared keyboard, dialog-focus, and assistive-technology behavior.
let assistiveAnnouncementTimer = null;

function announceForAssistiveTechnology(message) {
  const status = document.querySelector("#screenReaderStatus");
  if (!status || !message) return;
  clearTimeout(assistiveAnnouncementTimer);
  status.textContent = "";
  assistiveAnnouncementTimer = window.setTimeout(() => {
    status.textContent = String(message);
  }, 24);
}

function focusableDialogControl(dialog) {
  return dialog.querySelector("[autofocus]:not([disabled])");
}

function prepareDialogAccessibility(dialog) {
  const title = dialog.querySelector("h1, h2, h3");
  if (title) {
    if (!title.id) title.id = `${dialog.id}-title`;
    if (!dialog.hasAttribute("aria-label") && !dialog.hasAttribute("aria-labelledby")) {
      dialog.setAttribute("aria-labelledby", title.id);
    }
    if (!title.hasAttribute("tabindex")) title.tabIndex = -1;
  }

  dialog.addEventListener("close", () => {
    const returnTarget = dialog.__returnFocus;
    dialog.__returnFocus = null;
    requestAnimationFrame(() => {
      if (document.querySelector("dialog[open]")) return;
      if (returnTarget?.isConnected && !returnTarget.disabled) returnTarget.focus();
    });
  });
}

// Where focus goes when `dialog` next closes, instead of back to its opener.
function returnDialogFocusTo(dialog, target) {
  dialog.__returnFocus = target;
}

function installDialogFocusManagement() {
  document.querySelectorAll("dialog").forEach(prepareDialogAccessibility);
  const originalShowModal = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function showAccessibleModal() {
    this.__returnFocus = document.activeElement;
    originalShowModal.call(this);
    requestAnimationFrame(() => {
      if (!this.open) return;
      const target = focusableDialogControl(this) || this.querySelector("h1, h2, h3") || this;
      if (target === this && !this.hasAttribute("tabindex")) this.tabIndex = -1;
      target.focus();
    });
  };
}

function tablistTabs(tablist) {
  return [...tablist.querySelectorAll(':scope > [role="tab"]')]
    .filter((tab) => !tab.disabled && tab.getAttribute("aria-disabled") !== "true");
}

function syncTabStops(tablist) {
  const tabs = tablistTabs(tablist);
  if (!tabs.length) return;
  const selected = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
  tabs.forEach((tab) => {
    tab.tabIndex = tab === selected ? 0 : -1;
  });
}

function handleTablistKeydown(event) {
  const tablist = event.currentTarget;
  const tabs = tablistTabs(tablist);
  const current = tabs.indexOf(document.activeElement);
  if (current < 0) return;
  let targetIndex = current;
  if (["ArrowRight", "ArrowDown"].includes(event.key)) targetIndex = (current + 1) % tabs.length;
  else if (["ArrowLeft", "ArrowUp"].includes(event.key)) targetIndex = (current - 1 + tabs.length) % tabs.length;
  else if (event.key === "Home") targetIndex = 0;
  else if (event.key === "End") targetIndex = tabs.length - 1;
  else return;
  event.preventDefault();
  tabs[targetIndex].focus();
  tabs[targetIndex].click();
}

function installTablistKeyboardNavigation() {
  document.querySelectorAll('[role="tablist"]').forEach((tablist) => {
    syncTabStops(tablist);
    tablist.addEventListener("keydown", handleTablistKeydown);
    tablist.addEventListener("click", () => syncTabStops(tablist));
    new MutationObserver(() => syncTabStops(tablist)).observe(tablist, {
      attributes: true,
      attributeFilter: ["aria-selected"],
      subtree: true
    });
  });
}

// Tab stays inside an open modal dialog: from its last control to its first,
// and Shift+Tab the other way. Chromium leaves the page at that point and
// relies on browser buttons to bring focus back; Skoura has none, so the
// wrap is done here.
const DIALOG_TAB_STOPS = "a[href], button, input, select, textarea, summary, [tabindex]";
function dialogTabStops(dialog) {
  return [...dialog.querySelectorAll(DIALOG_TAB_STOPS)].filter((node) => node.tabIndex >= 0
    && !node.disabled && !node.closest("[hidden], [inert]") && node.getClientRects().length > 0
    && (node.type !== "radio" || node.checked || !dialog.querySelector(`input[type="radio"][name="${CSS.escape(node.name)}"]:checked`)));
}

function installDialogTabWrap() {
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const dialog = [...document.querySelectorAll("dialog[open]")].filter((node) => node.matches(":modal")).at(-1);
    if (!dialog) return;
    const stops = dialogTabStops(dialog);
    if (!stops.length) return;
    const first = stops[0];
    const last = stops[stops.length - 1];
    const active = document.activeElement;
    const outside = !dialog.contains(active);
    if (event.shiftKey && (outside || active === first || active === dialog)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (outside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  });
}

// Nothing can be dragged out of the app, pictures, icons and links above all;
// only an element made draggable on purpose (Today's task rows) can be.
function installNoDragging() {
  document.addEventListener("dragstart", (event) => {
    if (event.target instanceof Element && event.target.closest('[draggable="true"]')
      && !event.target.closest("img, svg, picture, canvas, video, a")) return;
    event.preventDefault();
  }, true);
}

installDialogFocusManagement();
installDialogTabWrap();
installTablistKeyboardNavigation();
installNoDragging();
