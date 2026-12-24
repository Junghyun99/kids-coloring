// Shared 40-unit picture buttons. The Korean names stay available to assistive technology.
const pictures = (() => {
 const path=(fill,d)=>'<path fill="'+fill+'" d="'+d+'"/>'
 const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>'
 const shine=path('white','M20 4L23 14 33 17 23 20 20 30 17 20 7 17 17 14Z')
 const star=path('#ffda48','M20 2L25 13 37 15 28 24 30 36 20 30 9 36 11 24 3 15 15 13Z')
 const eyes=path('none','M14 20v2M26 20v2M17 26q3 4 6 0')
 const rubber=path('#ff96b7','M4 24L22 5Q24 3 26 5L36 15Q38 17 36 19L21 34H13Z')+path('#a4deff','M4 24L13 15 24 26 16 34H13Z')+path('none','M16 34H36')
 const arrow=path('#a98aff','M4 17L17 5V12Q37 11 36 33Q29 21 17 23V30Z')
 const icons={
  pencil:path('#ff596a','M4 36L8 23 27 4Q29 2 31 4L36 9Q38 11 36 13L17 32Z')+path('#ffe0a3','M4 36L8 23 17 32Z')+path('#513851','M4 36L6 30 10 34Z')+path('#ffadb8','M24 7L33 16 30 19 21 10Z')+path('none','M13 26L23 16'),
  crayon:path('#ff903a','M4 32L8 21 25 4Q27 2 29 4L37 12 18 31 8 36Z')+path('#ffcf56','M11 18L21 8 32 19 22 29Z')+path('none','M8 21L18 31M15 18L22 11'),
  watercolor:path('#fcad56','M11 23L31 4Q38 0 36 8L19 30Z')+path('#d8dbf5','M11 23L17 17 24 24 19 30Z')+path('#499aff','M3 35C10 31 3 24 13 22Q20 21 20 29Q20 39 3 35Z')+path('#86e7ff','M3 35Q10 35 12 29Q16 32 18 34Q12 38 3 35'),
  marker:path('#c2f835','M8 20L24 4Q26 2 28 4L37 13 19 31Z')+path('#94cf27','M5 31L12 24 17 29 13 33H5Z')+path('#f5ffab','M8 20L12 16 23 27 19 31Z')+'<path d="M4 36H34" stroke="#97d02c" stroke-width="4"/>',
  bucket:path('#a4e6ff','M4 22L19 6 33 20 17 36Q15 38 13 35Z')+path('#26c7b6','M4 22Q9 16 16 20T29 18L34 20 18 36H14Z')+path('none','M15 20Q3 4 12 3Q17 2 21 8')+path('#2de6ca','M34 25Q26 36 34 37Q42 36 34 25Z'),
  roller:path('none','M28 11H36V21H18V27')+path('#ff648d','M4 5H29V17H4Q1 11 4 5Z')+path('#ffd062','M14 26H22V36H14Z')+path('white','M16 15Q5 7 13 7L16 9Q23 4 21 10Z'),
  glitter:path('#b882f9','M3 36L10 22 23 9 34 20 19 33Z')+path('#ffd759','M3 36L10 22 17 29Z')+'<g transform="translate(16 -1) scale(.62)">'+shine+'</g>'+dot(20,23,2,'white')+dot(9,10,3,'#ef97ff'),
  stars:path('#ac77ee','M3 34L23 14 27 18 7 38Z')+'<g transform="translate(11 -1) scale(.76)">'+star+'</g>'+dot(8,9,2,'#ffbd44')+dot(32,32,2,'#ff82ba'),
  spray:path('#61ddd8','M6 16Q6 11 11 11H18Q23 11 23 16V35H6Z')+path('#aaa4db','M10 11V6H19V11Z')+path('#fff1ae','M6 18H23V30H6Z')+dot(14,24,3,'#44c4dc')+'<g stroke="none">'+[[25,8],[31,4],[36,10],[30,13],[35,19]].map(([x,y])=>dot(x,y,2.2,'#19aeba')).join('')+'</g>',
  sticker:path('#ffd45b','M37 19Q37 6 23 3A17 17 0 1 0 21 37L37 21Z')+path('#fff7ed','M21 37L23 26Q24 22 28 22L37 21Z')+path('none','M12 15v3M24 14v3M13 23Q17 28 20 22')+dot(9,21,1,'#ff7070'),
  erase:rubber,localErase:'<g transform="scale(.84)">'+rubber+'</g>'+dot(30,29,8,'#ff7084')+'<path stroke="white" d="M26 29H34"/>',
  back:path('#ffc748','M2 19L20 3 38 19H33V35H7V19Z')+path('#ff8060','M2 18L20 2 38 18 34 22 20 10 6 22Z')+path('#fff4dd','M15 35V26Q20 19 25 26V35Z'),
  save:path('white','M15 3H25V16H34L20 30 6 16H15Z')+path('white','M4 27H9V32H31V27H36V37H4Z'),
  undo:arrow,redo:'<g transform="translate(40 0) scale(-1 1)">'+arrow+'</g>',
  clearAll:path('#ff969d','M8 12H32L29 36H11Z')+path('#ff7078','M5 7H15V3H25V7H35V12H5Z')+path('none','M16 18V30M24 18V30'),
  전체:[[3,3,'#ff736e'],[22,3,'#ffd04b'],[3,22,'#52d5ba'],[22,22,'#9985ff']].map(([x,y,c])=>'<rect x="'+x+'" y="'+y+'" width="15" height="15" rx="5" fill="'+c+'"/>').join(''),
  동물:dot(9,10,7,'#ebb07a')+dot(31,10,7,'#ebb07a')+dot(20,21,16,'#ffca85')+eyes+dot(20,24,1,'#55344e'),
  '동화 인물':path('#ffda53','M4 12L13 19 20 6 27 19 36 12 32 33H8Z')+path('#ff9c55','M7 27H33V34H7Z')+dot(20,20,3,'#ff7dab')+dot(4,10,3,'#82dcff')+dot(36,10,3,'#82dcff')+dot(20,5,3,'#ff98c9'),
  과일:path('#ff656a','M20 12C38 3 41 29 28 36Q24 38 20 35Q8 41 4 23Q2 6 20 12Z')+path('#84d55b','M20 11Q22 1 33 3Q31 12 20 11ZM20 12L16 4')+'<path stroke="white" d="M10 21Q10 17 14 17"/>',
  채소:path('#75d266','M23 15Q12 2 22 3L26 10Q30 0 34 5L31 12Q43 9 36 17L26 19Z')+path('#ff983a','M4 35Q6 21 17 12Q25 8 30 21Q30 29 4 37ZM12 18L17 22M20 29L16 26')
 }
 return Object.fromEntries(Object.entries(icons).map(([key,body])=>[key,
  '<svg aria-hidden="true" viewBox="0 0 40 40" width="36" height="36" stroke="#53384b" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>']))
})()

function pictureButton(id,label){
 const b=$(id)
 const name=label||b.getAttribute('aria-label')||b.textContent.trim()
 b.title=name
 b.setAttribute('aria-label',name)
 b.innerHTML=pictures[id]
}
