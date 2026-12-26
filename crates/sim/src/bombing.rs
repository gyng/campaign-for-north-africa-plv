//! An air war with targets, for campaigns that give a side air defences: `flak` of a scenario. Wings on strikes that no fight
//! needs bomb one unit of the enemy, guns and missiles on the ground keep some of the wings in the workshops, and wings on
//! cover hunt those guns. Elsewhere none of this happens. new
use crate::air::Mission;
use crate::command::Refusal;
use crate::data::*;
use crate::events::What;
use crate::game::Game;

/// What bombs do to a unit is told each time it adds up to this share of it.
const NEWS: f32 = 0.05;

/// The air over the front.
#[derive(Clone, Default, Debug)]
pub struct Skies {
    /// The unit that each side bombs.
    pub target: [Option<usize>; 2],
    /// Sides that picked the target by hand.
    pub chosen: [bool; 2],
    /// Points of air defence that each side has left.
    pub flak: [f32; 2],
    /// Share of each side's wings that are being mended.
    pub mending: [f32; 2],
}

impl Game {
    /// Whether this campaign has an air war with targets, under this ruleset.
    pub fn air_war(&self) -> bool {
        rules().bombing.on && self.scene().flak != [0.0; 2]
    }
    /// The share of the wings on strikes that goes for the target. The others help in fights.
    pub fn hunting(&self, side: usize) -> f32 {
        if !self.air_war() || self.skies.target[side].is_none() {
            0.0
        } else if self.battles.is_empty() {
            1.0
        } else {
            rules().bombing.share[self.skies.chosen[side] as usize]
        }
    }
    /// How easy a unit is to hit: most of all on the move, and less when it is dug in, in a town or in a fortification.
    pub(crate) fn exposed(&self, u: usize) -> f32 {
        let r = &rules().bombing;
        let unit = &self.units[u];
        let cover = unit.dug().max(self.forts[unit.hex]);
        let ground = if self.map.town(unit.hex).is_some()
            || rules().terrain[self.map.terrain[unit.hex] as usize].hide > 0
        {
            r.town
        } else {
            1.0
        };
        let moving = !unit.way.is_empty() || !unit.train.is_empty();
        ground
            * if moving {
                r.moving
            } else {
                (1.0 - r.dug * cover).max(0.2)
            }
    }
    fn in_sight(&self, u: usize, side: usize) -> bool {
        let unit = &self.units[u];
        !unit.gone && unit.side != side && self.sight[side][unit.hex]
    }
    /// The share of the wings that gets to a unit: all of them near its own troops and towns, or with tankers to fill them
    /// up in the air.
    pub fn reached(&self, u: usize, side: usize) -> f32 {
        let r = &rules().bombing;
        if self.scene().tankers[side] {
            return 1.0;
        }
        let hex = self.units[u].hex;
        let close = |h: usize| self.map.grid.distance(h, hex) <= r.far;
        let troops = self
            .units
            .iter()
            .any(|o| !o.gone && o.side == side && close(o.hex));
        let towns =
            || (0..self.owner.len()).any(|t| self.owner[t] == side && close(self.map.towns[t].hex));
        if troops || towns() {
            1.0
        } else {
            r.deep
        }
    }
    /// The share of its target that a side destroys in a stage, as things are.
    pub fn bomb_harm(&self, side: usize) -> f32 {
        let target = self.skies.target[side].filter(|&u| self.in_sight(u, side));
        target.map_or(0.0, |u| {
            self.wings(side, Mission::Strike)
                * self.hunting(side)
                * rules().bombing.harm
                * self.exposed(u)
                * self.reached(u, side)
        })
    }

    /// What the air staff would bomb: what is strong, easy to hit, and close to the front.
    pub(crate) fn staff_target(&self, side: usize) -> Option<usize> {
        let worth = |u: usize| {
            let unit = &self.units[u];
            let near = self.units.iter().any(|o| {
                !o.gone
                    && o.side == side
                    && self.map.grid.distance(o.hex, unit.hex) <= rules().bombing.near
            });
            // As it was seen last. Nobody knows what it has now.
            let points: f32 = unit.glimpse.iter().sum::<f32>().max(1.0);
            let same = self.skies.target[side] == Some(u) || self.tasked_with(side, u);
            points.min(rules().bombing.most)
                * self.exposed(u)
                * self.reached(u, side)
                * if near { 2.0 } else { 1.0 }
                * if same { 1.3 } else { 1.0 }
        };
        (0..self.units.len())
            .filter(|&u| self.in_sight(u, side))
            .max_by(|&a, &b| worth(a).total_cmp(&worth(b)).then(b.cmp(&a)))
    }

    /// A side picks what to bomb. Beyond the list the staff decide.
    pub(crate) fn pick_target(&mut self, side: usize, u: usize) -> Result<(), Refusal> {
        if self.aloft.on {
            return self.order_task(side, crate::skies::Aim::Unit as usize, u);
        }
        if !self.air_war() || self.wings_of(side) == 0 {
            return Err(Refusal::NoWings);
        }
        if u >= self.units.len() {
            self.skies.chosen[side] = false;
            return Ok(());
        }
        if !self.in_sight(u, side) {
            return Err(Refusal::NoUnit);
        }
        self.skies.target[side] = Some(u);
        self.skies.chosen[side] = true;
        Ok(())
    }

    pub(crate) fn bomb(&mut self, secs: f32) {
        // With airfields `skies.rs` does all of it.
        if !self.air_war() || self.aloft.on {
            return;
        }
        let r = &rules().bombing;
        let part = secs / rules().time.stage_secs;
        for side in 0..2 {
            let have = self.wings_of(side) as f32;
            if have == 0.0 {
                self.skies.target[side] = None;
                continue;
            }
            let foe = 1 - side;
            // Those that fly over the enemy are shot at.
            let jobs = [Mission::Strike, Mission::Roads, Mission::Cover];
            let over: f32 = jobs
                .iter()
                .map(|&j| self.air[side][j as usize] as f32)
                .sum();
            let flak = self.skies.flak[foe];
            let hit = r.wear * (over / have).min(1.0) * flak / (flak + r.half);
            let mending = &mut self.skies.mending[side];
            *mending = (*mending + part * (hit - r.mend * *mending)).clamp(0.0, 0.8);
            let hunt = self.wings(side, Mission::Cover) * r.seek * part;
            self.skies.flak[foe] = (flak * (1.0 - hunt)).max(0.0);

            let lost = self.skies.target[side].is_none_or(|u| !self.in_sight(u, side));
            if lost {
                self.skies.chosen[side] = false;
            }
            if lost || !self.skies.chosen[side] && self.tick.is_multiple_of(100) {
                self.skies.target[side] = self.staff_target(side);
            }
            let harm = self.bomb_harm(side) * part;
            let Some(u) = self.skies.target[side].filter(|_| harm > 0.0) else {
                continue;
            };
            self.blast(u, harm);
        }
    }
    /// Bombs destroy a share of a unit.
    pub(crate) fn blast(&mut self, u: usize, harm: f32) {
        let unit = &mut self.units[u];
        for v in &mut unit.force {
            *v *= 1.0 - harm;
        }
        unit.cohesion -= harm * rules().bombing.shake;
        let before = unit.bombed;
        unit.bombed += harm;
        let (now, hex) = (unit.bombed, unit.hex);
        if (now / NEWS) as u32 > (before / NEWS) as u32 {
            self.tell(What::Bombed, 2, hex, u as f32, now);
        }
    }
}
