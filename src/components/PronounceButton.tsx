import {useState} from 'react';
import {useOwnedPlayback} from '../speech/use-owned-playback';
import {
  setSpeechPreferences,
  stopSpeech,
  useSpeech,
  useAudioReady,
} from "../speech/player";
import {useLongSpeechWait} from "../speech/use-wait";
import {SpeechNotice} from "./SpeechNotice";
import {speechAction,openSpeechSettings} from "../speech-action";
import { Icon } from "./Icon";
export function PronounceButton({
  word,
  compact = false,
  label,
  controls = true,
  quietPreparation=false,
  stayInWindow=false,
}: {
  word: string;
  compact?: boolean;
  label?: string;
  controls?: boolean;
  quietPreparation?:boolean;
  stayInWindow?:boolean;
}) {
  const [localNotice,setLocalNotice]=useState('');
  const state = useSpeech();
  const ready=useAudioReady(word);
  const active = state.activeText === word && state.activePhonemes === undefined;
  const action=speechAction(state,ready,active);
  const waiting=active&&state.phase==="generating";
  const longWait=useLongSpeechWait(waiting);
  const playSpeech=useOwnedPlayback(word);
  return (
    <div className="pronunciation">
      {controls && (
        <div className="speech-card-controls">
          <label>
            <span className="sr-only">{compact ? "句子口音" : "发音口音"}</span>
            <select
              aria-label={compact ? "句子口音" : "发音口音"}
              value={state.preferences.accent}
              onChange={(e) =>
                setSpeechPreferences({ accent: e.target.value as "us" | "gb" })
              }
            >
              <option value="us">美音</option>
              <option value="gb">英音</option>
            </select>
          </label>
          <label>
            <span className="sr-only">{compact ? "句子语速" : "发音语速"}</span>
            <select
              aria-label={compact ? "句子语速" : "发音语速"}
              value={state.preferences.speed}
              onChange={(e) =>
                setSpeechPreferences({
                  speed: e.target.value as "normal" | "slow",
                })
              }
            >
              <option value="normal">正常</option>
              <option value="slow">慢速</option>
            </select>
          </label>
        </div>
      )}
      <div className="speech-actions">
        <button
          type="button"
          className="text-button"
          aria-busy={waiting}
          title={action.hint}
          data-audio-ready={ready}
          disabled={action.action==="busy"}
          onClick={() => {if(action.action==="settings"){if(stayInWindow)setLocalNotice("本地发音未启用");else openSpeechSettings();return;}setLocalNotice("");if(action.action==="prepare")void playSpeech(word,undefined,{prepareOnly:true});else void playSpeech(word);}}
          aria-label={(action.action==="play"?"播放 ":action.action==="prepare"?"准备 ":action.label+"：") + word + " 的本地英语发音"}
        >
          <Icon name="volume" size={17} />
          {waiting&&<span className="speech-spinner" aria-hidden="true"/>}
          {action.action==='play'?(active&&state.phase==='playing'?'重新播放':label??(compact?'朗读原句':'自然发音')):stayInWindow&&action.action==="settings"?"发音未启用":action.label}
        </button>
        {active && state.phase !== "idle" && (
          <button type="button" className="text-button" onClick={stopSpeech}>
            停止
          </button>
        )}
      </div>

      {localNotice&&action.action==="settings"&&<small role="status">{localNotice}</small>}
      {longWait&&<small role="status">{quietPreparation?"还需要一点时间":"正在本机准备，尚未播放。"}</small>}
      {active && state.message && (
        <SpeechNotice message={state.message} allowSettings={!stayInWindow}/>
      )}
    </div>
  );
}
