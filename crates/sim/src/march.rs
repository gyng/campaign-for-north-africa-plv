//! Moving: effort, fuel, wear, and who gets in the way.
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::map::Terrain;
use crate::path;
use crate::unit::*;
use crate::weather::Sky;

/// Effort to go from one hex to the next, and the wear on a vehicle. `None` is no way. [8.37]
pub fn step_cost(g: &Game, gait: Gait, a: usize, b: usize) -> Option<(f32, f32)> {
    let map = &g.map;
    let t = map.terrain[b];
    let wheels = gait == Gait::Wheels;
    let ice = g.frozen(b);
    if t == Terrain::Sea && !ice {
        return None;
    }
    let (r, way) = (rules(), &rules().way);
    let row = &r.terrain[t as usize];
    let bit = 1u8 << map.grid.side(a, b)?;
    let sky = g.sky_at(b);
    let whole = !g.broken(a) && !g.broken(b);
    let road = whole && map.road[a] & bit != 0;
    let track = (whole && map.track[a] & bit != 0) || (road && sky == Sky::Rain);
    let cliff = t == Terrain::Cliff && map.terrain[a] != Terrain::Cliff;
    let storm = match sky {
        Sky::Storm => r.weather.storm_cost,
        Sky::Rain => r.weather.rain_cost,
        _ => 1.0,
    };
    let extra = match (cliff, road && !track) {
        (false, _) => 0.0,
        (true, true) => way.cliff_extra,
        (true, false) if wheels => way.cliff_track,
        (true, false) => way.cliff_extra,
    };
    let (cost, wear) = if road && !track {
        (
            if wheels {
                way.road_motor
            } else {
                way.road_foot
            },
            way.road_wear,
        )
    } else if track {
        (
            if wheels {
                way.track_motor
            } else {
                way.track_foot
            },
            row.wear * way.track_wear,
        )
    } else {
        // A wadi in flood lets nobody over without a road. [29.55]
        let cost = match (wheels, ice) {
            (true, false) => g.course.ford(t as usize).unwrap_or(row.motor),
            (false, false) => row.foot,
            (true, true) => r.ice.motor,
            (false, true) => r.ice.foot,
        };
        if cost <= 0.0 || (t == Terrain::Wadi && sky == Sky::Rain) {
            return None;
        }
        let cost = if gait == Gait::Skis {
            cost.min(way.ski)
        } else {
            cost
        };
        (cost, row.wear)
    };
    Some(((cost + extra) * storm, wear))
}

impl Game {
    /// Looks at every step once, so finding a way does not have to.
    pub(crate) fn price_steps(&mut self) {
        // Heat makes nothing slower, so only rain and storms are other ground.
        if self.priced == Some(self.ground_mark()) {
            return;
        }
        self.priced = Some(self.ground_mark());
        let grid = self.map.grid;
        self.steps = [Gait::Foot, Gait::Wheels, Gait::Skis].map(|gait| {
            // Only a country with snow needs the third.
            if gait == Gait::Skis && rules().way.ski <= 0.0 {
                return vec![];
            }
            let one = |h: usize, n: Option<usize>| n.and_then(|n| step_cost(self, gait, h, n));
            (0..grid.len())
                .flat_map(|h| grid.around(h).map(|n| one(h, n).map_or(f32::MAX, |c| c.0)))
                .collect()
        });
    }
    /// Changes when the weather changes what a step costs.
    pub(crate) fn ground_mark(&self) -> usize {
        let sky = match self.sky {
            Sky::Normal | Sky::Hot => 0,
            sky => sky as usize * 4 + self.sky_region,
        };
        sky + if self.winter() { 100 } else { 0 } + self.course.breaks * 1000
    }
    /// Whether the ice of this country bears an army by now.
    pub fn winter(&self) -> bool {
        let from = rules().ice.from;
        from > 0 && self.stage() >= from
    }
    /// Water that an army can walk over.
    pub fn frozen(&self, h: usize) -> bool {
        self.winter() && self.map.shallow.get(h) == Some(&true)
    }
    /// Where troops can stand: on land, or on ice.
    pub fn firm(&self, h: usize) -> bool {
        self.map.is_land(h) || self.frozen(h)
    }
    pub(crate) fn price(&self, gait: Gait, a: usize, side: usize) -> Option<f32> {
        Some(self.steps[gait as usize][a * 6 + side]).filter(|&c| c < f32::MAX)
    }

    /// The way a unit would take. It goes round enemies it knows of, unless it is sent at one.
    pub fn route(&self, u: usize, from: usize, to: usize) -> Option<Vec<usize>> {
        let unit = &self.units[u];
        let (gait, side) = (unit.gait(), unit.side);
        let mined = self.mine_map(side);
        path::find(&self.map.grid, from, to, 0.5, |a, b, way| {
            let cost = self.price(gait, a, way)?;
            if self.barred(b, side) {
                return None;
            }
            if b != to && self.known[side][b] {
                return None;
            }
            let mines = if mined.get(b) == Some(&true) {
                self.feared(unit, b)
            } else {
                0.0
            };
            // Slipping past an enemy costs more than going round.
            Some(
                cost + mines
                    + if b != to && self.near_known[side][b] {
                        3.0
                    } else {
                        0.0
                    },
            )
        })
    }

    pub(crate) fn march(&mut self, u: usize) {
        let r = rules();
        let stage = r.time.stage_secs;
        let ease = if self.helped(self.units[u].side) {
            r.handicap.rest
        } else {
            0.0
        };
        let unit = &mut self.units[u];
        unit.effort = (unit.effort - unit.allowance() * DT / stage).max(0.0);
        unit.still += DT;
        unit.hot = (unit.hot - DT).max(0.0);
        unit.slide = (unit.slide - DT).max(0.0);
        if unit.cohesion <= r.effort.broken {
            unit.halt();
            unit.state = State::Broken;
            // It comes back from this only by resting.
        }
        if unit.still > 4.0 && unit.cohesion < 0.0 && unit.fed {
            unit.cohesion = (unit.cohesion
                + r.effort.rest * (1.0 + unit.gift(|t| t.rest) + ease) * DT / stage)
                .min(0.0);
        }
        if unit.state == State::Broken {
            if unit.cohesion > r.effort.broken + 4.0 {
                unit.state = State::Resting;
            }
            return;
        }
        // Until the helicopters have taken all of it.
        if unit.lift.is_some() {
            unit.state = State::Waiting;
            return;
        }
        if !unit.train.is_empty() {
            return if self.units[u].under() {
                self.creep(u)
            } else if self.afloat(u) {
                self.voyage(u)
            } else {
                self.ride(u)
            };
        }
        if let Some(order) = &mut unit.order {
            order.wait -= DT;
            unit.state = State::Waiting;
            if order.wait > 0.0 && unit.way.is_empty() {
                return;
            }
            if order.wait <= 0.0 {
                let to = order.to;
                if unit.step == 0.0
                    && (self.embark(u, to) || self.board(u, to) || self.burrow(u, to))
                {
                    return;
                }
                let unit = &mut self.units[u];
                unit.order = None;
                // Finish the step already begun, so nothing jumps back.
                let (from, next) = (
                    unit.hex,
                    unit.way.last().copied().filter(|_| unit.step > 0.0),
                );
                let begun = next
                    .filter(|&n| n != to || self.units_on(n, 1 - self.units[u].side).is_empty());
                let way = self.route(u, begun.unwrap_or(from), to);
                let unit = &mut self.units[u];
                unit.goal = way.as_ref().map(|_| to);
                unit.joining &= way.is_some();
                unit.way = way.unwrap_or_default();
                unit.way.reverse();
                if begun.is_none() {
                    unit.way.pop();
                    unit.step = 0.0;
                }
            }
        }
        self.walk(u);
    }

    fn walk(&mut self, u: usize) {
        let r = rules();
        let unit = &self.units[u];
        let (side, hex) = (unit.side, unit.hex);
        let Some(&next) = unit.way.last() else {
            let state = if unit.hot > 0.0 {
                State::Defending
            } else {
                State::Resting
            };
            let unit = &mut self.units[u];
            unit.state = state;
            unit.goal = None;
            // Its division may have moved on, or it came here by train.
            if unit.joining && !self.merge(u) {
                let parent = self.units[u].parent.filter(|&p| !self.units[p].gone);
                let to = parent.map(|p| self.units[p].hex);
                let unit = &mut self.units[u];
                unit.joining = to.is_some();
                unit.order = to.map(|to| Order { to, wait: 1.0 });
                return;
            }
            // On to the next place it was told of.
            let unit = &mut self.units[u];
            if !unit.gone && !unit.then.is_empty() {
                let to = unit.then.remove(0);
                unit.order = Some(Order { to, wait: 0.5 });
            }
            return;
        };
        if self.enemy_on(next, side) {
            if unit.goal == Some(next) && unit.wild() {
                // As close as it dares.
                self.units[u].halt();
                return;
            }
            if unit.goal == Some(next) {
                self.units[u].state = State::Attacking;
                self.units[u].step = 0.0;
                return;
            }
            // Somebody new is in the way. Look for another road.
            if let Some(to) = unit.goal {
                self.units[u].step = 0.0;
                self.units[u].way.clear();
                self.units[u].order = Some(Order { to, wait: 1.0 });
            }
            return;
        }
        let last = unit.way.len() == 1;
        // Who comes back to its division takes no room of its own.
        let home = unit.joining && unit.parent.is_some_and(|p| self.units[p].hex == next);
        if last && !home && !self.room(next, side, unit.size, u) {
            self.units[u].stand();
            return;
        }
        let Some((cost, wear)) = step_cost(self, unit.gait(), hex, next) else {
            // The weather shut the way.
            let to = unit.goal.unwrap_or(hex);
            let unit = &mut self.units[u];
            unit.way.clear();
            unit.step = 0.0;
            unit.order = Some(Order { to, wait: 3.0 });
            return;
        };
        let cost = cost + self.through(unit, next);
        let leaving = unit.step == 0.0 && !self.has_wild() && self.enemy_near(hex, side);
        let unit = &mut self.units[u];
        if unit.wheels() && unit.stock[FUEL] <= 0.0 {
            unit.state = State::NoFuel;
            return;
        }
        if unit.wheels() && unit.stock[WATER] <= 0.0 {
            unit.state = State::NoWater;
            return;
        }
        if leaving {
            let locked = unit.hot > 0.0;
            unit.spend(if locked {
                r.effort.engaged
            } else {
                r.effort.break_off
            });
        }
        unit.state = State::Moving;
        let pushed = unit.pace == Pace::Push && (!unit.italian || unit.fed);
        let mut pace = match (pushed, unit.wheels()) {
            (true, true) => r.effort.push,
            (true, false) => r.effort.push_foot,
            _ => r.effort.march,
        };
        // On the march it never spends what it has not got.
        if !pushed && unit.effort >= unit.allowance() * 0.98 {
            pace *= r.effort.tired;
        }
        let effort =
            (unit.allowance() * pace * DT / r.time.stage_secs).min((1.0 - unit.step) * cost);
        unit.spend(effort);
        unit.stock[FUEL] = (unit.stock[FUEL] - effort * unit.thirst()).max(0.0);
        unit.step += effort / cost;
        if unit.step < 0.9999 {
            return;
        }
        unit.step = 0.0;
        unit.way.pop();
        unit.hex = next;
        unit.from = next;
        // Wear [21.0]
        let hot = if self.sky == Sky::Hot || self.sky_at(next) == Sky::Storm {
            r.weather.hot_wear
        } else {
            1.0
        };
        let unit = &mut self.units[u];
        let lost =
            unit.force[TANKS] * (wear * r.wear.rate * r.tanks[unit.tank].wear * hot).min(0.2);
        unit.force[TANKS] -= lost;
        unit.broken += lost;
        self.tread(u);
        self.enter(u);
    }

    /// What happens when a unit comes into a hex: it takes the town, the dump and any trucks.
    pub(crate) fn enter(&mut self, u: usize) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        if self.units[u].wild() {
            if self.units[u].joining {
                self.merge(u);
            }
            return;
        }
        self.overrun(hex, side);
        if self.units[u].joining && self.merge(u) {
            return;
        }
        if let Some(t) = self.map.town(hex) {
            self.seize(t, side);
        }
    }
    /// A town changes hands, unless it is that side's already.
    pub(crate) fn seize(&mut self, t: usize, side: usize) {
        if self.owner[t] == side || self.bare_field(t) {
            return;
        }
        self.owner[t] = side;
        self.changed_hands(t);
        let hex = self.map.towns[t].hex;
        self.tell(What::TownTaken, 2, hex, t as f32, side as f32);
        self.take_port(t, side);
    }

    /// Room for one more on this hex. Units pass through each other, but cannot all stop there. [9.0]
    pub fn room(&self, hex: usize, side: usize, size: f32, but: usize) -> bool {
        let limit = if self
            .map
            .town(hex)
            .is_some_and(|t| self.map.towns[t].size > 2)
        {
            12.0
        } else {
            6.0
        };
        let there: f32 = self
            .units
            .iter()
            .enumerate()
            .filter(|(i, v)| *i != but && !v.gone && v.side == side && v.hex == hex)
            .map(|(_, v)| v.size)
            .sum();
        there + size <= limit
    }
}

impl Game {
    /// Effort for one step, for a forecast.
    pub fn step_effort(&self, gait: Gait, a: usize, b: usize) -> f32 {
        step_cost(self, gait, a, b).map_or(0.0, |c| c.0)
    }
}
