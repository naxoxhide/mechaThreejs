import { ANSWER_TIME, cameraCheck, release } from './recovery.js';

// Each cue ends at a pose in the room. A question holds that pose, never
// the ambient clock. Both languages share the same cues and consequences.
const voice = ['Voz desconocida', 'Unknown voice'];
const engineer = ['Elías', 'Elías'];
const girl = ['Mecánica', 'Mechanic'];
const line = (until, speaker, es, en, choices) => ({
  until,speaker,text:[es,en],choices,radio:speaker===engineer
});

export function chapter(answers) {
  const [first, memory, door] = answers;
  const call = first === 'recognize';
  const doubt = memory === 'question';
  const listen = door === 'listen';
  const outcome = listen
    ? (doubt ? 'waiting' : 'trust')
    : (doubt ? 'uncertainty' : 'test');
  const last = {
    trust: ['Eso es. Y yo que iba a explicarte otra vez cómo se hacía.', 'That’s it. And here I was about to talk you through it again.'],
    waiting: ['Me acuerdo de esa puerta… ¿Por qué no recuerdo cómo llegué aquí?', 'I remember that door… Why can’t I remember how I got here?'],
    uncertainty: ['Creí que estaba gritando.', 'I thought I was shouting.'],
    test: ['Te estoy llamando. ¿No me oyes?', 'I’m calling out to you. Can’t you hear me?']
  };
  return [
    line(3.5,voice, '¿Hola…? ¿Me oyes por el MANTIS?', 'Hello…? Can you hear me on your MANTIS?'),
    line(ANSWER_TIME,voice, 'Han pasado dos días desde la explosión. Por favor, contéstame.', 'It’s been two days since the blast. Please, talk to me.', [
      ['recognize','Sí. Tu voz me resulta familiar.', 'Yes. Your voice sounds familiar.'],
      ['locate','¿Desde dónde me hablas?', 'Where are you calling from?']
    ]),
    call
      ? line(11.4,engineer, 'Soy Elías. Todavía me debes un multímetro.', 'It’s Elías. You still owe me a multimeter.')
      : line(11.4,engineer, 'Soy Elías. Estoy en la sala de al lado.', 'It’s Elías. I’m in the room next door.'),
    call
      ? line(15,engineer, 'Lo guardabas en tu casillero, ¿recuerdas?', 'You kept it in your locker, remember?', [
        ['believe','Elías… ¿todavía te acuerdas?', 'Elías… you still remember?'],
        ['question','¿Me ves o lo estás recordando?', 'Can you see me, or is that a memory?']
      ])
      : line(15,engineer, 'Te veo desde aquí. Cuidado con esa viga.', 'I can see you from here. Watch that fallen beam.', [
        ['believe','Gracias. ¿Estás bien, Elías?', 'Thanks. Are you all right, Elías?'],
        ['question','La puerta está cerrada. ¿Cómo me ves?', 'The door’s closed. How can you see me?']
      ]),
    ...(doubt ? [
      {...line(cameraCheck.whisper,engineer,'Por la cámara del techo.', 'Through the ceiling camera.'), checkCamera:true},
      {...line(19.3,girl,'Pero… si el cable está cortado.', 'But… the cable’s been cut.'), checkCamera:true, whisper:true}
    ] : [
      line(19.3,engineer, call ? 'Después de tres años en el mismo turno, ¿cómo olvidarlo?' : 'Creo que me golpeé. No puedo levantarme de la silla.',
        call ? 'Three years on the same shift. How could I forget?' : 'I must have hit my head. I can’t get out of this chair.')
    ]),
    line(22.38,girl, 'Mi casillero… La cerradura sigue atascada.', 'My locker… The lock still sticks.'),
    line(27.55,girl, 'El overol, las botas… Hasta mis auriculares.', 'My coveralls, my boots… Even my headphones.'),
    line(31.5,engineer, doubt ? 'Intento mover la mano y no la siento. ¿Puedes venir?' : 'No puedo levantarme. ¿Puedes venir a buscarme?',
      doubt ? 'I’m trying to move my hand. I can’t feel it. Can you come over?' : 'I can’t get up. Can you come get me?', [
        ['listen','Voy. Sigue hablándome.', 'I’m coming. Keep talking to me.'],
        ['knock','Cuando abra, llámame sin el MANTIS.', 'When I open the door, call out to me without the MANTIS.']
      ]),
    ...(listen ? [
      line(34.7,engineer, '¿Te acuerdas de la puerta del taller?', 'Remember the workshop door?'),
      line(release.catch,girl, 'Cómo olvidarla. Había que colgarse de la palanca.', 'How could I forget? You had to put all your weight on the lever.')
    ] : [
      line(34.7,engineer, '¿Sin el MANTIS? ¿Para qué?', 'Without the MANTIS? Why?'),
      line(release.catch,girl, 'Para saber de dónde viene tu voz.', 'So I can tell where your voice is coming from.')
    ]),
    line(listen ? 40.45 : release.open,girl, 'El seguro está duro… Un segundo, Elías.', 'The latch is stiff… Give me a second, Elías.'),
    ...(!listen ? [line(43.6,girl, 'Elías… no te oigo.', 'Elías… I can’t hear you.')] : []),
    line(45,engineer,...last[outcome])
  ];
}
