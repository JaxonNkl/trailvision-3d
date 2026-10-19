// A visual preview, independent of estimated hiking pace and trip duration.
export const PLAYBACK_BASE_SECONDS=300;
export const PLAYBACK_DEFAULT_SPEED=2;
export const PLAYBACK_SPEEDS=[1,2,4,8,16];
export function playbackRate(value){const rate=Number(value);return PLAYBACK_SPEEDS.includes(rate)?rate:PLAYBACK_DEFAULT_SPEED;}
export function playbackTimeLabel(fraction,speed){
 const duration=PLAYBACK_BASE_SECONDS/playbackRate(speed),remaining=(1-Math.max(0,Math.min(1,fraction)))*duration;
 const label=value=>{const seconds=Math.ceil(value),minutes=Math.floor(seconds/60),rest=seconds%60;return minutes?`${minutes} min${rest?' '+rest+' s':''}`:`${rest} s`;};
 return `Pozostało: ${label(remaining)} · całość: ${label(duration)}`;
}
