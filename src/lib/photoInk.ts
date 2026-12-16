export const inkColors=['#000000','#FFFFFF','#FF416C','#2D7DFF','#23AD73','#F5BE23'] as const;
export type InkPoint=Readonly<{x:number;y:number}>;
export type InkColor=typeof inkColors[number];
export type InkStroke=Readonly<{color:InkColor;points:readonly InkPoint[]}>;
export const MAX_INK_STROKES=24;
export const MAX_INK_POINTS=96;
export function normalizedInkPoint(x:number,y:number,w:number,h:number):InkPoint|null {
  if (![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return null;
  return {x:Math.round(1000*Math.max(0,Math.min(1,x/w)))/1000,
    y:Math.round(1000*Math.max(0,Math.min(1,y/h)))/1000};
}
export function extendInk(stroke:InkStroke,point:InkPoint):InkStroke {
  const last=stroke.points.at(-1);
  if(stroke.points.length>=MAX_INK_POINTS||last&&Math.hypot(point.x-last.x,point.y-last.y)<.003)return stroke;
  return {...stroke,points:[...stroke.points,point]};
}
