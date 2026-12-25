// Paint the first pose directly, so Nour never depends on player startup to appear.
function pathData({ v, i, o, c }) {
  let result = `M ${v[0].join(" ")}`;
  for (let n = 1; n < v.length + Number(c); n += 1) {
    const previous = (n - 1) % v.length;
    const next = n % v.length;
    result += ` C ${v[previous][0] + o[previous][0]} ${v[previous][1] + o[previous][1]} ${v[next][0] + i[next][0]} ${v[next][1] + i[next][1]} ${v[next].join(" ")}`;
  }
  return result + (c ? " Z" : "");
}

const firstValue = (property) => property.a ? property.k[0].s[0] : property.k;
const color = (property) => `rgb(${property.k.slice(0, 3).map((value) => Math.round(value * 255)).join(",")})`;

export default function NourStill({ animationData }) {
  return (
    <svg viewBox={`0 0 ${animationData.w} ${animationData.h}`} className="block h-full w-full" aria-hidden="true">
      {[...animationData.layers].reverse().map((layer) => (
        <g key={layer.nm}>
          {layer.shapes.map((group, index) => {
            const shape = group.it.find((item) => item.ty === "sh");
            const fill = group.it.find((item) => item.ty === "fl");
            const stroke = group.it.find((item) => item.ty === "st");
            return (
              <path key={index} d={pathData(firstValue(shape.ks))}
                fill={fill ? color(fill.c) : "none"}
                stroke={stroke ? color(stroke.c) : "none"}
                strokeWidth={stroke ? firstValue(stroke.w) : undefined}
                strokeLinecap="round" strokeLinejoin="round" />
            );
          })}
        </g>
      ))}
    </svg>
  );
}