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
    pub fn wings(&self, side: usize, job: Mission) -> f32 {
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
        let ports = |s: usize| {
            let port = |t: usize| {
                self.map.towns[t].port > 0.0 && self.map.towns[t].size < 4 && self.owner[t] == s
            };
            (0..self.owner.len()).any(|t| port(t) && self.level[t] > 0.5)
        };
        let want = [
            1.0 + self.air[foe][Mission::Strike as usize] as f32 * 0.4
                + if self.air_war() && self.skies.flak[foe] > 10.0 {
                    0.8
                } else {
                    0.0
                },
            0.6 + fights * 1.4 + if self.air_war() { 1.5 } else { 0.0 },
            0.5 + raids * 0.5,
            if ports(foe) { 0.7 } else { 0.0 },
            // Where nobody ships anything there is nothing to do over the sea.
            if rules().place.fleet || self.on_beaches() {
                1.6
            } else if self.fleets[foe].guns > 0.0 || self.ships_about(foe) {
                0.8
            } else {
                0.0
            },
            0.8,
        ];
        let all: f32 = want.iter().sum();
        let mut plan = [0usize; 6];
        let have = self.wings_of(side);
        for _ in 0..have {
            // Each wing goes where the share is furthest behind.
            let behind = |j: usize| want[j] / all - plan[j] as f32 / have as f32;
            let job = (0..6)
                .max_by(|&a, &b| behind(a).total_cmp(&behind(b)).then(b.cmp(&a)))
                .unwrap_or(0);
            plan[job] += 1;
        }
        self.air[side] = plan;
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
            let hunt = self.wings(side, Mission::Roads) * r.interdict * part;
            for c in 0..self.columns.len() {
                if self.columns[c].side == foe
                    && !self.columns[c].resting()
                    && self.rng.unit() < hunt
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
            let bombs = self.wings(side, Mission::Ports) * r.port * part;
            if bombs > 0.0 {
                // The busiest port the enemy has near the fighting. Alexandria and Tripoli are too well guarded.
                let towns = &self.map.towns;
                let target = (0..towns.len())
                    .filter(|&t| self.owner[t] == foe && towns[t].port > 0.0 && towns[t].size < 4)
                    .max_by(|&a, &b| {
                        (towns[a].port * self.level[a]).total_cmp(&(towns[b].port * self.level[b]))
                    });
                if let Some(t) = target.filter(|&t| self.level[t] > 0.0) {
                    let was = self.level[t].ceil();
                    self.level[t] = (self.level[t] - bombs).max(0.0);
                    if self.level[t].ceil() < was {
                        self.tell(
                            What::PortHit,
                            2,
                            self.map.towns[t].hex,
                            t as f32,
                            foe as f32,
                        );
                    }
                }
            }
        }
    }

    /// Hexes added to what every unit sees.
    pub(crate) fn lookout(&self, side: usize) -> i32 {
        (self.wings(side, Mission::Recon) / rules().air.recon as f32) as i32
    }
}
