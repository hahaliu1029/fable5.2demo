// The guests: people from the photograph, standing in a row. They only ever turn while your eyes are shut, and then
// they all face where you were standing. One of them is holding something, always on the side away from you.
const HOLD = 0.2; // how far in front of (or behind) the holder the held thing is

export function createGuests(list) {
  const guests = list.map((g) => ({ ...g, yaw: g.home, turned: false }));
  const dir = (yaw) => [Math.cos(yaw), Math.sin(yaw)];

  return {
    guests,
    // Eyes closed at `at`: everyone turns to face that spot. Whatever is held goes behind the back.
    blink(at) {
      for (const g of guests) { g.yaw = Math.atan2(at[1] - g.pos[1], at[0] - g.pos[0]); g.turned = true; }
    },
    // Back to how they were arranged, facing the wall.
    reset() { for (const g of guests) { g.yaw = g.home; g.turned = false; } },
    // Where the held thing is: in front of a guest facing the wall, behind one that has turned to look at you.
    held(id) {
      const g = guests.find((x) => x.id === id);
      const d = dir(g.yaw);
      const k = g.turned ? -HOLD : HOLD;
      return [g.pos[0] + d[0] * k, g.pos[1] + d[1] * k];
    },
    // It can be taken only from the side it is on, and from close by.
    canTake(id, at, reach = 1.2) {
      const g = guests.find((x) => x.id === id);
      const d = dir(g.yaw);
      const side = g.turned ? -1 : 1;
      const to = [at[0] - g.pos[0], at[1] - g.pos[1]];
      const len = Math.hypot(to[0], to[1]);
      return len > 1e-6 && len < reach && ((to[0] * d[0] + to[1] * d[1]) * side) / len > 0.45;
    },
  };
}
