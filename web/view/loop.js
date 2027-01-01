// draw(now) at every frame while its canvas is in the page, until the answer is called.
export function everyFrame(canvas, draw) {
  let going = true;
  const step = now => {
    if (!going) return;
    if (canvas.isConnected) draw(now);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return () => { going = false; };
}
