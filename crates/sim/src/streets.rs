//! Fights for the quarters of a city. No single round decides one: the attackers gain a foothold among the houses, or lose
//! it, and the quarter is theirs when they have all of it. They stay in the hexes next door until then. new
use crate::data::*;
use crate::game::Game;
use crate::unit::*;

/// What a fight has done to a town with streets.
#[derive(Clone, Copy, Debug, Default)]
pub struct Quarter {
    /// How much of it the attackers have, from 0 to 1, and which side they are.
    pub grip: f32,
    pub by: usize,
    /// How much of it lies in ruins, from 0 to 1.
    pub rubble: f32,
}

impl Game {
    /// The town on this hex, if it has streets that are fought for under this ruleset.
    pub fn quarter(&self, hex: usize) -> Option<usize> {
        let dense = |&t: &usize| self.map.towns[t].streets > 0;
        rules()
            .streets
            .on
            .then(|| self.map.town(hex))?
            .filter(dense)
    }
    pub(crate) fn has_streets(&self) -> bool {
        rules().streets.on && self.map.towns.iter().any(|t| t.streets > 0)
    }

    /// The steps that houses and ruins are worth to those who defend them. Who is cut off has less of it.
    pub(crate) fn cover(&self, t: usize, foe: &[usize]) -> f32 {
        let r = &rules().streets;
        let town = &self.map.towns[t];
        let all = r.cover * town.streets as f32 + r.ruins * self.quarters[t].rubble;
        let shut_in = !foe.is_empty() && foe.iter().all(|&u| self.units[u].ringed);
        all * if shut_in { r.ringed } else { 1.0 }
    }

    /// The share of its tanks that an attack can use among the houses: those with men beside them, and fewer in ruins.
    pub(crate) fn tanks_in(&self, t: usize, from: &[usize]) -> f32 {
        let r = &rules().streets;
        let sum = |i: usize| from.iter().map(|&u| self.units[u].force[i]).sum::<f32>();
        let tanks = sum(TANKS);
        if tanks <= 0.0 {
            return 1.0;
        }
        let room = sum(MEN) * r.tanks * (1.0 - r.choke * self.quarters[t].rubble);
        let backed = tanks.min(room);
        (backed + (tanks - backed) * r.alone) / tanks
    }

    /// One round for a quarter. `luck` is from 0 to 1. Returns whether the attackers have all of it now.
    pub(crate) fn push(&mut self, t: usize, side: usize, edge: f32, luck: f32, hold: bool) -> bool {
        let r = &rules().streets;
        let q = &mut self.quarters[t];
        if q.by != side {
            (q.by, q.grip) = (side, 0.0);
        }
        let step = curve(&rules().fight.steps, &r.grip, edge) * (0.5 + luck);
        let step = if hold && step > 0.0 {
            step * r.hold
        } else {
            step
        };
        q.grip = (q.grip + step / self.map.towns[t].streets as f32).clamp(0.0, 1.0);
        if q.grip < 1.0 {
            return false;
        }
        q.grip = 0.0;
        true
    }
    pub(crate) fn wreck(&mut self, t: usize, guns: f32) {
        let q = &mut self.quarters[t];
        q.rubble = (q.rubble + guns * rules().streets.wreck).min(1.0);
    }

    /// A foothold that nobody fights for is lost again.
    pub(crate) fn slip(&mut self, secs: f32) {
        if !self.has_streets() {
            return;
        }
        let lost = rules().streets.slip * secs / rules().time.stage_secs;
        for t in 0..self.quarters.len() {
            let (hex, by) = (self.map.towns[t].hex, self.quarters[t].by);
            if self.quarters[t].grip <= 0.0 {
                continue;
            }
            if self.owner[t] == by || !self.enemy_on(hex, by) {
                self.quarters[t].grip = 0.0;
            } else if !self.battles.iter().any(|b| b.hex == hex) {
                self.quarters[t].grip = (self.quarters[t].grip - lost).max(0.0);
            }
        }
    }
}
