import type {CaptureState} from './capture';
export function captureStatus(s:CaptureState,visible=true){
 if(s.error)return /资源|模型.*失败/.test(s.error)?'资源加载失败，可重试':/Worker/.test(s.error)?'识别引擎失效，可重试':/未获得|取消/.test(s.error)?'未授权共享':'采集需要处理';
 if(s.phase==='idle')return s.ocrStatus==='stopped'?'已停止共享':'尚未共享';
 if(s.ocrStatus==='recovering')return '正在恢复本地识别';
 if(s.phase==='starting')return s.modelStage==='loading language traineddata'?'正在加载英文模型':s.source?'正在初始化识别引擎':'等待选择共享画面';
 if(s.phase==='frozen')return '已冻结字幕';
 if(s.ocrStatus==='paused')return '共享轨道暂停，等待恢复';
 if(!visible)return '页面在后台，采集可能减速';
 if(/黑屏/.test(s.notice))return '画面不可读，请核对预览';
 if(/未识别到|无法读取|尚未/.test(s.notice))return '字幕区域不可读';
 if(s.text)return /未变化/.test(s.notice)?'字幕片段稳定':'已识别英文，等待稳定';
 return '正在寻找英文字幕';
}
