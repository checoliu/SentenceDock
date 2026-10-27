// The approved textured raster, never a font or approximate SVG replacement.
export function BrandIcon({size=36,className=''}:{size?:number;className?:string}){
 return <img className={'brand-icon '+className} src="/brand/sd-icon-128.png" srcSet="/brand/sd-icon-128.png 1x, /brand/sd-icon-256.png 2x" width={size} height={size} alt="" aria-hidden="true" decoding="async"/>;
}
