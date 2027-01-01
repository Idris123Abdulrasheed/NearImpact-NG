// How a picture sits on a card. The choice travels with the picture address:
// nothing added = the whole picture is shown; "#fill=x,y" = fill the box around that point.
const FILL = /#fill=(\d{1,3}),(\d{1,3})$/;

export function readFrame(url = '') {
  const found = FILL.exec(url);
  return found ? { fill: true, x: Number(found[1]), y: Number(found[2]) } : { fill: false, x: 50, y: 50 };
}

export const writeFrame = (url, { fill, x, y }) => url.split('#')[0] + (fill ? `#fill=${x},${y}` : '');

export function frameStyle(url) {
  const { fill, x, y } = readFrame(url);
  return fill ? ` style="object-fit:cover;object-position:${x}% ${y}%"` : '';
}
