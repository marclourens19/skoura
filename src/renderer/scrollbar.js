// Shared draggable scroll-frame primitive used by feature controllers.
// Anki Stats previously carried a byte-for-byte copy each; the only real
// difference between them is *when* a track should be visible at all, which
// is why that one check is the sole thing the caller supplies.
function createScrollbarController(shell, track, thumb, isVisible, label) {
  if (!shell.id) shell.id = `${track.id}Viewport`;
  track.removeAttribute("aria-hidden");
  track.setAttribute("role", "scrollbar");
  track.setAttribute("aria-label", label);
  track.setAttribute("aria-controls", shell.id);
  track.setAttribute("aria-orientation", "vertical");
  track.setAttribute("aria-valuemin", "0");
  track.tabIndex = 0;

  // Everything is measured in one go, before anything is changed: a change
  // followed by another measurement makes the browser lay the page out a
  // second time. A track that has just been shown isn't measured: its height
  // is the page's plus its fixed CSS insets, remembered from the last time
  // it was (a resize or a scroll measures it again).
  let trackInset = null;
  function update() {
    const visible = isVisible();
    const { scrollHeight, clientHeight, scrollTop } = shell;
    const maxScroll = scrollHeight - clientHeight;
    const shouldShow = maxScroll > 1 && visible;
    const appearing = shouldShow && track.hidden;
    if (track.hidden !== !shouldShow) track.hidden = !shouldShow;
    if (!shouldShow) {
      track.setAttribute("aria-valuemax", "0");
      track.setAttribute("aria-valuenow", "0");
      return;
    }

    const trackHeight = appearing && trackInset !== null ? clientHeight + trackInset : track.clientHeight;
    trackInset = trackHeight - clientHeight;
    const thumbHeight = Math.max(44, Math.round(trackHeight * clientHeight / scrollHeight));
    const travel = Math.max(0, trackHeight - thumbHeight);
    const top = maxScroll ? Math.round(travel * scrollTop / maxScroll) : 0;
    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${top}px)`;
    const progress = maxScroll ? Math.round(scrollTop / maxScroll * 100) : 0;
    track.setAttribute("aria-valuemax", String(Math.round(maxScroll)));
    track.setAttribute("aria-valuenow", String(Math.round(scrollTop)));
    track.setAttribute("aria-valuetext", `${progress}% scrolled`);
  }

  shell.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  new ResizeObserver(update).observe(shell);

  track.addEventListener("pointerdown", (event) => {
    if (event.target === thumb) return;
    const trackRect = track.getBoundingClientRect();
    const thumbHeight = thumb.offsetHeight;
    const travel = Math.max(1, trackRect.height - thumbHeight);
    const target = Math.max(0, Math.min(travel, event.clientY - trackRect.top - thumbHeight / 2));
    const maxScroll = shell.scrollHeight - shell.clientHeight;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    shell.scrollTo({ top: target / travel * maxScroll, behavior: reducedMotion ? "auto" : "smooth" });
  });

  track.addEventListener("keydown", (event) => {
    const lineStep = 48;
    const pageStep = Math.max(lineStep, Math.round(shell.clientHeight * .85));
    let target = shell.scrollTop;
    if (event.key === "ArrowDown") target += lineStep;
    else if (event.key === "ArrowUp") target -= lineStep;
    else if (event.key === "PageDown") target += pageStep;
    else if (event.key === "PageUp") target -= pageStep;
    else if (event.key === "Home") target = 0;
    else if (event.key === "End") target = shell.scrollHeight;
    else return;
    event.preventDefault();
    shell.scrollTop = target;
    update();
  });

  thumb.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const startY = event.clientY;
    const startScroll = shell.scrollTop;
    const travel = Math.max(1, track.clientHeight - thumb.offsetHeight);
    const maxScroll = Math.max(1, shell.scrollHeight - shell.clientHeight);
    thumb.setPointerCapture(event.pointerId);

    const move = (moveEvent) => {
      shell.scrollTop = startScroll + (moveEvent.clientY - startY) * maxScroll / travel;
    };
    const finish = () => {
      thumb.removeEventListener("pointermove", move);
      thumb.removeEventListener("pointerup", finish);
      thumb.removeEventListener("pointercancel", finish);
    };
    thumb.addEventListener("pointermove", move);
    thumb.addEventListener("pointerup", finish);
    thumb.addEventListener("pointercancel", finish);
  });

  return update;
}
