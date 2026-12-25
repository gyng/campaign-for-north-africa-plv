//! Railways that change hands. Trains need the gauge of their own country, so whoever advances has to relay the line
//! behind the front, a few hexes in each stage. And units that the enemy has shut in, whom no train or truck reaches.
//! A theatre that leaves `relay` at 0 has none of this.
use crate::data::*;
use crate::game::Game;
use crate::supply::{Base, Dump};

/// A railway on which nobody can run a train.
const NOBODY: u8 = 2;

impl Game {
    fn relays(&self) -> bool {
        rules().rail.relay.iter().any(|&r| r > 0.0)
    }
    /// Whose country a hex is in: that of the side that holds the nearest town.
    pub(crate) fn country(&self, hex: usize) -> u8 {
        let near = (0..self.map.towns.len())
            .min_by_key(|&t| self.map.grid.distance(self.map.towns[t].hex, hex));
        near.map_or(NOBODY, |t| self.owner[t] as u8)
    }
    /// Whether the unit closest to a hex is one of this side. Towns do not count: an advance passes many by.
    fn behind(&self, hex: usize, side: usize) -> bool {
        let near = self
            .units
            .iter()
            .filter(|u| !u.gone)
            .min_by_key(|u| self.map.grid.distance(u.hex, hex));
        near.is_some_and(|u| u.side == side)
    }
    /// At the start each side can use the lines in its own country.
    pub(crate) fn lay_rails(&mut self) {
        if !self.relays() {
            return;
        }
        self.gauge = (0..self.map.grid.len())
            .map(|h| {
                if self.map.rail[h] != 0 {
                    self.country(h)
                } else {
                    NOBODY
                }
            })
            .collect();
        self.trains(0.0);
    }

    /// Hexes joined to this one by railway.
    pub(crate) fn down_the_line(&self, hex: usize) -> impl Iterator<Item = usize> + use<> {
        let bits = self.map.rail[hex];
        let near = self.map.grid.around(hex).into_iter().enumerate();
        near.filter_map(move |(side, n)| n.filter(|_| bits & (1 << side) != 0))
    }
    /// Every hex that a train of this side can reach from where its goods come in.
    fn run(&self, side: usize) -> Vec<bool> {
        let mut seen = vec![false; self.map.grid.len()];
        let good = |h: usize| {
            self.gauge[h] == side as u8
                && !self.shut(h, side)
                && !self.cut_off(h, side)
                && !self.broken(h)
        };
        let from = self
            .dumps
            .iter()
            .filter(|d| !d.gone && d.side == side)
            .filter(|d| d.base == Base::Edge || rules().rail.ports && d.base == Base::Port);
        let mut open: Vec<usize> = from.map(|d| d.hex).filter(|&h| good(h)).collect();
        for &h in &open {
            seen[h] = true;
        }
        while let Some(h) = open.pop() {
            for n in self.down_the_line(h) {
                if !seen[n] && good(n) {
                    seen[n] = true;
                    open.push(n);
                }
            }
        }
        seen
    }

    /// Relays the lines behind the front, and opens a railhead at each station that trains reach.
    pub(crate) fn trains(&mut self, secs: f32) {
        if !self.relays() {
            return;
        }
        let r = rules();
        for side in 0..2 {
            let mut run = self.run(side);
            self.relaid[side] += r.rail.relay[side] * secs / r.time.stage_secs;
            while self.relaid[side] >= 1.0 {
                self.relaid[side] -= 1.0;
                let ends: Vec<usize> = (0..run.len())
                    .filter(|&h| run[h])
                    .flat_map(|h| self.down_the_line(h))
                    .filter(|&n| {
                        !run[n]
                            && self.gauge[n] != side as u8
                            && !self.shut(n, side)
                            && self.behind(n, side)
                    })
                    .collect();
                for h in ends {
                    self.gauge[h] = side as u8;
                }
                run = self.run(side);
            }
            for d in self.dumps.iter_mut().filter(|d| !d.gone && d.side == side) {
                let there = d.town.is_some() && run[d.hex];
                d.base = match d.base {
                    Base::Field if there => Base::Railhead,
                    Base::Railhead if !there => Base::Field,
                    base => base,
                };
            }
            for t in 0..self.map.towns.len() {
                let (hex, size) = (self.map.towns[t].hex, self.map.towns[t].size);
                let mine = self.owner[t] == side && run[hex] && size >= r.rail.station;
                if mine && !self.dumps.iter().any(|d| !d.gone && d.hex == hex) {
                    self.dumps
                        .push(Dump::new(hex, side, Base::Railhead, Some(t)));
                }
            }
        }
    }

    /// Tons that trains bring to a railhead in a stage. Where lines are relaid, a side has only so many trains, and
    /// they go where the need is.
    pub(crate) fn by_train(&self, d: usize) -> f32 {
        let r = rules();
        let side = self.dumps[d].side;
        if !self.relays() {
            return r.supply.rail * r.supply.trains[side];
        }
        let asks = |d: &Dump| d.through.iter().sum::<f32>() + 20.0;
        let all: f32 = self
            .dumps
            .iter()
            .filter(|d| !d.gone && d.side == side && d.base == Base::Railhead)
            .map(asks)
            .sum();
        (r.rail.trains[side] * asks(&self.dumps[d]) / all).min(r.supply.rail)
    }

    /// Finds the units that are shut in. They lose heart, and get no rest that is worth the name.
    pub(crate) fn ring(&mut self, secs: f32) {
        let r = rules();
        let part = secs / r.time.stage_secs;
        for side in 0..2 {
            if r.weather.frost[side] > 0.0 {
                for u in 0..self.units.len() {
                    let unit = &self.units[u];
                    let cold = self.sky_at(unit.hex) == crate::weather::Sky::Storm;
                    if cold && !unit.gone && unit.side == side && self.map.town(unit.hex).is_none()
                    {
                        self.units[u].cohesion -= r.weather.frost[side] * part;
                    }
                }
            }
            if r.supply.ringed <= 0.0 {
                continue;
            }
            let shut = self.all_shut(side);
            let home = r.place.ends[side].split(' ').map(|e| self.map.place(e));
            let fed = |b: Base| matches!(b, Base::Edge | Base::Depot | Base::Port | Base::Beach);
            let bases = self
                .dumps
                .iter()
                .filter(|d| !d.gone && d.side == side && fed(d.base))
                .map(|d| d.hex);
            let mut open: Vec<usize> = bases.chain(home).filter(|&h| !shut[h]).collect();
            let mut free = vec![false; self.map.grid.len()];
            for &h in &open {
                free[h] = true;
            }
            while let Some(h) = open.pop() {
                for n in self.joined(h) {
                    if !free[n] && self.firm(n) && !shut[n] {
                        free[n] = true;
                        open.push(n);
                    }
                }
            }
            for i in 0..self.units.len() {
                let hex = self.units[i].hex;
                let ringed = !free[hex] && self.firm(hex);
                let u = &mut self.units[i];
                if u.gone || u.side != side {
                    continue;
                }
                u.ringed = ringed;
                if u.ringed {
                    u.cohesion -= r.supply.ringed * part;
                }
            }
        }
    }
}
