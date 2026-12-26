//! The only way into a war. Each command carries its side, so two people could send them.
use crate::cheat::Cheat;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::supply::Base;
use crate::unit::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(i32)]
pub enum Refusal {
    Done,
    NoUnit,
    NotYours,
    NoWay,
    Broken,
    NearDump,
    AllDumps,
    NoStores,
    NothingLeft,
    TooMany,
    NoParent,
    FixedDump,
    NoWings,
    NotYourPort,
    TooClose,
    Over,
    NoEngineers,
    BadGround,
    NothingToDo,
    NoMaterials,
    NoFleet,
    OutOfRange,
    NoRaiders,
    InPort,
    NoSea,
    NoHelis,
    NoLift,
    NoTarget,
    TooFar,
    TooManyTargets,
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Command {
    Move {
        unit: usize,
        to: usize,
    },
    Halt {
        unit: usize,
    },
    Pace {
        unit: usize,
        pace: Pace,
    },
    Stance {
        unit: usize,
        stance: Stance,
    },
    /// Splits a battlegroup off: a row of `GROUPS`.
    Detach {
        unit: usize,
        group: usize,
    },
    /// Sends a battlegroup back to its division.
    Join {
        unit: usize,
    },
    Found {
        unit: usize,
    },
    Priority {
        dump: usize,
        level: usize,
    },
    /// Blows up a dump. [54.17]
    Blow {
        dump: usize,
    },
    /// Gives a job this many wings.
    Air {
        job: usize,
        wings: usize,
    },
    /// Shares of the ships, in percent. Stores take what is left. Below zero, the staff decide.
    Mix {
        fuel: i32,
        ammo: i32,
    },
    /// Share of the ships for a port, in percent. Below zero, the staff decide.
    Ship {
        town: usize,
        share: i32,
    },
    /// Rommel goes to this unit.
    Lead {
        unit: usize,
    },
    AutoDumps {
        on: bool,
    },
    /// Somewhere to go after the orders it has.
    Then {
        unit: usize,
        to: usize,
    },
    /// Leaves a unit to its commander, or takes it back.
    Delegate {
        unit: usize,
        on: bool,
    },
    /// Leaves the wings to the air staff.
    AutoAir {
        on: bool,
    },
    /// Sets the engineers of a unit to work, or stops them.
    Work {
        unit: usize,
        work: Option<crate::works::Work>,
    },
    /// The fleet shells a hex of coast. Beyond the map, the staff decide.
    Fleet {
        hex: usize,
    },
    /// A party goes for a dump of the enemy. Beyond the list, the staff decide.
    Raid {
        dump: usize,
    },
    /// What sort of general the computer is for a side. See `General::decode`.
    General {
        side: usize,
        sort: usize,
    },
    /// A task for a squadron, at a hex. Beyond the list, the admiral decides about all of them.
    Sail {
        squadron: usize,
        task: usize,
        hex: usize,
    },
    /// Helicopters take a unit to a hex.
    Fly {
        unit: usize,
        to: usize,
    },
    /// Aircraft go for this unit of the enemy. Beyond the list, the staff decide.
    Bomb {
        unit: usize,
    },
    /// Aircraft go for a target, a row of `AIMS`, until it is called off. The number after the last row calls one off, by its
    /// place in the list. Beyond the list, all of them. Only a war with airfields has it. See `skies.rs`.
    Target {
        aim: usize,
        at: usize,
    },
    /// From the dev menu.
    Cheat(Cheat),
}

impl Command {
    /// From the numbers the client sends.
    pub fn decode(op: i32, a: i32, b: i32) -> Option<Command> {
        let (x, y) = (
            usize::try_from(a).unwrap_or(usize::MAX),
            usize::try_from(b).unwrap_or(usize::MAX),
        );
        Some(match op {
            0 => Command::Move { unit: x, to: y },
            1 => Command::Halt { unit: x },
            2 => Command::Pace {
                unit: x,
                pace: if b > 0 { Pace::Push } else { Pace::March },
            },
            3 => Command::Stance {
                unit: x,
                stance: [Stance::Hold, Stance::Delay, Stance::FallBack][y.min(2)],
            },
            4 => Command::Detach { unit: x, group: y },
            5 => Command::Join { unit: x },
            6 => Command::Found { unit: x },
            7 => Command::Priority {
                dump: x,
                level: y.min(2),
            },
            8 => Command::Blow { dump: x },
            9 => Command::Air { job: x, wings: y },
            10 => Command::Mix { fuel: a, ammo: b },
            11 => Command::Ship { town: x, share: b },
            12 => Command::Lead { unit: x },
            13 => Command::AutoDumps { on: a > 0 },
            14 => Command::Then { unit: x, to: y },
            15 => Command::Delegate { unit: x, on: b > 0 },
            16 => Command::AutoAir { on: a > 0 },
            17 => Command::General { side: x, sort: y },
            18 => Command::Work {
                unit: x,
                work: crate::works::ALL.get(y).copied(),
            },
            19 => Command::Fleet { hex: x },
            20 => Command::Raid { dump: x },
            // The squadron and its task share a number.
            21 => Command::Sail {
                squadron: x >> 2,
                task: x & 3,
                hex: y,
            },
            22 => Command::Fly { unit: x, to: y },
            23 => Command::Bomb { unit: x },
            24 => Command::Target { aim: x, at: y },
            _ => return Cheat::decode(op, a, b).map(Command::Cheat),
        })
    }
}

impl Game {
    pub fn command(&mut self, side: usize, c: Command) -> Result<(), Refusal> {
        use Command::*;
        enter(self.rules);
        if self.over.is_some() {
            return Err(Refusal::Over);
        }
        match c {
            // The page gives it for a side that has no player. It is in the save, like any order.
            General { side: of, sort } => {
                if !self.computer.get(of).is_some_and(|on| *on) {
                    return Err(Refusal::NotYours);
                }
                self.plans.general[of] =
                    crate::brain::General::decode(sort).ok_or(Refusal::NoUnit)?;
            }
            Move { unit, to } => {
                self.mine(side, unit)?;
                if to >= self.map.grid.len() || !self.firm(to) {
                    return Err(Refusal::NoWay);
                }
                if !self.units[unit].can_act() {
                    return Err(Refusal::Broken);
                }
                if to == self.units[unit].hex {
                    self.units[unit].halt();
                    return Ok(());
                }
                if self.route(unit, self.units[unit].hex, to).is_none()
                    && self.by_sea(unit, to).is_none()
                    && self.by_tunnel(unit, to).is_none()
                {
                    return Err(Refusal::NoWay);
                }
                let led = self.rommel == Some(unit);
                let wait = if led {
                    0.0
                } else {
                    rules().command.delay[side]
                        * (1.0 + self.units[unit].gift(|t| t.delay)).max(rules().grit.least)
                };
                self.units[unit].joining = false;
                self.units[unit].lift = None;
                self.units[unit].then.clear();
                self.units[unit].order = Some(Order { to, wait });
            }
            Halt { unit } => {
                self.mine(side, unit)?;
                // Nobody gets off a ship at sea.
                if !self.afloat(unit) {
                    self.units[unit].halt();
                }
            }
            Pace { unit, pace } => {
                self.mine(side, unit)?;
                self.units[unit].pace = pace;
            }
            Stance { unit, stance } => {
                self.mine(side, unit)?;
                self.units[unit].stance = stance;
            }
            Detach { unit, group } => self.detach(side, unit, group)?,
            Join { unit } => {
                self.mine(side, unit)?;
                let parent = self.units[unit]
                    .parent
                    .filter(|&p| !self.units[p].gone)
                    .ok_or(Refusal::NoParent)?;
                if !self.merge(unit) {
                    self.command(
                        side,
                        Move {
                            unit,
                            to: self.units[parent].hex,
                        },
                    )?;
                    self.units[unit].joining = true;
                }
            }
            Found { unit } => {
                self.mine(side, unit)?;
                let need = rules().supply.dump_stores;
                if self.units[unit].stock[STORES] < need {
                    return Err(Refusal::NoStores);
                }
                self.found(side, self.units[unit].hex)?;
                self.units[unit].stock[STORES] -= need;
                self.units[unit].spend(rules().effort.dump);
            }
            Priority { dump, level } => {
                self.my_dump(side, dump)?;
                self.dumps[dump].priority = level;
            }
            Blow { dump } => {
                self.my_dump(side, dump)?;
                if matches!(self.dumps[dump].base, Base::Edge | Base::Depot) {
                    return Err(Refusal::FixedDump);
                }
                let hex = self.dumps[dump].hex;
                self.dumps[dump].goods = [0.0; 4];
                if let Some(t) = self.dumps[dump].town {
                    self.level[t] = 0.0;
                }
                self.dumps[dump].gone = self.dumps[dump].base == Base::Field;
                self.tell(What::DumpBlown, 2, hex, side as f32, 0.0);
            }
            Air { job, wings } => {
                if job >= 6 {
                    return Err(Refusal::NoWings);
                }
                if self.aloft.on {
                    return self.order_share(side, job, wings);
                }
                let others: usize = (0..6)
                    .filter(|&j| j != job)
                    .map(|j| self.air[side][j])
                    .sum();
                // Written so that no number is too big for it.
                if wings > self.wings_of(side).saturating_sub(others) {
                    return Err(Refusal::NoWings);
                }
                self.air[side][job] = wings;
                self.auto_air[side] = false;
            }
            Bomb { unit } => self.pick_target(side, unit)?,
            Target { aim, at } => self.order_task(side, aim, at)?,
            Mix { .. } | Ship { .. } if side != 0 => return Err(Refusal::NotYours),
            Mix { fuel, ammo } => {
                self.auto_mix = fuel < 0;
                if fuel >= 0 {
                    let f = fuel.min(100) as f32 / 100.0;
                    let a = (ammo.max(0) as f32 / 100.0).min(1.0 - f);
                    self.mix = [f, a, 1.0 - f - a];
                }
            }
            Ship { town, share } => {
                if share >= 0 {
                    if town >= self.ship_to.len() || !self.quays(town) {
                        return Err(Refusal::NotYourPort);
                    }
                    self.auto_ships = false;
                    let others: f32 = self.ship_to.iter().sum::<f32>() - self.ship_to[town];
                    self.ship_to[town] = (share as f32 / 100.0).min(1.0 - others).max(0.0);
                } else {
                    self.auto_ships = true;
                    self.plan_ships();
                }
            }
            Lead { unit } => {
                self.mine(side, unit)?;
                if side != 0 || !self.has_leader() {
                    return Err(Refusal::NotYours);
                }
                self.rommel = Some(unit);
            }
            AutoDumps { on } => self.auto_dumps[side] = on,
            Then { unit, to } => {
                self.mine(side, unit)?;
                let idle = self.units[unit].goal.is_none() && self.units[unit].order.is_none();
                if idle && self.units[unit].lift.is_none() {
                    return self.command(side, Move { unit, to });
                }
                if to >= self.map.grid.len() || !self.firm(to) {
                    return Err(Refusal::NoWay);
                }
                self.units[unit].then.push(to);
            }
            Delegate { unit, on } => {
                self.mine(side, unit)?;
                self.units[unit].delegated = on;
            }
            Fleet { hex } => {
                if self.fleets[side].guns <= 0.0 {
                    return Err(Refusal::NoFleet);
                }
                if hex >= self.map.grid.len() {
                    self.auto_fleet[side] = true;
                    return Ok(());
                }
                if !self.in_reach(side, hex) {
                    return Err(Refusal::OutOfRange);
                }
                if self.fleets[side].at.is_none() && self.fleets[side].wait > 0.0 {
                    return Err(Refusal::NoFleet);
                }
                self.auto_fleet[side] = false;
                self.sail_fleet(side, hex);
            }
            Sail {
                squadron,
                task,
                hex,
            } => {
                use crate::squadron::Task;
                if squadron >= self.squadrons.len() {
                    for s in self.squadrons.iter_mut().filter(|s| s.side == side) {
                        s.own = false;
                    }
                    return Ok(());
                }
                let s = &self.squadrons[squadron];
                if s.gone || s.side != side {
                    return Err(Refusal::NotYours);
                }
                if s.in_port && s.wait > 0.0 {
                    return Err(Refusal::InPort);
                }
                let task = [Task::Home, Task::Cover, Task::Hunt, Task::Shell][task.min(3)];
                let needs = matches!(task, Task::Cover | Task::Shell);
                if (needs && hex >= self.map.grid.len()) || !self.sail_out(squadron, task, hex) {
                    return Err(Refusal::NoSea);
                }
                self.squadrons[squadron].own = true;
            }
            Fly { unit, to } => {
                self.mine(side, unit)?;
                if to >= self.map.grid.len() {
                    return Err(Refusal::NoWay);
                }
                if !self.units[unit].can_act() {
                    return Err(Refusal::Broken);
                }
                self.board_helis(unit, to)?;
            }
            Command::Cheat(c) => self.cheat(side, c)?,
            Raid { dump } => {
                if dump >= self.dumps.len() {
                    self.auto_raids[side] = true;
                    return Ok(());
                }
                let d = &self.dumps[dump];
                if d.gone || d.side == side {
                    return Err(Refusal::NoUnit);
                }
                if self.ready_parties(side) == 0 {
                    return Err(Refusal::NoRaiders);
                }
                self.auto_raids[side] = false;
                self.send_party(side, dump);
            }
            Work { unit, work } => {
                use crate::works::Bar;
                self.mine(side, unit)?;
                let Some(work) = work else {
                    self.units[unit].work = None;
                    return Ok(());
                };
                self.begin(unit, work).map_err(|b| match b {
                    Bar::NoEngineers => Refusal::NoEngineers,
                    Bar::Ground => Refusal::BadGround,
                    Bar::Nothing => Refusal::NothingToDo,
                    Bar::Enemy => Refusal::TooClose,
                    Bar::Goods => Refusal::NoMaterials,
                })?;
            }
            AutoAir { on } => {
                self.auto_air[side] = on;
                self.plan_air(side);
            }
        }
        Ok(())
    }

    fn mine(&self, side: usize, unit: usize) -> Result<(), Refusal> {
        let u = self
            .units
            .get(unit)
            .filter(|u| !u.gone)
            .ok_or(Refusal::NoUnit)?;
        if u.side == side {
            Ok(())
        } else {
            Err(Refusal::NotYours)
        }
    }
    fn my_dump(&self, side: usize, dump: usize) -> Result<(), Refusal> {
        let d = self
            .dumps
            .get(dump)
            .filter(|d| !d.gone)
            .ok_or(Refusal::NoUnit)?;
        if d.side == side {
            Ok(())
        } else {
            Err(Refusal::NotYours)
        }
    }

    /// What a battlegroup would take, or why there cannot be one.
    pub fn split(&self, unit: usize, group: usize) -> Result<[f32; 5], Refusal> {
        let u = &self.units[unit];
        if u.wild() {
            let half = self.half(unit).filter(|h| h.0 == group + 1);
            return half.map(|h| h.1).ok_or(Refusal::NothingLeft);
        }
        if u.group > 0 || group >= GROUPS.len() || u.size < 3.0 || self.afloat(unit) {
            return Err(Refusal::NothingLeft);
        }
        let out = self
            .units
            .iter()
            .filter(|g| !g.gone && g.parent == Some(unit));
        if out.clone().any(|g| g.group == group + 1) || out.count() >= rules().command.groups {
            return Err(Refusal::TooMany);
        }
        let mut part = [0.0; 5];
        for (i, p) in part.iter_mut().enumerate() {
            *p = u.force[i] * GROUPS[group].1[i];
        }
        // It has to be worth sending.
        let core = [
            part[MEN] + part[TANKS],
            part[MEN],
            part[GUNS] + part[AT],
            part[CARS],
        ][group];
        let needs = [
            part[TANKS] >= 3.0,
            part[MEN] >= 3.0,
            core >= 3.0,
            core >= 1.0,
        ][group];
        if needs {
            Ok(part)
        } else {
            Err(Refusal::NothingLeft)
        }
    }

    fn detach(&mut self, side: usize, unit: usize, group: usize) -> Result<(), Refusal> {
        self.mine(side, unit)?;
        let part = self.split(unit, group)?;
        if self.units[unit].wild() {
            return self.part(unit).map(|_| ());
        }
        let mut g = self.units[unit].clone();
        g.halt();
        // The engineers who are at work stay with the division.
        g.work = None;
        (g.group, g.parent, g.size) = (group + 1, Some(unit), 1.0);
        (g.force, g.broken) = (part, 0.0);
        for (i, share) in GROUPS[group].1.into_iter().enumerate() {
            g.full[i] = self.units[unit].full[i] * share;
        }
        let whole = &mut self.units[unit];
        let share = part.iter().sum::<f32>() / whole.points().max(0.1);
        for i in 0..5 {
            whole.force[i] -= part[i];
            whole.full[i] -= g.full[i];
        }
        for i in 0..4 {
            g.stock[i] = whole.stock[i] * share;
            whole.stock[i] -= g.stock[i];
        }
        if group == 3 {
            g.arm = Arm::Recon;
        } else if group != 0 && whole.arm == Arm::Armour {
            g.arm = Arm::Motor;
        }
        whole.spend(rules().effort.detach);
        g.spend(rules().effort.detach);
        self.units.push(g);
        Ok(())
    }

    /// Puts a battlegroup back into its division, if they are on the same hex.
    pub(crate) fn merge(&mut self, unit: usize) -> bool {
        let Some(p) = self.units[unit].parent.filter(|&p| !self.units[p].gone) else {
            return false;
        };
        if self.units[p].hex != self.units[unit].hex || self.units[unit].gone {
            return false;
        }
        let g = self.units[unit].clone();
        let whole = &mut self.units[p];
        let share = g.points() / (whole.points() + g.points()).max(0.1);
        whole.cohesion += (g.cohesion - whole.cohesion) * share;
        whole.learned += (g.learned - whole.learned) * share;
        whole.broken += g.broken;
        for i in 0..5 {
            whole.force[i] += g.force[i];
            whole.full[i] += g.full[i];
        }
        for i in 0..4 {
            whole.stock[i] += g.stock[i];
        }
        self.units[unit].gone = true;
        if self.rommel == Some(unit) {
            self.rommel = Some(p);
        }
        true
    }
}
