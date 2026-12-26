//! The computer's general. It sees what its side sees and gives orders through `command`, like a player.
use crate::command::Command;
use crate::data::*;
use crate::game::Game;
use crate::unit::*;
use crate::works::Work;

#[derive(Default, Clone)]
pub struct Plans {
    /// Tick before which each unit is left to get on with its last order.
    pub(crate) busy: Vec<u32>,
    /// Whether each side is going forward now, and the stage in which it last changed its mind. See `build`.
    pub(crate) ahead: [bool; 2],
    pub(crate) since: [u32; 2],
    pub minds: [Mind; 2],
    pub(crate) why: Vec<Reason>,
    pub(crate) general: [General; 2],
    pub(crate) purpose: [crate::purpose::Purpose; 2],
    /// For each town, the stage after the one in which it last changed hands. 0 is never.
    pub(crate) taken: Vec<u32>,
    /// Units that stand across a way out of a quarter: the unit, where, and the quarter.
    pub(crate) rings: Vec<(usize, usize, usize)>,
}

/// What sort of general the computer is.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Temper {
    #[default]
    Steady,
    /// Attacks early and leaves little behind.
    Bold,
    /// Guards what it has, and attacks only when it is sure.
    Careful,
}
/// How good it is.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Skill {
    Easy,
    #[default]
    Normal,
    Hard,
}
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub struct General {
    pub temper: Temper,
    pub skill: Skill,
}
impl General {
    /// From the number in an order: the temper, and four times the skill.
    pub fn decode(n: usize) -> Option<General> {
        Some(General {
            temper: *[Temper::Steady, Temper::Bold, Temper::Careful].get(n % 4)?,
            skill: *[Skill::Easy, Skill::Normal, Skill::Hard].get(n / 4)?,
        })
    }
}
/// A hard general looks at the war this many times less often. It gives its orders time to work, and wins more.
const PATIENCE: u32 = 12;

/// What a general's temper and skill change in its judgement.
struct Bent {
    /// Edge, in steps, that makes an attack worth it, and below which it stops.
    good: f32,
    poor: f32,
    /// How much of the enemy's force it wants before it goes forward, and what it leaves in its towns.
    nerve: f32,
    need: f32,
}
/// Why the general has a unit do what it does. For the page, and for who is at hand.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Why {
    #[default]
    None,
    /// On the way to the place it was given.
    Goes,
    /// Keeps a town that matters.
    Holds,
    /// Nothing better to do than to stay near its place.
    Stands,
    /// The town is too strong for it alone.
    Gathers,
    /// Together with others it could win here.
    Strikes,
    /// The attack went badly, or its shells ran out.
    BreaksOff,
    /// The enemy close by is too strong.
    FallsBack,
    /// Worn out.
    Rests,
    /// Waits for fuel, shells or stores.
    Waits,
    /// Learns its trade in a camp far behind the front.
    Trains,
    /// Stands across a way out of a quarter that others attack.
    Surrounds,
}
pub const WHYS: [&str; 12] = [
    "none",
    "goes",
    "holds",
    "stands",
    "gathers",
    "strikes",
    "breaksOff",
    "fallsBack",
    "rests",
    "waits",
    "trains",
    "surrounds",
];

/// What one unit was given to do, and what its commander makes of it.
#[derive(Clone, Copy, Debug)]
pub struct Note {
    pub unit: usize,
    /// The place it was given.
    pub task: usize,
    /// Where it heads now, which is elsewhere when it attacks or falls back.
    pub post: usize,
    pub why: Reason,
}
/// A decision, with what spoke for it and what against:
/// - strikes, breaks off: the edge in steps, and the edge it asks for.
/// - falls back: defence points here, and attack points of the enemies close by.
/// - gathers: its own attack points, and the defence points in the town.
pub type Reason = (Why, [f32; 2]);
const PLAIN: [f32; 2] = [0.0; 2];

/// How a general feels about going forward.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Mood {
    Forward,
    /// It has fewer points than it dares to go with.
    #[default]
    Weak,
    /// In a long war: gathers strength for the next push.
    BuildsUp,
    /// Its orders are to stay for now.
    Sits,
}

/// What the general of a side made of things when it last looked.
#[derive(Clone, Debug, Default)]
pub struct Mind {
    /// Attack points it can send, and those of the enemies it knows of.
    pub free: f32,
    pub known: f32,
    /// Whether it dares to go forward, and what decided it.
    pub mood: Mood,
    /// What it needs to win.
    pub purpose: crate::purpose::Purpose,
    /// Attack points it asks for before it goes forward.
    pub dare: f32,
    /// Towns of the enemy: which, what it is worth to it, and the defence points it knows of there.
    pub wants: Vec<(usize, f32, f32)>,
    /// Towns that it wants to keep, with the points it asked for and got.
    pub keeps: Vec<(usize, f32, f32)>,
    pub notes: Vec<Note>,
}

/// An enemy as this side knows it.
pub(crate) struct Foe {
    pub(crate) id: usize,
    pub(crate) hex: usize,
    pub(crate) attack: f32,
    pub(crate) defence: f32,
}

/// Hexes within which enemies worry a unit, and within which it can join an attack.
const NEAR: i32 = 3;
/// Hexes within which enemies threaten a town.
const THREAT: f32 = 14.0;
/// How much stronger than its guard a unit must be to go for a town alone.
const GUARD: f32 = 1.3;
/// How many times the price of a piece of work a dump must hold before the general spends it.
const PLENTY: f32 = 5.0;
/// Ammunition, of what it can carry, with which a unit begins an attack.
const SHELLS: f32 = 0.35;
/// Hexes further off that a unit counts as, for a town that its orders do not name.
const ORDERS: f32 = 40.0;

/// What a town is worth that lies on the way to one it needs.
const ON_THE_WAY: f32 = 5.0;
/// Stages for which a town that changed hands is held in greater strength.
const FRESH: f32 = 8.0;

impl Game {
    pub(crate) fn think(&mut self, side: usize) {
        self.plans.busy.resize(self.units.len(), 0);
        self.plans.why.resize(self.units.len(), (Why::None, PLAIN));
        // A player's units only listen to it if they were left to it.
        let whole = self.computer[side] && self.scene().computer;
        let every = (rules().command.think_secs * TICK_HZ) as u32;
        let patient = whole && !self.has_wild() && self.plans.general[side].skill == Skill::Hard;
        if patient && !(self.tick / every).is_multiple_of(PATIENCE) {
            return;
        }
        self.plans.minds[side].notes.clear();
        let leads = |u: &Unit| u.side == side && u.can_act() && (whole || u.delegated);
        let mine: Vec<usize> = (0..self.units.len())
            .filter(|&u| leads(&self.units[u]))
            .collect();
        if mine.is_empty() {
            return;
        }
        if self.has_wild() {
            return self.think_wild(side, &mine);
        }
        let foes: Vec<Foe> = (0..self.units.len())
            .filter_map(|id| {
                let u = &self.units[id];
                let (hex, when) = u.seen.filter(|_| !u.gone && u.side != side)?;
                // Old news counts for less.
                let fresh = if self.tick - when < 600 { 1.0 } else { 0.6 };
                // Dummy tanks look like a battalion of real ones.
                let tank = &rules().tanks[u.tank];
                let (attack, defence) = if u.fake {
                    (
                        u.glimpse[TANKS] * tank.attack,
                        u.glimpse[TANKS] * tank.defence,
                    )
                } else {
                    (u.attack_of(&u.glimpse), u.defence_of(&u.glimpse))
                };
                Some(Foe {
                    id,
                    hex,
                    attack: attack * fresh,
                    defence: defence * fresh,
                })
            })
            .collect();
        if whole {
            self.make_up_mind(side);
        }
        let posts = self.posts(side, &mine, &foes);
        self.strike(side, &mine, &posts, &foes);
        if self.has_streets() {
            self.surround(side, &mine, &posts, &foes);
        }
        for (&u, &post) in mine.iter().zip(&posts) {
            let ring = self.rings(u).is_some() && self.units[u].state != State::Attacking;
            if self.plans.busy[u] <= self.tick && !ring {
                self.plans.why[u] = self.direct(side, u, post, &foes);
            }
            let why = self.plans.why[u];
            // Where it goes now, when that is not where it should be.
            let unit = &self.units[u];
            let at = unit.order.map(|o| o.to).or(unit.goal);
            let at = at.filter(|_| matches!(why.0, Why::Strikes | Why::FallsBack | Why::Surrounds));
            let note = Note {
                unit: u,
                task: post,
                post: at.unwrap_or(post),
                why,
            };
            self.plans.minds[side].notes.push(note);
        }
        if side == 0 && whole && self.has_leader() {
            // Rommel goes where the strongest attack is.
            let best = mine.iter().copied().max_by(|&a, &b| {
                let worth = |u: usize| {
                    let unit = &self.units[u];
                    unit.attack()
                        * if unit.state == State::Attacking {
                            2.0
                        } else {
                            1.0
                        }
                };
                worth(a).total_cmp(&worth(b))
            });
            if let Some(unit) = best.filter(|&u| self.rommel != Some(u)) {
                let _ = self.command(side, Command::Lead { unit });
            }
        }
    }

    /// The town that a unit's orders name, if it has any.
    fn aim(&self, u: usize) -> Option<usize> {
        let unit = &self.units[u];
        match self.course.aims.iter().find(|a| a.0 == unit.row) {
            Some((_, towns)) => towns.iter().copied().find(|&t| self.owner[t] != unit.side),
            None => rules().units[unit.row].aim,
        }
    }

    /// In a long war a side builds up, goes forward until it is worn out or out of breath, and builds up again.
    fn make_up_mind(&mut self, side: usize) {
        let s = self.scene();
        if s.build[side] == 0 {
            return;
        }
        let (mut have, mut full) = (0.0, 0.0);
        let real = |u: &&Unit| !u.gone && !u.fake && u.side == side;
        for u in self.units.iter().filter(real) {
            have += u.points();
            full += u.full_points();
        }
        let fit = have / full.max(0.1);
        let ahead = self.plans.ahead[side];
        let stages = self.stage() - self.plans.since[side];
        let turn = if ahead {
            stages >= s.drive[side] || fit < s.fit[1]
        } else {
            stages >= s.build[side] && fit >= s.fit[0]
        };
        if turn {
            self.plans.ahead[side] = !ahead;
            self.plans.since[side] = self.stage();
        }
    }
    fn builds_up(&self, side: usize) -> bool {
        self.scene().build[side] > 0 && self.computer[side] && !self.plans.ahead[side]
    }

    fn bent(&self, side: usize) -> Bent {
        let mut b = match self.plans.general[side].temper {
            Temper::Steady => Bent {
                good: 1.0,
                poor: -2.5,
                nerve: 1.0,
                need: 1.0,
            },
            Temper::Bold => Bent {
                good: 0.0,
                poor: -4.0,
                nerve: 0.7,
                need: 0.7,
            },
            Temper::Careful => Bent {
                good: 2.0,
                poor: -1.5,
                nerve: 1.3,
                need: 1.3,
            },
        };
        if self.plans.general[side].skill == Skill::Easy {
            b.need *= 0.3;
        }
        b
    }
    /// A copy of the war as this side knows it: the enemies it has found stand where they were last seen.
    /// The others are not there.
    fn dream(&self, side: usize) -> Game {
        let mut g = self.clone();
        g.computer = [true, true];
        g.events.clear();
        g.film.clear();
        g.history.clear();
        let foes = g.units.iter_mut();
        for u in foes.filter(|u| u.side != side && !u.gone) {
            match u.seen {
                Some((hex, _)) if hex == u.hex => u.force = u.glimpse,
                Some((hex, _)) => {
                    u.force = u.glimpse;
                    u.hex = hex;
                    u.way.clear();
                    u.goal = None;
                    u.state = State::Waiting;
                }
                None => u.gone = true,
            }
        }
        g
    }
    /// What the computer would do now in this side's place, told to nobody but a copy of the war.
    pub fn advise(&self, side: usize) -> Mind {
        let mut g = self.dream(side);
        g.plans.busy.clear();
        g.think(side);
        std::mem::take(&mut g.plans.minds[side])
    }

    /// What each town is worth to a side: what it needs to win, what the enemy needs, and the rest on the way there.
    fn stakes(&mut self, side: usize, foes: &[Foe]) -> Vec<f32> {
        let plain: Vec<f32> = self.map.towns.iter().map(|t| t.worth).collect();
        if self.scene().results.is_empty() {
            return plain;
        }
        let grid = self.map.grid;
        let hexes = |of: usize| -> Vec<usize> {
            let own = (0..plain.len()).filter(|&t| self.owner[t] == of);
            own.map(|t| self.map.towns[t].hex).collect()
        };
        let bases = [hexes(side), hexes(1 - side)];
        let far = |from: &[usize], t: usize| {
            let at = self.map.towns[t].hex;
            from.iter()
                .map(|&h| grid.distance(h, at))
                .min()
                .unwrap_or(99) as f32
        };
        let guard = |t: usize| -> f32 {
            let at = self.map.towns[t].hex;
            let near = foes.iter().filter(|f| grid.distance(f.hex, at) <= 2);
            near.map(|f| f.defence).sum()
        };
        let all: f32 = foes.iter().map(|f| f.defence).sum::<f32>().max(1.0);
        let ours = |t: usize| 10.0 + far(&bases[0], t) + 40.0 * guard(t) / all;
        let theirs = |t: usize| 10.0 + far(&bases[1], t);
        let had = std::mem::take(&mut self.plans.purpose[side].take);
        let p = self.purpose(side, [&ours, &theirs], &had);
        let stakes = (0..plain.len()).map(|t| {
            let at = self.map.towns[t].hex;
            // A town on the way to one it needs gets a share of its worth.
            let on_the_way = p.take.iter().any(|&goal| {
                let to = self.map.towns[goal].hex;
                let start = bases[0].iter().min_by_key(|&&h| grid.distance(h, to));
                start.is_some_and(|&h| {
                    let straight = grid.distance(h, to) as f32;
                    (grid.distance(h, at) + grid.distance(at, to)) as f32 <= straight * 1.25 + 1.0
                })
            });
            let share = if on_the_way && self.owner[t] != side {
                ON_THE_WAY
            } else {
                0.0
            };
            // What it has keeps its worth, or it would strip the towns the enemy needs next.
            let rest = if self.owner[t] == side {
                plain[t]
            } else {
                (plain[t] * 0.5).min(4.0) + share
            };
            if p.take.contains(&t) {
                if p.now < 0 && p.then > 0 {
                    10.0
                } else {
                    7.0
                }
            } else if p.keep.contains(&t) {
                // More than the campaign says, but not in place of it: some generals did not see it coming.
                let more = if p.now > 0 { 1.4 } else { 0.8 };
                (plain[t] * more).clamp(6.0, 10.0)
            } else {
                rest
            }
        });
        let stakes = stakes.collect();
        self.plans.purpose[side] = p;
        stakes
    }
    pub(crate) fn changed_hands(&mut self, t: usize) {
        let stage = self.stage();
        self.plans.taken.resize(self.map.towns.len(), 0);
        self.plans.taken[t] = stage + 1;
    }
    /// How lately a town changed hands: 1 just now, 0 after a while.
    fn fresh(&self, t: usize) -> f32 {
        match self.plans.taken.get(t) {
            Some(&when) if when > 0 => (1.0 - (self.stage() + 1 - when) as f32 / FRESH).max(0.0),
            _ => 0.0,
        }
    }
    /// How much of the enemy's force it asks for: less when it is losing and time runs out.
    fn urge(&self, side: usize) -> f32 {
        let p = &self.plans.purpose[side];
        if p.now >= 0 {
            1.0
        } else {
            1.0 - 0.5 * ((p.late - 0.4) / 0.6).clamp(0.0, 1.0)
        }
    }

    /// Where each unit should be when there is nothing more urgent: a town to hold or a town to take.
    fn posts(&mut self, side: usize, mine: &[usize], foes: &[Foe]) -> Vec<usize> {
        let bent = self.bent(side);
        let grid = self.map.grid;
        let far = |a: usize, b: usize| grid.distance(a, b) as f32;
        let mut keeps = vec![];
        let stakes = self.stakes(side, foes);
        let towns: Vec<usize> = (0..self.map.towns.len())
            .filter(|&t| stakes[t] > 0.0)
            .collect();
        let mut post = vec![usize::MAX; mine.len()];
        let sails = self.has_ships(1 - side);
        let enemy_town = |h: usize| {
            let near = towns
                .iter()
                .filter(|&&t| self.owner[t] != side)
                .map(|&t| self.map.towns[t].hex)
                // Without ships he stays on his island.
                .filter(|&at| !self.map.apart(at, h) || sails)
                .map(|at| far(at, h));
            near.fold(f32::MAX, f32::min)
        };
        // First the towns that matter and could be next.
        let mut hold: Vec<(usize, f32)> = towns
            .iter()
            .filter(|&&t| self.owner[t] == side && stakes[t] >= 4.0)
            .map(|&t| {
                let hex = self.map.towns[t].hex;
                let threat: f32 = foes
                    .iter()
                    .filter(|f| far(f.hex, hex) < THREAT)
                    .filter(|f| !self.map.apart(f.hex, hex) || sails)
                    .map(|f| f.attack)
                    .sum();
                let worth = stakes[t];
                let enemy = enemy_town(hex);
                let near = (1.0 - enemy / 45.0).max(0.0);
                // The places that decide the war are never left empty.
                let least = if worth >= 8.0 && enemy < 60.0 {
                    rules().command.garrison
                } else {
                    0.0
                };
                // Somebody always wants a town back that he has just lost.
                let need = 1.0 + self.fresh(t);
                (
                    t,
                    need * ((threat * 1.1 + 45.0 * near)
                        * bent.need
                        * rules().command.guard[side]
                        * (worth / 10.0).max(0.4))
                    .max(least),
                )
            })
            .filter(|&(_, need)| need > 8.0)
            .collect();
        hold.sort_by(|a, b| {
            let worth = |t: usize| stakes[t];
            worth(b.0).total_cmp(&worth(a.0)).then(a.0.cmp(&b.0))
        });
        for (t, need) in hold {
            let hex = self.map.towns[t].hex;
            let mut left = need;
            // Infantry holds towns. Tanks only come if they are all there is.
            let mut order: Vec<usize> =
                (0..mine.len()).filter(|&i| post[i] == usize::MAX).collect();
            let slow = |i: usize| {
                if self.units[mine[i]].arm == Arm::Foot {
                    0.0
                } else {
                    18.0
                }
            };
            order.retain(|&i| !self.map.apart(self.units[mine[i]].hex, hex));
            // Whoever has orders for another town is not called away from them.
            order.retain(|&i| self.aim(mine[i]).is_none_or(|a| a == t));
            order.retain(|&i| self.roams(mine[i], hex));
            let sent = |i: usize| {
                if self.aim(mine[i]) == Some(t) {
                    0.0
                } else {
                    ORDERS
                }
            };
            order.sort_by(|&a, &b| {
                let cost = |i: usize| far(self.units[mine[i]].hex, hex) + slow(i) + sent(i);
                cost(a).total_cmp(&cost(b)).then(a.cmp(&b))
            });
            for i in order {
                if left <= 0.0 {
                    break;
                }
                post[i] = hex;
                left -= self.units[mine[i]].defence();
            }
            keeps.push((t, need, need - left));
        }
        self.plans.minds[side].keeps = keeps;
        // A side that sits tight keeps the rest where they stand. They still hit whoever comes close.
        if self.stage() < self.scene().sit[side] || self.stage() < self.course.rest[side] {
            for (p, &u) in post.iter_mut().zip(mine) {
                if *p == usize::MAX {
                    *p = self.units[u].hex;
                }
            }
            self.plans.minds[side].mood = Mood::Sits;
            self.plans.minds[side].wants.clear();
            self.plans.minds[side].purpose = self.plans.purpose[side].clone();
            self.sail_orders(mine, &mut post);
            self.planned_posts(mine, &mut post);
            return post;
        }
        // The rest go for the best town the enemy has.
        let free: f32 = (0..mine.len())
            .filter(|&i| post[i] == usize::MAX)
            .map(|i| self.units[mine[i]].attack())
            .sum();
        let wants: Vec<(usize, f32, f32)> = towns
            .iter()
            .filter(|&&t| self.owner[t] != side)
            .map(|&t| {
                let at = self.map.towns[t].hex;
                let near = foes.iter().filter(|f| far(f.hex, at) <= 2.0);
                let guard: f32 = near.map(|f| f.defence).sum();
                (t, stakes[t], guard)
            })
            .collect();
        for i in 0..mine.len() {
            if post[i] != usize::MAX {
                continue;
            }
            let hex = self.units[mine[i]].hex;
            // A town on another island is for who has orders for it, or for all once this island is won.
            let over = |t: usize| self.map.apart(hex, self.map.towns[t].hex);
            let won = wants.iter().all(|w| over(w.0) || w.1 < 4.0);
            let near = |t: usize| {
                !over(t)
                    || self.aim(mine[i]) == Some(t)
                    || (won && self.crosses(mine[i], self.map.towns[t].hex).is_some())
            };
            let target = wants
                .iter()
                .filter(|w| near(w.0) && self.roams(mine[i], self.map.towns[w.0].hex))
                .map(|&(t, worth, guard)| {
                    let at = self.map.towns[t].hex;
                    let safe = if free > guard * GUARD { 1.0 } else { 0.25 };
                    let sent = if self.aim(mine[i]) == Some(t) {
                        4.0
                    } else {
                        1.0
                    };
                    (at, (worth + 1.0) * safe * sent / (8.0 + far(hex, at)))
                })
                .max_by(|a, b| a.1.total_cmp(&b.1).then(b.0.cmp(&a.0)));
            post[i] = target.map_or(hex, |t| t.0);
        }
        // Too weak to go on: stand at the most forward town of our own.
        let known: f32 = foes.iter().map(|f| f.attack).sum();
        let dare = known * rules().command.nerve[side] * bent.nerve * self.urge(side);
        let mood = if self.builds_up(side) {
            Mood::BuildsUp
        } else if free < dare {
            Mood::Weak
        } else {
            Mood::Forward
        };
        if mood != Mood::Forward {
            let line = towns
                .iter()
                .filter(|&&t| self.owner[t] == side)
                .map(|&t| self.map.towns[t].hex)
                .filter(|&h| foes.iter().all(|f| far(f.hex, h) > 5.0))
                .min_by(|&a, &b| enemy_town(a).total_cmp(&enemy_town(b)).then(a.cmp(&b)));
            for (i, p) in post.iter_mut().enumerate() {
                if self.map.town(*p).is_none_or(|t| self.owner[t] != side) {
                    let hex = self.units[mine[i]].hex;
                    *p = match self.lair(mine[i]) {
                        Some(lair) => lair,
                        None => line.filter(|&l| !self.map.apart(hex, l)).unwrap_or(hex),
                    };
                }
            }
        }
        let mind = &mut self.plans.minds[side];
        (mind.free, mind.known, mind.dare, mind.mood) = (free, known, dare, mood);
        mind.wants = wants;
        mind.purpose = self.plans.purpose[side].clone();
        self.sail_orders(mine, &mut post);
        self.planned_posts(mine, &mut post);
        post
    }
    /// Whether a place is not too far from where a unit came from. Only men who fight near their homes ask. See `roam`.
    fn roams(&self, u: usize, to: usize) -> bool {
        let most = rules().command.roam[self.units[u].side];
        let own = &rules().units[self.units[u].row].at;
        most == 0 || self.map.grid.distance(self.map.place(own), to) <= most
    }
    /// Where such a unit waits when there is nothing to attack: its own place, if the enemy does not hold it.
    fn lair(&self, u: usize) -> Option<usize> {
        let unit = &self.units[u];
        if rules().command.roam[unit.side] == 0 {
            return None;
        }
        let own = self.map.place(&rules().units[unit.row].at);
        let lost = self
            .map
            .town(own)
            .is_some_and(|t| self.owner[t] != unit.side);
        Some(if lost { unit.hex } else { own })
    }
    /// An army that falls back by a plan goes where that says, while the place is its own.
    fn planned_posts(&self, mine: &[usize], post: &mut [usize]) {
        for (&u, p) in mine.iter().zip(post) {
            let unit = &self.units[u];
            let mut now = rules().units[unit.row].posts.iter();
            let now = now.rfind(|o| match o.0 {
                Since::Stage(from) => from <= self.stage(),
                Since::Event(e) => self.happened(e),
            });
            let now = now.map(|o| o.1);
            if let Some(t) = now.filter(|&t| self.owner[t] == unit.side) {
                *p = self.map.towns[t].hex;
            }
        }
    }
    /// Who is to land from the sea does nothing else until then, whatever the others do.
    fn sail_orders(&self, mine: &[usize], post: &mut [usize]) {
        for (&u, p) in mine.iter().zip(post) {
            if let Some(hex) = self.sails_for(u) {
                *p = hex;
            }
        }
    }

    /// Looks for an enemy that the units close by could beat together.
    fn strike(&mut self, side: usize, mine: &[usize], posts: &[usize], foes: &[Foe]) {
        let bent = self.bent(side);
        for f in foes {
            if !self.known[side][f.hex] || self.units[f.id].gone {
                continue;
            }
            let mut ready: Vec<usize> = mine
                .iter()
                .zip(posts)
                .filter(|&(&u, &post)| !self.guards(u, post))
                .map(|(&u, _)| u)
                .filter(|&u| {
                    let unit = &self.units[u];
                    self.map.grid.distance(unit.hex, f.hex) <= NEAR
                        && unit.has(AMMO) > SHELLS
                        && (!unit.wheels() || unit.has(FUEL) > 0.15)
                        && unit.cohesion > -9.0
                        && unit.points() > unit.full_points() * 0.35
                })
                .collect();
            if self.plans.general[side].skill == Skill::Easy {
                // It never thinks of sending two at once.
                let strongest = |&a: &usize, &b: &usize| {
                    self.units[b].attack().total_cmp(&self.units[a].attack())
                };
                ready.sort_by(strongest);
                ready.truncate(1);
            }
            if ready.is_empty() {
                continue;
            }
            // Only those count who can come: not who attacks somebody else, or has just been called back. Who only
            // marches to a post can be called from the road.
            ready.retain(|&u| self.going(u, f.hex) || self.at_hand(u));
            // Who bars a way out may only join from where it stands.
            ready.retain(|&u| {
                self.rings(u).is_none_or(|(at, of)| {
                    of == f.hex && self.units[u].hex == at && self.map.grid.distance(at, of) <= 1
                })
            });
            if ready.is_empty() {
                continue;
            }
            let edge = self.forecast(&ready, f.hex, side).total;
            // Among houses even a fair chance gets somewhere, in time.
            let good = match self.quarter(f.hex) {
                Some(_) => bent.good.min(rules().streets.good),
                None => bent.good,
            };
            if edge < good {
                continue;
            }
            for u in ready {
                if !self.going(u, f.hex) {
                    let _ = self.command(
                        side,
                        Command::Pace {
                            unit: u,
                            pace: Pace::March,
                        },
                    );
                    if self
                        .command(side, Command::Move { unit: u, to: f.hex })
                        .is_ok()
                    {
                        self.plans.busy[u] = self.tick + 150;
                        self.plans.why[u] = (Why::Strikes, [edge, good]);
                    }
                }
            }
        }
    }

    fn going(&self, u: usize, to: usize) -> bool {
        let unit = &self.units[u];
        unit.order.map_or(unit.goal, |o| Some(o.to)) == Some(to)
    }
    /// Whether a unit can be sent somewhere now.
    pub(crate) fn at_hand(&self, u: usize) -> bool {
        let tied = matches!(
            self.plans.why[u].0,
            Why::Strikes | Why::FallsBack | Why::BreaksOff
        );
        self.units[u].train.is_empty()
            && self.units[u].lift.is_none()
            && (self.plans.busy[u] <= self.tick || !tied)
    }

    /// A garrison that is where it should be stays there, however good the chance looks.
    pub(crate) fn guards(&self, u: usize, post: usize) -> bool {
        let unit = &self.units[u];
        let town = self
            .map
            .town(unit.hex)
            .filter(|&t| self.map.towns[t].worth >= 4.0);
        unit.hex == post && town.is_some_and(|t| self.owner[t] == unit.side)
    }

    fn direct(&mut self, side: usize, u: usize, post: usize, foes: &[Foe]) -> Reason {
        let grid = self.map.grid;
        let unit = &self.units[u];
        let hex = unit.hex;
        // Whoever is on another island is no danger to it.
        let foes: Vec<&Foe> = (foes.iter())
            .filter(|f| !self.map.apart(f.hex, hex))
            .collect();
        let close = |far: i32| {
            foes.iter()
                .filter(move |f| grid.distance(f.hex, hex) <= far)
        };
        if unit.state == State::Attacking {
            let target = unit.goal.unwrap_or(hex);
            let with: Vec<usize> = (0..self.units.len())
                .filter(|&o| {
                    self.units[o].side == side
                        && self.units[o].goal == Some(target)
                        && !self.units[o].gone
                })
                .collect();
            let (edge, poor) = (
                self.forecast(&with, target, side).total,
                self.bent(side).poor,
            );
            let poor = match self.quarter(target) {
                Some(_) => poor.min(rules().streets.poor),
                None => poor,
            };
            if edge < poor || unit.has(AMMO) < 0.2 || unit.cohesion < -14.0 {
                let _ = self.command(side, Command::Halt { unit: u });
                self.plans.busy[u] = self.tick + 100;
                return (Why::BreaksOff, [edge, poor]);
            }
            return (Why::Strikes, [edge, poor]);
        }
        // A second thought waits until the train is there, or the helicopters have been.
        if !unit.train.is_empty() || unit.lift.is_some() {
            return (Why::Goes, PLAIN);
        }
        // To the ships, and no thinking about what stands on the beach.
        if self.sails_for(u) == Some(post) {
            if !self.going(u, post) {
                let _ = self.command(side, Command::Move { unit: u, to: post });
            }
            return (Why::Goes, PLAIN);
        }
        if let Some(to) = self.crosses(u, post) {
            if !self.going(u, to) && hex != to {
                let _ = self.command(side, Command::Move { unit: u, to });
            }
            return (Why::Goes, PLAIN);
        }
        let danger: f32 = close(NEAR).map(|f| f.attack).sum();
        let friends: f32 = (0..self.units.len())
            .filter(|&o| {
                let o = &self.units[o];
                !o.gone && o.side == side && grid.distance(o.hex, hex) <= 1
            })
            .map(|o| self.units[o].defence())
            .sum();
        let town = self.map.town(hex);
        let fort = town.map_or(0.0, |t| self.map.towns[t].fort);
        let tired = unit.cohesion < -10.0
            || unit.has(AMMO) < 0.25
            || unit.points() < unit.full_points() * 0.3;
        let must_stay =
            town.is_some_and(|t| self.map.towns[t].worth >= 5.0) || hex == post && fort > 0.0;
        let beaten = danger > friends * (1.25 + fort * 0.8);
        if danger > 0.0 && (beaten || tired) && !must_stay {
            // Back to the next town that is out of trouble.
            let home = &self.home[side];
            let anywhere = self.scene().towns.is_empty();
            let back = (0..self.map.towns.len())
                .filter(|&t| self.owner[t] == side && (anywhere || self.map.towns[t].worth > 0.0))
                .map(|t| self.map.towns[t].hex)
                .filter(|&h| {
                    home[h] < home[hex] - 5.0 && foes.iter().all(|f| grid.distance(f.hex, h) > 5)
                })
                .min_by(|&a, &b| {
                    grid.distance(a, hex)
                        .cmp(&grid.distance(b, hex))
                        .then(a.cmp(&b))
                });
            let to = if self.home[side][post] < self.home[side][hex] {
                Some(post)
            } else {
                back
            };
            // The well is spoiled before they go, if there is time.
            if to.is_some() && close(1).next().is_none() && self.can_work(u, Work::Poison).is_ok() {
                self.set_to_work(side, u, &[Work::Poison]);
                self.plans.busy[u] = self.tick + 70;
                return (Why::FallsBack, [friends, danger]);
            }
            if let Some(to) = to {
                let near = close(1).next().is_some();
                let pace = if near && unit.cohesion > -12.0 {
                    Pace::Push
                } else {
                    Pace::March
                };
                let _ = self.command(side, Command::Pace { unit: u, pace });
                let _ = self.command(side, Command::Move { unit: u, to });
                self.plans.busy[u] = self.tick + 120;
                return (Why::FallsBack, [friends, danger]);
            }
        }
        let stance = if must_stay {
            Stance::Hold
        } else {
            Stance::Delay
        };
        if unit.stance != stance {
            let _ = self.command(side, Command::Stance { unit: u, stance });
        }
        let unit = &self.units[u];
        let short = unit.has(AMMO) < 0.5
            || (unit.wheels() && unit.has(FUEL) < 0.35)
            || unit.has(STORES) < 0.2;
        if tired || (short && unit.dump.is_some()) {
            if unit.goal.is_some() && danger <= 0.0 {
                let _ = self.command(side, Command::Halt { unit: u });
            }
            return (if tired { Why::Rests } else { Why::Waits }, PLAIN);
        }
        if self.can_train(u) && foes.iter().all(|f| grid.distance(f.hex, hex) > 25) {
            return (Why::Trains, PLAIN);
        }
        let unit = &self.units[u];
        let going = unit.goal.or(unit.order.map(|o| o.to));
        // Close enough is good enough when the place is full.
        let there =
            hex == post || (grid.distance(hex, post) <= 1 && !self.room(post, side, unit.size, u));
        if there {
            self.dig_in(side, u, danger, must_stay);
            return (if must_stay { Why::Holds } else { Why::Stands }, PLAIN);
        }
        if going == Some(post) {
            return (Why::Goes, PLAIN);
        }
        // Do not walk up to a town that is too strong. Wait two hexes off for the others.
        let guard: f32 = foes
            .iter()
            .filter(|f| f.hex == post)
            .map(|f| f.defence)
            .sum();
        if guard > 0.0 && grid.distance(hex, post) <= 2 {
            // While they wait the engineers clear the way.
            self.set_to_work(side, u, &[Work::Lift]);
            return (Why::Gathers, [self.units[u].attack(), guard]);
        }
        let to = if guard > 0.0 {
            self.beside(post, hex)
        } else {
            post
        };
        if let Some(hop) = self.hop(u, to) {
            if self
                .command(side, Command::Fly { unit: u, to: hop })
                .is_ok()
            {
                return (Why::Goes, PLAIN);
            }
        }
        let _ = self.command(
            side,
            Command::Pace {
                unit: u,
                pace: Pace::March,
            },
        );
        let _ = self.command(side, Command::Move { unit: u, to });
        self.plans.busy[u] = self.tick + 200;
        (Why::Goes, PLAIN)
    }

    /// A unit that has come to stay makes the place stronger, if there is plenty to do it with.
    fn dig_in(&mut self, side: usize, u: usize, danger: f32, stays: bool) {
        // A look at whoever is close by, if there is anybody to send, and water that can be drunk.
        self.set_to_work(side, u, &[Work::Sweeten, Work::Patrol]);
        let unit = &self.units[u];
        let rich = unit.dump.is_some_and(|d| {
            let w = &rules().works;
            let goods = &self.dumps[d].goods;
            goods[STORES] > w.fort_stores * PLENTY && goods[AMMO] > w.mine_ammo * PLENTY
        });
        if !rich || danger > 0.0 {
            return;
        }
        let first = if self.forts[unit.hex] < 1.0 {
            Work::Fort
        } else {
            Work::Mines
        };
        self.set_to_work(side, u, &[first, Work::Mines, Work::Fort]);
        if stays {
            self.set_to_work(side, u, &[Work::Decoy]);
        }
    }
    fn set_to_work(&mut self, side: usize, u: usize, jobs: &[Work]) {
        if self.units[u].work.is_some() {
            return;
        }
        let job = jobs.iter().find(|&&w| self.can_work(u, w).is_ok()).copied();
        if job.is_some() {
            let _ = self.command(side, Command::Work { unit: u, work: job });
        }
    }

    /// A land hex two away from a place, on our side of it.
    fn beside(&self, place: usize, from: usize) -> usize {
        let grid = &self.map.grid;
        let ring = grid
            .around(place)
            .into_iter()
            .flatten()
            .flat_map(|h| grid.around(h))
            .flatten();
        ring.filter(|&h| self.map.is_land(h) && grid.distance(h, place) == 2)
            .min_by_key(|&h| (grid.distance(h, from), h))
            .unwrap_or(from)
    }
}
