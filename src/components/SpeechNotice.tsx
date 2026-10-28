import {openSpeechSettings} from '../speech-action';
export function SpeechNotice({message,allowSettings=true}:{message:string;allowSettings?:boolean}){
 if(!message)return null;
 return <p className="speech-notice" role="status">{message}{allowSettings&&/设置|模型.*缓存|Kokoro/.test(message)&&<> <button type="button" className="text-button" onClick={openSpeechSettings}>声音设置</button></>}</p>;
}
