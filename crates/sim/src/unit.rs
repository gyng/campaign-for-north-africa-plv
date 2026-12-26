//! A division, a brigade, or a battlegroup out of one.
use crate::data::*;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Pace {
    March,
    Push,
}
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Stance {
    /// Stay whatever it costs.
    Hold,
    /// Fight, and give ground when beaten.
    Delay,
    /// Leave before the enemy closes.
    FallBack,
}
/// How a unit gets over the ground: a row of `Game::steps`.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Gait {
    Foot,
    Wheels,
    Skis,
}

/// What a unit is doing, for the client.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum State {
    Resting,
    Waiting,
    Moving,
    Attacking,
    Defending,
    NoFuel,
    NoWater,
    Broken,
}
pub const STATES: [&str; 8] = [
    "resting",
    "waiting",
    "moving",
    "attacking",
    "defending",
    "noFuel",
    "noWater",
    "broken",
];

/// Which part of a division a battlegroup takes: men, tanks, guns, anti-tank guns, armoured cars.
pub const GROUPS: [(&str, [f32; 5]); 4] = [
    ("Armour", [0.25, 0.6, 0.25, 0.25, 0.0]),
    ("Infantry", [0.4, 0.0, 0.25, 0.35, 0.0]),
    ("Guns", [0.0, 0.0, 0.5, 0.5, 0.0]),
    ("Recon", [0.1, 0.0, 0.0, 0.1, 1.0]),
];
pub const MEN: usize = 0;
pub const TANKS: usize = 1;
pub const GUNS: usize = 2;
pub const AT: usize = 3;
pub const CARS: usize = 4;

#[derive(Clone, Copy, Debug)]
pub struct Order {
    pub to: usize,
    /// Seconds until the unit acts on it.
    pub wait: f32,
}

#[derive(Clone, Debug)]
pub struct Unit {
    /// Row in the order of battle that its name comes from.
    pub row: usize,
    /// Which part of a division this is: a row of `GROUPS` plus one, or 0 for the division itself.
    pub group: usize,
    pub parent: Option<usize>,
    pub side: usize,
    pub arm: Arm,
    pub tank: usize,
    pub italian: bool,
    pub force: [f32; 5],
    pub full: [f32; 5],
    /// Tanks in the workshops.
    pub broken: f32,
    /// How many lines of its `rearm` it has had.
    pub rearmed: usize,
    /// Stages it has been broken with nothing to eat or drink.
    pub adrift: f32,
    pub morale: f32,
    pub size: f32,
    pub hex: usize,
    /// Where it was before, for as long as `slide` runs. Only for show.
    pub from: usize,
    pub slide: f32,
    pub order: Option<Order>,
    /// Hexes still to enter, the next one last.
    pub way: Vec<usize>,
    /// Stations and hexes of railway still to pass, the next one last. It is on a train.
    pub train: Vec<usize>,
    pub goal: Option<usize>,
    /// Places to go after `goal`, in order.
    pub then: Vec<usize>,
    /// Its commander gives it orders, not the player.
    pub delegated: bool,
    /// On its way back to its division.
    pub joining: bool,
    /// How much of the step to the next hex is done, 0 to 1.
    pub step: f32,
    pub pace: Pace,
    pub stance: Stance,
    /// What its engineers are at, and the seconds that are left of it.
    pub work: Option<(crate::works::Work, f32)>,
    pub effort: f32,
    pub cohesion: f32,
    /// Its cohesion before it fell apart for want of pasta. [52.6]
    pub before_pasta: Option<f32>,
    pub stock: Goods,
    pub state: State,
    /// Seconds since it last moved or fought.
    pub still: f32,
    /// Seconds until it stops counting as in a fight.
    pub hot: f32,
    pub fed: bool,
    pub dump: Option<usize>,
    /// Where the other side last saw it, and when.
    pub seen: Option<(usize, u32)>,
    /// What it had then.
    pub glimpse: [f32; 5],
    pub gone: bool,
    /// Points of morale that it can still gain by training. [17.3]
    pub green: f32,
    /// Points of morale that it has gained in fights.
    pub learned: f32,
    /// Canvas and wood on old lorries, which look like tanks from far off. [16.4]
    pub fake: bool,
    /// The tick up to which the other side knows exactly what it has, after a patrol. [16.1]
    pub scouted: u32,
    /// The enemy stands on every way back to its own country.
    pub ringed: bool,
    /// Where helicopters take it, and the share of the unit that is there. It stays here until all of it is.
    pub lift: Option<(usize, f32)>,
    /// Warnings already given, one bit each, so they are said once.
    pub warned: u8,
    /// Shares of it that bombs have destroyed, added up.
    pub bombed: f32,
    /// Points of men in hospital, flown out by helicopters. They come back bit by bit.
    pub hospital: f32,
}

impl Unit {
    pub fn new(row: usize, hex: usize) -> Unit {
        let r = &rules().units[row];
        let mut u = Unit {
            row,
            group: 0,
            parent: None,
            side: r.side,
            arm: r.arm,
            tank: r.tank,
            italian: r.nation == "italian",
            force: r.force,
            full: r.force,
            broken: 0.0,
            rearmed: 0,
            adrift: 0.0,
            morale: r.morale - r.green,
            size: r.size,
            hex,
            from: hex,
            slide: 0.0,
            order: None,
            way: vec![],
            train: vec![],
            goal: None,
            then: vec![],
            delegated: false,
            joining: false,
            step: 0.0,
            pace: Pace::March,
            stance: Stance::Delay,
            work: None,
            effort: 0.0,
            cohesion: 0.0,
            before_pasta: None,
            stock: [0.0; 4],
            state: State::Resting,
            still: 0.0,
            hot: 0.0,
            fed: true,
            dump: None,
            seen: None,
            glimpse: r.force,
            gone: false,
            green: r.green,
            learned: 0.0,
            fake: false,
            scouted: 0,
            ringed: false,
            lift: None,
            warned: 0,
            bombed: 0.0,
            hospital: 0.0,
        };
        u.stock = u.carries();
        u
    }

    /// Effort it can spend in a stage without harm. [6.1]
    pub fn allowance(&self) -> f32 {
        let e = &rules().effort;
        let arm = match self.arm {
            Arm::Foot => e.foot,
            Arm::Motor => e.motor,
            Arm::Armour => e.armour,
            Arm::Recon => e.recon,
        };
        arm * rules().units[self.row].stride * (1.0 + self.gift(|t| t.stride))
    }
    pub fn wheels(&self) -> bool {
        self.arm != Arm::Foot
    }
    pub fn gait(&self) -> Gait {
        if self.wheels() {
            Gait::Wheels
        } else if rules().way.ski > 0.0 && (rules().units[self.row].skis || self.wild()) {
            Gait::Skis
        } else {
            Gait::Foot
        }
    }
    pub fn points(&self) -> f32 {
        self.force.iter().sum()
    }
    pub fn full_points(&self) -> f32 {
        self.full.iter().sum::<f32>().max(0.01)
    }
    pub fn can_act(&self) -> bool {
        !self.gone
            && !self.fake
            && self.cohesion > rules().effort.broken
            && self.state != State::Broken
    }
    /// Spends effort. What goes over the allowance comes off cohesion, point for point. [6.21]
    pub fn spend(&mut self, effort: f32) {
        self.effort += effort;
        let over = self.effort - self.allowance();
        if over > 0.0 {
            self.effort = self.allowance();
            self.cohesion -= over;
        }
        self.still = 0.0;
    }

    /// Tons of fuel for each point of effort spent moving. [49.13]
    pub fn thirst(&self) -> f32 {
        let s = &rules().supply;
        let trucks = if self.wheels() {
            (self.force[MEN] + self.force[GUNS] + self.force[AT]) * s.trucks_per
        } else {
            0.0
        };
        (self.force[TANKS] * rules().tanks[self.tank].fuel + self.force[CARS] + trucks) * s.fuel
    }
    /// Tons it can carry of each.
    pub fn carries(&self) -> Goods {
        let s = &rules().supply;
        let day = self.daily();
        [
            self.thirst() * self.allowance() * s.carry[0],
            self.salvo() * s.carry[1],
            day[STORES] * s.carry[2] * s.pack[self.side],
            day[WATER] * s.carry[3],
        ]
    }
    /// Tons it fires in a round.
    pub fn salvo(&self) -> f32 {
        let burst = rules().wild.burst;
        if burst > 0.0 {
            return self.fire() * burst;
        }
        self.points() * rules().supply.ammo
    }
    /// Tons it uses in a stage just by being there.
    pub fn daily(&self) -> Goods {
        let s = &rules().supply;
        let pasta = if self.italian {
            self.force[MEN] * s.pasta
        } else {
            0.0
        };
        [
            0.0,
            0.0,
            self.points() * s.stores,
            self.points() * s.water + pasta,
        ]
    }
    /// How full it is of one thing, 0 to 1.
    pub fn has(&self, good: usize) -> f32 {
        let room = self.carries()[good];
        if room > 0.01 {
            (self.stock[good] / room).clamp(0.0, 1.0)
        } else {
            1.0
        }
    }

    /// Raw strength in an assault. Tanks without as many men beside them count half. [15.4]
    pub fn attack(&self) -> f32 {
        self.attack_of(&self.force)
    }
    /// The same if it were as strong as `force`, which is how an enemy knows it.
    pub(crate) fn attack_of(&self, force: &[f32; 5]) -> f32 {
        let f = &rules().fight;
        let backed = force[TANKS].min(force[MEN]);
        let alone = force[TANKS] - backed;
        force[MEN] * f.men_attack
            + (backed + alone * 0.5) * rules().tanks[self.tank].attack
            + force[CARS] * f.car_attack
    }
    pub fn defence(&self) -> f32 {
        self.defence_of(&self.force)
            * if self.stock[WATER] <= 0.0 && !self.fake {
                rules().fight.thirsty
            } else {
                1.0
            }
    }
    /// What the enemy takes it for. From outside nobody sees that it has no water.
    pub(crate) fn looks(&self) -> f32 {
        self.defence_of(&self.glimpse)
    }
    pub(crate) fn defence_of(&self, force: &[f32; 5]) -> f32 {
        let f = &rules().fight;
        force[MEN] * f.men_defence
            + force[TANKS] * rules().tanks[self.tank].defence
            + force[GUNS] * f.gun_defence
            + force[AT] * f.at_defence
            + force[CARS] * f.car_defence
    }
    pub fn anti_tank(&self) -> f32 {
        (self.force[AT] * rules().fight.at_gun + self.force[TANKS] * rules().tanks[self.tank].gun)
            / rules().fight.scale
    }
    /// Morale with cohesion and Rommel in it, -4 to 4. [17.2]
    pub fn spirit(&self, led: bool) -> f32 {
        let lost = if self.cohesion < 0.0 {
            self.cohesion / 5.0
        } else {
            self.cohesion / 6.0
        };
        let led = if led {
            rules().command.rommel_morale
        } else {
            0.0
        };
        (self.morale + self.learned + lost + led).clamp(-4.0, 4.0)
    }
    /// Its campaign, a row of `scenarios` of its theatre.
    pub fn scenario(&self) -> usize {
        rules().units[self.row].scenario
    }
    /// What its own traits and those of its commanders add up to. `of` picks a number from a trait.
    pub fn gift(&self, of: impl Fn(&TraitRow) -> f32) -> f32 {
        let r = rules();
        let row = &r.units[self.row];
        let led = &r.scenarios[self.scenario()].leads[self.side];
        let all = row.traits.iter().chain(&row.chief).chain(led);
        all.map(|&t| of(&r.traits[t].1)).sum()
    }
    /// Steps that its traits are worth in a fight for this kind of ground.
    pub fn craft(&self, ground: usize, streets: bool, attacks: bool) -> f32 {
        self.gift(|t| {
            let here = t.ground.iter().any(|g| *g == TERRAINS[ground]);
            let there = if streets { t.streets } else { 0.0 };
            there + here as u8 as f32 * t.there + if attacks { t.attack } else { t.hold }
        })
    }
    /// It has fought, and takes a share of what is still to be learned.
    pub fn learn(&mut self, share: f32) {
        let r = &rules().grit;
        if r.on && !self.wild() {
            self.learned += share * (1.0 - self.learned / r.most).max(0.0);
        }
    }
    /// How well it has dug in, in steps. It takes one stage of staying put, then three.
    pub fn dug(&self) -> f32 {
        let stages = self.still / rules().time.stage_secs;
        if self.hot > 0.0 && self.still < 1.0 {
            return 0.0;
        }
        if stages >= 3.0 {
            2.0
        } else if stages >= 1.0 {
            1.0
        } else {
            0.0
        }
    }
    pub fn halt(&mut self) {
        self.stand();
        self.order = None;
        self.then.clear();
        self.joining = false;
    }
    /// Stops where it is, but remembers what it was told to do next.
    pub(crate) fn stand(&mut self) {
        self.way.clear();
        self.train.clear();
        self.goal = None;
        self.step = 0.0;
        self.lift = None;
    }
}
