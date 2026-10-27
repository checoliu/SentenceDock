import './disclosure-summary.css';
import type {ComponentProps} from 'react';
import {Icon} from './Icon';
// Native details/summary keeps Enter, Space and disclosure semantics in every Document.
export function DisclosureSummary({children,className='',...props}:ComponentProps<'summary'>){
 return <summary {...props} className={'disclosure-summary '+className}><span className="disclosure-label">{children}</span><Icon name="down" size={16} className="disclosure-chevron"/></summary>;
}
