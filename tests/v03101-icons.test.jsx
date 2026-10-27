// @vitest-environment jsdom
import React from 'react';
import {afterEach,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {Icon} from '../src/components/Icon';
import {DisclosureSummary} from '../src/components/DisclosureSummary';
afterEach(cleanup);
it('renders all mapped free icons as accessible decorative currentColor SVGs',()=>{
 const names=['screen','volume','book','layers','repeat','settings','arrow','plus','check','close','down','up','search','trash','download','upload','lock','leaf','edit','info','grip','star','clock'];
 const {container}=render(<>{names.map(name=><Icon key={name} name={name}/>)}</>);const icons=container.querySelectorAll('svg');expect(icons.length).toBe(names.length);icons.forEach(icon=>{expect(icon.getAttribute('aria-hidden')).toBe('true');expect(icon.getAttribute('color')).toBe('currentColor');expect(icon.children.length).toBeGreaterThan(0);});
});
it('retains native disclosure semantics and uses an actual SVG chevron rather than a character',()=>{
 render(<details><DisclosureSummary>更多学习</DisclosureSummary><p>Details</p></details>);const summary=screen.getByText('更多学习').closest('summary');expect(summary.querySelector('svg')).toBeTruthy();expect(summary.textContent).not.toMatch(/[▶▼▸▾▲△▽]/);fireEvent.click(summary);expect(summary.parentElement?.hasAttribute('open')).toBe(true);
});
it('retains both installed MIT notices and exact package versions without any Pro or fallback library',()=>{
 const pkg=JSON.parse(readFileSync('package.json','utf8'));expect(pkg.dependencies['@hugeicons/react']).toBe('1.1.10');expect(pkg.dependencies['@hugeicons/core-free-icons']).toBe('4.3.5');expect(Object.keys(pkg.dependencies).filter(k=>/phosphor|iconoir|pro-icons|hugeicons-react/.test(k))).toEqual([]);
 for(const name of ['react','core-free-icons'])expect(readFileSync('public/licenses/hugeicons-'+name+'-MIT.txt','utf8')).toContain('Copyright (c) 2025 Hugeicons');
});
