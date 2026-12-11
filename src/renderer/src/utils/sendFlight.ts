interface SendFlight {
  originTop: number | null;
  recordedAt: number;
}

const FLIGHT_LIFETIME_MS = 1000;
const FLIGHT_DURATION_MS = 240;
const NEAR_BOTTOM_DISTANCE = 50;

const flights = new Map<string, SendFlight>();
let activeGlideFrame: number | null = null;

const easeOut = (progress: number) => 1 - Math.pow(1 - progress, 4);

const pruneExpiredFlights = (now: number) => {
  for (const [rowKey, flight] of flights)
    if (now - flight.recordedAt > FLIGHT_LIFETIME_MS) flights.delete(rowKey);
};

const measureEditorText = (editorElement: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(editorElement);
  const textRect = range.getBoundingClientRect();
  range.detach();
  if (textRect.width === 0 && textRect.height === 0)
    return editorElement.getBoundingClientRect();
  return textRect;
};

const storeFlight = (rowKey: string, originTop: number | null) => {
  const now = performance.now();
  pruneExpiredFlights(now);
  flights.set(rowKey, { originTop, recordedAt: now });
};

export const recordSendFlight = (
  rowKey: string,
  editorElement: HTMLElement
) => {
  storeFlight(rowKey, measureEditorText(editorElement).top);
};

export const recordIncomingFlight = (rowKey: string) => {
  storeFlight(rowKey, null);
};

export const isGlidingToBottom = () => activeGlideFrame !== null;

const takeSendFlight = (rowKey: string) => {
  const flight = flights.get(rowKey);
  if (!flight) return null;
  flights.delete(rowKey);
  if (performance.now() - flight.recordedAt > FLIGHT_LIFETIME_MS) return null;
  return flight;
};

const runFrames = (onFrame: (easedProgress: number) => void) => {
  const startTime = performance.now();
  const step = (now: number) => {
    const progress = Math.min((now - startTime) / FLIGHT_DURATION_MS, 1);
    onFrame(easeOut(progress));
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

const glideToBottom = (scrollerElement: HTMLElement) => {
  if (activeGlideFrame !== null) cancelAnimationFrame(activeGlideFrame);
  const startTop = scrollerElement.scrollTop;
  const startTime = performance.now();
  const step = (now: number) => {
    const progress = Math.min((now - startTime) / FLIGHT_DURATION_MS, 1);
    const targetTop =
      scrollerElement.scrollHeight - scrollerElement.clientHeight;
    scrollerElement.scrollTop =
      startTop + (targetTop - startTop) * easeOut(progress);
    activeGlideFrame = progress < 1 ? requestAnimationFrame(step) : null;
  };
  activeGlideFrame = requestAnimationFrame(step);
};

export const playSendFlight = (rowElement: HTMLElement, rowKey: string) => {
  const flight = takeSendFlight(rowKey);
  if (!flight) return;

  const scrollerElement = rowElement.closest<HTMLElement>(
    '[data-testid="virtuoso-scroller"]'
  );
  if (!scrollerElement) return;

  if (flight.originTop === null) {
    const distanceFromBottom =
      scrollerElement.scrollHeight -
      scrollerElement.scrollTop -
      scrollerElement.clientHeight -
      rowElement.offsetHeight;
    if (distanceFromBottom > NEAR_BOTTOM_DISTANCE) return;

    rowElement.style.opacity = "0";
    glideToBottom(scrollerElement);
    runFrames((easedProgress) => {
      rowElement.style.opacity = easedProgress < 1 ? String(easedProgress) : "";
    });
    return;
  }

  const textElement =
    rowElement.querySelector<HTMLElement>("[data-message-text]") ?? rowElement;
  const textRect = textElement.getBoundingClientRect();
  const deltaY = flight.originTop - textRect.top;

  rowElement.style.transform = `translateY(${deltaY}px)`;
  glideToBottom(scrollerElement);
  runFrames((easedProgress) => {
    const remaining = 1 - easedProgress;
    rowElement.style.transform =
      remaining > 0 ? `translateY(${deltaY * remaining}px)` : "";
  });
};
