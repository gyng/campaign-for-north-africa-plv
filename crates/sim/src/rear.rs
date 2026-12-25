//! What goes on behind the front: wells that run dry, prisoners on their way out, and new divisions in training.
//! All of it looks after itself. [17.3, 28.0, 52.0]
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::unit::*;
use crate::weather::Sky;

/// Prisoners on the march to the rear of the side that took them.
#[derive(Clone, Debug)]
pub struct Captives {
    /// Whose prisoners they are.
    pub side: usize,
    pub hex: usize,
    pub points: f32,
    /// How far they are on their way to the next hex, 0 to 1.
    pub step: f32,
}

impl Game {
    /// Tons of water that a town's well can hold. The big cities have the Nile, or the mains.
    pub fn well_room(&self, t: usize) -> Option<f32> {
        let town = &self.map.towns[t];
        (town.size < 3).then(|| {
            rules().rear.well * (1.0 + town.size as f32) * if town.oasis { 4.0 } else { 1.0 }
        })
    }
    /// Lets a unit in a town drink. Gives what it got.
    pub(crate) fn drink(&mut self, t: usize, want: f32) -> f32 {
        if self.poisoned[t] || self.course.dry.contains(&t) {
            return 0.0;
        }
        if self.well_room(t).is_none() {
            return want;
        }
        let got = want.min(self.wells[t]);
        self.wells[t] -= got;
        got
    }
    pub(crate) fn fill_wells(&mut self, part: f32) {
        for t in 0..self.wells.len() {
            let Some(room) = self.well_room(t) else {
                continue;
            };
            // One good rain fills them all. [29.53]
            let rain = if self.sky_at(self.map.towns[t].hex) == Sky::Rain {
                1.0
            } else {
                0.0
            };
            let more = room * (rules().rear.refill + rain) * part;
            self.wells[t] = (self.wells[t] + more).min(room);
        }
    }

    /// Those who gave up. Only infantry points count. [28.11]
    pub(crate) fn capture(&mut self, u: usize) {
        let unit = &self.units[u];
        let (hex, side, points) = (unit.hex, 1 - unit.side, unit.force[MEN]);
        if points < 0.5 {
            return;
        }
        self.taken[side] += points;
        match self
            .captives
            .iter_mut()
            .find(|c| c.side == side && c.hex == hex)
        {
            Some(c) => c.points += points,
            None => self.captives.push(Captives {
                side,
                hex,
                points,
                step: 0.0,
            }),
        }
    }
    /// Prisoners walk to the nearest end of their captors' road, and eat on the way. [28.13 to 28.23]
    pub(crate) fn herd(&mut self, part: f32) {
        let r = &rules().rear;
        for i in 0..self.captives.len() {
            let c = self.captives[i].clone();
            let foe = 1 - c.side;
            // Their own people are here, and no guard is.
            if self.enemy_on(c.hex, c.side)
                || (self.enemy_near(c.hex, c.side) && !self.enemy_on(c.hex, foe))
            {
                self.freed.push((self.stage() + r.back, foe, c.points));
                self.tell(What::Freed, 2, c.hex, c.points, foe as f32);
                self.captives[i].points = 0.0;
                continue;
            }
            let near = (0..self.dumps.len())
                .filter(|&d| !self.dumps[d].gone && self.dumps[d].side == c.side)
                .min_by_key(|&d| (self.map.grid.distance(self.dumps[d].hex, c.hex), d));
            if let Some(d) = near {
                let goods = &mut self.dumps[d].goods;
                goods[STORES] = (goods[STORES] - c.points * r.feed * part).max(0.0);
            }
            let home = &self.home[c.side];
            if home[c.hex] <= 0.0 {
                self.captives[i].points = 0.0;
                continue;
            }
            let step = c.step + r.walk * part;
            let next = self.map.grid.around(c.hex).into_iter().flatten();
            let next = next.min_by(|&a, &b| home[a].total_cmp(&home[b]).then(a.cmp(&b)));
            if let Some(n) = next.filter(|_| step >= 1.0) {
                // They stand still when the enemy is in the way.
                let hex = if self.enemy_on(n, c.side) { c.hex } else { n };
                (self.captives[i].hex, self.captives[i].step) = (hex, 0.0);
            } else {
                self.captives[i].step = step;
            }
        }
        self.captives.retain(|c| c.points > 0.0);
    }
    /// Those who were freed go back to the divisions that need men most.
    pub(crate) fn welcome_back(&mut self, stage: u32) {
        let (due, later): (Vec<_>, Vec<_>) = self.freed.iter().copied().partition(|f| f.0 <= stage);
        self.freed = later;
        for (_, side, points) in due {
            let mut left = points;
            while left > 0.1 {
                let short = |u: &Unit| u.full[MEN] - u.force[MEN];
                let to = (0..self.units.len())
                    .filter(|&u| {
                        let v = &self.units[u];
                        !v.gone && !v.fake && v.side == side && v.dump.is_some() && short(v) > 0.1
                    })
                    .max_by(|&a, &b| {
                        short(&self.units[a])
                            .total_cmp(&short(&self.units[b]))
                            .then(b.cmp(&a))
                    });
                let Some(u) = to else { break };
                let more = short(&self.units[u]).min(left);
                self.units[u].force[MEN] += more;
                left -= more;
            }
        }
    }

    /// Whether a unit can train here: a big town of its own, far from the enemy. [17.32]
    pub fn can_train(&self, u: usize) -> bool {
        let unit = &self.units[u];
        let town = self.map.town(unit.hex);
        unit.green > 0.0
            && town.is_some_and(|t| self.map.towns[t].size > 2 && self.owner[t] == unit.side)
    }
    /// Six stages of rest there raise its morale by a point. [17.34]
    pub(crate) fn train(&mut self, part: f32) {
        for u in 0..self.units.len() {
            if self.units[u].gone || !self.can_train(u) || self.units[u].still < 5.0 {
                continue;
            }
            let more = (part / rules().rear.train).min(self.units[u].green);
            let unit = &mut self.units[u];
            unit.green -= more;
            unit.morale += more;
            if unit.green <= 0.001 {
                unit.green = 0.0;
                let (hex, side) = (unit.hex, unit.side);
                self.tell(What::Trained, side, hex, u as f32, 0.0);
            }
        }
    }
}
