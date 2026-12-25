//! Animals in mobs, in a campaign whose units say `wild`. They live off the land and drink at dams, eat the wheat of the farms
//! where they stand, and hold no ground. Whoever shoots at them drives them off, and a mob that has had enough leaves for good.
//! A farm whose wheat is all gone counts as theirs, so that results and goals can ask for towns as they do anywhere. new
use crate::brain::{General, Skill, Temper, Why};
use crate::command::Command;
use crate::data::*;
use crate::events::{Rolled, What};
use crate::fight::Odds;
use crate::game::Game;
use crate::unit::*;
use crate::weather::Sky;

/// Rows of `GROUPS`, as many as a mob can split into parts.
const PARTS: usize = GROUPS.len();
/// Decisions of the computer: a look at mobs within so many hexes, and seconds that it stays with a decision.
const LOOK: f32 = 12.0;
const STICK: u32 = 80;

/// One that the other side knows of: its hex, and its points or its fire.
type Known = (usize, f32);

impl Unit {
    pub fn wild(&self) -> bool {
        rules().units[self.row].wild
    }
    /// What it can fire in one volley.
    pub(crate) fn fire(&self) -> f32 {
        let r = &rules().wild;
        self.force[MEN] * r.rifles + self.force[GUNS] * r.guns
    }
    /// Whether it has stood long enough to shoot straight, and to be overlooked.
    pub fn lies_in_wait(&self) -> bool {
        self.still >= rules().wild.steady && self.way.is_empty()
    }
}

impl Game {
    /// Whether this campaign has any animals on a side.
    pub fn has_wild(&self) -> bool {
        self.wild != [false; 2]
    }
    /// The share of a farm's wheat that is left, or nothing where none was sown.
    pub fn wheat(&self, t: usize) -> Option<f32> {
        (self.map.towns[t].wheat > 0.0).then(|| self.crops[t])
    }
    /// The share of all the wheat of the country that is left.
    pub fn harvest(&self) -> f32 {
        let towns = || self.map.towns.iter().zip(&self.crops);
        let all: f32 = towns().map(|(t, _)| t.wheat).sum();
        towns().map(|(t, left)| t.wheat * left).sum::<f32>() / all.max(0.01)
    }
    /// A farm that has been eaten bare belongs to nobody who comes later.
    pub(crate) fn bare_field(&self, t: usize) -> bool {
        self.wheat(t).is_some_and(|left| left <= 0.0)
    }
    /// Seconds until the gun of a unit works again.
    pub fn jammed(&self, u: usize) -> f32 {
        self.jams.iter().find(|j| j.0 == u).map_or(0.0, |j| j.1)
    }

    /// A wild unit needs no dump. It drinks where there is a dam or rain, and eats wheat where it stands still.
    pub(crate) fn graze(&mut self, u: usize, part: f32) {
        let r = &rules().wild;
        let hex = self.units[u].hex;
        let town = self.map.town(hex);
        let hot = if self.sky == Sky::Hot {
            rules().weather.hot_water
        } else {
            1.0
        };
        let dam = town.is_some_and(|t| self.map.towns[t].oasis) || self.sky_at(hex) == Sky::Rain;
        let unit = &mut self.units[u];
        let full = unit.carries();
        let used = unit.daily()[WATER] * hot * part;
        let drunk = if dam {
            full[WATER] * r.drink * part
        } else {
            0.0
        };
        let water = (unit.stock[WATER] - used + drunk).clamp(0.0, full[WATER]);
        unit.stock = [full[FUEL], full[AMMO], full[STORES], water];
        unit.fed = true;
        unit.dump = None;
        if water <= 0.0 {
            unit.cohesion -= r.thirst * part;
            self.warn(u, What::NoWater, hex);
        } else if self.units[u].has(WATER) > 0.4 {
            self.units[u].warned = 0;
        }
        if self.units[u].cohesion <= rules().effort.broken {
            return self.quit(u);
        }
        let unit = &self.units[u];
        let feeds = unit.way.is_empty() && unit.hot <= 0.0 && unit.points() > 0.0;
        let Some(t) = town.filter(|&t| feeds && self.wheat(t).is_some_and(|left| left > 0.0))
        else {
            return;
        };
        let eaten = unit.points() * r.bite * part / self.map.towns[t].wheat;
        self.crops[t] = (self.crops[t] - eaten).max(0.0);
        let unit = &mut self.units[u];
        unit.cohesion = (unit.cohesion + r.feed * part).min(0.0);
        if self.crops[t] <= 0.0 {
            let side = self.units[u].side;
            self.owner[t] = side;
            self.changed_hands(t);
            self.tell(What::TownTaken, 2, hex, t as f32, side as f32);
        }
    }

    /// A mob that has had enough. It is still alive, somewhere else.
    fn quit(&mut self, u: usize) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        self.units[u].gone = true;
        self.units[u].halt();
        self.fallen[side] += self.units[u].points();
        self.tell(What::Quit, 2, hex, u as f32, side as f32);
    }

    /// Whoever has lain in wait fires at animals next door without an order, unless told to leave before a fight.
    pub(crate) fn open_fire(&mut self, secs: f32) {
        if !self.has_wild() {
            return;
        }
        for j in &mut self.jams {
            j.1 -= secs;
        }
        self.jams.retain(|j| j.1 > 0.0);
        for u in 0..self.units.len() {
            let unit = &self.units[u];
            let idle = unit.order.is_none() && unit.goal.is_none() && unit.lies_in_wait();
            let shoots = !unit.wild() && unit.can_act() && idle && unit.stance != Stance::FallBack;
            if !shoots || unit.stock[AMMO] < unit.salvo() || self.jammed(u) > 0.0 {
                continue;
            }
            // The largest mob that is close enough.
            let near = self.map.grid.around(unit.hex).into_iter().flatten();
            let near = near.chain([unit.hex]);
            let mob = |hex: usize| {
                let there = self.units.iter().filter(|v| !v.gone && v.hex == hex);
                there
                    .filter(|v| v.wild() && v.side != unit.side)
                    .map(Unit::points)
                    .sum::<f32>()
            };
            let best = near
                .map(|h| (h, mob(h)))
                .max_by(|a, b| a.1.total_cmp(&b.1).then(b.0.cmp(&a.0)));
            if let Some((hex, _)) = best.filter(|b| b.1 > 0.0) {
                let unit = &mut self.units[u];
                unit.goal = Some(hex);
                unit.way = vec![hex];
            }
        }
    }

    /// The share of a mob that one volley brings down on average.
    pub(crate) fn hits(&self, from: &[usize], hex: usize) -> f32 {
        let r = &rules().wild;
        let fire: f32 = from
            .iter()
            .map(|&u| {
                let unit = &self.units[u];
                let steady = (unit.still / r.steady).clamp(0.0, 1.0);
                let aim = r.aim[0] + (r.aim[1] - r.aim[0]) * steady;
                unit.fire() * aim * if self.jammed(u) > 0.0 { 0.0 } else { 1.0 }
            })
            .sum();
        let ground = rules().terrain[self.map.terrain[hex] as usize]
            .shift
            .max(0.0);
        r.most * fire / (fire + r.half) / (1.0 + ground * r.scrub)
    }
    /// What the page shows of a volley, in the columns of a fight.
    pub(crate) fn aim_odds(&self, from: &[usize], hex: usize) -> Odds {
        let fire: f32 = from.iter().map(|&u| self.units[u].fire()).sum();
        let total = self.hits(from, hex) / rules().wild.most * 16.0 - 4.0;
        Odds {
            attack: fire,
            total,
            raw: [fire, 0.0],
            ..Default::default()
        }
    }

    /// One round of shooting at animals. They never stay for a second one.
    pub(crate) fn volley(&mut self, b: usize, from: &[usize], foe: &[usize]) {
        let r = &rules().wild;
        let (hex, side) = (self.battles[b].hex, self.battles[b].side);
        for &u in from {
            if self.units[u].force[GUNS] > 0.0 && self.rng.unit() < r.jam {
                self.jams.push((u, r.jam_secs));
                self.tell(What::Jammed, side, self.units[u].hex, u as f32, 0.0);
            }
        }
        // A gun that jams has fired a few rounds before.
        let share = self.hits(from, hex).max(r.most * 0.02);
        let odds = self.aim_odds(from, hex);
        let luck = self.rng.unit();
        let hit = (share * (0.5 + luck)).min(0.9);
        for &u in from {
            let unit = &mut self.units[u];
            unit.stock[AMMO] = (unit.stock[AMMO] - unit.salvo()).max(0.0);
            unit.spend(r.tire);
            unit.hot = rules().fight.round_secs + 2.0;
            // Nobody runs after them. The next shot is another decision.
            unit.halt();
        }
        for &u in foe {
            let unit = &mut self.units[u];
            for v in &mut unit.force {
                *v *= 1.0 - hit;
            }
            unit.cohesion -= r.fright + r.shake * share / r.most;
        }
        let battle = &mut self.battles[b];
        battle.edge = odds.total;
        battle.odds = odds;
        battle.dice = [luck, 0.0, 0.0];
        battle.need = 1.0;
        battle.hurt[1] = hit * 100.0;
        self.tell(What::Round, 2, hex, 0.0, hit * 100.0);
        self.rolled.push(Rolled {
            hex,
            side,
            edge: odds.total,
            hurt: [0.0, hit * 100.0],
            dice: [luck, 0.0, 0.0],
            need: 1.0,
        });
        for &u in foe {
            let unit = &self.units[u];
            let few = unit.points() < unit.full_points() * rules().fight.shell;
            if few || unit.cohesion <= rules().effort.broken {
                self.quit(u);
                continue;
            }
            if self.rng.unit() < r.splits {
                if let Ok(half) = self.part(u) {
                    self.bolt(half);
                }
            }
            self.bolt(u);
        }
    }

    /// Runs from the nearest enemies, not always the same way.
    pub(crate) fn bolt(&mut self, u: usize) {
        let grid = self.map.grid;
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        let far = rules().wild.bolts;
        let foes: Vec<usize> = self
            .units
            .iter()
            .filter(|v| !v.gone && v.side != side && grid.distance(v.hex, hex) <= far)
            .map(|v| v.hex)
            .collect();
        let ring = grid.disc(hex, far).flatten();
        let ring: Vec<usize> = ring
            .filter(|&h| grid.distance(h, hex) == far && self.map.is_land(h))
            .collect();
        let mut best = (f32::MIN, hex);
        for h in ring {
            let away = foes.iter().map(|&f| grid.distance(f, h)).min();
            let score = away.unwrap_or(0) as f32 + self.rng.unit() * 3.0;
            if score > best.0 {
                best = (score, h);
            }
        }
        let unit = &mut self.units[u];
        unit.halt();
        unit.pace = Pace::Push;
        unit.hot = 0.0;
        unit.order = Some(Order {
            to: best.1,
            wait: 0.0,
        });
        self.plans.busy.resize(self.units.len(), 0);
        self.plans.busy[u] = self.tick + 60;
        self.tell(What::Retreat, 2, hex, u as f32, side as f32);
    }

    /// What half a mob is, if it is large enough to split.
    pub(crate) fn half(&self, u: usize) -> Option<(usize, [f32; 5])> {
        let unit = &self.units[u];
        let out = self
            .units
            .iter()
            .filter(|v| !v.gone && v.parent == Some(u))
            .map(|v| v.group)
            .collect::<Vec<_>>();
        let group = (1..=PARTS).find(|g| !out.contains(g))?;
        let large = unit.group == 0 && unit.points() >= rules().wild.least * 2.0;
        large.then(|| (group, unit.force.map(|v| v * 0.5)))
    }
    /// Splits a mob, and gives back the new one.
    pub(crate) fn part(&mut self, u: usize) -> Result<usize, crate::command::Refusal> {
        let (group, force) = self.half(u).ok_or(crate::command::Refusal::NothingLeft)?;
        let whole = &mut self.units[u];
        whole.force = force;
        whole.full = whole.full.map(|v| v * 0.5);
        whole.stock = whole.stock.map(|v| v * 0.5);
        let mut new = whole.clone();
        new.halt();
        (new.group, new.parent, new.size) = (group, Some(u), 1.0);
        self.units.push(new);
        Ok(self.units.len() - 1)
    }

    /// The computer in a campaign with animals, on either side. There is no front, so this is all there is to think about.
    pub(crate) fn think_wild(&mut self, side: usize, mine: &[usize]) {
        let known: Vec<Known> = self
            .units
            .iter()
            .filter(|v| !v.gone && v.side != side)
            .filter_map(|v| {
                let points: f32 = v.glimpse.iter().sum();
                Some((v.seen?.0, if v.wild() { points } else { v.fire() }))
            })
            .collect();
        let general = self.plans.general[side];
        // Where everybody is or goes, so that they do not all go to one place.
        let mut taken: Vec<usize> = mine
            .iter()
            .map(|&u| self.heads_for(u).unwrap_or(self.units[u].hex))
            .collect();
        for (i, &u) in mine.iter().enumerate() {
            let now = std::mem::replace(&mut taken[i], usize::MAX);
            let (to, why) = if self.units[u].wild() {
                self.feed_at(u, now, &known, &taken, general)
            } else {
                self.stand_at(u, now, &known, &taken, general)
            };
            taken[i] = to;
            if to != now {
                let _ = self.command(side, Command::Move { unit: u, to });
                // Whoever hunts and is hard to beat thinks again sooner. A mob that changes its mind does not eat.
                let hard = general.skill == Skill::Hard && !self.units[u].wild();
                self.plans.busy[u] = self.tick + if hard { STICK / 3 } else { STICK };
            }
            if self.units[u].wild() && self.plans.busy[u] <= self.tick {
                self.units[u].pace = Pace::March;
            }
            self.plans.why[u] = (why, [0.0; 2]);
            self.plans.minds[side].notes.push(crate::brain::Note {
                unit: u,
                task: to,
                post: to,
                why: self.plans.why[u],
            });
        }
    }
    fn heads_for(&self, u: usize) -> Option<usize> {
        let unit = &self.units[u];
        unit.order.map(|o| o.to).or(unit.goal)
    }

    /// Where a mob goes: to water when it is thirsty, away when guns are close, and else to the wheat that nobody guards.
    fn feed_at(
        &self,
        u: usize,
        now: usize,
        guns: &[Known],
        taken: &[usize],
        general: General,
    ) -> (usize, Why) {
        let grid = self.map.grid;
        let unit = &self.units[u];
        let hex = unit.hex;
        let wary = match (general.skill, general.temper) {
            (Skill::Easy, _) => 0.0,
            (Skill::Hard, _) => 1.3,
            (_, Temper::Bold) => 0.9,
            (_, Temper::Careful) => 1.1,
            _ => 1.0,
        };
        let guard = |h: usize| -> f32 {
            let near = guns.iter().filter(|g| grid.distance(g.0, h) <= 2);
            near.map(|g| g.1).sum::<f32>() * wary
        };
        let close = guns.iter().any(|g| grid.distance(g.0, hex) <= 1) && wary > 0.0;
        if self.plans.busy[u] > self.tick && !close {
            return (now, Why::Goes);
        }
        let crowd = |h: usize| taken.iter().filter(|&&t| t == h).count() as f32;
        let score = |t: usize, worth: f32| {
            let h = self.map.towns[t].hex;
            let stays = if h == now { 1.4 } else { 1.0 };
            let far = grid.distance(hex, h) as f32;
            worth * stays / ((6.0 + far) * (1.0 + guard(h)) * (1.0 + 0.8 * crowd(h)))
        };
        let towns = 0..self.map.towns.len();
        let best = |list: Vec<(usize, f32)>| {
            let top = list
                .into_iter()
                .max_by(|a, b| a.1.total_cmp(&b.1).then(b.0.cmp(&a.0)));
            top.map(|t| self.map.towns[t.0].hex)
        };
        // It drinks its fill before it goes on.
        let at_dam = self.map.town(hex).is_some_and(|t| self.map.towns[t].oasis);
        let thirsty = unit.has(WATER) < if at_dam { 0.9 } else { 0.3 };
        if thirsty && self.sky_at(hex) != Sky::Rain {
            let dams = towns.clone().filter(|&t| self.map.towns[t].oasis);
            if let Some(to) = best(dams.map(|t| (t, score(t, 1.0))).collect()) {
                return (to, Why::Waits);
            }
        }
        // A frightened mob keeps away from everybody for a while.
        if unit.cohesion < rules().effort.broken * 0.55 && !close {
            return (hex, Why::Rests);
        }
        let farms = towns.filter_map(|t| {
            let left = self.wheat(t).filter(|&left| left > 0.0)?;
            Some((t, score(t, 0.4 + left)))
        });
        match best(farms.collect()) {
            Some(to) if to == hex && !close => (to, Why::Holds),
            Some(to) => (to, if close { Why::FallsBack } else { Why::Goes }),
            None => (hex, Why::Stands),
        }
    }

    /// Where a gun or a party of farmers goes: beside the place where it expects most animals, to lie in wait there.
    fn stand_at(
        &self,
        u: usize,
        now: usize,
        mobs: &[Known],
        taken: &[usize],
        general: General,
    ) -> (usize, Why) {
        let grid = self.map.grid;
        let unit = &self.units[u];
        let hex = unit.hex;
        if self.plans.busy[u] > self.tick || unit.hot > 0.0 {
            return (now, Why::Strikes);
        }
        let empty = unit.stock[AMMO] < unit.salvo() * 1.5;
        if empty && unit.dump.is_none() {
            let dumps = self.dumps.iter();
            let dumps = dumps.filter(|d| d.side == unit.side && !d.gone && d.goods[AMMO] > 1.0);
            let near = dumps
                .map(|d| d.hex)
                .min_by_key(|&h| (grid.distance(h, hex), h));
            return near.map_or((now, Why::Stands), |h| (h, Why::Waits));
        }
        // Somebody is close enough to shoot at. It keeps still until it can aim, or until it has.
        if mobs.iter().any(|m| grid.distance(m.0, now) <= 1) && now == hex {
            return (now, Why::Strikes);
        }
        // Farmers keep to their own fields, and guns go anywhere.
        let home = self.map.place(&rules().units[unit.row].at);
        let roams = unit.force[GUNS] > 0.0;
        let score = |t: usize| {
            let h = self.map.towns[t].hex;
            let town = &self.map.towns[t];
            let worth = match self.wheat(t) {
                Some(left) if left > 0.0 => 0.5 + left,
                _ if town.oasis => 0.8,
                _ => return 0.0,
            };
            if !roams && grid.distance(home, h) > rules().wild.beat {
                return 0.0;
            }
            let coming = |m: &Known| {
                let far = grid.distance(m.0, h) as f32;
                m.1 / (2.0 + far) * (1.0 - far / LOOK).max(0.0)
            };
            let threat = 0.2 + mobs.iter().map(coming).sum::<f32>();
            let beside = taken.iter().filter(|&&p| p < grid.len());
            let there = beside.filter(|&&p| grid.distance(p, h) <= 2).count() as f32;
            let stays = if grid.distance(now, h) <= 1 { 1.6 } else { 1.0 };
            threat * worth * stays / ((8.0 + grid.distance(hex, h) as f32) * (1.0 + 2.0 * there))
        };
        // Whoever is easy to beat sits where it is.
        if general.skill == Skill::Easy && grid.distance(home, hex) <= 1 {
            return (now, Why::Holds);
        }
        let best = (0..self.map.towns.len())
            .map(|t| (t, score(t)))
            .max_by(|a, b| a.1.total_cmp(&b.1).then(b.0.cmp(&a.0)));
        let Some((t, _)) = best.filter(|b| b.1 > 0.0) else {
            return (now, Why::Stands);
        };
        let at = self.map.towns[t].hex;
        if grid.distance(now, at) <= 1 {
            return (now, if now == hex { Why::Holds } else { Why::Goes });
        }
        // Next to the wheat, not in it, and where it is easiest to get to.
        let eaten = mobs.iter().any(|m| m.0 == at);
        if !eaten {
            return (at, Why::Goes);
        }
        let near = grid.around(at).into_iter().flatten();
        let near = near.filter(|&h| self.map.is_land(h) && mobs.iter().all(|m| m.0 != h));
        let to = near.min_by_key(|&h| {
            let way = self.map.road[h] | self.map.track[h] == 0;
            (grid.distance(h, hex) * 2 + way as i32, h)
        });
        (to.unwrap_or(at), Why::Goes)
    }
}
