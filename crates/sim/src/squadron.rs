//! Squadrons: warships that have a place on the map, meet each other there, and decide whose goods and troops cross the
//! water. A campaign that lists none keeps the one fleet of `fleet.rs`. new
use crate::air::Mission;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::path;
use crate::supply::Base;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Task {
    /// In port, or on the way there.
    Home,
    /// Keeps the water round a hex.
    Cover,
    /// Goes for the ships of the enemy, wherever they were seen.
    Hunt,
    /// Shells a hex of coast.
    Shell,
}
pub const TASKS: [&str; 4] = ["home", "cover", "hunt", "shell"];

#[derive(Clone, Debug)]
pub struct Squadron {
    /// Its line in the data.
    pub row: usize,
    pub side: usize,
    pub hex: usize,
    /// The hexes ahead, the last one first, and how far it is into the next.
    pub way: Vec<usize>,
    pub step: f32,
    pub task: Task,
    /// What the task is about. For `Home` it is where the port lies.
    pub goal: usize,
    pub hull: f32,
    /// Seconds left at sea, or in port until it can sail again.
    pub wait: f32,
    /// Seconds until its guns fire again.
    pub loads: f32,
    pub in_port: bool,
    /// The player has given it orders, and the admiral leaves it alone.
    pub own: bool,
    pub gone: bool,
}

/// Seconds between two looks of an admiral at the map.
const THINKS: u32 = 5;

impl Game {
    fn fleet_list(&self) -> impl Iterator<Item = (usize, &'static SquadronRow)> + '_ {
        let all = rules().squadrons.iter().enumerate();
        all.filter(|(_, r)| r.scenario == self.scenario)
    }
    /// The hex of water beside a place on the coast.
    fn berth(&self, place: usize) -> Option<usize> {
        if self.sea(place) {
            return Some(place);
        }
        let near = self.map.grid.around(place).into_iter().flatten();
        near.filter(|&h| self.sea(h)).min()
    }
    /// Where its ships lie: at their own port, or else at the nearest one that their side still has.
    fn haven(&self, row: usize) -> Option<usize> {
        let r = &rules().squadrons[row];
        let home = self.map.water(&r.home);
        if self
            .map
            .town_key(&r.home)
            .is_none_or(|t| self.owner[t] == r.side)
        {
            return Some(home);
        }
        let port = |t: &usize| self.owner[*t] == r.side && self.map.towns[*t].port > 0.0;
        (0..self.owner.len())
            .filter(port)
            .filter_map(|t| self.berth(self.map.towns[t].hex))
            .min_by_key(|&h| (self.map.grid.distance(home, h), h))
    }
    /// New squadrons, and those that are sent elsewhere.
    pub(crate) fn muster(&mut self, stage: u32) {
        if !rules().seas.on {
            return;
        }
        for i in 0..self.squadrons.len() {
            let r = &rules().squadrons[self.squadrons[i].row];
            if !self.squadrons[i].gone && r.leaves > 0 && stage >= r.leaves {
                self.scatter(i, 1.0);
            }
        }
        let due: Vec<usize> = (self.fleet_list().filter(|(_, r)| r.stage == stage))
            .map(|r| r.0)
            .collect();
        for row in due {
            let Some(hex) = self.haven(row) else {
                continue;
            };
            let r = &rules().squadrons[row];
            self.squadrons.push(Squadron {
                row,
                side: r.side,
                hex,
                way: vec![],
                step: 0.0,
                task: Task::Home,
                goal: hex,
                hull: r.hull,
                wait: 0.0,
                loads: 0.0,
                in_port: true,
                own: false,
                gone: false,
            });
        }
    }
    /// It is no longer in this war. `how` is 0 for sunk and 1 for gone elsewhere.
    fn scatter(&mut self, i: usize, how: f32) {
        self.squadrons[i].gone = true;
        let hex = self.squadrons[i].hex;
        self.tell(What::ShipsLost, 2, hex, i as f32, how);
    }

    /// Its guns now: fewer as the ships are hit.
    pub fn salvo(&self, i: usize) -> f32 {
        let s = &self.squadrons[i];
        let r = &rules().squadrons[s.row];
        r.guns * (s.hull / r.hull).clamp(0.0, 1.0)
    }
    /// Whether a side still has warships.
    pub(crate) fn ships_about(&self, side: usize) -> bool {
        self.squadrons.iter().any(|s| !s.gone && s.side == side)
    }
    /// Whether it is in a fight at sea now.
    pub fn engaged(&self, i: usize) -> bool {
        let s = &self.squadrons[i];
        let near = |o: usize| self.map.grid.distance(self.squadrons[o].hex, s.hex) <= 1;
        !s.in_port && s.loads > 0.0 && self.out(1 - s.side).any(near)
    }
    /// Those of a side at sea.
    fn out(&self, side: usize) -> impl Iterator<Item = usize> + '_ {
        let all = self.squadrons.iter().enumerate();
        all.filter(move |(_, s)| s.side == side && !s.gone && !s.in_port)
            .map(|s| s.0)
    }
    /// Whether a side knows what is on a hex of water: somebody on the coast sees it, or a ship, or an aircraft.
    pub fn spies(&self, side: usize, hex: usize) -> bool {
        let r = &rules().seas;
        if self.sight[side][hex] {
            return true;
        }
        let near = |h: usize, far: i32| self.map.grid.distance(h, hex) <= far;
        if self.out(side).any(|i| near(self.squadrons[i].hex, r.sight)) {
            return true;
        }
        let wings =
            self.wings_at(side, Mission::Sea, hex) + self.wings_at(side, Mission::Recon, hex);
        let far = (wings * r.patrol) as i32;
        far > 0
            && (0..self.owner.len()).any(|t| {
                let town = &self.map.towns[t];
                self.owner[t] == side && town.size > 1 && near(town.hex, far)
            })
    }
    /// The share of what a side sends over a hex of water that comes through: all of it where the enemy has no ships.
    pub fn water(&self, side: usize, hex: usize) -> f32 {
        if self.squadrons.is_empty() {
            return 1.0;
        }
        let r = &rules().seas;
        let guns = |of: usize| -> f32 {
            let near = |&i: &usize| self.map.grid.distance(self.squadrons[i].hex, hex) <= r.reach;
            self.out(of).filter(near).map(|i| self.salvo(i)).sum()
        };
        let theirs = guns(1 - side);
        if theirs <= 0.0 {
            return 1.0;
        }
        let ours = guns(side) + self.wings_at(side, Mission::Sea, hex) * r.wing;
        ours / (ours + theirs)
    }
    /// What warships do to a unit on board, for each hex. It is called when the unit comes to one.
    pub(crate) fn run_past(&mut self, u: usize) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        let hit = (1.0 - self.water(side, hex)) * rules().seas.transports;
        if hit > 0.0 {
            for v in &mut self.units[u].force {
                *v *= 1.0 - hit;
            }
        }
    }
    /// The guns at sea that reach a hex of land, for a fight there.
    pub(crate) fn ships_near(&self, side: usize, hex: usize) -> f32 {
        let near = |&i: &usize| {
            let s = &self.squadrons[i];
            s.task == Task::Shell && s.goal == hex && self.map.grid.distance(s.hex, hex) <= 1
        };
        self.out(side).filter(near).map(|i| self.salvo(i)).sum()
    }
    /// What the coast guns of the enemy shoot off ships on a hex in a stage: those of towns with a port and a fort.
    fn coast_guns(&self, side: usize, hex: usize) -> f32 {
        let r = &rules().seas;
        let near = |t: &usize| {
            let town = &self.map.towns[*t];
            self.owner[*t] != side
                && town.fort > 0.0
                && town.port > 0.0
                && self.map.grid.distance(town.hex, hex) <= r.coast
        };
        let forts = (0..self.owner.len()).filter(near);
        forts.map(|t| self.map.towns[t].fort).sum::<f32>() * r.battery
    }
    /// The way over the water, the last hex first. Nobody goes under coast guns if there is another way.
    fn course(&self, side: usize, from: usize, to: usize) -> Option<Vec<usize>> {
        let mut way = path::find(&self.map.grid, from, to, 1.0, |_, b, _| {
            (self.sea(b)).then(|| 1.0 + self.coast_guns(side, b))
        })?;
        way.reverse();
        way.pop();
        Some(way)
    }
    fn steer(&mut self, i: usize, to: usize) -> bool {
        let s = &self.squadrons[i];
        if s.hex == to || s.way.first() == Some(&to) {
            if s.hex == to {
                self.squadrons[i].way.clear();
            }
            return true;
        }
        let Some(way) = self.course(s.side, s.hex, to) else {
            return false;
        };
        let s = &mut self.squadrons[i];
        // The next hex stays the next one if it can, so that the ships do not jump back.
        if way.last() != s.way.last() {
            s.step = 0.0;
        }
        s.way = way;
        true
    }

    /// Gives a squadron its task. A hex on the coast means the water beside it.
    pub(crate) fn sail_out(&mut self, i: usize, task: Task, hex: usize) -> bool {
        let s = &self.squadrons[i];
        let side = s.side;
        let to = match task {
            Task::Home => self.haven(s.row),
            Task::Hunt => Some(s.hex),
            Task::Cover => self.berth(hex),
            Task::Shell => (self.map.is_land(hex))
                .then(|| self.off(side, s.hex, hex))
                .flatten(),
        };
        let Some(to) = to.filter(|&to| self.steer(i, to)) else {
            return false;
        };
        let s = &mut self.squadrons[i];
        if s.in_port && task != Task::Home {
            s.in_port = false;
            s.wait = rules().seas.at_sea * rules().time.stage_secs;
        }
        s.task = task;
        s.goal = match task {
            Task::Shell => hex,
            _ => to,
        };
        true
    }
    /// The water beside a hex of coast: where the fewest guns are, and then the nearest.
    fn off(&self, side: usize, from: usize, hex: usize) -> Option<usize> {
        let near = self.map.grid.around(hex).into_iter().flatten();
        near.filter(|&h| self.sea(h)).min_by(|&a, &b| {
            let far = |h: usize| self.map.grid.distance(from, h);
            let guns = |h: usize| self.coast_guns(side, h);
            guns(a)
                .total_cmp(&guns(b))
                .then(far(a).cmp(&far(b)))
                .then(a.cmp(&b))
        })
    }

    /// All squadrons, `secs` further on.
    pub(crate) fn sail_on(&mut self, secs: f32) {
        if self.squadrons.is_empty() {
            return;
        }
        let r = rules();
        let part = secs / r.time.stage_secs;
        for i in 0..self.squadrons.len() {
            if self.squadrons[i].gone {
                continue;
            }
            self.squadrons[i].wait = (self.squadrons[i].wait - secs).max(0.0);
            self.squadrons[i].loads = (self.squadrons[i].loads - secs).max(0.0);
            if self.squadrons[i].in_port {
                self.lie_in_port(i, part);
                continue;
            }
            self.follow(i);
            self.make_way(i, part);
            self.pound(i, part);
            let (side, hex) = (self.squadrons[i].side, self.squadrons[i].hex);
            let hit = self.coast_guns(side, hex) * part;
            self.hull_hit(i, hit);
        }
        self.sea_fights();
        self.bomb_ships(part);
        if self.tick.is_multiple_of(THINKS * 10) {
            for side in 0..2 {
                self.admiral(side);
            }
        }
    }
    fn lie_in_port(&mut self, i: usize, part: f32) {
        let s = &self.squadrons[i];
        let full = rules().squadrons[s.row].hull;
        let Some(home) = self.haven(s.row) else {
            // There is no port left to go to.
            return self.scatter(i, 1.0);
        };
        if home != s.hex {
            // The town behind them has fallen: out, and to another.
            self.squadrons[i].in_port = false;
            self.squadrons[i].wait = rules().seas.at_sea * rules().time.stage_secs;
            if !self.sail_out(i, Task::Home, home) {
                self.scatter(i, 1.0);
            }
            return;
        }
        let s = &mut self.squadrons[i];
        s.hull = (s.hull + full * part / rules().seas.mend.max(0.1)).min(full);
    }
    /// Turns to an enemy who comes near, and back when he is gone.
    fn follow(&mut self, i: usize) {
        let s = &self.squadrons[i];
        let (side, hex, goal, task) = (s.side, s.hex, s.goal, s.task);
        let r = &rules().seas;
        let far = |a: usize, b: usize| self.map.grid.distance(a, b);
        let foe = |from: usize, most: i32| {
            let known = |&o: &usize| {
                let at = self.squadrons[o].hex;
                far(at, from) <= most && self.spies(side, at)
            };
            let seen = self.out(1 - side).filter(known);
            seen.min_by_key(|&o| (far(self.squadrons[o].hex, hex), o))
        };
        let to = match task {
            Task::Home => match self.haven(s.row) {
                Some(home) => home,
                None => return self.scatter(i, 1.0),
            },
            Task::Cover => foe(goal, r.reach)
                .filter(|&o| self.salvo(i) >= self.salvo(o) * r.dares)
                .map_or(goal, |o| self.squadrons[o].hex),
            Task::Hunt => match foe(hex, 999) {
                Some(o) => self.squadrons[o].hex,
                None => hex,
            },
            Task::Shell => return,
        };
        // Beside him is close enough.
        if task != Task::Home && far(hex, to) <= 1 && to != goal {
            self.squadrons[i].way.clear();
            return;
        }
        self.steer(i, to);
    }
    fn make_way(&mut self, i: usize, part: f32) {
        let s = &mut self.squadrons[i];
        s.step += rules().squadrons[s.row].speed * part;
        while s.step >= 1.0 {
            let Some(next) = s.way.pop() else {
                s.step = 0.0;
                break;
            };
            s.step -= 1.0;
            s.hex = next;
        }
        if s.way.is_empty() {
            s.step = 0.0;
        }
        let there = s.way.is_empty();
        if s.task == Task::Home && there && Some(s.hex) == self.haven(self.squadrons[i].row) {
            let s = &mut self.squadrons[i];
            (s.in_port, s.goal) = (true, s.hex);
            s.wait = rules().fleet.refit * rules().time.stage_secs;
        }
    }
    /// The guns of a squadron on the coast that it shells.
    fn pound(&mut self, i: usize, part: f32) {
        let s = &self.squadrons[i];
        let (side, at) = (s.side, s.goal);
        if s.task != Task::Shell || self.map.grid.distance(s.hex, at) > 1 {
            return;
        }
        if s.wait > 0.0 && self.tick.is_multiple_of(100) {
            self.tell(What::Fleet, 2, at, side as f32, 0.0);
        }
        self.shell(side, at, self.salvo(i) * part);
    }
    /// Damage to a squadron, and what comes of it.
    pub(crate) fn hull_hit(&mut self, i: usize, hit: f32) {
        if hit <= 0.0 {
            return;
        }
        let r = rules();
        let s = &mut self.squadrons[i];
        s.hull -= hit;
        let full = r.squadrons[s.row].hull;
        if s.hull <= full * r.seas.sinks {
            return self.scatter(i, 0.0);
        }
        // Half of it gone, and it breaks off.
        if s.hull < full * r.seas.breaks && s.task != Task::Home {
            self.sail_out(i, Task::Home, 0);
        }
    }
    /// Squadrons that meet fire at each other in rounds.
    fn sea_fights(&mut self) {
        let r = &rules().seas;
        for i in 0..self.squadrons.len() {
            let s = &self.squadrons[i];
            if s.gone || s.in_port || s.loads > 0.0 {
                continue;
            }
            let near = |&o: &usize| {
                let there = self.squadrons[o].hex;
                self.map.grid.distance(there, s.hex) <= 1 && self.spies(s.side, there)
            };
            let Some(foe) = self
                .out(1 - s.side)
                .filter(near)
                .min_by(|&a, &b| self.salvo(b).total_cmp(&self.salvo(a)).then(a.cmp(&b)))
            else {
                continue;
            };
            let hex = self.squadrons[foe].hex;
            let hit = self.salvo(i) * r.harm * self.rng.range(0.5, 1.5);
            self.squadrons[i].loads = r.round_secs;
            self.tell(What::SeaFight, 2, hex, i as f32, foe as f32);
            self.hull_hit(foe, hit);
        }
    }
    /// Aircraft go for warships before anything else over the sea. Flak keeps some of them off.
    fn bomb_ships(&mut self, part: f32) {
        for side in 0..2 {
            if !self.aloft.on && self.wings(side, Mission::Sea) <= 0.0 {
                continue;
            }
            let seen = self
                .out(1 - side)
                .filter(|&i| self.spies(side, self.squadrons[i].hex));
            let Some(i) =
                seen.max_by(|&a, &b| self.salvo(a).total_cmp(&self.salvo(b)).then(b.cmp(&a)))
            else {
                continue;
            };
            let flak = rules().squadrons[self.squadrons[i].row].flak;
            let wings = self.wings_at(side, Mission::Sea, self.squadrons[i].hex);
            let hit = wings * rules().seas.bombs / (1.0 + flak) * part;
            self.hull_hit(i, hit);
        }
    }

    /// Where a side needs its ships: the water that its goods and its troops cross.
    fn sea_lanes(&self, side: usize) -> Vec<(usize, f32)> {
        let mut lanes: Vec<(usize, f32)> = vec![];
        for d in self.dumps.iter().filter(|d| !d.gone && d.side == side) {
            if matches!(d.base, Base::Edge | Base::Beach | Base::Port) {
                if let Some(h) = self.berth(d.hex) {
                    lanes.push((h, 2.0));
                }
            }
        }
        for (u, unit) in self.units.iter().enumerate() {
            if !unit.gone && unit.side == side && self.afloat(u) && self.sea(unit.hex) {
                lanes.push((unit.hex, 4.0));
            }
        }
        lanes
    }
    /// Gives a task to every squadron that waits for one. The player's own orders stand.
    fn admiral(&mut self, side: usize) {
        let r = &rules().seas;
        let lanes = [self.sea_lanes(side), self.sea_lanes(1 - side)];
        for i in 0..self.squadrons.len() {
            let s = &self.squadrons[i];
            if s.side != side || s.gone || (s.in_port && s.wait > 0.0) {
                continue;
            }
            let full = rules().squadrons[s.row].hull;
            // Nobody stays out for ever, not even on the player's orders.
            if !s.in_port && (s.wait <= 0.0 || s.hull < full * r.breaks) {
                if s.task != Task::Home {
                    self.sail_out(i, Task::Home, 0);
                }
                continue;
            }
            if s.own || (!s.in_port && s.task == Task::Home) || (s.in_port && s.hull < full * 0.9) {
                continue;
            }
            if let Some((task, hex)) = self.best_task(i, &lanes) {
                if s.task != task || s.goal != hex || s.in_port {
                    self.sail_out(i, task, hex);
                }
            }
        }
    }
    /// The water that a squadron can reach without passing the guns of a fort.
    fn open_water(&self, side: usize, from: usize) -> Vec<bool> {
        let mut open = vec![false; self.map.grid.len()];
        open[from] = true;
        let mut line = vec![from];
        while let Some(h) = line.pop() {
            for n in self.joined(h) {
                if !open[n] && self.sea(n) && self.coast_guns(side, n) <= 0.0 {
                    open[n] = true;
                    line.push(n);
                }
            }
        }
        open
    }
    fn best_task(&self, i: usize, lanes: &[Vec<(usize, f32)>; 2]) -> Option<(Task, usize)> {
        let r = &rules().seas;
        let s = &self.squadrons[i];
        let (side, guns) = (s.side, self.salvo(i));
        let far = |h: usize| self.map.grid.distance(s.hex, h) as f32;
        let open = self.open_water(side, s.hex);
        let mut best: Option<(f32, Task, usize)> = None;
        let mut put = |score: f32, task: Task, hex: usize| {
            let better = |b: (f32, Task, usize)| score > b.0 || (score == b.0 && hex < b.2);
            if score > 0.0 && best.is_none_or(better) {
                best = Some((score, task, hex));
            }
        };
        // What the enemy has at sea within some hexes, as far as this side knows.
        let foes = |h: usize| -> f32 {
            let near = |&o: &usize| {
                let at = self.squadrons[o].hex;
                self.map.grid.distance(at, h) <= r.reach && self.spies(side, at)
            };
            self.out(1 - side).filter(near).map(|o| self.salvo(o)).sum()
        };
        let friends = |h: usize| -> f32 {
            let there = |&o: &usize| {
                let f = &self.squadrons[o];
                o != i && f.task != Task::Home && self.map.grid.distance(f.goal, h) <= r.reach
            };
            self.out(side).filter(there).map(|o| self.salvo(o)).sum()
        };
        for (whose, lane) in lanes.iter().enumerate() {
            for &(hex, worth) in lane {
                let (theirs, ours) = (foes(hex), friends(hex));
                // Not into more guns than it can stand, on ships or on the coast.
                if !open[hex] || theirs * r.dares > guns + ours {
                    continue;
                }
                let need = if whose == 0 { 1.0 + theirs / guns } else { 0.8 };
                put(
                    worth * need / (1.0 + ours / guns) / (20.0 + far(hex)),
                    Task::Cover,
                    hex,
                );
            }
        }
        if let Some(hex) = self.shore_target(side, |h| {
            self.off(side, s.hex, h)
                .is_some_and(|w| open[w] && foes(w) * r.dares <= guns)
        }) {
            let more = 1.0 + friends(hex) / guns;
            put(
                3.0 * guns / (guns + r.big) * 2.0 / more / (20.0 + far(hex)),
                Task::Shell,
                hex,
            );
        }
        best.map(|b| (b.1, b.2))
    }
}
