// Coordinate-preserving contrast polarity only. Never infer or replace characters.
export function normalizeOcrPolarity(pixels:Uint8ClampedArray){
 let dark=0,bright=0,total=0;for(let i=0;i<pixels.length;i+=16){const y=(pixels[i]+pixels[i+1]+pixels[i+2])/3;dark+=Number(y<90);bright+=Number(y>180);total++;}
 if(!total||dark/total<.75||bright/total<.005)return false;
 for(let i=0;i<pixels.length;i+=4){pixels[i]=255-pixels[i];pixels[i+1]=255-pixels[i+1];pixels[i+2]=255-pixels[i+2];}return true;
}
