import * as THREE from 'three';

// Pistola retrofuturista de plasma, caída junto a la mano abierta.
// Eje local: cañón hacia -x, empuñadura hacia +x/+z (misma convención
// que la pistola anterior de remains.js). Turquesa apagado, no emisivo:
// el brillo fuerte queda reservado a MANTIS.
const CHROME=0xb6c3c6, COPPER=0xb66b3c, BRASS=0xba8c41;
const BLACK=0x15181d, GRAPH=0x34383c, TEAL=0x4ed6df, SLEEVE=0x889591;

export function fallenPistol(parent,kit) {
  const {box,mesh,group,pipe}=kit;
  const gun=group(parent,-.862,.034,.526,.595);
  gun.name='Pistola de plasma';
  const up=new THREE.Vector3(0,1,0);
  const xAxis=new THREE.Vector3(1,0,0);
  // Cilindro orientado a lo largo de x.
  function tube(r,len,color,x,y,z,seg=10) {
    const t=mesh(gun,new THREE.CylinderGeometry(r,r,len,seg),color,x,y,z);
    t.quaternion.setFromUnitVectors(up,xAxis);
    return t;
  }

  tube(.03,.215,CHROME,-.097,0,0,12);
  tube(.021,.06,GRAPH,.034,0,0);
  for(const x of [-.203,-.074,-.006,.03,.053]) tube(.034,.009,GRAPH,x,0,0,12);
  tube(.022,.019,SLEEVE,-.216,0,0);
  tube(.015,.009,TEAL,-.229,0,0);
  for(const x of [-.157,-.133,-.109]){
    pipe(gun,COPPER,.005,[x,0,-.032],[x-.008,.028,-.022],[x-.01,.036,0],[x,.032,.014]);
  }
  box(gun,BLACK,.018,0,.042,.19,.049,.034,.012);
  box(gun,SLEEVE,-.122,0,.039,.145,.025,.017).rotation.y=-.19;
  box(gun,BLACK,.113,0,.009,.134,.064,.09,.031);
  box(gun,GRAPH,.137,.027,.002,.075,.014,.05,.007).rotation.y=-.18;
  box(gun,BLACK,.104,0,-.039,.027,.022,.018);
  pipe(gun,GRAPH,.007,[-.043,0,.052],[-.018,0,.103],[.022,0,.11],[.052,0,.057]);
  pipe(gun,BLACK,.007,[.029,0,.05],[.024,0,.077],[.011,0,.083]);

  // --- Empuñadura negra acanalada: ventana turquesa y pie de latón ---
  const grip=group(gun,.108,-.006,.126,.38);
  box(grip,BLACK,0,0,0,.086,.056,.191,.013);
  for(let i=0;i<7;i++) box(grip,GRAPH,0,.029,-.045+i*.021,.085,.005,.009);
  box(grip,BLACK,0,.035,.011,.041,.009,.113);
  box(grip,TEAL,0,.04,.011,.024,.006,.084);
  box(grip,BRASS,0,0,.098,.093,.054,.017);

  // --- Celda de plasma suelta, junto al cañón (lado opuesto a la bota) ---
  const cell=group(gun,-.037,-.01,-.228,-.52);
  cell.name='Celda de plasma';
  const cellX=(r,len,color,x,seg=12)=>{
    const t=mesh(cell,new THREE.CylinderGeometry(r,r,len,seg),color,x,0,0);
    t.quaternion.setFromUnitVectors(up,xAxis);
    return t;
  };
  cellX(.019,.108,TEAL,0);
  for(const side of [-1,1]){
    cellX(.023,.032,SLEEVE,side*.062);
    cellX(.024,.015,BRASS,side*.084);
    box(cell,SLEEVE,0,0,.022*side,.123,.022,.009);
  }
  cellX(.011,.01,BRASS,.096);
  parent.attach(cell);
  return gun;
}
