// @vitest-environment jsdom
import {afterEach,expect,it} from 'vitest';
import {readPreparationPermission,setPreparationPermission,PREPARATION_PERMISSION_KEY} from '../src/speech/automatic-preparation';
afterEach(()=>localStorage.clear());
it('never treats legacy speech consent as permission for automatic future downloads',()=>{
 localStorage.setItem('sentence-dock.speech.v1',JSON.stringify({consent:true}));expect(readPreparationPermission()).toBe('ask');
});
it('persists explicit permission and refusal independently of voice or personal data',()=>{
 localStorage.setItem('sentence-dock.speech.v1','unchanged');setPreparationPermission('allow');expect(readPreparationPermission()).toBe('allow');setPreparationPermission('deny');expect(readPreparationPermission()).toBe('deny');expect(localStorage.getItem('sentence-dock.speech.v1')).toBe('unchanged');expect(localStorage.getItem(PREPARATION_PERMISSION_KEY)).toBe('deny');
});
it('invalid permission values fail closed',()=>{localStorage.setItem(PREPARATION_PERMISSION_KEY,'yes');expect(readPreparationPermission()).toBe('ask');});
