// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,act} from '@testing-library/react';
import {LearningDock} from '../src/components/LearningDock';
import {dockPosition,loadDockPosition} from '../src/dock-position';
afterEach(()=>{cleanup();localStorage.clear();vi.useRealTimers();});
const props={subtitle:{text:'A complete learning sentence.',frozen:true,sourceTitle:'Test'},onFull:vi.fn()};
it('opens one compact card, guards transition clicks and restores focus after closing',()=>{
 vi.useFakeTimers();render(<LearningDock {...props}/>);const ball=screen.getByRole('button',{name:'展开迷你学习卡'});fireEvent.click(ball);expect(screen.getAllByRole('dialog')).toHaveLength(1);fireEvent.click(screen.getByRole('button',{name:'收起迷你学习卡'}));expect(screen.getAllByRole('dialog')).toHaveLength(1);act(()=>vi.advanceTimersByTime(200));fireEvent.click(screen.getByRole('button',{name:'收起迷你学习卡'}));act(()=>vi.advanceTimersByTime(160));expect(screen.queryByRole('dialog')).toBeNull();expect(document.activeElement).toBe(screen.getByRole('button',{name:'展开迷你学习卡'}));
});
it('clamps saved positions, snaps safely and rejects invalid stored coordinates',()=>{
 expect(dockPosition({x:900,y:900},390,844,true)).toEqual({x:314,y:768});
 localStorage.setItem('sentence-dock:dock-position','{"x":-400,"y":4000}');expect(loadDockPosition(390,844)).toEqual({x:20,y:768});localStorage.setItem('sentence-dock:dock-position','{"x":"bad"}');expect(loadDockPosition(390,844)).toEqual({x:314,y:768});
});
it('keeps full text in the compact card and invokes the main learning action',()=>{
 render(<LearningDock {...props}/>);fireEvent.click(screen.getByRole('button',{name:'展开迷你学习卡'}));expect(screen.getByRole('dialog').textContent).toContain(props.subtitle.text);fireEvent.click(screen.getByRole('button',{name:'展开完整学习'}));expect(props.onFull).toHaveBeenCalled();
});
it('can freeze live OCR while the displayed complete history sentence is already frozen for word learning',async()=>{
 const {CompactLearning}=await import('../src/components/LearningDock');const freeze=vi.fn();render(<CompactLearning {...props} onFreeze={freeze}/>);fireEvent.click(screen.getByRole('button',{name:'冻结字幕'}));expect(freeze).toHaveBeenCalledOnce();
});
it('anchors an opening card to the orb rather than reserving a fictitious 320px height',()=>{
 render(<LearningDock {...props}/>);fireEvent.click(screen.getByRole('button',{name:'展开迷你学习卡'}));expect(screen.getByRole('dialog').style.bottom).toBe('20px');
});
