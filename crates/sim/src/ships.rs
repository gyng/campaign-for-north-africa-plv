//! Ships from Italy, Tripoli's long road, the Commonwealth's railway, and the ports. [55.0, 56.0, 57.0]
use crate::air::Mission;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::supply::{Base, Dump};
use crate::weather::Sky;

impl Game {
    /// Tons that will sail this week. [56.5]
    pub(crate) fn sail(&mut self) {
        if !rules().place.fleet {
            return;
        }
        let s = self.scene();
        let week = self.stage() / rules().time.week;
        let row = s.turns.iter().rposition(|&t| t <= week).unwrap_or(0);
        let die = self.rng.below(6) as f32 + 1.0;
        self.at_sea = (s.fixed[row] + s.roll[row] * die) * rules().ships.landed;
        self.plan_ships();
    }

    /// Whether ships from Italy can put into a town. Without a dump there, what they land would be lost.
    pub(crate) fn quays(&self, t: usize) -> bool {
        let town = &self.map.towns[t];
        let base = |d: &Dump| !d.gone && d.side == 0 && d.hex == town.hex && d.base == Base::Port;
        self.owner[t] == 0 && town.port > 0.0 && self.dumps.iter().any(base)
    }

    /// Ports the Axis can use, and the share of ships each gets if the staff decide.
    pub(crate) fn plan_ships(&mut self) {
        let open = |g: &Game, t: usize| g.quays(t) && g.map.towns[t].size < 4;
        for t in 0..self.ship_to.len() {
            if !open(self, t) {
                self.ship_to[t] = 0.0;
            }
        }
        if !self.auto_ships {
            return;
        }
        let mut left = 1.0f32;
        let week = rules().time.week as f32;
        let mut ports: Vec<usize> = (0..self.ship_to.len()).filter(|&t| open(self, t)).collect();
        // The furthest forward first, as much as it can unload in a week.
        ports.sort_by(|&a, &b| {
            self.map.towns[b]
                .hex_x(self)
                .total_cmp(&self.map.towns[a].hex_x(self))
        });
        for t in ports {
            let town = &self.map.towns[t];
            let can = town.port * self.level[t] / town.levels.max(1.0) * week * 0.9;
            let share = (can / self.at_sea.max(1.0)).min(left);
            self.ship_to[t] = share;
            left -= share;
        }
    }

    /// East of Derna, where the Commonwealth's ships and aircraft are at home.
    pub(crate) fn is_far(&self, town: usize) -> bool {
        self.map.towns[town].hex_x(self) >= 60.0
    }
    /// Share of ships lost on the way to a port. Nearer the front is more dangerous. [41.6]
    pub fn risk(&self, town: Option<usize>) -> f32 {
        let s = &rules().ships;
        let base = match town {
            None => s.risk[0],
            Some(t) if !self.is_far(t) => s.risk[1],
            Some(_) => s.risk[2],
        };
        // Ships for Tripoli are met on the open sea, the others on the way into port.
        let wings = |side: usize| match town {
            Some(t) => self.wings_at(side, Mission::Sea, self.map.towns[t].hex),
            None => self.wings_over(side, Mission::Sea, self.lane()),
        };
        let help = (wings(1) - wings(0)) * rules().air.ships;
        (base * (1.0 + help)).clamp(0.01, 0.8)
    }

    pub(crate) fn ships_in(&mut self) {
        if !rules().place.fleet {
            return;
        }
        if self.auto_mix {
            self.mix = self.best_mix();
        }
        let mix = self.mix;
        let towns = self.ship_to.len();
        let to_ports: f32 = self.ship_to.iter().sum::<f32>().min(1.0);
        let (mut landed, mut sunk) = (0.0, 0.0);
        for t in 0..=towns {
            let port = (t < towns).then_some(t);
            let share = port.map_or(1.0 - to_ports, |t| self.ship_to[t]);
            // Each convoy is found or it is not.
            let lost = (self.risk(port) * self.rng.range(0.2, 1.8)).min(0.95);
            let mut tons = self.at_sea * share;
            if port.is_none() {
                tons = tons.min(rules().ships.tripoli);
            }
            sunk += tons * lost;
            landed += tons * (1.0 - lost);
            for (i, part) in mix.into_iter().enumerate() {
                self.quay[t][i] += tons * (1.0 - lost) * part;
            }
        }
        self.landed = [landed, sunk];
        self.tell(What::ShipsIn, 0, 0, landed, sunk);
    }

    /// Shares that match what the army is using and what the dumps are short of.
    fn best_mix(&self) -> [f32; 3] {
        let mut want = [0.0; 3];
        for d in self.dumps.iter().filter(|d| !d.gone && d.side == 0) {
            for (i, w) in want.iter_mut().enumerate() {
                *w += d.need[i] * 5.0 - d.goods[i] * 0.4;
            }
        }
        let least = want.iter().map(|w| w.max(300.0)).collect::<Vec<f32>>();
        let all: f32 = least.iter().sum();
        [least[0] / all, least[1] / all, least[2] / all]
    }

    /// Tons a stage that aircraft bring to a drop zone. With the enemy beside it they fall into the wrong hands. new
    fn dropped(&self, hex: usize, side: usize) -> f32 {
        let s = &rules().supply;
        if self.enemy_near(hex, side) {
            0.0
        } else if self.flying() {
            s.drop
        } else {
            s.drop * s.drop_bad
        }
    }

    /// Tons a stage that ships land on an open beach: few in the rain, none in a storm, and less for every wing the
    /// enemy sends against them. new
    fn landed_on(&self, hex: usize, side: usize) -> f32 {
        let r = rules();
        if self.enemy_near(hex, side) {
            return 0.0;
        }
        let sea = match self.sky {
            Sky::Storm => 0.0,
            Sky::Rain => r.supply.beach_bad,
            _ => 1.0,
        };
        let raids =
            self.wings_at(1 - side, Mission::Sea, hex) - self.wings_at(side, Mission::Sea, hex);
        let ships = self.water(side, hex);
        r.supply.beach * sea * ships * (1.0 - (raids * r.air.ships).clamp(0.0, 0.8))
    }

    /// Whether a side's ships can come to a town: on a river, not past one that the enemy holds. new
    pub(crate) fn river_open(&self, town: usize, side: usize) -> bool {
        let river = &rules().place.river;
        let key = &rules().towns[town].0;
        let Some(at) = river.iter().position(|t| t == key) else {
            return true;
        };
        let below = if side == 0 {
            &river[..at]
        } else {
            &river[at + 1..]
        };
        below.iter().all(|t| self.holds(t) == side)
    }

    /// Quays empty as fast as the cranes, the road or the railway allow. [55.1]
    pub(crate) fn unload(&mut self, secs: f32) {
        let r = rules();
        let part = secs / r.time.stage_secs;
        for d in 0..self.dumps.len() {
            let dump = &self.dumps[d];
            if dump.gone {
                continue;
            }
            let (side, room) = (dump.side, dump.room(self) - dump.goods.iter().sum::<f32>());
            let (quay, tons) = match (dump.base, dump.town) {
                (Base::Port, Some(t)) if !self.river_open(t, side) => continue,
                (Base::Port, Some(t)) => {
                    let town = &self.map.towns[t];
                    if !self.enemy_near(dump.hex, side) {
                        let most = self.course.most(t, town.levels);
                        self.level[t] = (self.level[t] + part * r.ships.mend).min(most);
                    }
                    let tons = town.port * self.level[t] / town.levels.max(1.0);
                    (Some(t), tons * self.water(side, dump.hex))
                }
                (Base::Edge, _) => (
                    Some(self.ship_to.len()),
                    r.ships.tripoli / r.time.week as f32 * self.water(side, dump.hex),
                ),
                (Base::Railhead, _) => (None, self.by_train(d)),
                (Base::Air, _) => (None, self.dropped(dump.hex, side)),
                (Base::Beach, _) => (None, self.landed_on(dump.hex, side)),
                _ => continue,
            };
            // What aircraft drop comes from inside the country.
            let inflow = if dump.base == Base::Air {
                1.0
            } else {
                self.inflow(side)
            };
            let tons = (tons * inflow * part).min(room.max(0.0));
            if side == 0 && r.place.fleet {
                let Some(q) = quay else { continue };
                // In a long war one kind of goods must not take all the room.
                let most = self.scene().one_kind;
                let fits: [f32; 4] = std::array::from_fn(|i| {
                    if most < 1.0 {
                        (self.dumps[d].room(self) * most - self.dumps[d].goods[i]).max(0.0)
                    } else {
                        f32::MAX
                    }
                });
                let there: f32 = (0..4).map(|i| self.quay[q][i].min(fits[i])).sum();
                if there > 0.0 {
                    let share = (tons / there).min(1.0);
                    for i in 0..4 {
                        let got = self.quay[q][i].min(fits[i]) * share;
                        self.quay[q][i] -= got;
                        self.dumps[d].goods[i] += got;
                    }
                }
            } else {
                // Alexandria has everything. The ships and trains bring what is short. [57.0]
                let sea = if self.dumps[d].base == Base::Port {
                    r.ships.relief
                } else {
                    1.0
                };
                let dump = &mut self.dumps[d];
                let mut gap = [0.0; 4];
                for i in 0..3 {
                    gap[i] = ((dump.through[i] * 5.0).max(500.0) - dump.goods[i]).max(0.0);
                }
                gap[FUEL] *= r.supply.fuel_in[side];
                let all: f32 = gap.iter().sum();
                if all > 0.0 {
                    let share = (tons * sea / all).min(1.0);
                    for i in 0..3 {
                        dump.goods[i] += gap[i] * share;
                    }
                }
            }
        }
    }
}

impl crate::map::Town {
    pub(crate) fn hex_x(&self, g: &Game) -> f32 {
        g.map.grid.centre(self.hex).0
    }
}
