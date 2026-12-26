//! The air war, as wings given to jobs.
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::supply::Base;
use crate::weather::Sky;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Mission {
    /// Spoils whatever the other side's wings are doing.
    Cover,
    /// Helps every fight.
    Strike,
    /// Hunts truck columns.
    Roads,
    /// Bombs the ports the enemy is using.
    Ports,
    /// Malta: guards or sinks the ships from Italy.
    Sea,
    /// Lets units see further.
    Recon,
}
pub(crate) const JOBS: [Mission; 6] = [
    Mission::Cover,
    Mission::Strike,
    Mission::Roads,
    Mission::Ports,
    Mission::Sea,
    Mission::Recon,
];
pub const MISSIONS: [&str; 6] = ["Cover", "Strikes", "Roads", "Ports", "Sea", "Recon"];

impl Game {
    /// Wings on a job, less what the enemy's cover and the weather spoil.
    /// With airfields it is what they are worth at the front. See `wings_at`.
    pub fn wings(&self, side: usize, job: Mission) -> f32 {
        if self.aloft.on {
            return self.wings_over(side, job, self.aloft.front);
        }
        let cover = self.air[1 - side][Mission::Cover as usize] as f32 * rules().air.cover;
        let grounded = if self.sky == Sky::Storm || self.sky == Sky::Rain {
            0.6
        } else {
            1.0
        };
        // Zero without an air war. See `bombing.rs`.
        let fit = 1.0 - self.skies.mending[side];
        self.air[side][job as usize] as f32 * (1.0 - cover).max(0.2) * grounded * fit
    }

    /// Shares the wings out by what is going on, for a side that leaves it to the staff.
    pub(crate) fn plan_air(&mut self, side: usize) {
        if self.aloft.on {
            return self.plan_skies(side);
        }
        if !self.auto_air[side] {
            return;
        }
        let foe = 1 - side;
        let fights = self.battles.len().min(3) as f32;
        let raids = self
            .columns
            .iter()
            .filter(|c| c.side == foe && self.sight[side][c.hex])
            .count()
            .min(3) as f32;
        let want = [
            1.0 + self.air[foe][Mission::Strike as usize] as f32 * 0.4
                + if self.air_war() && self.skies.flak[foe] > 10.0 {
                    0.8
                } else {
                    0.0
                },
            0.6 + fights * 1.4 + if self.air_war() { 1.5 } else { 0.0 },
            0.5 + raids * 0.5,
            if self.busy_port(foe).is_some() {
                0.7
            } else {
                0.0
            },
            self.sea_work(foe),
            0.8,
        ];
        self.air[side] = apportion(want, self.wings_of(side));
    }
    /// The busiest port that a side has near the fighting. Alexandria and Tripoli are too well guarded.
    pub(crate) fn busy_port(&self, side: usize) -> Option<usize> {
        let towns = &self.map.towns;
        let busy = |t: usize| towns[t].port * self.level[t];
        (0..towns.len())
            .filter(|&t| self.owner[t] == side && towns[t].port > 0.0 && towns[t].size < 4)
            .filter(|&t| self.level[t] > 0.5)
            .max_by(|&a, &b| busy(a).total_cmp(&busy(b)))
    }
    /// How much there is to do over the sea. Where nobody ships anything there is nothing.
    pub(crate) fn sea_work(&self, foe: usize) -> f32 {
        if rules().place.fleet || self.on_beaches() {
            1.6
        } else if self.fleets[foe].guns > 0.0 || self.ships_about(foe) {
            0.8
        } else {
            0.0
        }
    }

    /// Whether anybody still lands goods over an open beach.
    fn on_beaches(&self) -> bool {
        self.dumps.iter().any(|d| !d.gone && d.base == Base::Beach)
    }

    /// Raids on roads and ports, once a second.
    pub(crate) fn raid(&mut self) {
        let r = &rules().air;
        let part = 1.0 / rules().time.stage_secs;
        for side in 0..2 {
            let foe = 1 - side;
            if self.aloft.on {
                self.hunt_columns(foe, |g, hex| {
                    g.wings_at(side, Mission::Roads, hex) * r.interdict * part
                });
            } else {
                let hunt = self.wings(side, Mission::Roads) * r.interdict * part;
                self.hunt_columns(foe, |_, _| hunt);
            }
            let towns = &self.map.towns;
            // Alexandria and Tripoli are too well guarded.
            let target = (0..towns.len())
                .filter(|&t| self.owner[t] == foe && towns[t].port > 0.0 && towns[t].size < 4)
                .max_by(|&a, &b| {
                    (towns[a].port * self.level[a]).total_cmp(&(towns[b].port * self.level[b]))
                });
            if let Some(t) = target {
                let wings = self.wings_at(side, Mission::Ports, towns[t].hex);
                self.hit_port(t, foe, wings * r.port * part);
            }
        }
    }
    /// Aircraft look for the columns of a side. `chance` is what each runs of losing lorries at a hex.
    pub(crate) fn hunt_columns(&mut self, foe: usize, chance: impl Fn(&Game, usize) -> f32) {
        let r = &rules().air;
        for c in 0..self.columns.len() {
            if self.columns[c].side == foe
                && !self.columns[c].resting()
                && self.rng.unit() < chance(self, self.columns[c].hex)
            {
                let col = &mut self.columns[c];
                let lost = (col.trucks * r.wreck).ceil();
                let left = (col.trucks - lost).max(0.0);
                for g in &mut col.cargo {
                    *g *= left / col.trucks;
                }
                col.trucks = left;
                let hex = col.hex;
                self.trucks[foe] -= lost;
                self.tell(What::ColumnLost, 2, hex, lost, foe as f32);
            }
        }
        self.columns.retain(|c| c.trucks >= 1.0);
    }
    /// Bombs on a port take so many of its levels.
    pub(crate) fn hit_port(&mut self, t: usize, foe: usize, bombs: f32) {
        if bombs <= 0.0 || self.level[t] <= 0.0 {
            return;
        }
        let was = self.level[t].ceil();
        self.level[t] = (self.level[t] - bombs).max(0.0);
        if self.level[t].ceil() < was {
            let hex = self.map.towns[t].hex;
            self.tell(What::PortHit, 2, hex, t as f32, foe as f32);
        }
    }

    /// Hexes added to what every unit sees.
    pub(crate) fn lookout(&self, side: usize, hex: usize) -> i32 {
        (self.wings_at(side, Mission::Recon, hex) / rules().air.recon as f32) as i32
    }
}

/// Shares so many wings out by how much each job is wanted.
pub(crate) fn apportion(want: [f32; 6], have: usize) -> [usize; 6] {
    let all: f32 = want.iter().sum();
    let mut plan = [0usize; 6];
    for _ in 0..have {
        // Each wing goes where the share is furthest behind.
        let behind = |j: usize| want[j] / all - plan[j] as f32 / have as f32;
        let job = (0..6)
            .max_by(|&a, &b| behind(a).total_cmp(&behind(b)).then(b.cmp(&a)))
            .unwrap_or(0);
        plan[job] += 1;
    }
    plan
}
