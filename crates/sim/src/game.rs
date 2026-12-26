//! One war: its state, and what happens each tick.
use crate::data::*;
use crate::events::{Event, Rolled, What};
use crate::fight::Battle;
use crate::map::Map;
use crate::rng::Rng;
use crate::supply::{Column, Dump};
use crate::unit::*;
use crate::weather::Sky;

/// Hexes round an airfield whose troops count when transport aircraft choose where to land.
const AIRHEAD: i32 = 4;

/// How it ended. Above zero the Axis won, below zero the Commonwealth, and 1 to 3 say by how much. [61.8]
pub type Outcome = i32;

/// Where everybody was at one moment.
#[derive(Clone, Debug)]
pub struct Still {
    /// In stages.
    pub time: f32,
    /// Unit, hex, and its strength in hundredths.
    pub units: Vec<(u16, u32, u8)>,
    pub fights: Vec<u32>,
    pub owner: Vec<u8>,
}
/// One side at one moment, for the graphs.
#[derive(Clone, Copy, Debug, Default)]
pub struct Mark {
    /// Points of force in the field.
    pub force: f32,
    /// Tons in dumps.
    pub stock: f32,
    pub trucks: f32,
    pub towns: f32,
}

#[derive(Clone)]
pub struct Game {
    pub(crate) rules: &'static Rules,
    /// A row of `rules().scenarios`.
    pub scenario: usize,
    /// The side with a handicap in its favour, counted from 1. 0 is nobody.
    pub help: usize,
    pub map: Map,
    pub tick: u32,
    pub units: Vec<Unit>,
    pub dumps: Vec<Dump>,
    pub columns: Vec<Column>,
    pub battles: Vec<Battle>,
    pub events: Vec<Event>,
    /// The rounds that were fought in the last step.
    pub rolled: Vec<Rolled>,
    /// Which side holds each town.
    pub owner: Vec<usize>,
    /// How well each port works, out of its `levels`.
    pub level: Vec<f32>,
    pub sky: Sky,
    pub sky_region: usize,
    pub air: [[usize; 6]; 2],
    /// Truck points each side has, on the road or not.
    pub trucks: [f32; 2],
    /// Goods waiting on the quay of each town, and at the end of the Tripoli road.
    pub quay: Vec<Goods>,
    /// Fuel, ammunition and stores in the next ships, in shares.
    pub mix: [f32; 3],
    pub auto_mix: bool,
    /// Share of the ships sent to each town's port. What is left goes to Tripoli.
    pub ship_to: Vec<f32>,
    pub auto_ships: bool,
    /// Tons that sail for the end of this week.
    pub at_sea: f32,
    pub landed: [f32; 2],
    pub rommel: Option<usize>,
    pub auto_dumps: [bool; 2],
    pub auto_air: [bool; 2],
    /// How each side stood, ten times a stage. See `Mark`.
    pub history: Vec<[Mark; 2]>,
    /// Where everybody was, a few times in each stage. It is shown when the war is over.
    pub film: Vec<Still>,
    /// Sides the computer runs.
    pub computer: [bool; 2],
    pub over: Option<Outcome>,
    /// Units that were lost and are formed again: the stage, the row, and the share of its strength.
    pub(crate) forming: Vec<(u32, usize, f32)>,
    /// Stages in a row that each side has held none of the towns it cannot do without.
    pub(crate) without: [u32; 2],
    /// How many of `events` are from the last step. Those after them came with orders.
    told: usize,
    /// Points of strength each side has been given so far.
    pub(crate) arrived: [f32; 2],
    /// Points of strength each side has lost with whole units.
    pub fallen: [f32; 2],
    /// For the end of the war, by side: towns taken, whole units lost, retreats, and truck points lost.
    pub tally: [[f32; 4]; 2],
    /// Sides that see everything, by a cheat.
    pub bare: [bool; 2],
    /// Hexes each side can see now.
    pub sight: [Vec<bool>; 2],
    /// Hexes where each side sees an enemy, and the hexes round them.
    pub known: [Vec<bool>; 2],
    pub near_known: [Vec<bool>; 2],
    /// Which side has a unit on each hex, one bit a side, and the same for the hexes round it.
    pub(crate) held: Vec<u8>,
    pub(crate) beside: Vec<u8>,
    /// Distance from each side's safe end, for retreats.
    pub(crate) home: [Vec<f32>; 2],
    /// Effort for each step in this weather, six to a hex: on foot, then on wheels.
    pub(crate) steps: [Vec<f32>; 3],
    /// The `ground_mark` that `steps` is for.
    pub(crate) priced: Option<usize>,
    /// What each side's supply lines were last worked out from.
    pub(crate) linked: [u64; 2],
    pub(crate) lines: [crate::lines::Lines; 2],
    /// Six to a hex. See `Grid::neighbours`.
    pub(crate) near: Vec<u32>,
    /// Whose trains can run on each hex of railway: a side, or 2 for nobody's.
    pub gauge: Vec<u8>,
    pub fields: Vec<crate::works::Field>,
    /// The level of the fortification on each hex.
    pub forts: Vec<f32>,
    /// What fights have done to each town. Only towns with streets change.
    pub quarters: Vec<crate::streets::Quarter>,
    /// Whether each side has animals in this campaign, and the share of its wheat that each town has left.
    /// Whom the people are for. See `loyalty.rs`.
    pub hearts: crate::loyalty::Hearts,
    pub(crate) wild: [bool; 2],
    pub crops: Vec<f32>,
    /// Units whose gun has jammed, and the seconds until it works again.
    pub(crate) jams: Vec<(usize, f32)>,
    /// Tons in the well of each town, and whether somebody spoiled it.
    pub wells: Vec<f32>,
    pub poisoned: Vec<bool>,
    pub captives: Vec<crate::rear::Captives>,
    /// Prisoners who got away: the stage in which they fight again, their side and their points.
    pub(crate) freed: Vec<(u32, usize, f32)>,
    /// Points of prisoners that each side has taken in the whole war.
    pub taken: [f32; 2],
    pub fleets: [crate::fleet::Fleet; 2],
    pub auto_fleet: [bool; 2],
    pub squadrons: Vec<crate::squadron::Squadron>,
    pub bands: Vec<crate::guerrilla::Band>,
    pub course: crate::event::Course,
    pub skies: crate::bombing::Skies,
    /// Aircraft and their airfields. See `skies.rs`.
    pub aloft: crate::skies::Aloft,
    /// How much of each side's helicopters the dumps would need now. Above 1 they lack more than can be flown.
    pub heli_need: [f32; 2],
    pub parties: Vec<crate::fleet::Party>,
    /// Parties that were caught: the side, and the stage in which there is another.
    pub(crate) lost_parties: Vec<(usize, u32)>,
    pub auto_raids: [bool; 2],
    /// Part of the next hex of railway that each side has relaid.
    pub(crate) relaid: [f32; 2],
    pub(crate) rng: Rng,
    pub plans: crate::brain::Plans,
}

/// Whether animals do not notice a unit. `near` has a bit for each side that is on its hex or next to it.
fn overlooked(u: &Unit, near: u8, animals: u8) -> bool {
    u.lies_in_wait() && near & animals == 0
}

impl Game {
    /// Whether a side of animals looks at a unit and does not notice it.
    pub fn unnoticed(&self, u: &Unit, by: usize) -> bool {
        let near = self.held[u.hex] | self.beside[u.hex];
        by < 2 && self.wild[by] && u.side != by && overlooked(u, near, 1 << by)
    }
    /// The first scenario.
    /// Whether this side has the handicap in its favour.
    pub(crate) fn helped(&self, side: usize) -> bool {
        self.help == side + 1
    }
    pub fn new(seed: u32) -> Game {
        Game::of(seed, 0, 0)
    }
    /// `scenario` counts through the campaigns of all theatres, and `ruleset` is a row of `rules().rulesets`.
    pub fn of(seed: u32, scenario: usize, ruleset: usize) -> Game {
        let (r, scenario) = campaign(scenario, ruleset);
        enter(r);
        let (all, scene) = (&r.scenarios[scenario], &r.scenarios[scenario].row);
        let mut map = Map::new();
        for ((key, _), t) in r.towns.iter().zip(&mut map.towns) {
            if !scene.towns.is_empty() && !scene.towns.contains(key) {
                t.worth = 0.0;
            }
        }
        for &(t, worth) in &all.worth {
            map.towns[t].worth = worth;
        }
        let n = map.grid.len();
        let far = |h: usize| {
            crate::path::field(&map.grid, h, 1e9, |_, b, _| map.is_land(b).then_some(1.0))
        };
        // The way home is the way to the nearest of them.
        let home = [0, 1].map(|side| {
            let mut ends = r.place.ends[side].split(' ').map(|e| far(map.place(e)));
            let first = ends.next().unwrap_or_default();
            ends.fold(first, |a, b| {
                a.iter().zip(b).map(|(a, b)| a.min(b)).collect()
            })
        });
        let towns = map.towns.len();
        let mut level: Vec<f32> = map.towns.iter().map(|t| t.levels).collect();
        for &(t, works) in &all.level {
            level[t] = works;
        }
        let axis = |key: &String| scene.axis.contains(key);
        let mut g = Game {
            rules: r,
            scenario,
            help: 0,
            tick: 0,
            units: vec![],
            dumps: vec![],
            columns: vec![],
            battles: vec![],
            events: vec![],
            rolled: vec![],
            owner: r.towns.iter().map(|(k, _)| !axis(k) as usize).collect(),
            level,
            sky: Sky::Normal,
            sky_region: 0,
            air: [[2, 3, 0, 0, 2, 1], [2, 1, 1, 0, 1, 1]],
            trucks: scene.trucks,
            quay: vec![[0.0; 4]; towns + 1],
            mix: [0.4, 0.35, 0.25],
            auto_mix: true,
            ship_to: vec![0.0; towns],
            auto_ships: true,
            at_sea: 0.0,
            landed: [0.0; 2],
            rommel: None,
            auto_dumps: [true; 2],
            auto_air: [true; 2],
            history: vec![],
            film: vec![],
            computer: [false, true],
            over: None,
            bare: [false; 2],
            forming: vec![],
            without: [0; 2],
            told: 0,
            arrived: [0.0; 2],
            fallen: [0.0; 2],
            tally: [[0.0; 4]; 2],
            sight: [vec![false; n], vec![false; n]],
            known: [vec![false; n], vec![false; n]],
            near_known: [vec![false; n], vec![false; n]],
            held: vec![0; n],
            beside: vec![0; n],
            home,
            steps: Default::default(),
            priced: None,
            linked: [0; 2],
            lines: Default::default(),
            near: map.grid.neighbours(),
            gauge: vec![],
            fields: vec![],
            forts: vec![0.0; n],
            quarters: vec![Default::default(); towns],
            hearts: crate::loyalty::Hearts::new(scenario, &map),
            wild: [0, 1].map(|side| {
                let mut mine = r.units.iter().filter(|u| u.scenario == scenario);
                mine.any(|u| u.wild && u.side == side)
            }),
            crops: vec![1.0; towns],
            jams: vec![],
            wells: vec![0.0; towns],
            poisoned: vec![false; towns],
            captives: vec![],
            freed: vec![],
            taken: [0.0; 2],
            fleets: scene.warships.map(|guns| crate::fleet::Fleet {
                guns,
                ..Default::default()
            }),
            auto_fleet: [true; 2],
            squadrons: vec![],
            bands: vec![],
            course: crate::event::Course::new(&rules().scenarios[scenario].row, seed),
            skies: crate::bombing::Skies {
                flak: scene.flak,
                ..Default::default()
            },
            aloft: crate::skies::Aloft::new(scenario),
            heli_need: [0.0; 2],
            parties: vec![],
            lost_parties: vec![],
            auto_raids: [true; 2],
            relaid: [0.0; 2],
            rng: Rng::new(seed),
            plans: Default::default(),
            map,
        };
        g.price_steps();
        g.happen(0.0);
        g.reinforce(0);
        g.muster(0);
        g.rise(0);
        g.rommel = g
            .units
            .iter()
            .position(|u| r.units[u.row].key == scene.rommel);
        for u in &mut g.units {
            u.still = scene.dug[u.side] * r.time.stage_secs;
        }
        g.lay_works();
        g.fill_wells(1e6);
        g.set_up_supply();
        for side in 0..2 {
            g.without_helis(side, g.course.helis[side]);
        }
        g.sail();
        g.look();
        g.lay_rails();
        g.staff(0);
        g.staff(1);
        g.open_skies();
        g.eat(0.0);
        // What was there from the start is no news.
        g.events.clear();
        g
    }

    pub fn scene(&self) -> &'static SceneRow {
        &rules().scenarios[self.scenario].row
    }
    /// Days in a stage of this campaign.
    pub fn days(&self) -> f32 {
        rules().days(self.scenario)
    }
    pub fn stage(&self) -> u32 {
        (self.tick as f32 * DT / rules().time.stage_secs) as u32
    }
    /// How far through the stage it is, 0 to 1.
    pub fn stage_part(&self) -> f32 {
        let s = self.tick as f32 * DT / rules().time.stage_secs;
        s - s.floor()
    }

    pub fn step(&mut self) {
        enter(self.rules);
        // What orders have caused since the last step is still to be told.
        self.events.drain(..self.told.min(self.events.len()));
        self.rolled.clear();
        if self.over.is_none() {
            self.advance();
        }
        self.told = self.events.len();
    }
    fn advance(&mut self) {
        let stage = self.stage();
        self.tick += 1;
        self.look_who();
        for u in 0..self.units.len() {
            if !self.units[u].gone {
                self.march(u);
            }
        }
        self.look_who();
        self.fight();
        self.grieve();
        self.drive();
        if self.tick.is_multiple_of(5) {
            self.look();
            self.give_up();
        }
        if self.tick.is_multiple_of(10) {
            self.eat(1.0);
            self.trains(1.0);
            self.toil(1.0);
            let part = 1.0 / rules().time.stage_secs;
            self.fill_wells(part);
            self.herd(part);
            self.train(part);
            self.steam(1.0);
            self.sail_on(1.0);
            self.sneak(1.0);
            self.resist(1.0);
            self.sway(1.0);
            self.happen(1.0);
            self.take_away(1.0);
            self.hover(1.0);
            self.nurse(1.0);
            self.slip(1.0);
            self.ring(1.0);
            self.unload(1.0);
            self.raid();
            self.bomb(1.0);
            self.soar(1.0);
            self.open_fire(1.0);
        }
        // One side at a time, so no tick is much longer than the others.
        if self.tick % 30 == 3 {
            self.staff(self.tick as usize / 30 % 2);
        }
        for side in 0..2 {
            let every = (rules().command.think_secs * TICK_HZ) as u32;
            if self.tick % every == side as u32 * every / 2 + 1 {
                self.think(side);
            }
        }
        if self.tick % (rules().time.stage_secs * TICK_HZ / 10.0) as u32 == 1 {
            self.history.push([self.mark(0), self.mark(1)]);
            // Ten a stage in a small fight, and two in a war of years, which has more of them all the same.
            let every = (self.scene().stages as usize / 40).clamp(1, 5);
            if self.history.len().is_multiple_of(every) {
                self.film();
            }
        }
        if self.stage() != stage {
            self.new_stage();
        }
    }

    fn mark(&self, side: usize) -> Mark {
        let dumps = self
            .dumps
            .iter()
            .filter(|d| !d.gone && d.side == side && d.base != crate::supply::Base::Depot);
        Mark {
            force: self
                .units
                .iter()
                .filter(|u| !u.gone && u.side == side)
                .map(Unit::points)
                .sum(),
            stock: dumps.map(|d| d.goods[..3].iter().sum::<f32>()).sum(),
            trucks: self.trucks[side],
            towns: self.owner.iter().filter(|&&o| o == side).count() as f32,
        }
    }

    fn new_stage(&mut self) {
        let stage = self.stage();
        if stage >= self.scene().stages {
            return self.finish(self.standing());
        }
        self.happen(0.0);
        // Columns take the way that was worked out in the old weather until the staff look again.
        self.find_ways();
        self.roll_weather();
        self.bake();
        self.price_steps();
        self.reinforce(stage);
        self.muster(stage);
        self.rise(stage);
        self.long_war(stage);
        self.welcome_back(stage);
        if self.over.is_some() {
            return;
        }
        for side in 0..2 {
            self.trucks[side] += self.course.trucks_new[side];
        }
        if stage.is_multiple_of(rules().time.week) {
            self.spoil();
            if self.at_sea > 0.0 {
                self.ships_in();
            }
            self.sail();
        }
    }

    fn reinforce(&mut self, stage: u32) {
        // Points that have landed on airfields in this stage.
        let mut flown = 0.0;
        for (row, r) in rules().units.iter().enumerate() {
            if r.scenario != self.scenario || !self.due(row, stage) {
                continue;
            }
            let mut hex = self.map.place(&r.at);
            // A port that has fallen sends them to the safe end instead. Paratroops come to take the place.
            if !r.lands.is_empty() {
                let points = r.force.iter().sum::<f32>();
                let most = rules().jump.room;
                let field = self.airfield(row).filter(|_| {
                    // The first one always finds room, or a large unit would never come.
                    flown == 0.0 || most <= 0.0 || flown + points <= most
                });
                // It tries again in the next stage.
                let Some(field) = field else {
                    continue;
                };
                flown += points;
                hex = field;
            } else if r.lift {
                let over = self.blown(hex);
                hex = self.clear_of_enemies(over, r.side);
            } else if self.enemy_on(hex, r.side)
                || self
                    .map
                    .town(hex)
                    .is_some_and(|t| self.owner[t] != r.side && stage > 0)
            {
                hex = self.safe_end(r.side);
            }
            if self.enemy_on(hex, r.side) {
                // In a long war it waits for a way in.
                if self.scene().rebuild[r.side] > 0 {
                    self.forming.push((stage + 1, row, 1.0));
                }
                continue;
            }
            self.units.push(Unit::new(row, hex));
            if r.lift || !r.lands.is_empty() {
                self.come_down(self.units.len() - 1);
            }
            self.bring_leader(self.units.len() - 1);
            self.arrived[r.side] += r.force.iter().sum::<f32>();
            if r.lift {
                // They may have come down in a town.
                self.enter(self.units.len() - 1);
            }
            if stage > 0 {
                self.tell(
                    What::Arrived,
                    r.side,
                    hex,
                    (self.units.len() - 1) as f32,
                    0.0,
                );
            }
        }
    }

    /// The first end of a side with no enemy on it, or else its first one.
    pub(crate) fn safe_end(&self, side: usize) -> usize {
        let ends = rules().place.ends[side]
            .split(' ')
            .map(|e| self.map.place(e));
        let mut open = ends.clone().filter(|&h| !self.enemy_on(h, side));
        open.next().or(ends.clone().next()).unwrap_or(0)
    }

    /// Whether a unit arrives in this stage. One that comes by air tries again and again until the sky is good.
    fn due(&self, row: usize, stage: u32) -> bool {
        let r = &rules().units[row];
        if r.waits {
            return stage >= r.stage
                && self.course.sent.contains(&row)
                && !self.units.iter().any(|u| u.row == row);
        }
        if !r.lands.is_empty() {
            let comes = stage >= r.stage && (stage == 0 || self.flying());
            return comes && !self.units.iter().any(|u| u.row == row);
        }
        if !r.lift {
            return r.stage == stage;
        }
        let tries = stage >= r.stage
            && (stage - r.stage).is_multiple_of(rules().supply.lift_wait.max(1))
            && (stage == 0 || self.flying());
        tries && !self.units.iter().any(|u| u.row == row)
    }
    /// Where transport aircraft can land a unit: the airfield of those in its `lands` that its side holds, whatever fire
    /// it is under. Of several it is the one with most of their own troops near, as that is where they are winning.
    fn airfield(&self, row: usize) -> Option<usize> {
        let r = &rules().units[row];
        let hexes = r.lands.iter().filter(|&&t| self.owner[t] == r.side);
        let hexes = hexes.map(|&t| self.map.towns[t].hex);
        let open = hexes.filter(|&h| !self.enemy_on(h, r.side));
        let friends = |h: usize| -> f32 {
            let near = |u: &&Unit| {
                !u.gone && u.side == r.side && self.map.grid.distance(u.hex, h) <= AIRHEAD
            };
            self.units.iter().filter(near).map(Unit::points).sum()
        };
        // The first of equals.
        open.fold(None, |best: Option<(usize, f32)>, h| {
            let here = friends(h);
            best.filter(|b| b.1 >= here).or(Some((h, here)))
        })
        .map(|b| b.0)
    }
    /// Where paratroops come down who were to jump over a hex. See `[jump]`.
    fn blown(&mut self, hex: usize) -> usize {
        let far = rules().jump.scatter;
        if far <= 0 {
            return hex;
        }
        let disc = self.map.grid.disc(hex, far).flatten();
        let good: Vec<usize> = disc.filter(|&h| self.map.is_land(h)).collect();
        good.get(self.rng.below(good.len())).copied().unwrap_or(hex)
    }
    /// What the enemy's fire costs a unit that comes by air, and what it lacks until it has found its containers.
    fn come_down(&mut self, u: usize) {
        let j = &rules().jump;
        if j.harm <= 0.0 && j.arms >= 1.0 && j.daze <= 0.0 {
            return;
        }
        let (hex, side) = (self.units[u].hex, self.units[u].side);
        let jumps = rules().units[self.units[u].row].lift;
        let near =
            |o: &&Unit| !o.gone && o.side != side && self.map.grid.distance(o.hex, hex) <= j.reach;
        let fire: f32 = self.units.iter().filter(near).map(Unit::points).sum();
        let lost = (fire * j.harm).min(j.most) * self.rng.range(0.6, 1.4);
        let unit = &mut self.units[u];
        for v in &mut unit.force {
            *v *= 1.0 - lost;
        }
        if jumps {
            unit.stock[AMMO] *= j.arms;
            unit.effort = unit.allowance() * j.daze;
        }
    }
    /// The nearest hex to a drop zone with no enemy on it.
    fn clear_of_enemies(&self, hex: usize, side: usize) -> usize {
        let good = |&h: &usize| self.map.is_land(h) && !self.enemy_on(h, side);
        (0..self.map.grid.len())
            .filter(good)
            .min_by_key(|&h| (self.map.grid.distance(h, hex), h))
            .unwrap_or(hex)
    }

    /// A unit past breaking gives up to any enemy beside it. [6.26]
    fn give_up(&mut self) {
        for u in 0..self.units.len() {
            let unit = &self.units[u];
            let caught = unit.state == State::Broken && self.enemy_near(unit.hex, unit.side);
            // Nobody gives up to an animal, and no animal gives up.
            if !unit.gone && caught && !self.has_wild() {
                if unit.fake {
                    self.unmask(u);
                } else {
                    self.lose(u, What::Surrendered);
                }
            }
        }
        let rout = self.scene().rout;
        if rout != 0.0 {
            // A small fight is over when one side has hardly anybody left.
            for side in (0..2).filter(|_| rout > 0.0) {
                if self.mark(side).force < self.arrived[side] * rout {
                    return self.finish(if side == 0 { -3 } else { 3 });
                }
            }
            return;
        }
        let alive = |side: usize| {
            self.units
                .iter()
                .any(|u| !u.gone && u.side == side && u.size > 1.0)
        };
        let hopeless = |side: usize| !alive(side) && self.scene().rebuild[side] == 0;
        if hopeless(0) || hopeless(1) {
            let won = hopeless(0) as usize;
            if self.scene().takes_rest && alive(won) {
                for t in 0..self.owner.len() {
                    let hex = self.map.towns[t].hex;
                    if self.enemy_on(hex, 1 - won) || self.enemy_near(hex, 1 - won) {
                        self.seize(t, won);
                    }
                }
            }
            self.finish(self.standing());
        }
    }

    pub fn holds(&self, town: &str) -> usize {
        let at = rules().towns.iter().position(|(k, _)| k == town);
        at.map_or(1, |t| self.owner[t])
    }
    /// How it would end now: the first line of the scenario's `results` that the Axis lives up to. [61.8]
    pub fn standing(&self) -> Outcome {
        let met = |need: &Need| match need {
            Need::Towns(many, list) => {
                list.iter().filter(|&&t| self.owner[t] == 0).count() >= *many
            }
            Need::Facts(any) => any.iter().any(|term| self.holds_true(term)),
        };
        let needs = &rules().scenarios[self.scenario].needs;
        let line = needs.iter().position(|line| line.iter().all(met));
        line.and_then(|i| [3, 2, 1, -1, -2].get(i).copied())
            .unwrap_or(-3)
    }
    /// Keeps where everybody is now. Nothing in the war looks at it again.
    fn film(&mut self) {
        let share =
            |u: &Unit| (u.points() / u.full_points().max(0.1) * 100.0).clamp(0.0, 200.0) as u8;
        let units = self.units.iter().enumerate();
        self.film.push(Still {
            time: self.stage() as f32 + self.stage_part(),
            units: units
                .filter(|(_, u)| !u.gone)
                .map(|(i, u)| (i as u16, u.hex as u32, share(u)))
                .collect(),
            fights: self.battles.iter().map(|b| b.hex as u32).collect(),
            owner: self.owner.iter().map(|&o| o as u8).collect(),
        });
    }

    pub(crate) fn finish(&mut self, end: Outcome) {
        self.over = Some(end);
        self.film();
        self.tell(What::Over, 2, 0, end as f32, 0.0);
    }

    pub(crate) fn tell(&mut self, what: What, side: usize, hex: usize, a: f32, b: f32) {
        // In all of these `b` is the side that it happened to.
        let counts = match what {
            What::TownTaken => Some((0, 1.0)),
            What::Destroyed | What::Surrendered => Some((1, 1.0)),
            What::Retreat => Some((2, 1.0)),
            What::ColumnLost => Some((3, a)),
            _ => None,
        };
        if let Some((what, n)) = counts {
            self.tally[b as usize][what] += n;
        }
        self.events.push(Event {
            what,
            side,
            hex,
            a,
            b,
        });
    }
    /// Says it once. It is said again only after things got better.
    pub(crate) fn warn(&mut self, u: usize, what: What, hex: usize) {
        let bit = match what {
            What::NoFuel => 1,
            What::NoAmmo => 2,
            What::NoWater => 4,
            What::NoPasta => 8,
            What::NoFood => 32,
            _ => 16,
        };
        if self.units[u].warned & bit == 0 {
            self.units[u].warned |= bit;
            self.tell(what, self.units[u].side, hex, u as f32, 0.0);
        }
    }

    pub fn units_on(&self, hex: usize, side: usize) -> Vec<usize> {
        let on = |u: &Unit| !u.gone && u.side == side && u.hex == hex;
        (0..self.units.len())
            .filter(|&u| on(&self.units[u]))
            .collect()
    }
    pub fn enemy_on(&self, hex: usize, side: usize) -> bool {
        self.units
            .iter()
            .any(|u| !u.gone && u.side != side && u.hex == hex)
    }
    pub fn enemy_near(&self, hex: usize, side: usize) -> bool {
        self.beside[hex] & (1 << (1 - side)) != 0
    }
    /// Closed to trucks: an enemy is there or next to it, and none of ours is.
    pub(crate) fn shut(&self, hex: usize, side: usize) -> bool {
        (self.held[hex] | self.beside[hex]) & (1 << (1 - side)) != 0
            && self.held[hex] & (1 << side) == 0
    }

    /// The neighbours of a hex, for what asks about much of the map. Quicker than `Grid::around`.
    pub(crate) fn joined(&self, hex: usize) -> impl Iterator<Item = usize> + '_ {
        let all = self.near[hex * 6..hex * 6 + 6].iter();
        all.filter(|&&n| n != u32::MAX).map(|&n| n as usize)
    }
    /// `shut` for every hex.
    pub(crate) fn all_shut(&self, side: usize) -> Vec<bool> {
        let (own, foe) = (1 << side, 1 << (1 - side));
        let both = self.held.iter().zip(&self.beside);
        both.map(|(held, beside)| (held | beside) & foe != 0 && held & own == 0)
            .collect()
    }

    fn look_who(&mut self) {
        self.held.fill(0);
        self.beside.fill(0);
        for u in self.units.iter().filter(|u| !u.gone) {
            let bit = 1 << u.side;
            self.held[u.hex] |= bit;
            for &n in &self.near[u.hex * 6..u.hex * 6 + 6] {
                if n != u32::MAX {
                    self.beside[n as usize] |= bit;
                }
            }
        }
    }

    /// Works out what each side can see.
    pub(crate) fn look(&mut self) {
        self.look_who();
        let f = &rules().fight;
        let hides = rules().terrain.iter().any(|t| t.hide > 0);
        for side in 0..2 {
            let more = if self.aloft.on {
                0
            } else {
                self.lookout(side, 0)
            };
            let mut sight = std::mem::take(&mut self.sight[side]);
            sight.fill(self.bare[side]);
            let eyes = self
                .units
                .iter()
                .filter(|u| !u.gone && u.side == side)
                .map(|u| {
                    let far = if u.force[CARS] >= 1.0 {
                        f.sight_recon
                    } else {
                        f.sight
                    };
                    let here = if self.aloft.on {
                        self.lookout(side, u.hex)
                    } else {
                        more
                    };
                    (u.hex, far + here)
                });
            let watch = self
                .map
                .towns
                .iter()
                .zip(&self.owner)
                .filter(|(_, &o)| o == side)
                .map(|(t, _)| (t.hex, 1));
            for (hex, far) in eyes.chain(watch).chain(self.whispers(side)) {
                for row in self.map.grid.disc(hex, far) {
                    if !hides {
                        sight[row].fill(true);
                        continue;
                    }
                    for at in row {
                        let hide = rules().terrain[self.map.terrain[at] as usize].hide;
                        if hide == 0 || self.map.grid.distance(hex, at) <= hide {
                            sight[at] = true;
                        }
                    }
                }
            }
            let (known, near) = (&mut self.known[side], &mut self.near_known[side]);
            known.fill(false);
            near.fill(false);
            let (animals, bit) = (self.wild[side], 1 << side);
            for u in self.units.iter_mut().filter(|u| !u.gone && u.side != side) {
                // Animals overlook whoever keeps still, until they are next to him.
                if animals && overlooked(u, self.held[u.hex] | self.beside[u.hex], bit) {
                    // They remember where somebody was.
                    if let Some((hex, _)) = u.seen {
                        known[hex] = true;
                    }
                    continue;
                }
                if sight[u.hex] && !u.under() {
                    u.seen = Some((u.hex, self.tick));
                    u.glimpse = if u.fake { crate::works::DUMMY } else { u.force };
                    known[u.hex] = true;
                    for n in self.map.grid.around(u.hex).into_iter().flatten() {
                        near[n] = true;
                    }
                } else if u.seen.is_some_and(|(h, _)| sight[h]) {
                    // It has left the place where it was last seen.
                    u.seen = None;
                }
            }
            self.sight[side] = sight;
        }
    }
}
