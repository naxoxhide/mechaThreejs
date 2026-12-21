import { enamel } from './palette.js';

export function bayPlate({box,surface},panels,number) {
  // One digit per sliding panel; nothing bridges the opening.
  for(const [i,digit] of [...number].entries()){
    const side=i*2-1;
    const door=panels[i];
    const label=surface(48,64,c=>{
      c.fillStyle='#1b2828';
      c.fillRect(0,0,48,64);
      c.fillStyle='#f4e7c2';
      c.font='bold 62px monospace';
      c.textAlign='center';
      c.fillText(digit,24,54);
      c.fillStyle='#263332';
      c.fillRect(0,33,48,2);
      for(let j=0;j<40;j++) c.fillRect((j*43)%48,(j*j*13)%63,1+j%4,1);
    });
    label.transparent=false;
    box(door,enamel.copper,side*.274,1.64,.21,.519,.711,.04);
    box(door,label,side*.274,1.64,.236,.496,.673,.015);
    for(const y of [1.36,1.93]) box(door,enamel.ivory,side*.47,y,.25,.023,.023,.016);
  }
}

// A dead relay cabinet at the edge of the landing, with a conduit that
// returns to the deck. The control face uses the same trim as the gates.
export function relayCabinet({box,group,pipe,patina},parent,x,z,yaw) {
  const {graphite,seam,petrol,copper,ochre,ivory}=enamel;
  const body=group(parent,x,0,z,yaw);
  const paint=patina('#aba88a','#64472f',118);
  box(body,graphite,0,.104,0,.72,.208,.51);
  box(body,paint,0,.53,0,.66,.81,.464,.035);
  box(body,petrol,0,.946,0,.7,.075,.508);
  box(body,copper,0,.977,0,.661,.022,.461);
  box(body,graphite,0,.556,.235,.592,.647,.032);
  box(body,paint,0,.55,.256,.564,.617,.027);
  for(let i=0;i<5;i++){
    box(body,seam,.02,.69-i*.052,.273,.385,.025,.008);
    box(body,ivory,.02,.702-i*.052,.281,.403,.012,.022);
    box(body,petrol,.334,.726-i*.057,0,.014,.022,.282);
  }
  for(const y of [.348,.757]) box(body,petrol,-.279,y,.274,.047,.083,.038);
  box(body,graphite,.201,.357,.285,.062,.122,.032);
  box(body,ochre,.185,.351,.316,.098,.042,.041);
  box(body,graphite,-.126,.795,.273,.211,.054,.012);
  box(body,ochre,-.189,.795,.284,.066,.032,.012);
  box(body,petrol,-.116,1.04,0,.303,.119,.179,.015);
  pipe(body,graphite,.034,[.081,1.034,0],[.345,1.12,.033],[.49,.85,.074],
    [.468,.23,.131],[.56,.064,.301],[.8,.036,.41]);
  box(body,copper,.8,.049,.413,.129,.095,.124);
}
