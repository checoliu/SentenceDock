// @vitest-environment jsdom
import{afterEach,expect,it,vi}from'vitest';import{cleanup,fireEvent,render,screen}from'@testing-library/react';
import{AccentPronunciation}from'../src/components/AccentPronunciation';
import{MiniWordCard}from'../src/components/MiniWordCard';import{WordEditor}from'../src/components/WordEditor';
const detailsLookup=async()=>({query:'example',entries:[],lemmas:[],pronunciations:[{word:'example',pos:'noun' as const,accent:'gb' as const,ipa:'/ɪɡˈzɑːmpəl/',source:'en-wikt' as const,tags:['UK']}]}),lookup=async()=>({query:'example',entries:[{word:'example',pos:'noun',phonetics:[],senses:[{gloss:'实例',tags:[],topics:[]},{gloss:'范例',tags:[],topics:[]},{gloss:'复数示例',tags:['in-plural'],topics:[]}]}],lemmas:[],expansions:[],contextMatched:false,contextNote:''});
const props={busy:false,onSave:vi.fn(async()=>true),lookup,detailsLookup};afterEach(cleanup);
it('keeps the reading mini band free of a persistent source disclosure',async()=>{const{container}=render(<MiniWordCard {...props} selection={{word:'example',sentence:'An example helps.',sourceTitle:'Reading'}} variant="reading" onReturn={vi.fn()}/>);await screen.findByText(/实例/);expect(container.querySelector('.pronunciation-band .ipa-details')).toBeNull();});
it('gives long current sentences an explicit ellipsis and keyboard-expandable full text',async()=>{const sentence='This example is part of a deliberately long current reading sentence. '.repeat(4);const{container}=render(<MiniWordCard {...props} selection={{word:'example',sentence,sourceTitle:'Reading'}} variant="reading" onReturn={vi.fn()}/>);await screen.findByText(/实例/);const detail=container.querySelector('.mini-current-example') as HTMLDetailsElement;expect(detail.tagName).toBe('DETAILS');expect(detail.open).toBe(false);expect(detail.querySelector('summary')?.textContent).toContain('…');fireEvent.click(screen.getByText('展开原句'));expect(detail.open).toBe(true);expect(detail.querySelector('p[lang=en]')?.textContent).toBe(sentence);});
it('keeps source evidence in the full-card secondary area and binds grammar to its sense',async()=>{const{container}=render(<WordEditor {...props} selection={{word:'example',sentence:'example',sourceTitle:'Lookup'}}/>);await screen.findByText('实例');expect(container.querySelector('.pronunciation-band .ipa-details')).toBeNull();expect(container.querySelector('.more-learning .ipa-details')).toBeTruthy();const row=screen.getByText('复数示例').closest('li')!;expect(row.querySelector('.sense-qualifier')).toBeTruthy();expect(row.querySelector('.sense-text')).toBeTruthy();});

it('keeps long IPA intact and scrollable from its single accent button',()=>{
 const ipa='/nuːmənəʊʌltrəmaɪkrəskɒpɪksɪlɪkəʊvɒlkeɪnəʊkəʊnɪəʊsɪs/';
 render(<AccentPronunciation word="example" band showSources={false} details={{query:'example',entries:[],lemmas:[],pronunciations:[{word:'example',pos:'noun',ipa,accent:'gb',source:'en-wikt',tags:['UK']}]}}/>);
 const button=screen.getByRole('button',{name:/example 的英音/});
 const reading=screen.getByText(ipa);
 expect(button.contains(reading)).toBe(true);
 expect(button.tabIndex).toBe(0);
 expect(reading.tabIndex).toBe(-1);
 expect(button.getAttribute('aria-describedby')).toBe(reading.id);
 button.focus();
 expect(document.activeElement).toBe(button);
 fireEvent.keyDown(button,{key:'ArrowRight'});
 expect(reading.scrollLeft).toBeGreaterThan(0);
 fireEvent.keyDown(button,{key:'ArrowLeft'});
 expect(reading.scrollLeft).toBe(0);
 expect(reading.textContent).toBe(ipa);
});
