import type {SubtitleObservation} from '../../src/sentence-history';
export interface SubtitleCase {id:string;kind:string;frames:SubtitleObservation[];expected:string[];pending?:string[];finish:number}
const frames=(texts:string[],step=2000)=>texts.flatMap((text,i)=>[0,500].map(offset=>({raw:text,text,time:1000+i*step+offset,confidence:96,source:'Original V039 fixture'})));
const lines=[
 'Children are running beside the river.', 'Small discoveries make learning enjoyable.',
 'We preserve these documents for future generations.', 'The train will arrive before sunset.',
 'Our friends are waiting near the station.', 'I realized that learning English could be interesting.',
 'A quiet morning brings a chance to read.', 'They carried the books into the classroom.',
 'The garden looks beautiful after the rain.', 'Everyone deserves an opportunity to learn.',
];
export const subtitleCases:SubtitleCase[]=[];
function add(id:string,kind:string,texts:string[],expected:string[],options:Partial<SubtitleCase>={}){const f=frames(texts);subtitleCases.push({id,kind,frames:f,expected,finish:f.at(-1)!.time+500,...options});}
lines.forEach((line,i)=>{
 const words=line.split(' '),half=Math.floor(words.length/2),left=words.slice(0,half).join(' ');
 add(`repeat-${i}`,'static-repeat',Array(5).fill(line),[line]);
 add(`overlap-${i}`,'rolling-overlap',[words.slice(0,half+1).join(' '),words.slice(half-1).join(' ')],[line]);
 add(`multi-${i}`,'multi-sentence',[line+'We can continue.Thank you!'],[line,'We can continue.','Thank you!']);
 add(`occlusion-${i}`,'occlusion',[line,words.slice(-3).join(' '),line],[line]);
 add(`prefix-${i}`,'prefix-occlusion',[line,left,line],[line]);
 add(`punct-${i}`,'late-punctuation',[line.slice(0,-1),line],[line]);
 add(`noise-${i}`,'noise',['---','LJ','x q z v',line],[line]);
 add(`alternating-${i}`,'alternating',[line,'We can continue.',line,'We can continue.'],[line,'We can continue.']);
 add(`far-${i}`,'distant-repeat',[line,'We can continue.',line],[line,'We can continue.',line],{frames:[...frames([line,'We can continue.']),...frames([line]).map(f=>({...f,time:f.time+25000}))],finish:28000});
 add(`order-${i}`,'out-of-order',[line,'We can continue.'],[line,'We can continue.'],{frames:[...frames([line]),...frames(['We can continue.']).map(f=>({...f,time:f.time+4000})),{...frames(['A stale wrong subtitle.'])[0],time:2000}],finish:7000});
});
add('three-screen','historical',['I never thought we would','meet again.I really wanted to tell you','the truth.'],['I never thought we would meet again.','I really wanted to tell you the truth.']);
add('river-tail','historical',['Children are running beside the river.','g beside the river.'],['Children are running beside the river.']);
add('no-guess','uncertain',['A long quiet evening','people are waiting outside.'],['people are waiting outside.'],{pending:['A long quiet evening']});
add('speaker-change','speaker',['I thought we could','leave now'],[],{frames:frames(['I thought we could','leave now']).map((f,i)=>({...f,speaker:i<2?'A':'B'})),pending:['I thought we could','leave now']});
add('abbreviations','boundaries',['Dr. Smith met Mr. Lee in the U.S. They paid 3.14 dollars.Thanks!'],['Dr. Smith met Mr. Lee in the U.S.','They paid 3.14 dollars.','Thanks!']);
add('negation','meaning',['We should leave now.','We should not leave now.'],['We should leave now.','We should not leave now.']);
add('numbers','meaning',['We paid 14 dollars.','We paid 15 dollars.'],['We paid 14 dollars.','We paid 15 dollars.']);
add('hyphen-wrap','word-split',['We enjoy learn-','ing English.'],['We enjoy learning English.']);
add('space-evidence','word-split',['We enjoy learn ing English.','We enjoy learning English.'],['We enjoy learning English.']);
add('legitimate','legitimate',['NASA works with the U.S. team.','I am ready.','Room 42 is open.'],['NASA works with the U.S. team.','I am ready.','Room 42 is open.']);
add('cue','cue',['12\n00:00:01,000 --> 00:00:03,000\nWe meet again.'],['We meet again.']);
add('scene','scene',['I thought we could','the sky looks clear.'],['the sky looks clear.'],{frames:frames(['I thought we could','the sky looks clear.']).map((f,i)=>({...f,scene:i<2?'A':'B',sceneChange:i===2})),pending:['I thought we could']});
