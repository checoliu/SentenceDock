export const LOCAL_AI_KEY='sentence-dock.local-ai.enabled';
// Consent belongs to the current lab page; legacy persisted opt-ins are never restored.
export function localAIEnabled(){return false;}
export function saveLocalAIEnabled(value:boolean){if(value)return;try{localStorage.removeItem(LOCAL_AI_KEY);localStorage.setItem(LOCAL_AI_KEY,'false');}catch{/* Page-local consent remains usable; cross-page closing requires storage. */}}
