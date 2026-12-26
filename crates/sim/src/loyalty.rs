//! Whom the people of each district are for, and how long the country that sent an army goes on with the war. A campaign lists its
//! districts as `[district.CAMPAIGN.KEY]`, and one that lists none has nothing of this. Shells and bombs near houses only ever
//! cost the side that sends them. Ours, and not of the board game. new
use crate::air::Mission;
use crate::data::*;
use crate::game::Game;
use crate::unit::*;

/// What a campaign with districts remembers.
#[derive(Clone, Debug, Default)]
pub struct Hearts {
    /// For each district, how much of it is for the first side, from 0 to 1.
    pub support: Vec<f32>,
    /// What is left of the patience at home, from 1 to 0.
    pub patience: f32,
    /// What each side has done to the people by its fights and bombs, in all. It is good for nobody.
    pub harm: [f32; 2],
    /// Men that the army from abroad has lost in all, in points.
    pub lost: f32,
    /// Rows of `Rules::districts`, and the hex in the middle of each.
    pub rows: Vec<usize>,
    pub at: Vec<usize>,
    /// The district of each hex: the one with the nearest middle.
    area: Vec<u8>,
    /// How near each hex is to houses, from 0 to 1.
    houses: Vec<f32>,
    /// Points of men in each row of `Rules::units` when somebody last counted.
    men: Vec<f32>,
}

impl Hearts {
    pub fn new(scenario: usize, map: &crate::map::Map) -> Self {
        let r = rules();
        let rows: Vec<usize> = (0..r.districts.len())
            .filter(|&i| r.districts[i].scenario == scenario)
            .collect();
        if rows.is_empty() {
            return Self::default();
        }
        let at: Vec<usize> = rows
            .iter()
            .map(|&i| map.place(&r.districts[i].at))
            .collect();
        let near = |h: usize| {
            let far = |&i: &usize| (map.grid.distance(at[i], h), i);
            (0..at.len()).min_by_key(far).unwrap_or(0) as u8
        };
        let houses = |h: usize| {
            let homes = (0..map.towns.len()).filter(|&t| !r.towns[t].1.bare);
            let far = homes.map(|t| map.grid.distance(map.towns[t].hex, h)).min();
            let share = 1.0 - far.unwrap_or(99) as f32 / r.loyalty.reach;
            share.max(r.loyalty.wild)
        };
        Self {
            support: rows.iter().map(|&i| r.districts[i].start).collect(),
            patience: 1.0,
            harm: [0.0; 2],
            lost: 0.0,
            area: (0..map.grid.len()).map(near).collect(),
            houses: (0..map.grid.len()).map(houses).collect(),
            men: vec![0.0; r.units.len()],
            rows,
            at,
        }
    }
    pub fn on(&self) -> bool {
        !self.rows.is_empty()
    }
    /// The district that a hex belongs to, a place in `support`.
    pub fn district(&self, hex: usize) -> usize {
        self.area[hex] as usize
    }
    /// How much of a district is for a side.
    fn with(&self, district: usize, side: usize) -> f32 {
        let first = self.support[district];
        if side == 0 {
            first
        } else {
            1.0 - first
        }
    }
    /// How much of the whole people is for a side, each district by how many live there.
    pub fn mood(&self, side: usize) -> f32 {
        let people = |i: usize| rules().districts[self.rows[i]].people;
        let all: f32 = (0..self.rows.len()).map(people).sum();
        let mine = |i: usize| self.with(i, side) * people(i);
        (0..self.rows.len()).map(mine).sum::<f32>() / all.max(0.01)
    }
    /// Those who move away from a side go to the other one.
    fn lean(&mut self, district: usize, side: usize, by: f32) {
        let s = &mut self.support[district];
        *s = (*s + if side == 0 { by } else { -by }).clamp(0.0, 1.0);
    }
    pub(crate) fn sway(&mut self, by: f32) {
        for i in 0..self.support.len() {
            self.lean(i, 0, by);
        }
    }
    fn hurt(&mut self, side: usize, hex: usize, harm: f32) {
        let r = rules();
        let harm = harm * self.houses[hex];
        self.harm[side] += harm;
        self.lean(self.district(hex), side, -harm * r.loyalty.harm);
        if side == r.patience.side {
            self.patience = (self.patience - harm * r.patience.harm).max(0.0);
        }
    }
}

impl Game {
    /// Whether its men come from the country, and not from abroad.
    fn native(&self, u: usize) -> bool {
        rules().units[self.units[u].row].nation != rules().patience.people
    }
    /// How fast recruits come to a unit, against a campaign where nobody asks whom the people are for.
    pub(crate) fn welcome(&self, u: usize) -> f32 {
        if !self.hearts.on() || !self.native(u) {
            return 1.0;
        }
        let unit = &self.units[u];
        2.0 * self.hearts.with(self.hearts.district(unit.hex), unit.side)
    }
    /// The same for guerrillas at a place.
    pub(crate) fn shelter(&self, hex: usize, side: usize) -> f32 {
        if self.hearts.on() {
            2.0 * self.hearts.with(self.hearts.district(hex), side)
        } else {
            1.0
        }
    }
    /// Whether a side does not go to a hex: a neighbour's country, whose frontier is closed to it.
    pub fn barred(&self, hex: usize, side: usize) -> bool {
        self.map.closed.get(hex).is_some_and(|c| c & 1 << side != 0)
    }

    /// What the rounds of this step have done to those who live there. Both sides fire guns, and both pay.
    pub(crate) fn grieve(&mut self) {
        if !self.hearts.on() || self.rolled.is_empty() {
            return;
        }
        let fights = self.battles.len().max(1) as f32;
        for i in 0..self.rolled.len() {
            let hex = self.rolled[i].hex;
            for side in 0..2 {
                let there = self.units.iter().filter(|u| {
                    !u.gone
                        && u.side == side
                        && u.hot > 0.0
                        && self.map.grid.distance(u.hex, hex) <= 1
                });
                let heavy: f32 = there.map(|u| u.force[GUNS] + u.force[TANKS] * 0.5).sum();
                let wings =
                    self.wings_at(side, Mission::Strike, hex) * (1.0 - self.hunting(side)) / fights;
                let harm = heavy + wings * rules().loyalty.wing;
                self.hearts.hurt(side, hex, harm);
            }
        }
    }

    /// Once a second: who is there, who holds the towns, and what the war costs at home.
    pub(crate) fn sway(&mut self, secs: f32) {
        if !self.hearts.on() {
            return;
        }
        let r = &rules().loyalty;
        let part = secs / rules().time.stage_secs;
        for i in 0..self.hearts.rows.len() {
            let row = &rules().districts[self.hearts.rows[i]];
            let at = self.hearts.at[i];
            let near = |hex: usize| self.map.grid.distance(hex, at) <= r.near;
            let guard = [0, 1].map(|side| {
                let there = (0..self.units.len()).filter(|&u| {
                    let unit = &self.units[u];
                    !unit.gone && unit.side == side && near(unit.hex)
                });
                let points = there.map(|u| {
                    let share = if self.native(u) { 1.0 } else { r.strangers };
                    self.units[u].points() * share
                });
                (points.sum::<f32>() / r.calm).min(1.0)
            });
            let holds = if self.country(at) == 0 { 1.0 } else { -1.0 };
            let now = self.hearts.support[i];
            let by = r.drift * (row.lean - now) + r.town * holds + r.here * (guard[0] - guard[1]);
            self.hearts.lean(i, 0, by * part);
        }
        // Bombs on a unit fall on whoever lives beside it.
        for side in 0..2 {
            let target = self.skies.target[side].filter(|_| self.bomb_harm(side) > 0.0);
            if let Some(u) = target {
                let wings = self.wings(side, Mission::Strike) * self.hunting(side);
                let hex = self.units[u].hex;
                self.hearts.hurt(side, hex, wings * r.raid * part);
            }
        }
        self.count_the_dead(part);
    }

    fn count_the_dead(&mut self, part: f32) {
        let p = &rules().patience;
        if p.side > 1 {
            return;
        }
        let mut men = vec![0.0; self.hearts.men.len()];
        for u in self.units.iter().filter(|u| !u.gone && u.side == p.side) {
            men[u.row] += u.force[MEN];
        }
        let mut lost = 0.0;
        for (row, (&had, &has)) in self.hearts.men.iter().zip(&men).enumerate() {
            let unit = &rules().units[row];
            let home = self.course.away.contains(&row)
                || has == 0.0 && unit.leaves > 0 && unit.leaves <= self.stage();
            if unit.nation == p.people && !home {
                lost += (had - has).max(0.0);
            }
        }
        self.hearts.men = men;
        self.hearts.lost += lost;
        self.hearts.patience -= lost * p.loss + part * p.stage;
        self.hearts.patience = self.hearts.patience.clamp(0.0, 1.0);
    }
}
