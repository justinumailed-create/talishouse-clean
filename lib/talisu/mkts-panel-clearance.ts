/**
 * Desktop Markets fit can land a western PIN under the bottom-left panel.
 * Nudge the camera by the smallest pan that keeps every PIN body on the map
 * and clear of that panel, without zooming back out unless a pan would clip.
 */

export type MktsLatLng = { latitude: number; longitude: number };

export type MktsPanelRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

const TILE = 256;

function worldPoint(latitude: number, longitude: number): { x: number; y: number } {
  const siny = Math.min(Math.max(Math.sin((latitude * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((longitude + 180) / 360) * TILE,
    y: (0.5 - Math.log((1 + siny) / (1 - siny)) / (4 * Math.PI)) * TILE,
  };
}

function latLngFromWorld(x: number, y: number): MktsLatLng {
  const longitude = (x / TILE) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / TILE;
  const latitude = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
  return { latitude, longitude };
}

export function mktsPinScreenPoint(
  pin: MktsLatLng,
  center: MktsLatLng,
  zoom: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const scale = 2 ** zoom;
  const pinWorld = worldPoint(pin.latitude, pin.longitude);
  const centerWorld = worldPoint(center.latitude, center.longitude);
  return {
    x: (pinWorld.x - centerWorld.x) * scale + width / 2,
    y: (pinWorld.y - centerWorld.y) * scale + height / 2,
  };
}

function centerAfterPinShift(
  center: MktsLatLng,
  zoom: number,
  shiftRight: number,
  shiftUp: number,
): MktsLatLng {
  if (shiftRight === 0 && shiftUp === 0) return center;
  const scale = 2 ** zoom;
  const world = worldPoint(center.latitude, center.longitude);
  // Pins move right/up when the camera center moves the opposite way.
  return latLngFromWorld(world.x - shiftRight / scale, world.y + shiftUp / scale);
}

function pinBody(
  point: { x: number; y: number },
  pinRadius: number,
): MktsPanelRect {
  return {
    left: point.x - pinRadius,
    top: point.y - pinRadius,
    right: point.x + pinRadius,
    bottom: point.y + pinRadius,
  };
}

function overlaps(a: MktsPanelRect, b: MktsPanelRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function pinsClearOfPanel(
  pins: readonly MktsLatLng[],
  center: MktsLatLng,
  zoom: number,
  width: number,
  height: number,
  panel: MktsPanelRect,
  pinRadius: number,
  gap: number,
  edgePad: number,
): boolean {
  const guarded = {
    left: panel.left - gap,
    top: panel.top - gap,
    right: panel.right + gap,
    bottom: panel.bottom + gap,
  };
  for (const pin of pins) {
    const body = pinBody(
      mktsPinScreenPoint(pin, center, zoom, width, height),
      pinRadius,
    );
    if (
      body.left < edgePad ||
      body.top < edgePad ||
      body.right > width - edgePad ||
      body.bottom > height - edgePad
    ) {
      return false;
    }
    if (overlaps(body, guarded)) return false;
  }
  return true;
}

function neededShift(
  pins: readonly MktsLatLng[],
  center: MktsLatLng,
  zoom: number,
  width: number,
  height: number,
  panel: MktsPanelRect,
  pinRadius: number,
  gap: number,
): { shiftUp: number; shiftRight: number } {
  let shiftUp = 0;
  let shiftRight = 0;
  const guarded = {
    left: panel.left - gap,
    top: panel.top - gap,
    right: panel.right + gap,
    bottom: panel.bottom + gap,
  };
  for (const pin of pins) {
    const body = pinBody(
      mktsPinScreenPoint(pin, center, zoom, width, height),
      pinRadius,
    );
    if (!overlaps(body, guarded)) continue;
    shiftUp = Math.max(shiftUp, body.bottom - guarded.top);
    shiftRight = Math.max(shiftRight, guarded.right - body.left);
  }
  return { shiftUp, shiftRight };
}

/**
 * Return a camera that keeps the closer fit zoom when a pan can clear the
 * panel. Zoom out only when every pan would push another PIN off the map.
 */
export function clearMktsViewOfPanel(input: {
  center: MktsLatLng;
  zoom: number;
  pins: readonly MktsLatLng[];
  width: number;
  height: number;
  panel: MktsPanelRect;
  pinRadius: number;
  gap?: number;
  edgePad?: number;
}): { center: MktsLatLng; zoom: number } {
  const gap = input.gap ?? 8;
  const edgePad = input.edgePad ?? 6;
  let zoom = input.zoom;
  const center = input.center;

  for (let step = 0; step < 16; step += 1) {
    if (
      pinsClearOfPanel(
        input.pins,
        center,
        zoom,
        input.width,
        input.height,
        input.panel,
        input.pinRadius,
        gap,
        edgePad,
      )
    ) {
      return { center, zoom };
    }

    const { shiftUp, shiftRight } = neededShift(
      input.pins,
      center,
      zoom,
      input.width,
      input.height,
      input.panel,
      input.pinRadius,
      gap,
    );
    const candidates = [
      { shiftUp, shiftRight: 0 },
      { shiftUp: 0, shiftRight },
      { shiftUp, shiftRight },
    ].filter((candidate) => candidate.shiftUp > 0 || candidate.shiftRight > 0);

    let best: { center: MktsLatLng; zoom: number; cost: number } | null = null;
    for (const candidate of candidates) {
      const nextCenter = centerAfterPinShift(
        center,
        zoom,
        candidate.shiftRight,
        candidate.shiftUp,
      );
      if (
        !pinsClearOfPanel(
          input.pins,
          nextCenter,
          zoom,
          input.width,
          input.height,
          input.panel,
          input.pinRadius,
          gap,
          edgePad,
        )
      ) {
        continue;
      }
      const cost = candidate.shiftUp + candidate.shiftRight;
      if (!best || cost < best.cost) {
        best = { center: nextCenter, zoom, cost };
      }
    }
    if (best) return { center: best.center, zoom: best.zoom };

    zoom = Math.max(2, zoom - 0.08);
  }

  return { center, zoom };
}
