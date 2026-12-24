function refresh(){$('undo').disabled=!state.past.length;$('redo').disabled=!state.future.length}
function change(from,to){if(!from.length)return;to.push(art.innerHTML);art.innerHTML=from.pop();refresh();if(guided)showNumbers()}
$('undo').onclick=()=>change(state.past,state.future)
$('redo').onclick=()=>change(state.future,state.past)
function remember(){if(state.past.length>=60)state.past.shift();state.past.push(art.innerHTML);state.future=[];refresh()}
$('clearAll').onclick=()=>{remember();art.querySelectorAll('.region,.stamp').forEach(r=>r.remove());art.querySelectorAll('[fill]').forEach(a=>{if(paintable(a))a.setAttribute('fill','white')});if(guided)showNumbers()}
