import {afterAll,beforeAll} from 'vitest';
// jsdom has no top layer or modal API. Browser tests verify native inertness and Tab containment.
const proto=HTMLDialogElement.prototype;
const show=Object.getOwnPropertyDescriptor(proto,'showModal'),close=Object.getOwnPropertyDescriptor(proto,'close');
beforeAll(()=>{
 if(!show)Object.defineProperty(proto,'showModal',{configurable:true,value:function(this:HTMLDialogElement){this.setAttribute('open','');this.querySelector<HTMLElement>('[autofocus]')?.focus();}});
 if(!close)Object.defineProperty(proto,'close',{configurable:true,value:function(this:HTMLDialogElement){this.removeAttribute('open');}});
});
afterAll(()=>{if(!show)delete (proto as Partial<HTMLDialogElement>).showModal;if(!close)delete (proto as Partial<HTMLDialogElement>).close;});
