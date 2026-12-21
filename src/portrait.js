export function drawPortrait(canvas, mechanic, surprised=false, amber=false) {
  const ctx = canvas.getContext('2d');
  const black='#0b2121', edge=amber?'#98683c':'#4c9183', glow=amber?'#ffe3a1':'#a5ffdc', green=amber?'#efa24f':'#5fc4a3';
  function r(x,y,w,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  }
  r(0,0,56,52,'#123131');
  for(let x=2;x<56;x+=4) for(let y=2;y<52;y+=4) r(x,y,1,1,'#27514b');
  if(!mechanic) {
    r(14,4,4,16,black);r(15,3,2,14,green);r(14,10,4,7,edge);
    r(30,13,8,5,edge);r(21,14,6,4,green);
    r(11,17,32,28,black);r(13,15,28,32,black);
    r(12,18,28,25,green);r(14,16,25,29,green);
    r(39,18,3,25,edge);r(13,17,26,1,glow);
    r(15,20,23,13,edge);r(16,21,21,11,black);
    r(17,27,5,1,glow);r(22,25,1,3,glow);r(23,27,2,1,glow);
    r(25,23,1,5,glow);r(26,26,1,4,glow);r(27,27,2,1,glow);
    r(29,25,1,3,glow);r(30,27,6,1,glow);
    for(let i=0;i<3;i++)r(16,35+i*3,12,2,black);
    r(31,36,6,5,edge);r(32,35,4,6,black);r(33,36,2,3,'#ffbc6e');
    for(let i=0;i<3;i++) {
      r(25+i*4,8-i*3,2,4,glow);r(23+i*4,6-i*3,2,2,glow);
    }
  } else {
    r(17,6,22,33,black);r(13,10,30,27,black);r(10,17,35,15,black);
    r(21,4,13,3,black);r(18,16,21,15,'#de9872');r(21,30,15,5,'#eca67b');
    r(24,35,9,7,'#bb795a');r(21,20,18,10,'#ffc693');r(23,29,13,5,'#ffc693');
    if(surprised) {
      for(const x of [23,34]){
        r(x-2,21,5,1,'#713c30');
        r(x-2,23,5,5,'#fff0cc');
        r(x-2,23,3,4,black);
        r(x-1,23,1,1,glow);
      }
      r(27,30,4,3,'#803e32');
    } else {
      for(const x of [23,34]) r(x,23,2,4,black);
      r(29,30,3,1,'#a55844');
    }
    r(19,10,17,8,black);r(19,16,9,5,black);
    r(28,16,4,3,black);r(17,12,8,2,edge);
    r(14,41,27,11,edge);r(9,45,37,7,edge);r(22,40,12,6,green);
    r(26,45,4,7,black);r(12,21,6,10,'#fb8e39');r(10,23,6,7,'#243d40');
    r(41,21,4,9,'#fb8e39');r(22,5,13,2,edge);
  }
  for(let y=1;y<52;y+=2)r(0,y,56,1,'#00181530');
}
