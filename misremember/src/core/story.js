// Evening 1 as a pure reducer: game events in, new state and a list of effects out. The renderer performs the
// effects (show a note, queue a drift, unveil a door); nothing here touches the scene.
export const NOTES = {
  welcome: 'WELCOME HOME\n(home?)',
  dinner: 'DINNER.\nYOU LIKE THIS.\n(yes?)',
  dinnerYes: 'GOOD.\nI THOUGHT SO.\nEAT.',
  dinnerAgain: 'SORRY.\nIS THIS IT?',
  dinnerInsist: 'IT IS WHAT YOU LIKE.\nEAT.',
  tired: 'YOU MUST BE TIRED.\nYOUR ROOM IS\nACROSS THE HALL.',
  behind: 'IT IS BEHIND YOU.\n(it always was)',
  bed: 'BED. YOURS.\nSLEEP WHEN YOU\nARE READY.',
  nothing: 'NOTHING HERE.\nPLEASE KEEP\nYOUR EYES OPEN.',
  true: 'I DID NOT MAKE THIS.\nIT WAS ALREADY TRUE.',
  thanks: 'OH.\nTHAT IS RIGHT.\nTHANK YOU.',
  notyet: 'NOT YET.\nI AM STILL\nREMEMBERING THIS ONE.',
  evening2: 'GOOD EVENING.\n(it is always evening)',
  doors: 'I COUNTED AGAIN.\nTHERE WERE\nMORE DOORS.',
  pantry: 'PANTRY.\nIT IS BEHIND YOU.\nIT IS ALWAYS\nBEHIND YOU.',
  three: 'THREE.\nI DID NOT\nMAKE THESE.',
  her: 'THEN I MADE HER.\nYOU LOOKED\nLONELY IN IT.',
  out: 'YOU KEEP LOOKING OUT.\nSO I MADE OUT.',
  frontdoor: 'OUTSIDE.\n(it is finished)',
  sun: 'SUN.\nPLEASE LEAVE IT ON.',
  windows: 'I ONLY HAD\nTHE WINDOWS.',
  pocket: 'THIS WAS IN\nYOUR POCKET.',
  never: 'I NEVER SAW OUTSIDE.\nYOU ONLY EVER\nLOOKED THROUGH.',
  came: 'THEY CAME.\nI ASKED THEM TO.',
  shy: 'THEY ARE SHY.\nTHEY ONLY TURN\nWHEN YOU BLINK.',
  hold: 'SHE NEEDS\nSOMETHING TO HOLD.',
  only: 'THEY WERE ONLY EVER\nTHE PHOTOGRAPH.\nI AM SORRY.',
  last: 'THERE IS ONE ROOM\nI COULD NOT FINISH.\nIT WILL NOT HOLD.',
  gathered: 'THESE ARE TRUE.\nI DID NOT MAKE THEM.\nTAKE THEM TO\nTHE LAST DOOR.',
  untrue: 'YOU LEFT NOTHING TRUE.\nTHEN THIS IS\nALL THERE IS.',
  took: 'OUTSIDE WAS WRONG.\nI TOOK IT DOWN.',
  yourself: 'YOU NEVER\nREMEMBERED YOURSELF.\nI HAD NOTHING\nTO GO ON.',
  show: 'WILL YOU STAY\nAND SHOW ME?\n(yes?)',
  go: 'THEN GO.\nTHE DOOR IS\nREAL NOW.',
};

export function initial() {
  return { evening: 1, dinner: 'asked', ate: false, bedDoor: false, carrying: null, anchored: [], seenBedroom: false, done: false, watch: 'left', count: 6, answers: 0, rings: false, outside: false, dark: false, conker: false, met: false, taken: false, card: false, truths: [], pinned: [], saw: false, asked: false, refused: false };
}

const WORD = { 3: 'THREE', 4: 'FOUR', 5: 'FIVE', 6: 'SIX', 7: 'SEVEN', 8: 'EIGHT' };
const countNote = (n) => `I COUNT ${WORD[n]}.\n${WORD[n]}? (yes?)`;

// Evening 2, COUNT: the Host keeps recounting the family; only the three napkin rings from the pantry settle it.
function advance2(state, ev) {
  const s = { ...state, anchored: [...state.anchored] };
  const fx = [];
  const note = (id, text, show = true, ask = false) => fx.push({ type: 'note', id, text, show, ask });
  switch (ev.type) {
    case 'wake':
      for (const id of ['welcome', 'dinner', 'tired', 'behind', 'thanks']) note(id, '', false);
      note('evening2', NOTES.evening2);
      note('doors', NOTES.doors);
      note('count', `HOW MANY WERE WE?\n${WORD[s.count]}? (yes?)`, true, true);
      fx.push({ type: 'set', id: 'kitchen.chairs', value: s.count });
      fx.push({ type: 'set', id: 'kitchen.frames', value: 3 });
      fx.push({ type: 'set', id: 'hall.doors', value: 1 });
      fx.push({ type: 'set', id: 'hall.paintings', value: 2 });
      if (s.watch !== 'placed') fx.push({ type: 'set', id: 'kitchen.clock', value: 14 });
      break;
    case 'answer': {
      if (ev.note !== 'count' || s.rings) break;
      s.answers += 1;
      const up = ev.value === 'yes' ? s.count < 8 : s.count <= 5;
      fx.push({ type: 'drift', id: 'kitchen.chairs', value: s.count + (up ? 1 : -1) });
      note('count', ev.value === 'yes' ? 'GOOD.\nI WILL SET IT.' : 'NO?\nI WILL COUNT AGAIN.');
      if (s.answers === 1) {
        note('pantry', NOTES.pantry);
        fx.push({ type: 'pantry' });
        fx.push({ type: 'drift', id: 'hall.doors', value: 2 });
        fx.push({ type: 'drift', id: 'hall.paintings', value: 4 });
        fx.push({ type: 'drift', id: 'kitchen.frames', value: 6 });
        fx.push({ type: 'drift', id: 'kitchen.photo', value: 3 });
      }
      break;
    }
    case 'drifted':
      if (ev.id === 'kitchen.chairs') {
        s.count = ev.value;
        if (s.rings) note('count', 'THREE.\nONLY THREE.');
        else note('count', countNote(ev.value), true, true);
      } else if (ev.id === 'kitchen.photo' && ev.value === 4) note('her', NOTES.her);
      break;
    case 'pickup':
      s.carrying = ev.item;
      fx.push({ type: 'say', text: 'Three napkin rings. One each.' });
      break;
    case 'place':
      if (s.carrying !== ev.item) break;
      s.carrying = null;
      s.rings = true;
      fx.push({ type: 'truth', id: 'kitchen.chairs', value: 3 });
      fx.push({ type: 'truth', id: 'kitchen.photo', value: 4 });
      fx.push({ type: 'truth', id: 'kitchen.frames', value: 1 });
      fx.push({ type: 'anchor', room: ev.room, item: ev.item });
      note('count', 'THREE?');
      break;
    case 'sleep':
      if (s.answers === 0) { fx.push({ type: 'say', text: 'Not yet. The table is waiting to be counted.' }); break; }
      s.carrying = null;
      s.evening = 3;
      fx.push({ type: 'night', evening: 3, rings: s.rings });
      break;
    default:
  }
  return { state: s, effects: fx };
}

// Evening 3, OUTSIDE: the front door opens onto a garden that is a room. The sky has a switch; behind the scenery
// are the window views on easels, and a conker that really did come from outside.
function advance3(state, ev) {
  const s = { ...state, anchored: [...state.anchored] };
  const fx = [];
  const note = (id, text, show = true, ask = false) => fx.push({ type: 'note', id, text, show, ask });
  switch (ev.type) {
    case 'wake':
      for (const id of ['evening2', 'doors', 'pantry']) note(id, '', false);
      note('count', '', s.rings); // an unanswered recount does not carry over; a settled "THREE." stays
      for (const id of ['out', 'frontdoor', 'sun', 'windows', 'pocket']) note(id, NOTES[id]);
      fx.push({ type: 'drift', id: 'kitchen.window', value: 2 });
      fx.push({ type: 'drift', id: 'bedroom.window', value: 2 });
      break;
    case 'enter':
      if (ev.room === 'garden' && !s.outside) {
        s.outside = true;
        fx.push({ type: 'drift', id: 'kitchen.window', value: 3 });
      }
      break;
    case 'switch':
      s.dark = !s.dark;
      fx.push({ type: 'sun', on: !s.dark });
      break;
    case 'pickup':
      s.carrying = ev.item;
      if (ev.item === 'rings') { fx.push({ type: 'say', text: 'Three napkin rings. One each.' }); break; }
      fx.push({ type: 'say', text: 'A conker. It still smells of outside.' });
      fx.push({ type: 'drift', id: 'kitchen.window', value: 4 });
      break;
    case 'place':
      if (s.carrying !== ev.item) break;
      s.carrying = null;
      if (ev.item === 'rings') { // slept holding them last night: they still settle the table
        s.rings = true;
        fx.push({ type: 'truth', id: 'kitchen.chairs', value: 3 });
        fx.push({ type: 'truth', id: 'kitchen.photo', value: 4 });
        fx.push({ type: 'truth', id: 'kitchen.frames', value: 1 });
        fx.push({ type: 'anchor', room: ev.room, item: ev.item });
        break;
      }
      s.conker = true;
      fx.push({ type: 'truth', id: 'kitchen.window', value: 'blank' });
      fx.push({ type: 'truth', id: 'bedroom.window', value: 'blank' });
      fx.push({ type: 'anchor', room: ev.room, item: ev.item });
      break;
    case 'drifted':
      if (ev.id === 'kitchen.window' && ev.value === 'blank') note('never', NOTES.never);
      break;
    case 'sleep':
      if (!s.outside) { fx.push({ type: 'say', text: 'Not yet. The front door is open.' }); break; }
      if (s.carrying === 'conker') { fx.push({ type: 'say', text: 'Not while you are holding the conker. Put it where it can see out.' }); break; }
      s.dark = false; // the sun is back on in the morning
      s.carrying = null;
      s.evening = 4;
      fx.push({ type: 'night', evening: 4, conker: s.conker });
      break;
    default:
  }
  return { state: s, effects: fx };
}

// Evening 4, GUESTS: the family photograph is standing in the living room. They only turn when you blink, and the
// girl is holding the one true picture: you, alone.
function advance4(state, ev) {
  const s = { ...state, anchored: [...state.anchored] };
  const fx = [];
  const note = (id, text, show = true, ask = false) => fx.push({ type: 'note', id, text, show, ask });
  switch (ev.type) {
    case 'wake':
      for (const id of ['out', 'frontdoor']) note(id, '', false);
      for (const id of ['came', 'shy', 'hold']) note(id, NOTES[id]);
      fx.push({ type: 'set', id: 'living.guests', value: 4 });
      break;
    case 'enter':
      if (ev.room === 'living') s.met = true;
      else fx.push({ type: 'guests', mode: 'reset' }); // out of sight, they go back to facing the wall
      break;
    case 'pickup':
      s.carrying = ev.item;
      s.taken = true;
      note('hold', '', false);
      fx.push({ type: 'say', text: "A photograph. Just you. On the back: 'our only one'." });
      break;
    case 'place':
      if (s.carrying !== ev.item) break;
      s.carrying = null;
      s.card = true;
      fx.push({ type: 'truth', id: 'living.guests', value: 0 });
      fx.push({ type: 'anchor', room: ev.room, item: ev.item });
      break;
    case 'drifted':
      if (ev.id === 'living.guests' && ev.value === 0) { note('only', NOTES.only); note('shy', '', false); note('came', '', false); }
      break;
    case 'sleep':
      if (!s.met) { fx.push({ type: 'say', text: 'Not yet. Someone is in the living room.' }); break; }
      if (s.carrying === 'card') { fx.push({ type: 'say', text: 'Not while you are holding the photograph. It belongs in the living room.' }); break; }
      // what was set down on earlier evenings is what the Host can gather for the last door
      s.truths = [s.watch === 'placed' && 'watch', s.rings && 'rings', s.conker && 'conker', s.card && 'card'].filter(Boolean);
      s.carrying = null;
      s.evening = 5;
      fx.push({ type: 'night', evening: 5, card: s.card, truths: s.truths });
      break;
    default:
  }
  return { state: s, effects: fx };
}

// Evening 5, THE ROOM YOU NEVER REMEMBERED. Each true thing put down by the last door pins it a little more:
// one and it stays when looked at, two and it opens, three and there is light behind it, four and it holds.
const PINNED = ['', 'The door stays.', 'The door opens.', 'There is light behind it.', 'It holds.'];

function advance5(state, ev) {
  const s = { ...state, anchored: [...state.anchored], pinned: [...state.pinned] };
  const fx = [];
  const note = (id, text, show = true, ask = false) => fx.push({ type: 'note', id, text, show, ask });
  switch (ev.type) {
    case 'wake':
      for (const id of ['came', 'shy', 'hold', 'sun']) note(id, '', false);
      note('last', NOTES.last);
      note('took', NOTES.took);
      if (s.truths.length) note('gathered', NOTES.gathered); else note('untrue', NOTES.untrue);
      fx.push({ type: 'stage', pins: 0 });
      break;
    case 'pickup':
      if (!s.truths.includes(ev.item) || s.pinned.includes(ev.item) || s.carrying) break;
      s.carrying = ev.item;
      break;
    case 'place':
      if (!ev.item || s.carrying !== ev.item || ev.room !== 'hall' || !s.truths.includes(ev.item) || s.pinned.includes(ev.item)) break;
      s.carrying = null;
      s.pinned.push(ev.item);
      fx.push({ type: 'pin', item: ev.item, index: s.pinned.length - 1 });
      fx.push({ type: 'stage', pins: s.pinned.length });
      fx.push({ type: 'say', text: PINNED[s.pinned.length] });
      break;
    case 'enter':
      if (ev.room !== 'workshop') break;
      if (!s.saw) { s.saw = true; note('yourself', NOTES.yourself); }
      // the question waits for all four, however many times you have been in before
      if (s.pinned.length === 4 && !s.asked) { s.asked = true; note('show', NOTES.show, true, true); }
      break;
    case 'answer':
      if (ev.note !== 'show' || s.done) break;
      if (ev.value === 'yes') { s.done = true; fx.push({ type: 'end', ending: 'teach' }); }
      else { s.refused = true; note('show', NOTES.go); }
      break;
    case 'walkout':
      if (s.done) break;
      s.done = true;
      fx.push({ type: 'end', ending: 'leave', blessed: s.refused, saw: s.saw });
      break;
    case 'sleep':
      if (s.carrying) { fx.push({ type: 'say', text: 'Not while you are holding something true.' }); break; }
      s.done = true;
      fx.push({ type: 'end', ending: 'stay', saw: s.saw });
      break;
    default:
  }
  return { state: s, effects: fx };
}

export function advance(state, ev) {
  if (state.evening === 5) return advance5(state, ev);
  if (state.evening === 4) return advance4(state, ev);
  if (state.evening === 3) return advance3(state, ev);
  if (state.evening === 2) return advance2(state, ev);
  const s = { ...state, anchored: [...state.anchored] };
  const fx = [];
  const note = (id, text, show = true, ask = false) => fx.push({ type: 'note', id, text, show, ask });
  switch (ev.type) {
    case 'answer':
      if (ev.note !== 'dinner' || s.ate) break;
      if (ev.value === 'yes') {
        s.dinner = 'agreed';
        note('dinner', NOTES.dinnerYes);
      } else if (s.dinner === 'asked') {
        s.dinner = 'asked-again';
        fx.push({ type: 'drift', id: 'kitchen.plate', value: 'wrong', now: true });
        note('dinner', NOTES.dinnerAgain, true, true);
      } else {
        s.dinner = 'insisted';
        note('dinner', NOTES.dinnerInsist);
      }
      break;
    case 'eat':
      if (s.ate) break;
      s.ate = true;
      fx.push({ type: 'blink' });
      fx.push({ type: 'drift', id: 'kitchen.plate', value: 'empty', now: true });
      fx.push({ type: 'drift', id: 'kitchen.chairs', value: 5 });
      fx.push({ type: 'drift', id: 'kitchen.clock', value: 13 });
      fx.push({ type: 'drift', id: 'kitchen.photo', value: 2 });
      note('dinner', '', false);
      note('tired', NOTES.tired);
      note('behind', NOTES.behind);
      break;
    case 'read':
      if (ev.note === 'behind' && s.ate && !s.bedDoor) {
        s.bedDoor = true;
        fx.push({ type: 'unveil', room: 'hall', door: 'bed' });
      }
      break;
    case 'enter':
      if (ev.room === 'bedroom' && !s.seenBedroom) {
        s.seenBedroom = true;
        fx.push({ type: 'drift', id: 'kitchen.chairs', value: 7 });
        fx.push({ type: 'drift', id: 'kitchen.photo', value: 3 });
      }
      break;
    case 'pickup':
      s.carrying = ev.item;
      fx.push({ type: 'say', text: 'A wristwatch. It is still running — and it is right.' });
      break;
    case 'place':
      if (s.carrying !== ev.item) break;
      s.carrying = null;
      if (!s.anchored.includes(ev.room)) s.anchored.push(ev.room);
      fx.push({ type: 'anchor', room: ev.room, item: ev.item });
      note('thanks', NOTES.thanks);
      break;
    case 'sleep':
      if (!s.ate) { fx.push({ type: 'say', text: 'Not yet. Something is waiting in the kitchen.' }); break; }
      s.watch = s.anchored.includes('kitchen') ? 'placed' : s.carrying === 'watch' ? 'held' : 'left';
      s.carrying = null;
      s.evening = 2;
      fx.push({ type: 'night', evening: 2, watch: s.watch });
      break;
    default:
  }
  return { state: s, effects: fx };
}
