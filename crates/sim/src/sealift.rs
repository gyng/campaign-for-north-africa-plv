//! Troops that go by sea: out of a port of their own, and ashore at another or over a beach. It is an order like any
//! march, to a place where ships can land. A theatre that leaves `pace` at 0 has none of this. new
use crate::data::*;
use crate::game::Game;
use crate::map::Terrain;
use crate::path;
use crate::supply::{Base, Dump};
use crate::unit::*;

/// Hexes from a landing within which a dump that ships or trains fill makes a new one on the beach needless.
const DUMP_NEAR: i32 = 3;
/// What the first ships put on a beach beside the troops: shares of a stage's landings, as fuel, ammunition and stores.
const FIRST: [f32; 3] = [0.3, 0.5, 0.3];

impl Game {
    pub(crate) fn sea(&self, h: usize) -> bool {
        self.map.terrain[h] == Terrain::Sea && !self.frozen(h)
    }
    /// Whether a unit is on a ship, or in a port about to leave on one.
    pub fn afloat(&self, u: usize) -> bool {
        let unit = &self.units[u];
        self.sea(unit.hex) || unit.train.last().is_some_and(|&h| self.sea(h))
    }
    /// Whether this side's ships can put troops ashore at a place.
    pub fn landing(&self, side: usize, hex: usize) -> bool {
        let own = |t: usize| self.owner[t] == side && self.map.towns[t].port > 0.0;
        self.map.town(hex).is_some_and(own)
            || rules()
                .sealift
                .beaches
                .iter()
                .any(|b| self.map.place(b) == hex)
    }
    pub(crate) fn has_ships(&self, side: usize) -> bool {
        let r = &rules().sealift;
        r.pace[side] > 0.0 && self.stage() >= r.from[side]
    }
    /// The next step to a place on another island: over the water if the unit can sail, and else to the port with the
    /// shortest way there. It is for the computer.
    pub(crate) fn crosses(&self, u: usize, to: usize) -> Option<usize> {
        let (side, from) = (self.units[u].side, self.units[u].hex);
        if !self.map.apart(from, to) || !self.has_ships(side) {
            return None;
        }
        let beaches = rules().sealift.beaches.iter().map(|b| self.map.place(b));
        let ashore: Vec<usize> = beaches
            .chain([to])
            .filter(|&h| !self.map.apart(h, to) && self.landing(side, h))
            .collect();
        // Rather not into the guns.
        let shore = |&h: &usize| (self.enemy_on(h, side), self.map.grid.distance(from, h), h);
        let beach = ashore.iter().copied().min_by_key(shore)?;
        if self.by_sea(u, beach).is_some() {
            return Some(beach);
        }
        let port = |t: &usize| {
            let town = &self.map.towns[*t];
            self.owner[*t] == side && town.port > 0.0 && !self.map.apart(from, town.hex)
        };
        (0..self.owner.len())
            .filter(port)
            .map(|t| self.map.towns[t].hex)
            .filter(|&h| !self.enemy_near(h, side))
            .min_by_key(|&h| (self.map.grid.distance(h, beach), h))
    }
    /// The way by sea from where a unit stands, if it is in a port of its own or already on board.
    pub(crate) fn by_sea(&self, u: usize, to: usize) -> Option<Vec<usize>> {
        let r = &rules().sealift;
        let unit = &self.units[u];
        let (side, from) = (unit.side, unit.hex);
        if !self.has_ships(side) {
            return None;
        }
        let quay = |t: usize| self.owner[t] == side && self.map.towns[t].port > 0.0;
        let in_port = self.map.town(from).is_some_and(quay)
            && !self.enemy_near(from, side)
            && self.map.grid.distance(from, to) >= r.least;
        if !(in_port || self.sea(from)) || !self.landing(side, to) {
            return None;
        }
        let mut way = path::find(&self.map.grid, from, to, 1.0, |_, b, _| {
            (b == to || self.sea(b)).then_some(1.0)
        })?;
        way.reverse();
        way.pop();
        Some(way).filter(|w| w.len() > 1)
    }
    /// The hexes a unit would sail through, its own first, and how many stages that takes. None where it would go by land.
    pub fn sailing(&self, u: usize, to: usize) -> Option<(Vec<usize>, f32)> {
        let unit = &self.units[u];
        let own = |t: usize| self.owner[t] == unit.side;
        if !self.sea(unit.hex)
            && self.map.town(to).is_some_and(own)
            && self.route(u, unit.hex, to).is_some()
        {
            return None;
        }
        let mut way = self.by_sea(u, to)?;
        way.push(unit.hex);
        way.reverse();
        let stages = (way.len() - 1) as f32 / rules().sealift.pace[unit.side];
        Some((way, stages))
    }
    /// Puts a unit on ships, if that is how it gets there. When they are all at sea it waits for them.
    pub(crate) fn embark(&mut self, u: usize, to: usize) -> bool {
        let Some(way) = self.by_sea(u, to) else {
            return false;
        };
        let (side, size) = (self.units[u].side, self.units[u].size);
        // Between two ports of its own the train will do, where there is one.
        let own = self.map.town(to).is_some_and(|t| self.owner[t] == side);
        if own && !self.sea(self.units[u].hex) && self.board(u, to) {
            return true;
        }
        let out: f32 = (0..self.units.len())
            .filter(|&o| o != u && !self.units[o].gone && self.units[o].side == side)
            .filter(|&o| self.afloat(o))
            .map(|o| self.units[o].size)
            .sum();
        let unit = &mut self.units[u];
        if out > 0.0 && out + size > rules().sealift.room {
            unit.order = Some(Order { to, wait: 3.0 });
            return true;
        }
        unit.stand();
        unit.order = None;
        unit.train = way;
        unit.goal = Some(to);
        true
    }
    /// One tick on board.
    pub(crate) fn voyage(&mut self, u: usize) {
        let r = rules();
        let side = self.units[u].side;
        // A new order while at sea: to another beach, or somewhere to go once ashore.
        if let Some(order) = self.units[u].order.take() {
            if let Some(way) = self.by_sea(u, order.to) {
                let unit = &mut self.units[u];
                (unit.train, unit.goal, unit.step) = (way, Some(order.to), 0.0);
                unit.then.clear();
            } else {
                self.units[u].then = vec![order.to];
            }
        }
        let Some(&next) = self.units[u].train.last() else {
            return;
        };
        let unit = &mut self.units[u];
        unit.state = State::Moving;
        unit.still = 0.0;
        unit.step += r.sealift.pace[side] * DT / r.time.stage_secs;
        if unit.step < 1.0 {
            return;
        }
        let mut next = next;
        if !self.sea(next) && self.enemy_on(next, side) {
            // Not into the guns: over the nearest beach that is free, or it lies off the coast until one is.
            let near = self.map.grid.around(self.units[u].hex).into_iter();
            let free = near
                .flatten()
                .find(|&h| self.map.is_land(h) && !self.enemy_on(h, side));
            let unit = &mut self.units[u];
            let Some(free) = free else {
                unit.step = 1.0;
                return;
            };
            // On to where it was sent, by land.
            unit.then.insert(0, next);
            next = free;
            unit.train = vec![free];
        }
        let unit = &mut self.units[u];
        unit.step = 0.0;
        (unit.hex, unit.from) = (next, next);
        unit.train.pop();
        if unit.train.is_empty() {
            unit.stand();
            self.beach(u);
        } else {
            self.run_past(u);
        }
    }
    /// Ashore. Ships go on feeding a beach until there is a port.
    fn beach(&mut self, u: usize) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        self.enter(u);
        let near = self.dumps.iter().any(|d| {
            !d.gone
                && d.side == side
                && d.base != Base::Field
                && self.map.grid.distance(d.hex, hex) <= DUMP_NEAR
        });
        if near {
            return;
        }
        let mut dump = Dump::new(hex, side, Base::Beach, self.map.town(hex));
        for (have, share) in dump.goods.iter_mut().zip(FIRST) {
            *have = rules().supply.beach * share;
        }
        self.dumps.push(dump);
        self.link(side);
    }
    /// The town by the sea that a unit's orders name, while the enemy has it and ships can take the unit there. It is
    /// for the computer.
    pub(crate) fn sails_for(&self, u: usize) -> Option<usize> {
        if !self.has_ships(self.units[u].side) {
            return None;
        }
        let t = rules().units[self.units[u].row].aim?;
        let hex = self.map.towns[t].hex;
        let theirs = self.owner[t] != self.units[u].side;
        (theirs && (self.afloat(u) || self.by_sea(u, hex).is_some())).then_some(hex)
    }
}
