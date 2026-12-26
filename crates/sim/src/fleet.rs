//! Warships off the coast, and small parties behind the lines. [27.0, 30.0]
use crate::air::Mission;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::supply::Base;
use crate::unit::*;

/// The guns of a side that has a fleet.
#[derive(Clone, Copy, Debug, Default)]
pub struct Fleet {
    /// Points of guns that are left.
    pub guns: f32,
    /// The hex of coast it lies off, for as long as it is at sea.
    pub at: Option<usize>,
    /// Seconds left at sea, or in port until it can sail again.
    pub wait: f32,
}
/// A party on its way to a dump.
#[derive(Clone, Copy, Debug)]
pub struct Party {
    pub side: usize,
    pub dump: usize,
    /// Seconds until it is there.
    pub wait: f32,
}

impl Game {
    /// Whether the fleet of a side can shell a hex: on the coast or next to it, and in range of its port. [30.15, 30.21]
    pub fn in_reach(&self, side: usize, hex: usize) -> bool {
        if !rules().place.river.is_empty() {
            return self.map.is_land(hex) && self.up_river(side, hex);
        }
        let port = rules().place.ends[side]
            .split(' ')
            .next()
            .map(|e| self.map.place(e));
        self.map.is_land(hex)
            && self.map.from_sea[hex] <= 2
            && port.is_some_and(|p| self.map.grid.distance(p, hex) <= rules().fleet.range)
    }
    /// Whether gunboats can come to a bank: no further than the first town on the way that the enemy holds. new
    fn up_river(&self, side: usize, hex: usize) -> bool {
        let at = self.map.stream[hex] as usize;
        let mut towns = rules().place.river.iter();
        let shut = |t: &String| self.holds(t) != side;
        at != 255
            && if side == 0 {
                towns.position(shut).is_none_or(|bar| at <= bar)
            } else {
                towns.rposition(shut).is_none_or(|bar| at >= bar)
            }
    }
    /// The share of a fleet's guns that reach a hex from the water beside it.
    fn bears(&self, hex: usize) -> f32 {
        if !rules().place.river.is_empty() {
            return if self.map.stream[hex] == 255 {
                0.0
            } else {
                1.0
            };
        }
        // The big ships alone reach over the first hex of coast.
        match self.map.from_sea[hex] {
            0 | 1 => 1.0,
            2 => 0.5,
            _ => 0.0,
        }
    }
    /// What the forts of the enemy on a river bank shoot off the boats beside them in a stage. new
    fn battery(&self, side: usize, hex: usize) -> f32 {
        if rules().place.river.is_empty() {
            return 0.0;
        }
        let near = self.map.grid.around(hex).into_iter().flatten();
        let forts = std::iter::once(hex)
            .chain(near)
            .filter_map(|h| self.map.town(h));
        let forts = forts.filter(|&t| self.owner[t] != side);
        forts.map(|t| self.map.towns[t].fort).sum::<f32>() * rules().fleet.battery
    }
    /// Its guns, for a fight on this hex.
    pub(crate) fn broadside(&self, side: usize, hex: usize) -> f32 {
        let f = &self.fleets[side];
        match f.at {
            Some(at) if self.map.grid.distance(at, hex) <= 1 => f.guns * self.bears(hex),
            _ => 0.0,
        }
    }
    pub(crate) fn sail_fleet(&mut self, side: usize, hex: usize) {
        let secs = rules().time.stage_secs;
        // Another target does not give it more time at sea.
        if self.fleets[side].at.is_none() {
            self.fleets[side].wait = secs;
        }
        self.fleets[side].at = Some(hex);
        self.tell(What::Fleet, 2, hex, side as f32, 0.0);
    }
    /// The fleet, `secs` further on.
    pub(crate) fn steam(&mut self, secs: f32) {
        let r = rules();
        let part = secs / r.time.stage_secs;
        for side in 0..2 {
            let f = self.fleets[side];
            if f.guns <= 0.0 {
                continue;
            }
            self.fleets[side].wait = (f.wait - secs).max(0.0);
            let Some(at) = f.at else {
                if self.auto_fleet[side] && f.wait <= 0.0 {
                    if let Some(hex) = self.shell_what(side) {
                        self.sail_fleet(side, hex);
                    }
                }
                continue;
            };
            let near = self.map.grid.around(at).into_iter().flatten();
            for hex in std::iter::once(at).chain(near) {
                self.shell(side, hex, self.broadside(side, hex) * part);
            }
            // Bombers find ships close to the shore. [30.4]
            let bombs = self.wings_at(1 - side, Mission::Sea, at) * r.fleet.bombed * part;
            self.fleets[side].guns = (f.guns - bombs - self.battery(side, at) * part).max(0.0);
            if self.fleets[side].wait <= 0.0 {
                self.fleets[side] = Fleet {
                    at: None,
                    wait: r.fleet.refit * r.time.stage_secs,
                    ..self.fleets[side]
                };
            }
        }
    }
    /// So many points of guns on a hex: they break up what is built there, and hurt who is on it.
    pub(crate) fn shell(&mut self, side: usize, hex: usize, guns: f32) {
        if guns <= 0.0 {
            return;
        }
        self.batter(hex, guns * 60.0);
        for u in self.units_on(hex, 1 - side) {
            // Whoever has dug in feels less of it.
            let cover = 1.0 + self.units[u].dug().max(self.walls(hex));
            let hurt = guns * rules().fleet.harm / cover;
            self.units[u].cohesion -= hurt * 40.0;
            for v in &mut self.units[u].force {
                *v *= 1.0 - hurt.min(0.5);
            }
        }
    }
    /// What the admiral would shell: a fight by the sea, or enemies there whom our own troops face.
    fn shell_what(&self, side: usize) -> Option<usize> {
        self.shore_target(side, |h| self.in_reach(side, h))
    }
    pub(crate) fn shore_target(&self, side: usize, reach: impl Fn(usize) -> bool) -> Option<usize> {
        let fight = self.battles.iter().map(|b| (b.hex, b.side));
        let fight = fight.filter(|&(h, by)| by == side && reach(h)).map(|b| b.0);
        let camp = self.units.iter().filter(|u| {
            let seen = !u.gone && u.side != side && self.known[side][u.hex];
            seen && reach(u.hex) && self.enemy_near(u.hex, 1 - side)
        });
        let camp = camp.max_by(|a, b| a.defence().total_cmp(&b.defence()).then(b.hex.cmp(&a.hex)));
        fight.min().or(camp.map(|u| u.hex))
    }

    /// Parties that a side has at home now.
    pub fn ready_parties(&self, side: usize) -> usize {
        let out = self.parties.iter().filter(|p| p.side == side).count();
        let lost = self.lost_parties.iter().filter(|p| p.0 == side).count();
        self.scene().raiders[side].saturating_sub(out + lost)
    }
    pub(crate) fn send_party(&mut self, side: usize, dump: usize) {
        let r = rules();
        let to = self.dumps[dump].hex;
        let far = (0..self.map.towns.len())
            .filter(|&t| self.owner[t] == side)
            .map(|t| self.map.grid.distance(self.map.towns[t].hex, to))
            .min();
        let stages = far.unwrap_or(50) as f32 / r.raiders.pace + 0.5;
        self.parties.push(Party {
            side,
            dump,
            wait: stages * r.time.stage_secs,
        });
    }
    /// Where the staff would send one: the fullest dump of the enemy that is not the end of his road.
    fn raid_what(&self, side: usize) -> Option<usize> {
        let full = |d: usize| self.dumps[d].goods.iter().sum::<f32>();
        (0..self.dumps.len())
            .filter(|&d| {
                let x = &self.dumps[d];
                let open = !matches!(x.base, Base::Edge | Base::Depot);
                !x.gone && x.side != side && open && full(d) > rules().raiders.worth
            })
            .filter(|&d| !self.parties.iter().any(|p| p.side == side && p.dump == d))
            .max_by(|&a, &b| full(a).total_cmp(&full(b)).then(b.cmp(&a)))
    }
    pub(crate) fn sneak(&mut self, secs: f32) {
        let r = rules();
        let stage = self.stage();
        self.lost_parties.retain(|p| p.1 > stage);
        for side in 0..2 {
            // One in two stages or so, and not all at once.
            let idle = self.ready_parties(side);
            if idle > 0 && self.auto_raids[side] {
                let chance = r.raiders.often * secs / r.time.stage_secs;
                if self.rng.unit() < chance {
                    if let Some(d) = self.raid_what(side) {
                        self.send_party(side, d);
                    }
                }
            }
        }
        for p in &mut self.parties {
            p.wait -= secs;
        }
        let (there, on): (Vec<Party>, Vec<Party>) =
            self.parties.iter().copied().partition(|p| p.wait <= 0.0);
        self.parties = on;
        for p in there {
            let dump = &self.dumps[p.dump];
            if dump.gone || dump.side == p.side {
                continue;
            }
            let (hex, foe) = (dump.hex, 1 - p.side);
            if self.rng.unit() < r.raiders.luck {
                for g in &mut self.dumps[p.dump].goods {
                    *g *= 1.0 - r.raiders.harm;
                }
                // They wreck the harbour too, if there is one. [27.5]
                if let Some(t) = self.dumps[p.dump]
                    .town
                    .filter(|&t| self.map.towns[t].port > 0.0)
                {
                    self.level[t] = (self.level[t] - r.raiders.port).max(0.0);
                }
                self.tell(What::Raid, 2, hex, p.side as f32, 1.0);
            }
            // The leader may be sleeping in the next tent. [27.6]
            let close = self.rommel.filter(|&u| {
                self.units[u].side == foe && self.map.grid.distance(self.units[u].hex, hex) <= 3
            });
            if close.is_some() && self.rng.unit() < r.raiders.leader {
                self.rommel = None;
                self.tell(What::Raid, 2, hex, p.side as f32, 2.0);
            }
            if self.rng.unit() < r.raiders.caught {
                self.lost_parties.push((p.side, stage + r.raiders.again));
                self.tell(What::Raid, 2, hex, p.side as f32, 0.0);
            }
        }
    }

    /// Whether a unit can go by train from where it stands, and the line to the station nearest its goal. [8.7]
    fn by_rail(&self, u: usize, to: usize) -> Option<Vec<usize>> {
        let unit = &self.units[u];
        let (side, from) = (unit.side, unit.hex);
        let busy = self
            .units
            .iter()
            .any(|v| !v.gone && v.side == side && !v.train.is_empty());
        if busy
            || rules().rail.ride[side] <= 0.0
            || self.map.rail[from] == 0
            || self.enemy_near(from, side)
        {
            return None;
        }
        // Nobody runs trains past a town of the enemy.
        let good = |h: usize| {
            self.map.rail[h] != 0
                && !self.enemy_near(h, side)
                && !self.enemy_on(h, side)
                && !self.cut_off(h, side)
                && self.map.town(h).is_none_or(|t| self.owner[t] == side)
                && self.gauge.get(h).is_none_or(|&g| g as usize == side)
        };
        let mut back = vec![usize::MAX; self.map.grid.len()];
        back[from] = from;
        let mut line = std::collections::VecDeque::from([from]);
        let mut best = (self.map.grid.distance(from, to), from);
        while let Some(h) = line.pop_front() {
            for n in self.down_the_line(h) {
                if back[n] == usize::MAX && good(n) {
                    back[n] = h;
                    best = best.min((self.map.grid.distance(n, to), n));
                    line.push_back(n);
                }
            }
        }
        // It has to save a good part of the way.
        if self.map.grid.distance(from, to) - best.0 < rules().rail.least {
            return None;
        }
        let mut way = vec![best.1];
        while let Some(&h) = way.last().filter(|&&h| h != from) {
            way.push(back[h]);
        }
        way.pop();
        Some(way)
    }
    /// Puts a unit on a train, if there is one that helps. It marches on from the last station.
    pub(crate) fn board(&mut self, u: usize, to: usize) -> bool {
        let Some(way) = self.by_rail(u, to) else {
            return false;
        };
        let unit = &mut self.units[u];
        unit.stand();
        unit.order = None;
        let end = way[0];
        unit.train = way;
        unit.goal = Some(end);
        if end != to {
            unit.then.insert(0, to);
        }
        true
    }
    /// One tick of a unit on a train. It costs no effort and no fuel.
    pub(crate) fn ride(&mut self, u: usize) {
        let r = rules();
        let side = self.units[u].side;
        let Some(&next) = self.units[u].train.last() else {
            return;
        };
        if self.enemy_on(next, side) || self.enemy_near(next, side) {
            // Everybody out, and on by another way.
            // Nobody told it to attack a station that is only on its way.
            let past = |to: &usize| self.units[u].then.is_empty() || !self.enemy_on(*to, side);
            let to = self.units[u].goal.filter(past);
            let unit = &mut self.units[u];
            unit.stand();
            unit.order = unit.order.or(to.map(|to| Order { to, wait: 1.0 }));
            return;
        }
        let unit = &mut self.units[u];
        unit.state = State::Moving;
        unit.still = 0.0;
        unit.effort = (unit.effort - unit.allowance() * DT / r.time.stage_secs).max(0.0);
        unit.step += r.rail.ride[side] * DT / r.time.stage_secs;
        if unit.step < 1.0 {
            return;
        }
        unit.step = 0.0;
        (unit.hex, unit.from) = (next, next);
        unit.train.pop();
        // The last station, or a new order: then it gets out here.
        if unit.train.is_empty() || unit.order.is_some() {
            unit.stand();
        }
    }
}
