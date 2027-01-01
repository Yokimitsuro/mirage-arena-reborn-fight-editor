// Follows the pointer until it is let go: move(x, y, event) says how far it is from where it was.
export function dragged(event, move, end = () => {}) {
  const target = event.currentTarget, from = { x: event.clientX, y: event.clientY };
  const moved = now => move(now.clientX - from.x, now.clientY - from.y, now);
  const done = now => {
    target.removeEventListener("pointermove", moved);
    target.removeEventListener("pointerup", done);
    target.removeEventListener("pointercancel", done);
    end(now);
  };
  target.setPointerCapture(event.pointerId);
  target.addEventListener("pointermove", moved);
  target.addEventListener("pointerup", done);
  target.addEventListener("pointercancel", done);
}
