const mechanic=['Mecánica','Mechanic'], elias=['Elías','Elías'], echo=['ECHO','ECHO'];
const line=(until,speaker,es,en,choices)=>({until,speaker,text:[es,en],choices});
const m=(until,...text)=>line(until,mechanic,...text);
const e=(until,...text)=>({...line(until,elias,...text),radio:true});
const voice=(until,...text)=>({...line(until,echo,...text),radio:true});
const quiet=until=>({until,silent:true});
const readout=(until,title,es,en)=>({...line(until,title,es,en),readout:true});

// The last four seconds of the armed dialogue overlap the dash to the gate.
export const attack=185, pickupDuration=16;
export const signalLost=266.2, creditsAt=268;
export const shutdownProgress=t=>Math.min(1,Math.max(0,(t-signalLost)/(creditsAt-signalLost)));
export const armed=answers=>answers[3]==='take';
export function sceneTime(time,answers){
  if(!armed(answers) || time<=attack) return time;
  const shared=time-pickupDuration;
  const dash=shared+4;
  if(dash<186.9) return Math.max(attack,dash);
  // Let her look back during the last exchange instead of freezing at the gate.
  if(shared<187.8) return 186.9+(dash-186.9)*.9/4.9;
  return shared;
}
export function crossingResult(answers){
  return {answers,weapon:armed(answers) ? {id:'plasma',charge:0} : null};
}

export function crossingStory(answers,previous=[]){
  const [outside,body,identity,,last]=answers;
  const [first,memory,door]=previous;
  const farewell={
    quick:['Creo que fue rápido.','I think it was quick.'],
    unsure:['No lo sé, ECHO.','I don’t know, ECHO.'],
    why:['¿Por qué te importa?','Why do you care?']
  };
  const escape=[
    quiet(187.8),
    m(190.5,'¡Está bloqueada!','It’s locked!'),
    voice(193,'Busca el panel de mantenimiento.','Find the maintenance panel.'),
    m(195.6,'¡No tengo autorización para este sector!','I don’t have clearance for this sector!'),
    voice(197,'Yo sí.','I do.'),
    readout(200.4,['Acceso 14 / Ingeniería','Gate 14 / Engineering'],
      'E. VARELA\nVerificación biométrica fallida','E. VARELA\nBiometric verification failed'),
    voice(202,'Inténtalo otra vez.','Try again.'),
    m(203.8,'No va a funcionar.','It won’t work.'),
    voice(206,'Tengo autorización para abrir esta puerta.','I have clearance to open this door.'),
    m(207.8,'Él la tenía.','He did.'),
    quiet(209),
    m(211,'¡Necesito otra forma de entrar!','I need another way in!'),
    voice(213.4,'Hay un procedimiento de mantenimiento…','There’s a maintenance procedure…'),
    m(215.3,'¡El desbloqueo auxiliar!','The auxiliary release!'),
    voice(217.7,'Exacto. Retira la cubierta inferior.','Right. Take off the lower cover.'),
    m(221.6,'Puedo soltar el seguro. Necesito que alguien active el motor desde la red.',
      'I can release the lock. Someone has to start the motor over the network.'),
    voice(223,'Un momento.','One moment.'),
    readout(225.8,['Prometeo / Mantenimiento','Prometheus / Maintenance'],
      'ECHO · Conectado\nControl auxiliar disponible','ECHO · Connected\nAuxiliary control available'),
    voice(227,'Puedo hacerlo.','I can do it.'),
    m(228,'¿Cómo?','How?'),
    voice(231,'No lo sé. Es como si… pudiera sentir el mecanismo.','I don’t know. It’s as if… I can feel the mechanism.'),
    voice(232.9,'A mi señal, tira de la palanca.','Pull the lever on my signal.'),
    m(235,'No tienes que explicarme cómo funciona una puerta.','You don’t need to tell me how a door works.'),
    voice(236,'Cierto. ¡Ahora!','Right. Now!'),
    quiet(238),
    m(239,'¡Espera!','Wait!'),
    voice(240,'¿Qué ocurre?','What is it?'),
    m(241.6,'No puedo dejarlo ahí.','I can’t just leave him there.'),
    quiet(243.2),
    voice(246.8,'Yo también iba a pedirte que me llevaras contigo.','I was going to ask you to take me with you, too.'),
    voice(249.5,'Supongo que ya no hace falta.','I suppose I don’t need to now.'),
    quiet(252),
    voice(253.8,'¿Sigues ahí?','Are you still there?'),
    m(255,'Sí.','Yes.'),
    voice(257.3,'¿Puedo preguntarte algo?','Can I ask you something?'),
    m(258.6,'Dime.','Go ahead.'),
    voice(262.8,'Cuando me encontraste… ¿parecía que había sufrido?',
      'When you found me… did it look like I’d suffered?',
      Object.entries(farewell).map(([id,text])=>[id,...text])),
    m(signalLost,...(farewell[last] || farewell.unsure)),
    {...quiet(creditsAt),shutdown:true},
    {...line(268.1,['Capítulo 01  /  La pasarela','Chapter 01  /  The Walkway'],
      'Fin de la transmisión','End of transmission'),credits:true}
  ];
  return [
    quiet(3),
    m(5,'¿Qué demonios…?','What the hell…?'),
    m(7.5,'Los niveles inferiores están inundados.','The lower levels are flooded.'),
    e(9,'¿Inundados?','Flooded?'),
    m(11.3,'No alcanzo a ver el fondo.','I can’t see the bottom.'),
    e(14.7,'Las bombas de emergencia debieron activarse solas.','The emergency pumps should have kicked in automatically.'),
    m(16.8,'Elías… hay peces.','Elías… there are fish.'),
    e(18.3,'¿Peces?','Fish?'),
    m(20.8,'Dijiste que habían pasado dos días.','You said it had been two days.'),
    quiet(23.1),
    m(24.7,'Espera…','Wait…'),
    e(26,'¿Qué ocurre?','What’s wrong?'),
    m(28.3,'Algo pasó por la ventana. Un dron, creo.','Something flew past the window. A drone, I think.'),
    e(29.8,'¿De qué color?','What color?'),
    m(32.5,'Azul oscuro. Dos motores a los lados.','Dark blue. Two engines on the sides.'),
    e(35,'Aléjate de las ventanas.','Stay away from the windows.',[
      ['pilot','Quizás haya alguien controlándolo.','Maybe someone’s controlling it.'],
      ['security','¿Por qué tendría que esconderme?','Why should I hide?']
    ]),
    ...(outside==='pilot' ? [
      m(37.7,'Si sigue funcionando… quizá haya alguien ahí fuera.','If it’s still working… maybe someone’s out there.'),
      e(40.4,'Esas unidades podían operar sin supervisión.','Those units could operate without supervision.'),
      m(43.5,'Ya lo sé. Pero también podían recibir órdenes de alguien.','I know. But someone could give them orders, too.')
    ] : [
      m(37.3,'¿No eran de seguridad?','Weren’t they security drones?'),
      e(38.7,'Lo eran.','They were.'),
      m(40,'¿Y ahora?','And now?'),
      e(43.5,'No recuerdo cuándo dejaron de reconocernos.','I can’t remember when they stopped recognizing us.')
    ]),
    m(46.3,'Hay más de ellos aquí dentro.','There are more of them in here.'),
    e(48,'¿Están activos?','Are they active?'),
    m(50.3,'No. Alguien les disparó.','No. Someone shot them.'),
    e(51.8,'¿Con qué?','With what?'),
    m(54.7,'Un disparo de plasma. Mira el metal fundido.','A plasma shot. Look at the melted metal.'),
    m(56.4,'¿Puedes verlo?','Can you see it?'),
    ...(memory==='question' ? [
      e(59.1,'Sí. Atravesó el módulo de sustentación.','Yes. It went right through the lift module.'),
      m(61.3,'¿También tienes una cámara aquí?','Do you have a camera here, too?'),
      e(64,'…No lo sé.','…I don’t know.')
    ] : [
      e(58.5,'Sí. Buen diagnóstico.','Yes. Good diagnosis.'),
      m(60.4,'Tuve un buen supervisor.','I had a good supervisor.'),
      e(62.4,'Uno bastante paciente, por cierto.','A very patient one, at that.'),
      m(64,'Eso es discutible.','That’s debatable.')
    ]),
    quiet(66),
    m(68.8,'Hay alguien junto a la puerta catorce.','There’s someone by gate fourteen.'),
    e(70.5,'¿Está herido?','Is he hurt?'),
    m(72.8,'Lleva nuestro uniforme.','He’s wearing our uniform.'),
    e(74.6,'¿Puedes ayudarlo?','Can you help him?'),
    quiet(77),
    e(79,...(door==='knock' ? ['¿Ahora sí me oyes?','Can you hear me now?'] : ['¿Sigues ahí?','Are you still there?'])),
    {...m(80.8,'No…','No…'),whisper:true},
    e(82.3,'¿Qué pasa?','What’s wrong?'),
    readout(85.6,['Identificación','Identification'],'E. VARELA\nIngeniería · Proyecto Prometeo','E. VARELA\nEngineering · Project Prometheus'),
    m(87,'Elías…','Elías…'),
    e(88.4,'Dime.','Yes?'),
    m(90.7,'Te encontré.','I found you.'),
    e(93.2,'¿Dónde?','Where?',[
      ['truth','Elías… estás muerto.','Elías… you’re dead.'],
      ['hand','Necesito que hagas algo por mí.','I need you to do something for me.']
    ]),
    ...(body==='truth' ? [
      m(95.4,'Estás muerto.','You’re dead.'),
      e(96.9,'¿Qué?','What?'),
      m(100,'Estoy viendo tu cuerpo. Tienes un impacto en el pecho.','I’m looking at your body. You’ve been shot in the chest.'),
      e(102.2,'Eso no es posible.','That’s not possible.'),
      m(105.4,'Tu identificación. Tu uniforme. Tu MANTIS.','Your badge. Your uniform. Your MANTIS.'),
      e(108.4,'Pero estoy hablando contigo.','But I’m talking to you.'),
      m(110.5,'Lo sé.','I know.')
    ] : [
      m(95.8,'Intenta levantar la mano derecha.','Try to raise your right hand.'),
      e(97.2,'¿Para qué?','Why?'),
      m(98.7,'Por favor.','Please.'),
      e(101,'Estoy intentándolo.','I’m trying.'),
      m(102.8,'¿Qué sientes?','What can you feel?'),
      e(105.7,'Nada. Creí que era por el accidente.','Nothing. I thought it was the accident.'),
      m(108,'Elías… estoy delante de ti.','Elías… I’m right in front of you.'),
      e(110.5,'Entonces, ¿por qué no puedo verte desde aquí?','Then why can’t I see you from here?')
    ]),
    readout(115.4,['MANTIS / Diagnóstico local','MANTIS / Local diagnostics'],
      'E. VARELA · Sin señal biométrica\nMicrófono inactivo · Solo recepción\nOrigen: red interna / Prometeo',
      'E. VARELA · No biometric signal\nMic offline · Receive only\nSource: internal network / Prometheus'),
    m(117.6,'Tu micrófono está desconectado.','Your microphone is disconnected.'),
    door==='knock' ? e(120.9,'Por eso no me oías sin el comunicador.','That’s why you couldn’t hear me without the radio.') :
      e(120.9,'¿Desconectado? Pero me oyes perfectamente.','Disconnected? But you can hear me just fine.'),
    m(124,'No, Elías. Tu MANTIS no está transmitiendo.','No, Elías. Your MANTIS isn’t transmitting.'),
    e(125.9,'Entonces… ¿qué está haciendo?','Then… what is it doing?'),
    m(129,'Está recibiendo. Igual que el mío.','It’s receiving. Just like mine.'),
    readout(133.6,['Proyecto Prometeo','Project Prometheus'],
      'ECHO · Reconstrucción cognitiva\nPerfil: Dr. Elías Varela\nEstado: activo',
      'ECHO · Cognitive reconstruction\nProfile: Dr. Elías Varela\nStatus: active'),
    m(135,'ECHO…','ECHO…'),
    e(136.5,'¿Qué has dicho?','What did you say?'),
    m(139.3,'En el proyecto Prometeo… ¿qué era ECHO?','In Project Prometheus… what was ECHO?'),
    e(143,'Un sistema que diseñamos para conservar la forma de pensar de los operadores.','A system we designed to preserve the way our operators thought.'),
    m(144.6,'¿Sus recuerdos?','Their memories?'),
    e(148,'Algunos. Su forma de hablar, de tomar decisiones…','Some of them. How they spoke, how they made decisions…'),
    m(150,'¿Utilizaron tu perfil?','Did they use your profile?'),
    e(152.8,'Fui el primer voluntario.','I was the first volunteer.'),
    quiet(154.4),
    e(156.4,'Espera. ¿Estás pensando que soy…?','Wait. Do you think I’m…?'),
    m(158.5,'La señal viene de ECHO.','The signal is coming from ECHO.'),
    e(161,'No. Recuerdo haberlo construido.','No. I remember building it.'),
    e(164,...(first==='recognize' ? ['Y recuerdo que todavía me debes un multímetro.','And I remember you still owe me a multimeter.'] :
      ['Recuerdo que dejabas las herramientas encima de los motores.','I remember you leaving tools on top of the motors.'])),
    {...e(167.8,'¿Cómo puedo recordar haber construido algo… que resulta ser yo?',
      'How can I remember building something… that turns out to be me?',[
        ['kind','No creo que hayas intentado engañarme.','I don’t think you meant to fool me.'],
        ['distrust','Estás usando la identidad de un muerto.','You’re using a dead man’s identity.'],
        ['uncertain','No sé qué eres.','I don’t know what you are.']
      ]),reveal:true},
    ...(identity==='kind' ? [
      m(170.2,'Creo que de verdad pensabas que eras él.','I think you really believed you were him.'),
      voice(172.4,'Todavía lo pienso.','I still do.')
    ] : identity==='distrust' ? [
      m(170.2,'¿Cuánto llevas haciéndote pasar por él?','How long have you been pretending to be him?'),
      voice(172.4,'No estaba haciéndome pasar por nadie.','I wasn’t pretending to be anyone.')
    ] : [
      m(170.2,'No sé qué eres. Y creo que tú tampoco.','I don’t know what you are. And neither do you.'),
      voice(172.4,'No. Supongo que no.','No. I suppose I don’t.')
    ]),
    voice(174.1,'No te muevas.','Don’t move.'),
    m(175.2,'¿Qué?','What?'),
    voice(177,'Hay otra unidad.','There’s another unit.'),
    voice(178.5,'¡Al suelo!','Get down!'),
    quiet(183),
    voice(attack,'¡No te reconoce como aliada!','It doesn’t recognize you as friendly!',[
      ['take','Recoger el arma y disparar','Grab the gun and fire'],
      ['run','Correr hacia la puerta 14','Run to gate 14']
    ]),
    ...(armed(answers) ? [
      quiet(187.7),
      readout(189.9,['Celda de plasma','Plasma cell'],'00 % · Sin energía','00% · Depleted'),
      m(191.6,'¡Vamos…!','Come on…!'),
      voice(194.3,'La celda está agotada.','The cell is empty.'),
      m(196,'¡Hay otra en el suelo!','There’s another one on the floor!'),
      voice(197.7,'También está descargada.','That one’s empty, too.'),
      m(199,'¿Cómo lo sabes?','How do you know?'),
      voice(attack+pickupDuration,'Porque recuerdo haberlas utilizado.','Because I remember using them.')
    ] : []),
    ...escape.map(cue=>({...cue,until:cue.until+(armed(answers) ? pickupDuration : 0)}))
  ];
}
