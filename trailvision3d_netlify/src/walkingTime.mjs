// Transparent product estimate, not a measurement or technical difficulty grade.
// Add distance, ascent and descent costs, then apply the selected walking pace.
export const WALKING_PACES=Object.freeze({
 slow:{name:'Spokojne',factor:1.25},
 normal:{name:'Standardowe',factor:1},
 brisk:{name:'Żwawe',factor:.8},
});
export const WALKING_TIME_NOTE='Szacunek dla tempa standardowego: dystans / 4 km/h + podejście / 600 m/h + zejście / 1000 m/h. Tempo zmienia cały czas marszu; przerwy doliczamy osobno. Pogoda, podłoże i trudności techniczne mogą wydłużyć przejście.';
export function walkingEstimate(route,pace='normal'){
 if(!route||!Number.isFinite(route.distance)||route.distance<0||!Object.hasOwn(WALKING_PACES,pace))return null;
 const ascentKnown=Number.isFinite(route.up)&&route.up>=0,descentKnown=Number.isFinite(route.down)&&route.down>=0;
 const minutes=(route.distance/4000+(ascentKnown?route.up/600:0)+(descentKnown?route.down/1000:0))*60*WALKING_PACES[pace].factor;
 return {minutes,pace,ascentKnown,descentKnown,elevated:ascentKnown&&descentKnown};
}
export function missingHeightNote(estimate){
 if(!estimate||estimate.elevated)return '';
 return !estimate.ascentKnown&&!estimate.descentKnown?'Brak wysokości — czas nie uwzględnia podejść i zejść.':`Niepełne wysokości — czas nie uwzględnia ${estimate.ascentKnown?'zejść':'podejść'}.`;
}
