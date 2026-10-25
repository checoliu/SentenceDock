export const LOCAL_AI_KEY='sentence-dock.local-ai.enabled';
export function localAIEnabled(){try{return localStorage.getItem(LOCAL_AI_KEY)==='true';}catch{return false;}}
export function saveLocalAIEnabled(value:boolean){try{localStorage.setItem(LOCAL_AI_KEY,String(value));}catch{/* Session-only opt-in remains usable. */}}
