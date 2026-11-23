import type {CSSProperties} from "react";
import {HugeiconsIcon} from "@hugeicons/react";
import {ComputerIcon, VolumeHighIcon, BookOpen01Icon, Layers01Icon, RepeatIcon, Settings03Icon, ArrowRight02Icon, Add01Icon, Tick02Icon, Cancel01Icon, ArrowDown01Icon, ArrowUp01Icon, Search01Icon, Delete02Icon, Download01Icon, Upload01Icon, LockKeyIcon, Leaf01Icon, Edit02Icon, InformationCircleIcon, DragDropVerticalIcon, StarIcon, Clock01Icon, MessageQuestionIcon} from "@hugeicons/core-free-icons";
const icons = {
  screen: ComputerIcon,
  volume: VolumeHighIcon,
  book: BookOpen01Icon,
  layers: Layers01Icon,
  repeat: RepeatIcon,
  settings: Settings03Icon,
  arrow: ArrowRight02Icon,
  plus: Add01Icon,
  check: Tick02Icon,
  close: Cancel01Icon,
  down: ArrowDown01Icon,
  up: ArrowUp01Icon,
  search: Search01Icon,
  trash: Delete02Icon,
  download: Download01Icon,
  upload: Upload01Icon,
  lock: LockKeyIcon,
  leaf: Leaf01Icon,
  edit: Edit02Icon,
  info: InformationCircleIcon,
  grip: DragDropVerticalIcon,
  star: StarIcon,
  clock: Clock01Icon,
  feedback: MessageQuestionIcon,
};
export function Icon({name,size=20,style,className}:{name:string;size?:number;style?:CSSProperties;className?:string}) {
 return <HugeiconsIcon icon={icons[name as keyof typeof icons]??BookOpen01Icon} size={size} strokeWidth={1.6} color="currentColor" aria-hidden="true" focusable="false" style={style} className={className}/>;
}
