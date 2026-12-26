//! One number for the whole war, so two clients can check that they play the same one.
use crate::game::Game;
use crate::supply::Leg;
use crate::unit::Unit;

/// FNV-1a.
struct Hash(u32);
impl Hash {
    fn add(&mut self, word: u32) {
        for byte in word.to_le_bytes() {
            self.0 = (self.0 ^ u32::from(byte)).wrapping_mul(0x0100_0193);
        }
    }
    fn num(&mut self, v: usize) {
        self.add(v as u32);
    }
    fn maybe(&mut self, v: Option<usize>) {
        self.add(v.map_or(u32::MAX, |v| v as u32));
    }
    fn all(&mut self, list: &[f32]) {
        for v in list {
            self.add(v.to_bits());
        }
    }
    fn unit(&mut self, u: &Unit) {
        for v in [u.row, u.group, u.hex, u.way.len(), u.then.len()] {
            self.num(v);
        }
        for v in [
            u.parent,
            u.goal,
            u.way.last().copied(),
            u.dump,
            u.order.map(|o| o.to),
            u.seen.map(|s| s.0),
        ] {
            self.maybe(v);
        }
        for v in [
            u.pace as u8,
            u.stance as u8,
            u.state as u8,
            u.warned,
            u.gone as u8,
            u.delegated as u8,
            u.joining as u8,
            u.fed as u8,
            u.work.map_or(9, |w| w.0 as u8),
            u.fake as u8,
        ] {
            self.num(v as usize);
        }
        self.all(&u.force);
        self.all(&u.glimpse);
        u.way.iter().for_each(|&w| self.num(w));
        self.all(&u.full);
        self.all(&u.stock);
        for v in u.then.iter().chain(&u.train).chain([&u.rearmed]) {
            self.num(*v);
        }
        self.num(u.train.len());
        self.add(u.seen.map_or(0, |s| s.1));
        self.all(&[u.adrift, u.order.map_or(0.0, |o| o.wait)]);
        self.add(u.scouted);
        self.all(&[u.green, u.morale]);
        if u.learned > 0.0 {
            self.all(&[u.learned]);
        }
        self.all(&[u.work.map_or(0.0, |w| w.1)]);
        self.all(&[
            u.broken,
            u.effort,
            u.cohesion,
            u.before_pasta.unwrap_or(1.0),
            u.step,
            u.still,
            u.hot,
        ]);
    }
}

impl Game {
    /// Everything that decides what happens next, but not which sides the computer runs.
    pub fn digest(&self) -> u32 {
        let mut h = Hash(0x811C_9DC5);
        h.num(self.rules.first + self.scenario);
        h.num(self.rules.ruleset);
        if self.help > 0 {
            h.num(self.help);
        }
        h.add(self.tick);
        h.add(self.rng.state());
        h.add(self.over.unwrap_or(0) as u32);
        h.num(self.sky as usize);
        h.num(self.sky_region);
        h.maybe(self.rommel);
        for &v in self.owner.iter().chain(self.air.iter().flatten()) {
            h.num(v);
        }
        for on in [self.auto_mix, self.auto_ships]
            .iter()
            .chain(&self.auto_dumps)
            .chain(&self.auto_air)
        {
            h.num(*on as usize);
        }
        // Only then, so that every other war keeps its number.
        if self.bare != [false; 2] {
            self.bare.iter().for_each(|&b| h.num(b as usize));
        }
        h.all(&self.level);
        h.all(&self.trucks);
        h.all(&self.mix);
        h.all(&self.ship_to);
        h.all(&self.fallen);
        h.all(&[self.at_sea]);
        self.quay.iter().for_each(|q| h.all(q));
        self.units.iter().for_each(|u| h.unit(u));
        // Units that lead themselves wait for these.
        self.plans.busy.iter().for_each(|&t| h.add(t));
        self.plans.why.iter().for_each(|w| h.num(w.0 as usize));
        for g in &self.plans.general {
            h.num(g.temper as usize);
            h.num(g.skill as usize);
        }
        for d in &self.dumps {
            for v in [
                d.hex,
                d.side,
                d.base as usize,
                d.priority,
                d.want,
                d.gone as usize,
            ] {
                h.num(v);
            }
            h.maybe(d.source);
            h.all(&d.goods);
            h.all(&d.through);
            h.all(&[d.idle]);
            h.all(&d.need);
            h.num(d.born.0 as usize);
            h.num(d.born.1);
        }
        for c in &self.columns {
            for v in [c.side, c.from, c.to, c.at, c.hex] {
                h.num(v);
            }
            let leg = match c.leg {
                Leg::Loading(t) => [0.0, t],
                Leg::Out => [1.0, 0.0],
                Leg::Unloading(t) => [2.0, t],
                Leg::Back => [3.0, 0.0],
            };
            h.all(&leg);
            h.all(&c.cargo);
            c.way.iter().for_each(|&w| h.num(w));
            h.all(&[c.trucks, c.step, c.stuck]);
        }
        if !self.gauge.is_empty() {
            self.gauge.iter().for_each(|&g| h.num(g as usize));
            h.all(&self.relaid);
        }
        for f in &self.fields {
            for v in [f.hex, f.side, f.dummy as usize, f.found as usize] {
                h.num(v);
            }
        }
        h.all(&self.wells);
        h.all(&self.taken);
        for on in self
            .poisoned
            .iter()
            .chain(&self.auto_fleet)
            .chain(&self.auto_raids)
        {
            h.num(*on as usize);
        }
        for c in &self.captives {
            h.num(c.side);
            h.num(c.hex);
            h.all(&[c.points, c.step]);
        }
        for f in &self.freed {
            h.add(f.0);
            h.num(f.1);
            h.all(&[f.2]);
        }
        for f in &self.fleets {
            h.maybe(f.at);
            h.all(&[f.guns, f.wait]);
        }
        for s in &self.squadrons {
            for v in [s.row, s.hex, s.task as usize, s.goal, s.way.len()] {
                h.num(v);
            }
            for on in [s.in_port, s.own, s.gone] {
                h.num(on as usize);
            }
            s.way.iter().for_each(|&w| h.num(w));
            h.all(&[s.step, s.hull, s.wait, s.loads]);
        }
        let c = &self.course;
        for on in &c.done {
            h.num(*on as usize);
        }
        for side in 0..2 {
            h.num(c.wings[side]);
            h.num(c.rest[side] as usize);
            h.all(&[c.trucks_new[side], c.inflow[side]]);
        }
        for b in &c.broken {
            h.num(b.0);
            h.all(&[b.1]);
        }
        // All three are empty in a war without such events.
        c.away.iter().for_each(|&r| h.num(r));
        for m in &c.most {
            h.num(m.0);
            h.all(&[m.1]);
        }
        for e in &c.ease {
            h.num(e.0);
            h.num(e.1);
            h.all(&[e.2]);
        }
        // Only then, so that every other war keeps its number.
        if !c.takes.is_empty() || c.away_by_sea != [0.0; 2] {
            for t in &c.takes {
                h.num(t.0);
                h.num(t.1);
                h.all(&[t.2]);
            }
            h.all(&c.away_by_sea);
        }
        for f in &c.ford {
            h.num(f.0);
            h.all(&[f.1]);
        }
        for a in &c.aims {
            h.num(a.0);
            a.1.iter().for_each(|&t| h.num(t));
        }
        for b in &self.bands {
            h.num(b.row);
            h.maybe(b.cut.map(|c| c.0));
            h.all(&[b.strength, b.cut.map_or(0.0, |c| c.1)]);
        }
        // Only then, so that every other war keeps its number.
        if c.helis != [0.0; 2] {
            h.all(&c.helis);
            h.all(&self.heli_need);
            h.all(&c.saved);
            h.all(&c.carried);
            for u in &self.units {
                h.all(&[u.hospital]);
                h.maybe(u.lift.map(|l| l.0));
                h.all(&[u.lift.map_or(0.0, |l| l.1)]);
            }
        }
        if self.air_war() {
            let s = &self.skies;
            h.all(&s.flak);
            h.all(&s.mending);
            for side in 0..2 {
                h.maybe(s.target[side]);
                h.num(s.chosen[side] as usize);
            }
            for u in &self.units {
                h.all(&[u.bombed]);
            }
        }
        if self.aloft.on {
            for f in &self.aloft.fields {
                h.num(f.side);
                h.all(&[f.fit, f.wait]);
                h.all(&f.there);
                h.all(&f.plan);
            }
            for w in &self.aloft.sides {
                h.all(&w.rear);
                h.all(&w.full);
                h.all(&w.lost);
                h.num(w.tasks.len());
                for t in &w.tasks {
                    h.num(t.aim as usize);
                    h.num(t.at);
                    h.num(t.chosen as usize);
                }
            }
            h.all(&[self.aloft.front.0, self.aloft.front.1]);
        }
        for p in &self.parties {
            h.num(p.side);
            h.num(p.dump);
            h.all(&[p.wait]);
        }
        for p in &self.lost_parties {
            h.num(p.0);
            h.add(p.1);
        }
        for t in &self.plans.taken {
            h.add(*t);
        }
        for p in &self.plans.purpose {
            h.num(p.take.len());
            for &t in &p.take {
                h.num(t);
            }
        }
        for (hex, level) in self.forts.iter().enumerate().filter(|f| *f.1 > 0.0) {
            h.num(hex);
            h.all(&[*level]);
        }
        // Only then, so that every other war keeps its number.
        if self.has_streets() {
            for q in &self.quarters {
                h.num(q.by);
                h.all(&[q.grip, q.rubble]);
            }
        }
        if self.hearts.on() {
            h.all(&self.hearts.support);
            h.all(&self.hearts.harm);
            h.all(&[self.hearts.patience, self.hearts.lost]);
        }
        if self.has_wild() {
            h.all(&self.crops);
            for j in &self.jams {
                h.num(j.0);
                h.all(&[j.1]);
            }
        }
        for f in &self.forming {
            h.num(f.0 as usize);
            h.num(f.1);
            h.all(&[f.2]);
        }
        for side in 0..2 {
            h.num(self.plans.ahead[side] as usize);
            h.add(self.plans.since[side]);
            h.add(self.without[side]);
        }
        for b in &self.battles {
            h.num(b.hex);
            h.num(b.side);
            h.add(b.rounds);
            h.all(&[b.wait]);
        }
        h.0
    }
}
