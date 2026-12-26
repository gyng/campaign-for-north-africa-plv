//! What only a war of many months has: units sent to other fronts, new tanks, divisions formed again, and a side
//! that is beaten before the last day. Nothing here happens unless a campaign's data asks for it. new
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::unit::*;

impl Game {
    /// Once a stage, after the new units have come.
    pub(crate) fn long_war(&mut self, stage: u32) {
        for u in 0..self.units.len() {
            if !self.units[u].gone {
                self.send_away(u, stage);
                self.rearm(u, stage, false);
            }
        }
        self.form_again(stage);
        self.run_out();
        self.count_wings();
    }

    /// Whether there is somebody who can be sent to lead a unit, and he is in the country by now.
    pub(crate) fn has_leader(&self) -> bool {
        self.leader_from().is_some_and(|s| s <= self.stage())
    }
    /// The stage in which he comes, or none in a campaign without him.
    pub fn leader_from(&self) -> Option<u32> {
        let mut rows = rules().units.iter().filter(|r| r.scenario == self.scenario);
        rows.find(|r| r.key == self.scene().rommel).map(|r| r.stage)
    }

    /// The leader comes with his unit, if that arrives after the start or is formed again.
    pub(crate) fn bring_leader(&mut self, u: usize) {
        let key = &rules().units[self.units[u].row].key;
        if self.rommel.is_none() && self.stage() > 0 && *key == self.scene().rommel {
            self.rommel = Some(u);
        }
    }

    /// Aircraft now. Events change it. See `event.rs`.
    pub fn wings_of(&self, side: usize) -> usize {
        self.course.wings[side]
    }
    /// The share of its usual supplies that comes in from outside now.
    pub fn inflow(&self, side: usize) -> f32 {
        self.course.inflow[side]
    }

    /// Wings that have left are taken off the jobs of a side that shares them out by hand.
    fn count_wings(&mut self) {
        // With airfields the shares are tenths of whatever there is.
        if self.aloft.on {
            return;
        }
        for side in 0..2 {
            let have = self.wings_of(side);
            while self.air[side].iter().sum::<usize>() > have {
                let most = (0..6).max_by_key(|&j| self.air[side][j]).unwrap_or(0);
                self.air[side][most] -= 1;
            }
        }
    }

    fn busy(&self, u: usize) -> bool {
        let unit = &self.units[u];
        unit.hot > 0.0 || self.enemy_near(unit.hex, unit.side)
    }

    /// A unit whose time has come goes, with every battlegroup out of it, if it is not in a fight or shut in.
    fn send_away(&mut self, u: usize, stage: u32) {
        let unit = &self.units[u];
        let leaves = rules().units[unit.row].leaves;
        if leaves == 0 || stage < leaves || unit.ringed || self.busy(u) {
            return;
        }
        let (hex, side) = (unit.hex, unit.side);
        self.units[u].gone = true;
        self.units[u].halt();
        if self.rommel == Some(u) {
            self.rommel = None;
        }
        self.tell(What::Left, side, hex, u as f32, 0.0);
    }

    /// New tanks replace the old ones, as many as were still running. The rest come as any other replacements do.
    fn rearm(&mut self, u: usize, stage: u32, new: bool) {
        let lines = &rules().units[self.units[u].row].rearm;
        let due = lines.iter().filter(|l| l.0 <= stage).count();
        if due <= self.units[u].rearmed || (!new && self.busy(u)) {
            return;
        }
        let (_, tank, points) = lines[due - 1];
        let whole = rules().units[self.units[u].row].force[TANKS];
        let unit = &mut self.units[u];
        // A battlegroup gets its share of the division's.
        let before = if unit.rearmed == 0 {
            whole
        } else {
            lines[unit.rearmed - 1].2
        };
        let share = if before > 0.0 {
            unit.full[TANKS] / before
        } else if unit.group == 0 {
            1.0
        } else {
            0.0
        };
        unit.rearmed = due;
        unit.tank = tank;
        unit.full[TANKS] = points * share;
        unit.force[TANKS] = (unit.force[TANKS] + unit.broken).min(unit.full[TANKS]);
        unit.broken = 0.0;
        let (hex, side) = (unit.hex, unit.side);
        if !new {
            self.tell(What::Rearmed, side, hex, u as f32, tank as f32);
        }
    }

    /// Remembers a unit that was lost, for a side whose divisions are made up again.
    pub(crate) fn mourn(&mut self, u: usize) {
        let unit = &self.units[u];
        let wait = self.scene().rebuild[unit.side];
        if wait > 0 && unit.group == 0 {
            let share = self.scene().rebuilt;
            self.forming.push((self.stage() + wait, unit.row, share));
        }
    }
    fn form_again(&mut self, stage: u32) {
        let (due, later) = self.forming.iter().partition(|f| f.0 <= stage);
        self.forming = later;
        let due: Vec<(u32, usize, f32)> = due;
        for (_, row, share) in due {
            let r = &rules().units[row];
            if r.leaves > 0 && r.leaves <= stage {
                continue;
            }
            let hex = if self.scene().home_again[r.side] {
                self.hearth(row)
            } else {
                self.safe_end(r.side)
            };
            if self.enemy_on(hex, r.side) {
                self.forming.push((stage + 1, row, share));
                continue;
            }
            let mut unit = Unit::new(row, hex);
            for v in &mut unit.force {
                *v *= share;
            }
            unit.stock = unit.carries();
            self.units.push(unit);
            let u = self.units.len() - 1;
            if self.scene().home_again[r.side] {
                // A town that nobody holds with troops is theirs again.
                self.enter(u);
            }
            self.rearm(u, stage, true);
            self.bring_leader(u);
            self.tell(What::Arrived, r.side, hex, u as f32, 0.0);
        }
    }

    /// Where men who fight near their homes gather again: in their own place while no enemy is within two hexes of it, and else
    /// at the end of their side's roads that is closest to it.
    fn hearth(&self, row: usize) -> usize {
        let r = &rules().units[row];
        let own = self.map.place(&r.at);
        let far = |hex: usize| self.map.grid.distance(hex, own);
        let mut foes = self.units.iter().filter(|u| !u.gone && u.side != r.side);
        if foes.all(|u| far(u.hex) > 2) {
            return own;
        }
        let ends = rules().place.ends[r.side]
            .split(' ')
            .map(|e| self.map.place(e));
        let open = ends.filter(|&h| !self.enemy_on(h, r.side));
        open.min_by_key(|&h| (far(h), h)).unwrap_or(own)
    }

    /// A side that has held nothing it needs for a week has lost, whatever the date.
    fn run_out(&mut self) {
        for side in 0..2 {
            let need = &self.scene().beaten[side];
            if need.is_empty() || need.iter().any(|t| self.holds(t) == side) {
                self.without[side] = 0;
                continue;
            }
            self.without[side] += 1;
            if self.without[side] >= rules().time.week {
                return self.finish(if side == 0 { -3 } else { 3 });
            }
        }
    }
}
