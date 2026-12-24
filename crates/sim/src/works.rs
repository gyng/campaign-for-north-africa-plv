//! What engineers do: lay minefields, real ones and false ones, lift those of the enemy, and dig fortifications.
//! Every division has its own, and they work for as long as it stays put. [24.0 to 26.0]
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::map::Terrain;
use crate::unit::*;
use crate::weather::Sky;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Work {
    Mines,
    /// A few tins and some wire. It costs next to nothing, and it is gone once somebody walks in. [26.3]
    Dummy,
    Fort,
    /// Takes up the minefield here or on the next hex.
    Lift,
    /// Salt or oil in the well of this town. [52.8]
    Poison,
    Sweeten,
    /// A few men or cars go and look at the enemy close by. No engineers are needed. [16.1]
    Patrol,
    /// Dummy tanks, left where they are built. [16.4]
    Decoy,
}
pub const WORKS: [&str; 8] = [
    "mines", "dummy", "fort", "lift", "poison", "sweeten", "patrol", "decoy",
];
pub const ALL: [Work; 8] = [
    Work::Mines,
    Work::Dummy,
    Work::Fort,
    Work::Lift,
    Work::Poison,
    Work::Sweeten,
    Work::Patrol,
    Work::Decoy,
];

#[derive(Clone, Debug)]
pub struct Field {
    pub hex: usize,
    pub side: usize,
    pub dummy: bool,
    /// Whether the other side knows of it.
    pub found: bool,
}

/// Why a unit cannot do a piece of work.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Bar {
    NoEngineers,
    Ground,
    Nothing,
    Enemy,
    Goods,
}

impl Unit {
    /// Battlegroups leave the engineers with the division.
    pub fn engineers(&self) -> bool {
        self.group == 0 && self.size >= 2.0 && self.force[MEN] >= rules().works.men
    }
    /// Armoured cars, or infantry on wheels. [16.11]
    pub fn scouts(&self) -> bool {
        self.force[CARS] >= 1.0 || (self.wheels() && self.force[MEN] >= 1.0)
    }
}

/// What dummy tanks look like from far away.
pub(crate) const DUMMY: [f32; 5] = [0.0, 12.0, 0.0, 0.0, 0.0];

impl Game {
    pub fn field(&self, hex: usize) -> Option<&Field> {
        self.fields.iter().find(|f| f.hex == hex)
    }
    /// How much a fortification helps whoever holds it, in steps. [25.2]
    pub fn walls(&self, hex: usize) -> f32 {
        let at: Vec<f32> = (0..rules().works.shift.len()).map(|i| i as f32).collect();
        curve(&at, &rules().works.shift, self.forts[hex])
    }
    /// A minefield that a side has to get through. It may not know of it.
    pub(crate) fn mined(&self, hex: usize, side: usize) -> bool {
        self.field(hex).is_some_and(|f| f.side != side)
    }
    /// One that it knows of, so it looks for another way.
    pub(crate) fn known_mines(&self, hex: usize, side: usize) -> bool {
        self.field(hex).is_some_and(|f| f.side != side && f.found)
    }
    /// `known_mines` for every hex, or nothing if there are no fields.
    pub(crate) fn mine_map(&self, side: usize) -> Vec<bool> {
        if self.fields.is_empty() {
            return vec![];
        }
        let mut all = vec![false; self.map.grid.len()];
        // The first field on a hex is the one that counts.
        for f in self.fields.iter().rev() {
            all[f.hex] = f.side != side && f.found;
        }
        all
    }
    /// Effort on top of the ground to enter a minefield. [8.37]
    pub(crate) fn through(&self, u: &Unit, hex: usize) -> f32 {
        if self.field(hex).is_some_and(|f| f.dummy) {
            return 0.0;
        }
        self.feared(u, hex)
    }
    /// The same for whoever plans a way, and cannot know that a field is a false one.
    pub(crate) fn feared(&self, u: &Unit, hex: usize) -> f32 {
        let w = &rules().works;
        match self.field(hex) {
            Some(f) if f.side == u.side => 0.0,
            Some(_) if u.wheels() && !u.engineers() => u.allowance(),
            Some(_) => w.crossing,
            None => 0.0,
        }
    }
    /// What happens to a unit that has come into a field of the other side.
    pub(crate) fn tread(&mut self, u: usize) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        let Some(i) = self
            .fields
            .iter()
            .position(|f| f.hex == hex && f.side != side)
        else {
            return;
        };
        if self.fields[i].dummy {
            self.fields.remove(i);
            self.tell(What::FalseMines, 2, hex, u as f32, side as f32);
            return;
        }
        self.fields[i].found = true;
        let w = &rules().works;
        let bare = self.units[u].wheels() && !self.units[u].engineers();
        let lost = if bare && self.rng.unit() < w.risk {
            w.loss
        } else {
            0.0
        };
        let unit = &mut self.units[u];
        let broken = unit.force[TANKS] * w.wear;
        unit.force[TANKS] -= broken;
        unit.broken += broken;
        let worst = if unit.force[TANKS] > 0.0 { TANKS } else { CARS };
        unit.force[worst] = (unit.force[worst] - lost).max(0.0);
        self.tell(What::Mines, 2, hex, u as f32, side as f32);
    }

    /// The field that a unit would lift: here, or next door.
    fn to_lift(&self, u: usize) -> Option<usize> {
        let unit = &self.units[u];
        let near = self.map.grid.around(unit.hex).into_iter().flatten();
        std::iter::once(unit.hex)
            .chain(near)
            .find(|&h| self.known_mines(h, unit.side))
    }
    pub fn can_work(&self, u: usize, work: Work) -> Result<(), Bar> {
        let unit = &self.units[u];
        let hex = unit.hex;
        let able = match work {
            Work::Patrol => unit.scouts(),
            _ => unit.engineers(),
        };
        if !able || !unit.can_act() {
            return Err(Bar::NoEngineers);
        }
        let t = self.map.terrain[hex];
        let town = self.map.town(hex);
        let near = self.enemy_near(hex, unit.side);
        match work {
            Work::Mines | Work::Dummy => {
                let big = town.is_some_and(|t| self.map.towns[t].size > 2);
                if big || !matches!(t, Terrain::Clear | Terrain::Gravel | Terrain::Rough) {
                    return Err(Bar::Ground);
                }
                if self.field(hex).is_some() {
                    return Err(Bar::Nothing);
                }
                if near {
                    return Err(Bar::Enemy);
                }
            }
            Work::Fort => {
                let soft = matches!(
                    t,
                    Terrain::Mountain
                        | Terrain::Marsh
                        | Terrain::Sand
                        | Terrain::Delta
                        | Terrain::Paddy
                        | Terrain::River
                );
                if soft {
                    return Err(Bar::Ground);
                }
                if self.forts[hex] >= rules().works.levels {
                    return Err(Bar::Nothing);
                }
                if near {
                    return Err(Bar::Enemy);
                }
            }
            Work::Lift => {
                self.to_lift(u).ok_or(Bar::Nothing)?;
            }
            Work::Poison | Work::Sweeten => {
                let t = town.ok_or(Bar::Nothing)?;
                if self.well_room(t).is_none() || self.poisoned[t] == (work == Work::Poison) {
                    return Err(Bar::Nothing);
                }
            }
            Work::Patrol => {
                self.to_scout(u).ok_or(Bar::Nothing)?;
            }
            Work::Decoy => {
                let own = |v: &&Unit| !v.gone && v.fake && v.side == unit.side;
                if unit.italian || self.units.iter().filter(own).count() >= rules().works.decoys {
                    return Err(Bar::Nothing);
                }
                if near {
                    return Err(Bar::Enemy);
                }
            }
        }
        if self.pay(u, work).is_none() {
            return Err(Bar::Goods);
        }
        Ok(())
    }
    /// What it costs, and whether that comes off the unit's dump. None if nobody has it.
    fn pay(&self, u: usize, work: Work) -> Option<(Goods, Option<usize>)> {
        let cost = Self::work_cost(work);
        let has = |goods: &Goods| goods.iter().zip(cost).all(|(have, need)| *have >= need);
        let dump = self.units[u]
            .dump
            .filter(|&d| !self.dumps[d].gone && has(&self.dumps[d].goods));
        if dump.is_some() || has(&self.units[u].stock) {
            Some((cost, dump))
        } else {
            None
        }
    }
    /// Tons that a piece of work takes.
    pub fn work_cost(work: Work) -> Goods {
        let w = &rules().works;
        let (ammo, stores) = match work {
            Work::Mines => (w.mine_ammo, w.mine_stores),
            Work::Dummy => (0.0, w.dummy_stores),
            Work::Fort => (0.0, w.fort_stores),
            Work::Decoy => (0.0, w.decoy_stores),
            _ => (0.0, 0.0),
        };
        [0.0, ammo, stores, 0.0]
    }
    /// Seconds that a piece of work takes.
    pub fn work_secs(work: Work) -> f32 {
        let w = &rules().works;
        let stages = match work {
            Work::Fort => w.dig,
            Work::Dummy => w.dummy,
            Work::Poison => w.poison,
            Work::Sweeten => w.sweeten,
            Work::Patrol => w.patrol,
            Work::Decoy => w.decoy,
            Work::Mines | Work::Lift => w.lay,
        };
        stages * rules().time.stage_secs
    }
    pub(crate) fn begin(&mut self, u: usize, work: Work) -> Result<(), Bar> {
        self.can_work(u, work)?;
        let (cost, dump) = self.pay(u, work).ok_or(Bar::Goods)?;
        let from = match dump {
            Some(d) => &mut self.dumps[d].goods,
            None => &mut self.units[u].stock,
        };
        for (have, less) in from.iter_mut().zip(cost) {
            *have -= less;
        }
        self.units[u].halt();
        self.units[u].work = Some((work, Self::work_secs(work)));
        Ok(())
    }

    /// Everybody who digs, `secs` further on.
    pub(crate) fn toil(&mut self, secs: f32) {
        for u in 0..self.units.len() {
            let unit = &self.units[u];
            let Some((work, left)) = unit.work else {
                continue;
            };
            let watched = unit.hot > 0.0 && work != Work::Patrol;
            if unit.gone || !unit.can_act() || unit.goal.is_some() || unit.order.is_some() {
                self.units[u].work = None;
                continue;
            }
            // Shells and bad weather stop the work, but what is done is done. [24.22]
            if watched || matches!(self.sky_at(unit.hex), Sky::Rain | Sky::Storm) {
                continue;
            }
            if left > secs {
                self.units[u].work = Some((work, left - secs));
                continue;
            }
            let (hex, side) = (unit.hex, unit.side);
            self.units[u].work = None;
            match work {
                Work::Mines | Work::Dummy => {
                    if self.field(hex).is_none() {
                        let dummy = work == Work::Dummy;
                        self.fields.push(Field {
                            hex,
                            side,
                            dummy,
                            found: false,
                        });
                    }
                }
                Work::Fort => {
                    self.forts[hex] = (self.forts[hex] + 1.0).min(rules().works.levels);
                }
                Work::Lift => {
                    if let Some(at) = self.to_lift(u) {
                        self.fields.retain(|f| f.hex != at);
                    }
                }
                Work::Poison | Work::Sweeten => {
                    if let Some(t) = self.map.town(hex) {
                        let bad = work == Work::Poison;
                        self.poisoned[t] = bad;
                        self.tell(What::Well, 2, hex, t as f32, bad as u8 as f32);
                    }
                }
                Work::Patrol => self.come_back(u),
                Work::Decoy => {
                    let mut fake = self.units[u].clone();
                    fake.halt();
                    (fake.group, fake.size, fake.fake) = (1, 1.0, true);
                    (fake.force, fake.broken, fake.seen) = ([0.0; 5], 0.0, None);
                    fake.glimpse = DUMMY;
                    self.units.push(fake);
                }
            }
            self.tell(What::WorkDone, side, hex, u as f32, work as u8 as f32);
        }
        // Whoever stands beside a field, or on it, sees it.
        for i in 0..self.fields.len() {
            let f = &self.fields[i];
            if !f.found && (self.enemy_near(f.hex, f.side) || self.enemy_on(f.hex, f.side)) {
                self.fields[i].found = true;
            }
        }
    }
    /// The enemy that a patrol from here would look at: the biggest within two hexes.
    fn to_scout(&self, u: usize) -> Option<usize> {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        (0..self.units.len())
            .filter(|&o| {
                let v = &self.units[o];
                !v.gone
                    && v.side != side
                    && v.scouted < self.tick
                    && self.sight[side][v.hex]
                    && self.map.grid.distance(v.hex, hex) <= 2
            })
            .max_by(|&a, &b| {
                let much = |o: usize| self.units[o].glimpse.iter().sum::<f32>();
                much(a).total_cmp(&much(b)).then(b.cmp(&a))
            })
    }
    fn come_back(&mut self, u: usize) {
        let Some(foe) = self.to_scout(u) else { return };
        let w = &rules().works;
        let (hex, side) = (self.units[foe].hex, self.units[u].side);
        if self.rng.unit() < w.patrol_lost {
            let force = &mut self.units[u].force;
            let from = if force[CARS] >= 1.0 { CARS } else { MEN };
            force[from] = (force[from] - 1.0).max(0.0);
        }
        // It sees the mines and the canvas as well.
        for f in self.fields.iter_mut().filter(|f| f.side != side) {
            f.found |= self.map.grid.distance(f.hex, hex) <= 1;
        }
        if self.units[foe].fake {
            return self.unmask(foe);
        }
        self.units[foe].scouted =
            self.tick + (w.patrol_known * rules().time.stage_secs * TICK_HZ) as u32;
        self.tell(
            What::Scouted,
            side,
            hex,
            foe as f32,
            self.units[foe].side as f32,
        );
    }
    /// Somebody saw that the tanks are canvas.
    pub(crate) fn unmask(&mut self, u: usize) {
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        self.units[u].gone = true;
        self.tell(What::Unmasked, 2, hex, side as f32, 0.0);
    }
    /// Shells and bombs knock a fortification about. [25.3]
    pub(crate) fn batter(&mut self, hex: usize, guns: f32) {
        self.forts[hex] = (self.forts[hex] - guns * rules().works.batter).max(0.0);
    }
    /// What was there before the first day.
    pub(crate) fn lay_works(&mut self) {
        let scene = self.scene();
        for (side, places) in scene.mines.iter().enumerate() {
            for p in places {
                let hex = self.map.place(p);
                if self.field(hex).is_none() {
                    self.fields.push(Field {
                        hex,
                        side,
                        dummy: false,
                        found: false,
                    });
                }
            }
        }
        for (level, places) in scene.forts.iter().enumerate() {
            for p in places {
                let hex = self.map.place(p);
                self.forts[hex] = level as f32 + 1.0;
            }
        }
    }
}
