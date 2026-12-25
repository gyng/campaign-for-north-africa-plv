//! Helicopters: a few machines that take goods from where ships or aircraft land them to dumps that no lorry reaches, or
//! take a unit over the hills. They cannot do both at once. A campaign that gives nobody any has none of this. new
use crate::air::Mission;
use crate::command::Refusal;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::supply::{Base, Dump};
use crate::unit::*;
use crate::weather::Sky;

/// Enemies that a side knows of within so many hexes keep helicopters from landing.
const SAFE: i32 = 2;
/// The part of a stage in which helicopters try to fill what a dump lacks.
const SOON: f32 = 0.25;
/// Tons in a unit's dump, for each point it has, with which the computer lets it fly further on.
const FED: f32 = 0.6;

impl Game {
    /// Points of helicopters that a side has. None under a ruleset without them.
    pub fn helis(&self, side: usize) -> f32 {
        if rules().heli.on {
            self.course.helis[side]
        } else {
            0.0
        }
    }
    /// Under a ruleset without helicopters a side has more trucks for them, or a campaign that needs them could not be won.
    pub(crate) fn without_helis(&mut self, side: usize, points: f32) {
        if !rules().heli.on {
            self.trucks[side] = (self.trucks[side] + points * self.scene().heli_trucks).max(0.0);
        }
    }
    /// The share of a stage's flights that this weather allows.
    pub fn heli_sky(&self) -> f32 {
        match self.sky {
            Sky::Storm => 0.0,
            Sky::Rain => rules().heli.rain,
            _ => 1.0,
        }
    }
    /// Tons that one point brings over so many hexes in a stage of good weather.
    pub fn heli_tons(far: i32) -> f32 {
        let r = &rules().heli;
        r.lift / (far as f32 * 2.0 / r.pace + r.load)
    }
    /// Whether helicopters load at a dump: ships or aircraft fill it, or it never runs out.
    fn heliport(d: &Dump, side: usize) -> bool {
        !d.gone && d.side == side && d.base != Base::Field && d.goods[FUEL] > 0.0
    }
    /// Everywhere to load for a flight to a hex, with how far it is.
    fn heli_bases(&self, side: usize, to: usize) -> impl Iterator<Item = (usize, i32)> + '_ {
        (0..self.dumps.len())
            .filter(move |&d| Self::heliport(&self.dumps[d], side))
            .map(move |d| (d, self.map.grid.distance(self.dumps[d].hex, to)))
            .filter(|&(_, far)| far <= rules().heli.range)
            .filter(move |&(d, _)| !self.enemy_near(self.dumps[d].hex, side))
    }
    fn heli_base(&self, side: usize, to: usize) -> Option<usize> {
        let near = self.heli_bases(side, to).min_by_key(|&(d, far)| (far, d));
        near.map(|n| n.0)
    }

    /// Whether helicopters can take a unit to a place, as far as its side knows.
    pub fn can_fly(&self, u: usize, to: usize) -> Result<(), Refusal> {
        let r = &rules().heli;
        let unit = &self.units[u];
        let side = unit.side;
        if self.helis(side) < 1.0 {
            return Err(Refusal::NoHelis);
        }
        let heavy = unit.force[TANKS] + unit.force[CARS] > 0.0 || unit.size > r.size;
        if heavy || unit.fake || self.afloat(u) || !unit.train.is_empty() {
            return Err(Refusal::NoLift);
        }
        let grid = &self.map.grid;
        let near = grid.disc(to, SAFE).flatten();
        let mut near = near.into_iter().filter(|&h| self.known[side][h]);
        if near.next().is_some() || self.enemy_near(unit.hex, side) {
            return Err(Refusal::TooClose);
        }
        if to == unit.hex
            || !self.map.is_land(to)
            || !self.room(to, side, unit.size, u)
            || grid.distance(unit.hex, to) > r.range
            || self.heli_base(side, to).is_none()
        {
            return Err(Refusal::NoLift);
        }
        Ok(())
    }
    pub(crate) fn board_helis(&mut self, u: usize, to: usize) -> Result<(), Refusal> {
        self.can_fly(u, to)?;
        let unit = &mut self.units[u];
        unit.halt();
        unit.lift = Some((to, 0.0));
        Ok(())
    }
    /// How many stages of good weather all helicopters of a side need to take a unit somewhere.
    pub fn flight(&self, u: usize, to: usize) -> f32 {
        let unit = &self.units[u];
        let far = self.map.grid.distance(unit.hex, to);
        let tons = unit.points() * rules().heli.weight;
        tons / (self.helis(unit.side).max(0.01) * Self::heli_tons(far))
    }

    /// All helicopters, `secs` further on: first the men that somebody ordered flown, and then goods.
    pub(crate) fn hover(&mut self, secs: f32) {
        let part = secs / rules().time.stage_secs;
        for side in 0..2 {
            for d in self.dumps.iter_mut().filter(|d| d.side == side) {
                d.flown = 0.0;
            }
            self.heli_need[side] = 0.0;
            let all = self.helis(side) * self.heli_sky();
            if all <= 0.0 {
                continue;
            }
            // One unit at a time. The others wait.
            let waits = |u: &Unit| !u.gone && u.side == side && u.lift.is_some();
            let used = match self.units.iter().position(waits) {
                Some(u) => {
                    self.fly_unit(u, part);
                    1.0
                }
                None => self.fly_goods(side, all, part),
            };
            self.wear_out(side, used, part);
        }
    }
    fn fly_unit(&mut self, u: usize, part: f32) {
        let Some((to, done)) = self.units[u].lift else {
            return;
        };
        let side = self.units[u].side;
        // An enemy who has come too close to either end stops it.
        let lost = self.units[u].hot > 0.0 || self.can_fly(u, to).is_err();
        let base = self.heli_base(side, to).filter(|_| !lost);
        let Some(base) = base else {
            self.units[u].lift = None;
            return;
        };
        let more = part * self.heli_sky() / self.flight(u, to).max(0.01);
        let from = self.units[u].hex;
        let far = self.map.grid.distance(from, to);
        self.burn(
            base,
            self.units[u].points() * rules().heli.weight * more,
            far,
        );
        if done + more < 1.0 {
            self.units[u].lift = Some((to, done + more));
            return;
        }
        self.units[u].lift = None;
        if self.enemy_on(to, side) {
            // Somebody was there after all.
            return;
        }
        let unit = &mut self.units[u];
        (unit.from, unit.hex, unit.slide, unit.still) = (from, to, 2.0, 0.0);
        self.tell(What::FlownIn, side, to, u as f32, 0.0);
        self.enter(u);
    }
    /// The fuel for so many tons, out of the dump where they load.
    fn burn(&mut self, base: usize, tons: f32, far: i32) {
        let r = &rules().heli;
        let fuel = tons / r.lift * far as f32 * 2.0 * r.fuel;
        let have = &mut self.dumps[base].goods[FUEL];
        *have = (*have - fuel).max(0.0);
    }

    /// Shares the helicopters out among the dumps that lack something. Gives back the share of them that flies.
    fn fly_goods(&mut self, side: usize, all: f32, part: f32) -> f32 {
        let r = &rules().heli;
        // The dump, where its goods come from, what it lacks, and the points that would bring it soon.
        let mut asks: Vec<(usize, usize, [f32; 3], f32)> = vec![];
        let mut wants = 0.0;
        for d in 0..self.dumps.len() {
            let dump = &self.dumps[d];
            let field = !dump.gone && dump.side == side && dump.base == Base::Field;
            if !field || dump.priority == 0 || self.shut(dump.hex, side) {
                continue;
            }
            // What each place to load could give of what it lacks. A near one with little may be worse than a far one.
            let gap = |base: usize| -> [f32; 3] {
                std::array::from_fn(|i| {
                    let target = (dump.through[i] * rules().supply.stock).max(r.keep[i]);
                    let lack = (target - dump.goods[i]).max(0.0);
                    lack.min(self.dumps[base].goods[i] * 0.5)
                })
            };
            let brings =
                |&(base, far): &(usize, i32)| gap(base).iter().sum::<f32>() * Self::heli_tons(far);
            let best = self
                .heli_bases(side, dump.hex)
                .max_by(|a, b| brings(a).total_cmp(&brings(b)).then(b.0.cmp(&a.0)));
            let Some((base, far)) = best else {
                continue;
            };
            let gap = gap(base);
            let points = gap.iter().sum::<f32>() / (Self::heli_tons(far) * SOON);
            if points > 0.0 {
                wants += points;
                let first = if dump.priority == 2 { 4.0 } else { 1.0 };
                asks.push((d, base, gap, points * first));
            }
        }
        self.heli_need[side] = wants / all;
        let sum: f32 = asks.iter().map(|a| a.3).sum();
        let mut used = 0.0;
        for (d, base, gap, ask) in asks {
            let points = (ask * (all / sum).min(1.0)).min(all);
            let far = self
                .map
                .grid
                .distance(self.dumps[base].hex, self.dumps[d].hex);
            let lack: f32 = gap.iter().sum();
            let tons = (points * Self::heli_tons(far) * part).min(lack);
            for i in 0..3 {
                let more = (gap[i] * tons / lack).min(self.dumps[base].goods[i]);
                self.dumps[base].goods[i] -= more;
                self.dumps[d].goods[i] += more;
            }
            self.burn(base, tons, far);
            self.dumps[d].flown = points;
            self.dumps[d].flown_from = base;
            used += points;
        }
        (used / all).min(1.0)
    }
    /// Flies out some of the men that a unit has just lost in a fight, if there are machines free and a place to take them.
    pub fn dust_off(&mut self, u: usize, lost: f32) {
        let r = &rules().heli;
        let unit = &self.units[u];
        let (side, hex) = (unit.side, unit.hex);
        let can = self.helis(side) * self.heli_sky() * r.beds / self.scene().men;
        if can <= 0.0 || self.heli_base(side, hex).is_none() {
            return;
        }
        // What they can do in a day, less what they are still busy with.
        let men = (lost * r.saves)
            .min(can - self.course.carried[side])
            .max(0.0);
        self.units[u].hospital += men;
        let c = &mut self.course;
        c.carried[side] += men;
        c.saved[side] += men;
        c.helis[side] = (c.helis[side] - men * r.risk).max(0.0);
    }
    /// The wounded get well and go back to their units, `secs` further on.
    pub(crate) fn nurse(&mut self, secs: f32) {
        let r = &rules().heli;
        if self.course.saved == [0.0; 2] {
            return;
        }
        let men = self.scene().men;
        let days = secs / rules().time.stage_secs * rules().place.days;
        for side in 0..2 {
            let c = &mut self.course;
            let can = c.helis[side] * r.beds / men * days;
            c.carried[side] = (c.carried[side] - can).max(0.0);
        }
        // Half of them in `heal` days, near enough.
        let share = (0.7 * days / r.heal).min(1.0);
        for u in self
            .units
            .iter_mut()
            .filter(|u| u.hospital > 0.0 && !u.gone)
        {
            // Nobody comes back into a fight, or to a unit without supplies.
            if u.hot > 0.0 || u.dump.is_none() {
                continue;
            }
            let back = u.hospital * share;
            u.hospital -= back;
            u.force[MEN] = (u.force[MEN] + back).min(u.full[MEN].max(u.force[MEN]));
        }
    }
    /// Machines wear out and crash, and enemy fighters hunt them.
    fn wear_out(&mut self, side: usize, used: f32, part: f32) {
        let r = &rules().heli;
        let mut hunted = self.wings(1 - side, Mission::Roads) * r.hunted;
        if self.air_war() {
            hunted += self.skies.flak[1 - side] * r.flak;
        }
        let had = self.course.helis[side];
        let left = had * (1.0 - (r.wear + hunted) * used * part);
        self.course.helis[side] = left;
        if left.floor() < had.floor() {
            let base = self.dumps.iter().find(|d| Self::heliport(d, side));
            let hex = base.map_or(0, |d| d.hex);
            self.tell(What::HelisLost, side, hex, left, side as f32);
        }
    }

    /// For the computer: where helicopters should put a unit down that is on its way to a post, if that is worth it. It
    /// flies men only while the dumps have what they need, and only where it saves much walking.
    pub(crate) fn hop(&self, u: usize, post: usize) -> Option<usize> {
        let r = &rules().heli;
        let unit = &self.units[u];
        let side = unit.side;
        if self.helis(side) < 1.0 || self.heli_sky() < 1.0 || self.heli_need[side] > r.spare {
            return None;
        }
        let grid = &self.map.grid;
        if grid.distance(unit.hex, post) < r.least || unit.has(AMMO) < 0.8 {
            return None;
        }
        // Not two at once, and not further on than anybody can be fed.
        let other = |o: &Unit| !o.gone && o.side == side && o.lift.is_some();
        if self.units.iter().any(other) {
            return None;
        }
        let fed = |o: &Unit| {
            let tons = o.dump.map_or(0.0, |d| self.dumps[d].goods[AMMO]);
            tons >= o.points() * FED
        };
        let foes: Vec<usize> = (self.units.iter())
            .filter(|f| !f.gone && f.side != side)
            .filter_map(|f| f.seen.map(|s| s.0))
            .collect();
        let way = self.route(u, unit.hex, post)?;
        let safe = |h: usize| foes.iter().all(|&f| grid.distance(f, h) > r.off);
        let to = way
            .iter()
            .rev()
            .copied()
            .find(|&h| safe(h) && self.can_fly(u, h).is_ok())?;
        let saves = grid.distance(unit.hex, to) >= r.least;
        (saves && (unit.dump.is_none() || fed(unit))).then_some(to)
    }
}
