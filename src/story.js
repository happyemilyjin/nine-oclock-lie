// CASE 01 — "The Nine O'Clock Lie". An original mystery.
// Line format: [speaker, text, mood?, gesture?]. 'sora' is the player (the detective). '*' = narration.
// Script steps (PROLOGUE / EPILOGUE): {stage}, {say}, {walk}, {bells}, {crash}, {shot}, {wait}, {card}.
export const TITLE = { case: 'CASE 01', name: "The Nine O'Clock Lie", house: 'Tokikage House' };

// ------------------------------------------------------------------ PROLOGUE
export const PROLOGUE = [
  { stage: { room: 'foyer', player: [0, 4.6, Math.PI], npcs: { hana: [0.9, 1.9, 2.6], shizuka: [2.3, 1.2, 2.3], aoi: [-2.4, 1.0, 2.2], ren: [3.6, -1.6, -1.3] }, body: true } },
  { say: [
    ['*', 'December the first. A winter storm has swallowed the only road up the mountain.'],
    ['*', 'Three days ago, a letter arrived in a careful, slanted hand.'],
    ['*', '"Something in my house is stealing time. Come on the first, at nine o\'clock exactly. Not a minute early. Not a minute late. — Genzo Tokikage, clockmaker."'],
  ] },
  { walk: { who: 'sora', to: [0, 2.9] } },
  { say: [
    ['hana', 'You came! Father said you would. He says a good detective is like a good escapement: never early, never late.', 'smile', 'talk'],
    ['sora', 'Then I\'m eight minutes early. Is that a crime in this house?', 'smirk', 'hips'],
    ['sora', 'Thank you for having us. I\'m {sora}. Mr. Tokikage\'s letter was addressed to me.', 'smile', 'talk'],
    ['partner', '{partner}. I\'m the one who drove up this mountain in the storm, so if anyone is to blame for us being early, it\'s me.', 'smirk', 'hips'],
    ['friend', 'And I\'m {friend}. I came along to make sure these two remember to eat. It\'s lovely to meet you, Hana.', 'smile', 'clasp'],
    ['hana', 'Hana Tokikage. Welcome, all of you. It\'s been a long time since this house had guests who weren\'t here about clocks.', 'smile', 'talk'],
    ['hana', 'Only to him. Every night from eight until nine he locks himself in the Clock Gallery. Nobody disturbs him. Not even Mother.', 'smile', 'talk2'],
    ['friend', 'Every night, alone with the clocks? That sounds lonely.', 'sad', 'clasp'],
    ['shizuka', 'Welcome to Tokikage House. Forgive the cold. My husband believes warm air makes the brass lie.', 'neutral', 'clasp'],
    ['shizuka', 'He has not said more than ten words to me all week. Whatever he wrote to you about, it has been eating him alive.', 'worried', 'clasp'],
    ['aoi', 'Officer Aoi Kanzaki, prefectural police. Someone phoned the station at half past eight about a prowler on the road.', 'neutral', 'talk'],
    ['aoi', 'I drove up just before the bridge started to flood. I haven\'t seen anyone out there. Only rain.', 'worried', 'nervous'],
    ['partner', 'A prowler on a night like this? Nobody climbs a mountain in this rain without a reason.', 'think', 'think'],
    ['ren', 'Ren Kuze. The apprentice. If you\'re here to see the master, you wait for the clocks like the rest of us.', 'smirk', 'cross'],
    ['ren', 'Excuse me. The doctor is waiting upstairs for a lens I promised him.', 'neutral', 'talk'],
  ] },
  { walk: { who: 'ren', to: [6.6, -1.0], vanish: true } },
  { say: [
    ['sora', '(His shoes are wet. And he\'s breathing like he ran here.)', 'think', 'think'],
    ['sora', '(Every clock in this hall agrees to the second. In a house this old, clocks drift. Somebody set them all tonight.)', 'think', 'think'],
  ] },
  { shot: { from: [0, 3.0, 1.2], look: [0, 4.9, -5.3], fov: 30 } },
  { say: [['*', 'Above the landing, the great clock of Tokikage House begins to strike nine.']], keep: true },
  { bells: 9 },
  { crash: true },
  { say: [
    ['hana', 'What was that?', 'shock', 'shock'],
    ['shizuka', 'The Gallery. That came from the Gallery. Genzo!', 'shock', 'shock'],
    ['partner', 'Everyone stay behind me!', 'resolve', 'point'],
    ['sora', 'Everyone stay together. Officer, with me!', 'resolve', 'point'],
  ] },
  { stage: { room: 'gallery', player: [0.9, 0.9, Math.PI], npcs: { aoi: [1.7, -1.3, -2.4], hana: [-0.6, 0.2, 2.5], shizuka: [-1.5, 0.9, 2.2] }, body: true } },
  { shot: { from: [2.6, 2.1, 1.4], look: [0.8, 0.2, -1.6], fov: 38 } },
  { say: [
    ['partner', 'It\'s bolted from the inside. Stand back, I\'ll put my shoulder to it.', 'resolve', 'talk'],
    ['*', 'The Gallery door is bolted from the inside. It takes three blows to break the frame.'],
    ['*', 'Inside, every clock is still chiming. Beneath the great movement wall lies Genzo Tokikage, a brass weight beside him and a thin wire coiled on the floor.'],
    ['aoi', 'Sir? Sir, can you hear me?', 'worried', 'note'],
    ['aoi', 'No pulse. He\'s gone. I\'m so sorry.', 'sad', 'slump'],
    ['hana', 'Father? No. No, no, he was just here, I saw his light...', 'sad', 'shock'],
    ['friend', 'Hana... come here. Don\'t look. Just hold on to me.', 'sad', 'clasp'],
    ['shizuka', '...', 'sad', 'slump'],
    ['shizuka', 'Thirty years, and I never once opened that door while he was working. I always thought there would be time later.', 'sad', 'clasp'],
    ['sora', 'Nobody touch anything. Officer Kanzaki, what time do you have?', 'resolve', 'talk'],
    ['aoi', 'Nine o\'clock and forty seconds.', 'worried', 'note'],
    ['sora', 'Twenty clocks in this room, and every one of them says nine. As if they had agreed on it.', 'think', 'think'],
    ['partner', 'Then somebody went to a lot of trouble to make sure we\'d all remember the time.', 'think', 'cross'],
  ] },
  { walk: { who: 'amano', from: [-6.2, 2.6], to: [-2.9, 1.4] }, also: { who: 'ren', from: [-6.2, 3.1], to: [-2.2, 2.2] } },
  { say: [
    ['amano', 'We heard it from the dome. What on earth...', 'shock', 'shock'],
    ['amano', 'Let me through. I\'m a physician.', 'resolve', 'talk'],
    ['ren', 'Master...?', 'shock', 'shock'],
    ['friend', 'Ren... your hands are shaking.', 'worried', 'nervous'],
    ['ren', 'The carillon weight. The hook must have given way. It\'s an accident. It has to be an accident.', 'worried', 'nervous'],
    ['sora', 'A weight that falls exactly on the ninth stroke, in a room bolted from the inside?', 'resolve', 'talk'],
    ['sora', 'That isn\'t an accident. That\'s an appointment.', 'angry', 'point'],
  ] },
  { stage: { room: 'foyer', player: [-0.6, 2.4, Math.PI], npcs: { hatano: [-2.2, 0.4, 0.5] }, body: false } },
  { say: [
    ['*', 'Forty minutes later, Inspector Gou Hatano crossed the bridge moments before the river took it.'],
    ['*', 'No one would leave Tokikage House before dawn. Whoever stopped Genzo\'s clock was still inside.'],
    ['hatano', 'So you were standing in this hall when it happened. Lucky for me. Unlucky for whoever did this.', 'neutral', 'cross'],
    ['partner', 'We\'ll stay out of your way, Inspector. But we\'re not leaving this kid alone in a house with a killer.', 'resolve', 'cross'],
    ['hatano', 'Here\'s my problem. At nine o\'clock every person in this house was standing next to someone else.', 'think', 'think'],
    ['hatano', 'The widow, the daughter and Kanzaki were here with you. The apprentice was up in the dome with the doctor.', 'neutral', 'talk2'],
    ['sora', 'Then the question isn\'t who was where at nine.', 'think', 'think'],
    ['sora', 'The question is whether he really died at nine.', 'resolve', 'point'],
    ['hatano', '...Kanzaki is working the scene. The house is yours, detective. Find me something I can stand on.', 'resolve', 'talk'],
  ] },
  { card: true },
];
// legacy name used by older code paths
export const INTRO = PROLOGUE.find(s => s.say && s.say[0][0] === '*' && s.say.length > 4)?.say || [];

// ------------------------------------------------------------------ EVIDENCE
export const EVIDENCE = {
  watch:  { name: "Genzo's wristwatch", icon: '⌚', desc: 'Found under the body. The glass is smashed and the hands stopped at 8:38.' },
  weight: { name: 'Brass carillon weight', icon: '⚖', desc: 'A heavy driving weight from the carillon, lying by the body. One hook on the carillon is empty.' },
  wire:   { name: 'Cut steel wire', icon: '➰', desc: 'Fine clock wire, cut clean, with a slip loop at one end. Found by the bolted door.' },
  radio:  { name: 'Time-signal card', icon: '📻', desc: 'Genzo set his watch to the radio time signal at eight every night. Shizuka says he was never off by a second.' },
  log:    { name: "Hana's greenhouse log", icon: '📗', desc: '"8:40 p.m. Gallery lamp went out. Someone in a long apron crossed the glass corridor toward the library."' },
  letter: { name: 'Unfinished letter', icon: '✉', desc: '"Ren — the pieces you sold under my name are not forgeries. Tomorrow I tell the guild..." The second page is missing.' },
  starlog:{ name: 'Star log', icon: '✦', desc: 'Dr. Amano\'s observation log: "8:39 p.m. Floor shook, telescope jolted. Trail of Vega broken."' },
  umbrella:{ name: 'Wet umbrella', icon: '☂', desc: 'Hana\'s umbrella, still dripping. She went out to cover the seedlings around 8:30.' },
  dial:   { name: 'The unfinished clock', icon: '🕰', desc: 'Hidden in Genzo\'s workbench: a clock dial engraved TOKIKAGE & KUZE, and a folded second page.' },
};

export const SPOTS = {
  watch: { ev: 'watch', lines: [['sora', 'His wristwatch... smashed when he fell. Stopped at 8:38.', 'think', 'note'], ['sora', 'Every clock in this room says nine. This one says twenty-two minutes earlier.', 'resolve'], ['friend', 'He kept looking at his watch, everyone said so. Right up to the end.', 'sad', 'clasp']] },
  weight: { ev: 'weight', lines: [['sora', 'A carillon weight. That\'s what made the crash we heard.', 'think', 'think'], ['sora', 'There\'s an empty hook on the carillon. The drum turns at nine to ring the bells...', 'resolve'], ['partner', 'That thing weighs as much as a sack of rice. Dropped from up there, it would shake the whole floor.', 'think', 'think']] },
  wire: { ev: 'wire', lines: [['sora', 'Clock wire, cut clean, with a slip loop tied at one end.', 'think', 'note'], ['sora', 'Long enough to run from the carillon drum to the door bolt.', 'resolve']] },
  radio: { ev: 'radio', lines: [['sora', 'A card by the radio: "20:00 time signal. Set the watch. Every night."', 'think', 'note'], ['shizuka', 'He never missed it. Not once in thirty years.', 'sad', 'clasp']] },
  log: { ev: 'log', lines: [['sora', 'Hana\'s greenhouse log, in a careful hand...', 'think', 'note'], ['sora', '"8:40 p.m. Gallery lamp went out. Someone in a long apron crossed the glass corridor toward the library."', 'shock']] },
  letter: { ev: 'letter', lines: [['sora', 'A letter on Genzo\'s desk. Never finished.', 'think', 'note'], ['sora', '"Ren — the pieces you sold under my name are not forgeries. Tomorrow I tell the guild..."', 'shock'], ['sora', '(Not forgeries? Then what are they? And where is the second page?)', 'think', 'think'], ['friend', '"Not forgeries"... It almost sounds like he was apologising to someone.', 'think', 'think']] },
  starlog: { ev: 'starlog', lines: [['sora', 'Doctor Amano\'s star log.', 'think', 'note'], ['sora', '"8:39 p.m. Floor shook, telescope jolted." The real blow came twenty minutes before nine.', 'resolve']] },
  umbrella: { ev: 'umbrella', lines: [['sora', 'One umbrella is still dripping. Someone went outside tonight.', 'think', 'think']] },
  dial: { ev: 'dial', lines: [['sora', 'The bottom drawer of his workbench is locked. The key is on the same ring as the Gallery key...', 'think', 'note'], ['sora', 'A clock, half finished. Two names engraved on the dial: TOKIKAGE & KUZE.', 'shock', 'shock'], ['sora', 'And a folded sheet in his handwriting. The second page of the letter.', 'sad', 'note'], ['sora', '(I\'ll keep this until the end. Some truths should be read aloud only once.)', 'sad', 'think'], ['friend', 'Two names on one clock. He was making someone a present.', 'sad', 'clasp']] },
};

// ------------------------------------------------------------------ TALK
export const TALK = {
  hatano: {
    hello: [['hatano', 'Anything solid yet, detective?', 'neutral', 'cross']],
    topics: [
      { id: 'scene', q: 'The locked room', lines: [['hatano', 'Gallery door bolted from inside. You broke it yourselves at nine on the dot.', 'neutral', 'talk'], ['hatano', 'Windows sealed for the storm. No other way in or out.', 'think', 'think']] },
      { id: 'alibis', q: 'Everyone\'s alibi', lines: [['hatano', 'The widow, the daughter and Kanzaki were standing beside you in this hall when the clock struck.', 'neutral', 'talk'], ['hatano', 'The apprentice and the doctor were together in the dome.', 'neutral', 'talk2'], ['hatano', 'If he died at nine, nobody in this house could have done it. Which is exactly what bothers me.', 'think', 'cross']] },
      { id: 'time', q: 'Are you sure it happened at nine?', need: ['watch'], lines: [['hatano', 'Everybody heard the crash. Every clock was striking.', 'neutral', 'cross'], ['sora', 'Clocks can be told what to say, Inspector. So can people.', 'smirk', 'hips'], ['hatano', '...Find me proof and I\'ll listen.', 'think', 'think']] },
      { id: 'genzo', q: 'Who was Genzo Tokikage?', lines: [['hatano', 'Best clockmaker in the prefecture. His pieces sit in museums. Rich, proud, and lonely as a lighthouse.', 'neutral', 'talk'], ['hatano', 'Folks in town said he kept better time than he kept friends.', 'sad', 'cross']] },
    ],
    present: { watch: [['hatano', 'A broken watch reads whatever it likes. Probably ran slow.', 'neutral', 'cross']], letter: [['hatano', '"Not forgeries"? Then why write it like a confession?', 'think', 'think']] },
  },
  aoi: {
    hello: [['aoi', 'Please don\'t touch anything without gloves. I mean it nicely.', 'smile', 'talk']],
    topics: [
      { id: 'body', q: 'The body', lines: [['aoi', 'One blow to the back of the head with something heavy and rounded. He fell toward the movement wall.', 'sad', 'note'], ['aoi', 'From his temperature, between eight-thirty and nine. I can\'t be more exact than that.', 'worried', 'talk']] },
      { id: 'door', q: 'The bolted door', lines: [['aoi', 'The bolt slides very easily. It was oiled recently.', 'think', 'think'], ['aoi', 'And there\'s a scratch across the bolt knob, as if something thin was pulled over it.', 'think', 'note']] },
      { id: 'call', q: 'The prowler call', lines: [['aoi', 'I asked the exchange while I was waiting for the Inspector. The prowler call didn\'t come from the road.', 'worried', 'note'], ['aoi', 'It came from inside this house. The library extension.', 'shock', 'shock'], ['sora', '(Someone wanted a police officer standing in this hall at nine. A witness who would swear to the time.)', 'resolve', 'think']] },
      { id: 'carillon', q: 'The carillon', need: ['weight'], lines: [['aoi', 'The drum turns once on the hour to ring the bells. Its pins pull the bell levers.', 'neutral', 'talk'], ['aoi', 'If something were hooked onto a pin... at nine it would be yanked hard.', 'shock', 'shock']] },
    ],
    present: { wire: [['aoi', 'That matches the scratch on the bolt! And there\'s a matching groove on one of the carillon pins.', 'shock', 'shock'], ['sora', 'So at nine the drum pulled the wire. It slid the bolt home and tipped the weight.', 'resolve', 'point']], watch: [['aoi', '8:38... that fits inside my window, doesn\'t it?', 'think', 'think']] },
  },
  shizuka: {
    hello: [['shizuka', 'Detective. Sit, if you like. The tea is the only warm thing left in this house.', 'sad', 'clasp']],
    topics: [
      { id: 'husband', q: 'About Genzo', lines: [['shizuka', 'He said people lie, but a good movement never does. He trusted gears more than faces.', 'sad', 'clasp'], ['shizuka', 'When Ren came to us at fourteen, Genzo did not speak to him for a month. Then one night I found them asleep at the same bench.', 'sad', 'talk'], ['shizuka', 'He never said "son". He did not know how. But he set a second cup at breakfast for twenty years.', 'sad', 'clasp']] },
      { id: 'week', q: 'What changed this week?', lines: [['shizuka', 'A man from the guild came on Monday with a clock in a box. Genzo opened it, and his hands began to shake.', 'worried', 'nervous'], ['shizuka', 'He said, "This is my name on the dial. But I did not make it." Then he locked himself in the library for three nights, writing.', 'worried', 'clasp']] },
      { id: 'watchhabit', q: 'His wristwatch', need: ['watch'], gives: ['radio'], lines: [['shizuka', 'He set it to the radio time signal at eight o\'clock. Every night of our marriage.', 'neutral', 'clasp'], ['shizuka', 'The card is still by the radio. He was never off by a second.', 'sad', 'clasp'], ['sora', 'Then 8:38 isn\'t a slow watch. It\'s the truth.', 'resolve', 'think']] },
    ],
    present: { letter: [['shizuka', '"Not forgeries"... So that is what he meant. He was going to tell them it was Ren\'s hand all along.', 'sad', 'slump']], dial: [['shizuka', '...Keep it safe. Please. Let it be read properly.', 'sad', 'clasp']] },
  },
  hana: {
    hello: [['hana', 'Sorry, I\'m covered in soil. I can\'t sit still. If I sit still I start thinking.', 'sad', 'talk']],
    topics: [
      { id: 'father', q: 'About your father', lines: [['hana', 'He fixed my music box three times when I was little. The third time, he made it play a different song, and pretended it was always like that.', 'sad', 'clasp'], ['hana', 'He and Ren argued all week. Ren kept saying, "You never let my name near a single dial."', 'worried', 'nervous']] },
      { id: 'nine', q: 'Where were you before nine?', lines: [['hana', 'Here, until ten to nine. You can see the Gallery windows through the glass.', 'neutral', 'talk'], ['hana', 'I keep a log. I write everything down. It\'s how Father taught me to care for things.', 'smile', 'talk2']] },
      { id: 'logbook', q: 'Your log', gives: ['log'], lines: [['hana', 'Here. I wrote this at 8:40, before anything happened...', 'think', 'note'], ['hana', 'The Gallery lamp went out, and someone in a long apron crossed the corridor. I thought it was Ren tidying up for the night.', 'worried', 'nervous'], ['hana', 'Please. Tell me I saw nothing.', 'sad', 'clasp']] },
    ],
    present: { umbrella: [['hana', 'That\'s mine. I ran out at half past eight to cover the seedlings.', 'smile', 'talk']], weight: [['hana', 'The carillon weights? Only Father and Ren were allowed to touch those.', 'worried', 'think']] },
  },
  ren: {
    hello: [['ren', 'Looking for something, detective? Careful. The books in here bite.', 'smirk', 'hips']],
    topics: [
      { id: 'master', q: 'About your master', lines: [['ren', 'He taught me everything. Escapements, springs, how to hear a movement breathe.', 'smile', 'talk'], ['ren', 'And in twenty years he never once let me sign my work.', 'angry', 'cross']] },
      { id: 'nine', q: 'Where were you at nine?', lines: [['ren', 'Up in the dome with Doctor Amano. You saw me go.', 'neutral', 'talk'], ['ren', 'We both heard the crash at nine. Ask him.', 'smirk', 'cross']] },
      { id: 'before', q: 'And before nine?', need: ['log'], lines: [['ren', 'Here in the library, reading.', 'neutral', 'cross'], ['sora', 'In your work apron? With wet shoes?', 'smirk', 'hips'], ['ren', 'I always wear it. That proves nothing.', 'angry', 'cross']] },
      { id: 'phone', q: 'The library telephone', lines: [['ren', 'What about it? Anyone can walk in here.', 'smirk', 'cross'], ['sora', 'Anyone could. But only one person was "reading" in here at half past eight.', 'resolve', 'point']] },
    ],
    present: { letter: [['ren', 'That letter is a misunderstanding. The old man was losing his mind.', 'angry', 'cross']], wire: [['ren', 'Clock wire. There\'s a spool in every room of this house.', 'smirk', 'hips']], watch: [['ren', 'An old watch, broken in a fall. It probably ran slow for years.', 'smirk', 'talk']] },
  },
  amano: {
    hello: [['amano', 'Ah, detective. The clouds are thinning. A fine night to look for the truth.', 'smile', 'clasp']],
    topics: [
      { id: 'self', q: 'Who are you?', lines: [['amano', 'Kaoru Amano. Physician to this family for fifteen years, and a guest of the stars.', 'smile', 'talk'], ['amano', 'Genzo built this telescope\'s drive for me. A perfect clock. He said the sky was the only clock he could not improve.', 'sad', 'think']] },
      { id: 'ren', q: 'Ren\'s alibi', lines: [['amano', 'Ren came up the stairs at four minutes to nine, quite out of breath, to show me a lens.', 'think', 'think'], ['amano', 'At nine we heard the crash together. On that I can swear.', 'neutral', 'talk']] },
      { id: 'shake', q: 'Anything strange tonight?', gives: ['starlog'], lines: [['amano', 'Strange? Yes. At 8:39 the whole floor shook and ruined my exposure of Vega.', 'think', 'note'], ['amano', 'I logged it. Something heavy struck far below us.', 'worried', 'think']] },
      { id: 'boy', q: 'Ren as a boy', lines: [['amano', 'He came to this house with nothing but a cardboard suitcase and a broken pocket watch he refused to throw away.', 'sad', 'talk'], ['amano', 'Genzo repaired it on the first night. The boy never said thank you. He just never left.', 'sad', 'clasp']] },
    ],
    present: { watch: [['amano', '8:38... and my log says 8:39. A minute for a man to fall. How very precise.', 'shock', 'think']] },
  },
};

// ------------------------------------------------------------------ FINALE
export const FINALE_OPEN = [
  ['hatano', 'Everyone\'s here, detective. The storm is breaking. Tell us what happened in that room.', 'neutral', 'cross'],
  ['sora', 'Genzo Tokikage didn\'t die at nine o\'clock.', 'resolve', 'point'],
  ['ren', 'We all heard it. Everybody in this house heard the crash at nine.', 'smirk', 'cross'],
  ['sora', 'You heard what you were meant to hear. Tonight, someone tried to make the clocks lie for them. Let me show you how.', 'smirk', 'hips'],
];
export const DEDUCTION = [
  { q: 'Everyone heard a crash at nine. What really made that sound?', a: 'weight', ok: [['sora', 'This carillon weight. It fell at nine, but nobody was standing under it.', 'resolve', 'point'], ['aoi', 'The drum turned on the hour and pulled it off its hook!', 'shock', 'shock']] },
  { q: 'And how was the door bolted from the inside?', a: 'wire', ok: [['sora', 'With this wire. Looped over the bolt, hooked to a drum pin. At nine the drum turned: the bolt slid home, the weight dropped, and the slip loop let the wire fall free.', 'resolve', 'point'], ['hatano', 'A locked room that locks itself...', 'shock', 'think']] },
  { q: 'Then when did Genzo actually die?', a: 'watch', ok: [['sora', 'His watch broke when he fell. 8:38.', 'resolve', 'point'], ['ren', 'That old watch probably ran slow. You can\'t hang a man on it.', 'smirk', 'cross']] },
  { q: 'Ren says the watch was slow. Prove it wasn\'t.', a: 'radio', ok: [['sora', 'Genzo set it to the radio time signal at eight. Every night for thirty years, never off by a second.', 'resolve', 'point'], ['shizuka', 'It\'s true. Not once.', 'sad', 'clasp']] },
  { q: 'Is there anything else that fixes the time of the blow?', a: 'starlog', ok: [['sora', 'At 8:39 the doctor\'s telescope was knocked off its star by a heavy shock from below.', 'resolve', 'point'], ['amano', 'I wrote it down myself, long before any of this.', 'think', 'think']] },
  { q: 'Who was near the Gallery at 8:40?', a: 'log', ok: [['sora', 'At 8:40 Hana saw the Gallery lamp go out, and someone in a long apron walking toward the library.', 'resolve', 'point'], ['hana', 'I... I thought it was just Ren tidying up.', 'sad', 'nervous'], ['sora', 'At 8:30, someone in the library telephoned the police about a prowler, so an officer would be standing in the hall at nine to witness the "time of death".', 'resolve', 'talk'], ['aoi', 'The call came from the library extension.', 'shock', 'shock']] },
  { q: 'And why would anyone need Genzo silenced before morning?', a: 'letter', ok: [['sora', '"Tomorrow I tell the guild." Genzo found pieces sold under his name that he never made. Whoever made them could not let that letter reach the guild.', 'angry', 'point']] },
];
export const ACCUSE_LINES = {
  wrong: [['hatano', 'That doesn\'t hold together, detective. Their alibi is solid. Think again.', 'angry', 'cross']],
  right: [
    ['sora', 'Ren Kuze. You struck him at 8:38, rigged the carillon to fake a crash at nine, called the police to put a witness in the hall, and ran up to the dome to stand beside the doctor.', 'angry', 'point'],
    ['ren', '...', 'shock', 'shock'],
    ['ren', 'Twenty years. Twenty years of my hands inside his movements, and his name on every dial.', 'angry', 'cross'],
    ['ren', 'The guild paid a fortune for "Tokikage" clocks I built alone in the dark. And he found out. He was going to stand up in front of the whole guild and call me a forger.', 'angry', 'cross'],
    ['ren', 'I only wanted him to listen. I went in at half past eight to beg him. He wouldn\'t look up from the bench. The clocks were ticking so loud...', 'sad', 'slump'],
    ['sora', 'You read the first page of his letter. You never found the second.', 'sad', 'talk'],
  ],
  reveal: [
    ['*', 'The detective unfolds the second page, written in the same careful, slanted hand.'],
    ['*', '"...and I will tell them the truth. That for ten years the finest movements to carry my name were his. That the student surpassed the teacher, and the teacher was too proud to say so."'],
    ['*', '"I have been stealing his time. Every hour he gave me, I signed. Tomorrow I give them back. From now on there will be two names on the dial."'],
    ['ren', '...No.', 'shock', 'shock'],
    ['ren', 'No, no, no. He was going to... he was...', 'sad', 'slump'],
    ['sora', 'He wrote to me because "something in my house is stealing time". He wasn\'t talking about a thief. He was talking about himself.', 'sad', 'talk'],
    ['sora', 'He wanted someone to stand beside him while he admitted it. I came eight minutes early. You came twenty-two minutes too soon.', 'sad', 'think'],
    ['friend', 'All he had to do was say it. Once. Why is that always the hardest part?', 'sad', 'clasp'],
    ['shizuka', 'He was building you a clock, Ren. With both your names on it. He hid it in his bench so you would not see it before it was finished.', 'sad', 'clasp'],
    ['ren', 'Master... I\'m sorry. I\'m so sorry...', 'sad', 'slump'],
    ['hatano', 'Ren Kuze. You\'re under arrest for the murder of Genzo Tokikage.', 'sad', 'talk'],
    ['partner', 'I\'ll walk down with you, Inspector. Nobody should take him out of this house alone.', 'sad', 'talk'],
  ],
};

// ------------------------------------------------------------------ EPILOGUE
export const EPILOGUE = [
  { stage: { room: 'foyer', player: [0, 2.6, Math.PI], npcs: { shizuka: [-0.6, 0.6, 0.4], hana: [0.8, 0.4, -0.3], hatano: [-2.8, 1.6, 0.8], aoi: [-3.6, 1.0, 0.9] }, dawn: true } },
  { say: [
    ['*', 'Dawn. The storm has blown itself out, and the road crews say the bridge will hold by noon.'],
    ['*', 'Before they took him down the mountain, Ren asked for one thing: to finish the clock.'],
    ['*', 'Inspector Hatano gave him an hour at the bench. It took him fifty-eight minutes.'],
    ['shizuka', 'He asked me to wind it. He said a clock should be started by the family it belongs to.', 'sad', 'clasp'],
    ['hana', 'Listen. It has a different chime from all the others. Softer.', 'sad', 'talk'],
    ['hana', 'Two notes. One low, one high. Like two people taking turns.', 'smile', 'clasp'],
    ['friend', 'It sounds like they\'re finally talking to each other.', 'smile', 'clasp'],
    ['hatano', 'Twenty years in this job and I still can\'t decide which is worse: the ones who kill for money, or the ones who kill for a misunderstanding.', 'sad', 'cross'],
    ['sora', 'He didn\'t kill for a misunderstanding, Inspector. He killed because neither of them could say a simple thing out loud in time.', 'sad', 'think'],
    ['sora', '"I\'m proud of you." "Thank you." Two sentences. Four words. They had twenty years to say them.', 'sad', 'talk'],
    ['partner', '...When the bridge opens, I think I\'m going to call my father.', 'sad', 'think'],
    ['shizuka', 'Then let us not waste the time we have left. Hana. Come and have breakfast with me.', 'smile', 'clasp'],
    ['hana', '...Yes, Mother.', 'smile', 'talk'],
    ['*', 'Above the landing, the great clock strikes seven. Beside it, the new clock answers: one low note, one high.'],
  ] },
  { bells: 1 },
  { end: true },
];
