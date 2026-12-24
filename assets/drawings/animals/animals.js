{
const face=pair(i=>e(i*66,0,15,21,ink)+fixed(e(i*66-4,-7,5)+e(i*94,29,20,11,'#ffb5ba')))+line('M-24 23Q-12 39 0 22Q12 39 24 23')+p('M-7 14Q0 10 7 14L0 21Z',ink)
const cloud='M-55 0C-83 0-81-43-48-41C-41-87 22-83 27-47C66-58 84-2 48 0Z'
const makeFlower=(leaf,petal,center)=>g(0,0,1,line('M0 0V95')+pair(i=>g(0,0,1,`<g transform="scale(${i} 1)">`+p('M0 81Q-38 85-43 49Q-8 47 0 81Z',leaf)+'</g>'))+p('M-18-23C-18-57 21-57 18-23C51-34 57 8 28 10C51 41 7 55 0 28C-13 56-50 35-28 10C-62 5-44-35-18-23Z',petal)+e(0,0,15,15,center))
const flower=makeFlower()
const scene=g(110,129,.94,p(cloud))+g(367,90,.65,p(cloud))+g(571,100,1,Array.from({length:10},(_,i)=>`<g transform="rotate(${36*i})">${line('M0-62V-78')}</g>`).join('')+e(0,0,49)+line('M-21-5v6M21-5v6M-8 9Q0 20 8 9'))+line('M35 459Q72 437 158 441Q350 415 539 441Q632 437 665 459M65 501l-8-13m16 12 6-10m482 20-6-12m14 11 7-13M160 379l-9-15m18 14 6-11M628 316l-8-13m16 12 7-15')+g(108,354,.94,flower)+g(602,388,.82,flower)+g(172,457,.55,flower)
const cat=p('M425 450Q524 471 502 380C489 333 550 320 553 379Q571 512 426 489Z')+line('M502 380Q525 397 553 379')
const ears=[pair(i=>g(i*91,-65,1,`<g transform="scale(${i} 1)">`+p('M-63-26Q16-108 37-86Q57-61 53 39Z')+p('M-16-32L24-60L31-4Z','#ffbfbd')+'</g>')),pair(i=>g(i*64,-97,1,e(0,0,37,105)+e(0,0,18,81,'#ffbfbd'))),pair(i=>e(i*109,-78,54)+e(i*109,-78,30)),pair(i=>e(i*110,-12,76,101))]
const animal=k=>g(345,272,1,e(0,139,106,105)+e(0,155,62,75)+pair(i=>e(i*84,200,46,34)+e(i*78,118,29,51))+ears[k]+(k===0?p('M-143-45Q-124-70-91-80Q0-118 91-80Q124-70 143-45C211 162-211 162-143-45Z'):e(0,0,154,111))+face+(k===0?pair(i=>line(`M${i*122} 17l${i*55}-9M${i*124} 37l${i*50} 12`))+line('M-25-98l5 22M0-99v29M25-98l-5 22'):'')+g(0,108,1,p('M0 0Q-71-60-50 26Q-46 38 0 9Q46 38 50 26Q71-60 0 0Z','#ffd450')+e(0,3,15,15,'#ffaa39')))

const animals = [
  ['cat', '고양이', '#ffb45e', '#ffedc9'],
  ['rabbit', '토끼', '#fffafa', '#ffdfed'],
  ['bear', '곰돌이', '#dca06a', '#d5f5e8'],
  ['dog', '강아지', '#ffe1ac', '#e3e4ff']
]
animals.forEach(([id, name, fur, background], k) => {
  const sky = id === 'rabbit' ? scene.replace(g(367,90,.65,p(cloud)), '') : scene
  const body = (id === 'cat' ? cat : '') + animal(k)
  const sample = body.replaceAll('fill="white"', 'fill="'+fur+'"')
    .replace('rx="62" ry="75" fill="'+fur+'"', 'rx="62" ry="75" fill="#fff4e4"')
    .replaceAll('rx="5" ry="5" fill="'+fur+'"', 'rx="5" ry="5" fill="white"')
  // Match the gallery to the actual sheet, including the sun and all three flowers.
  const bouquet = makeFlower('#79ce77','#ff93ac','#ffd450')
  const preview = sky.replaceAll(flower, bouquet)
    .replace('rx="49" ry="49" fill="white"', 'rx="49" ry="49" fill="#ffd450"') + sample
  registerDrawing({id, name, background, artwork: sky + body, preview})
})
}
