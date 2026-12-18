type Size = { width: number; height: number };

export function photoCanvasSize(frame: Size, photo: Size): Size {
  const {width,height}=photo;
  if ([frame.width,frame.height,width,height].some(value=>!Number.isFinite(value)||value<=0)) return {width:0,height:0};
  const scale=Math.min(frame.width/width,frame.height/height);
  return {width:width*scale,height:height*scale};
}
