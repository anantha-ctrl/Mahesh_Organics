import{c as n,h as p,k as t}from"./index-CC1UyMM2.js";import{E as l}from"./eye-off-DYdcdaKs.js";import{E as c}from"./eye-QwzznfyF.js";/**
 * @license lucide-react v0.400.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const h=n("Lock",[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]]);function u({className:a="",icon:e,...o}){const[s,r]=p.useState(!1);return t.jsxs("div",{className:"relative",children:[e&&t.jsx(e,{size:18,className:"pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"}),t.jsx("input",{...o,type:s?"text":"password",className:`input ${e?"pl-11":""} pr-11 ${a}`}),t.jsx("button",{type:"button",tabIndex:-1,onClick:()=>r(i=>!i),"aria-label":s?"Hide password":"Show password",className:"absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-gold",children:s?t.jsx(l,{size:18}):t.jsx(c,{size:18})})]})}export{h as L,u as P};
