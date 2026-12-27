// Runtime-only performance budget. Never changes physics, traffic density,
// saves or a phone profile. No GPU fingerprint, device identifier, or telemetry.
const phone=typeof document!=='undefined'&&document.documentElement.hasAttribute('data-mobile');
export let desktopTier=0;
export function initialDesktopTier(mode,compact=false){
 if(phone||mode==='high')return 0;
 if(mode==='low')return 2;
 if(mode==='medium')return 1;
 return compact||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4?1:0
}
export function setDesktopTier(value){desktopTier=phone?0:Math.min(2,Math.max(0,value|0));return desktopTier}
