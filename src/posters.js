import * as THREE from 'three';

const paper='#dbc497', ink='#172f30', orange='#bd5028', teal='#47736b';

function disc(c,x,y,r,color) {
  c.fillStyle=color;
  c.beginPath();
  c.arc(x,y,r,0,Math.PI*2);
  c.fill();
}

function title(c,text,y,height,color) {
  c.fillStyle=color;
  c.font='900 48px sans-serif';
  c.save();
  c.translate(10,y);
  c.scale(140/c.measureText(text).width,height/35);
  c.fillText(text,0,0);
  c.restore();
}

function mantis(c) {
  c.fillStyle=teal;
  c.fillRect(6,6,148,132);
  disc(c,91,72,58,orange);
  c.strokeStyle=paper;
  c.lineWidth=5;
  for(const r of [16,29,42]) {
    c.beginPath();
    c.arc(92,69,r,-1.88,-.43);
    c.stroke();
  }
  // Wrist terminal crossing the sun, with its own little signal trace.
  c.save();
  c.translate(83,92);
  c.rotate(-.46);
  c.fillStyle=ink;
  c.fillRect(-112,-17,173,41);
  c.fillStyle=paper;
  c.fillRect(-35,-33,70,65);
  c.fillStyle=ink;
  c.fillRect(-30,-27,60,53);
  c.fillStyle='#8acbb1';
  c.fillRect(-24,-21,48,31);
  c.fillStyle=ink;
  for(const [x,h] of [[-16,6],[-9,13],[-2,23],[5,11],[12,5]]) c.fillRect(x,-5-h/2,4,h);
  c.fillStyle=orange;
  c.fillRect(-24,15,19,6);
  c.restore();
  c.fillStyle=paper;
  c.fillRect(0,138,160,62);
  title(c,'MANTIS',173,29,ink);
  c.fillStyle=orange;
  c.fillRect(10,180,140,6);
}

function volt(c) {
  c.fillStyle=orange;
  c.fillRect(6,6,148,188);
  title(c,'VOLT',53,39,paper);
  c.fillStyle=ink;
  c.fillRect(6,153,148,41);
  c.save();
  c.translate(83,121);
  c.rotate(.19);
  c.fillRect(-45,-56,90,124);
  c.fillStyle=paper;
  c.fillRect(-37,-46,74,42);
  c.strokeStyle=ink;
  c.lineWidth=4;
  c.beginPath();
  c.arc(0,-4,31,-2.62,-.52);
  c.moveTo(0,-4);
  c.lineTo(22,-33);
  c.stroke();
  disc(c,0,24,21,paper);
  disc(c,0,24,15,teal);
  c.fillStyle=ink;
  c.fillRect(-4,5,8,25);
  disc(c,-26,52,6,orange);
  disc(c,26,52,6,paper);
  c.restore();
}

export function addPosters(root,{mesh,surface,random}) {
  function paste(draw,x,y,width,height,angle,tear) {
    const print=surface(160,200,c=>{
      c.fillStyle=paper;
      c.fillRect(0,0,160,200);
      draw(c);
      // Fold lines, flaked ink and a ragged silhouette cut through to the wall.
      for(const [offset,color] of [[0,'#47311e55'],[2,'#fce4b355']]) {
        c.fillStyle=color;
        c.fillRect(78+offset,0,2,200);
        c.fillRect(0,94+offset,160,2);
      }
      for(let i=0;i<43;i++){
        const u=random()*160,v=random()*200;
        c.fillStyle=i%3 ? '#e3c69b99' : '#47342088';
        c.fillRect(u,v,2+i%8,1+i%4);
        c.fillRect(u-3,v+4,2,3);
        c.clearRect(i%2 ? 156 : 0,v,1+i%6,1+i%9);
      }
      c.globalCompositeOperation='destination-out';
      c.fillStyle='black';
      c.beginPath();
      for(const edge of tear) {
        c.moveTo(...edge[0]);
        for(const [u,v] of edge) c.lineTo(u,v);
        c.closePath();
      }
      c.fill();
    });
    print.transparent=false;
    const poster=mesh(root,new THREE.PlaneGeometry(width,height),print,x,y,-4.005);
    poster.rotation.z=angle;
    poster.castShadow=false;
  }
  paste(mantis,.745,2.55,1.19,1.45,-.038,[
    [[0,0],[39,0],[34,9],[30,8],[24,21],[17,18],[20,26],[0,42]],
    [[0,120],[25,109],[14,118],[18,121],[0,133]],
    [[0,178],[32,200],[0,200]],
    [[160,81],[142,96],[147,103],[120,125],[160,109]]
  ]);
  paste(volt,6.27,2.54,1.01,1.39,.06,[
    [[160,48],[142,61],[150,62],[124,89],[160,68]],
    [[160,135],[146,139],[142,154],[127,151],[112,175],[97,169],[69,200],[160,200]]
  ]);
}
