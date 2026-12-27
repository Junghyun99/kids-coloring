$('save').onclick=()=>{flushStrokeFrame();let img=new Image(),c=document.createElement('canvas'),ctx=c.getContext('2d');c.width=2100;c.height=1650;img.onload=()=>{ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);let a=document.createElement('a');a.download='나의 색칠놀이.png';a.href=c.toDataURL();a.click()};const copy=art.cloneNode(true)
 copy.setAttribute('viewBox','0 0 700 550')
 const defs=$('textures').cloneNode(true)
 const markup=copy.innerHTML
 for(const node of [...defs.children])if(!markup.includes('#'+node.id+')'))node.remove()
 copy.prepend(defs)
 img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(copy.outerHTML)}
