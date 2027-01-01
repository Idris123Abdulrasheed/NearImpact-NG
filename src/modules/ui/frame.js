// How a picture sits on a card. The choice travels with the picture address:
// nothing added = the card's normal look; "#pos=x,y,zoom" = moved or enlarged by hand; "#whole" = nothing cut off.
const POS = /#(?:pos|fill)=(\d{1,3}),(\d{1,3})(?:,(\d{3}))?$/;

export function readFrame(url = '') {
  const found = POS.exec(url);
  return {
    whole: url.endsWith('#whole'),
    x: found ? Number(found[1]) : 50,
    y: found ? Number(found[2]) : 50,
    zoom: found?.[3] ? Number(found[3]) : 100,
  };
}

export function writeFrame(url, { whole, x, y, zoom }) {
  const base = url.split('#')[0];
  if (whole) return `${base}#whole`;
  const plain = Math.round(x) === 50 && Math.round(y) === 50 && zoom === 100;
  return plain ? base : `${base}#pos=${Math.round(x)},${Math.round(y)},${zoom}`;
}

export function frameCss(url) {
  const { whole, x, y, zoom } = readFrame(url);
  if (whole) return 'object-fit:contain';
  if (x === 50 && y === 50 && zoom === 100) return '';
  return `object-position:${x}% ${y}%` + (zoom > 100 ? `;transform:scale(${zoom / 100});transform-origin:${x}% ${y}%` : '');
}

export const frameStyle = (url) => (frameCss(url) ? ` style="${frameCss(url)}"` : '');
