const $=id=>document.getElementById(id),art=$('art'),ink='#332d30'
const p=(d,f='white')=>`<path fill="${f}" d="${d}"/>`
const e=(x,y,r,h=r,f='white')=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}"/>`
const line=d=>p(d,'none')
const pair=fn=>fn(1)+fn(-1)
const g=(x,y,s,a)=>`<g transform="translate(${x} ${y}) scale(${s})">${a}</g>`
const fixed=a=>'<g pointer-events="none" stroke="none">'+a+'</g>'
function button(parent,name,action){let b=document.createElement('button');b.title=name;b.setAttribute('aria-label',name);b.onclick=action;$(parent).append(b);return b}
function select(parent,b){for(let a of $(parent).children)a.setAttribute('aria-pressed',a===b)}

const drawings = new Map()
function registerDrawing({id, name, category = '동물', artwork, preview = artwork, background = '#fff1ce'}) {
  if (!/^[a-z0-9-]+$/.test(id) || drawings.has(id)) throw new Error('Invalid drawing ID: ' + id)
  drawings.set(id, {id, name, category, artwork, preview, background})
}
let state,color,mode='pencil',width=24,stroke,activeId
