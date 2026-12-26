//! Dumps, truck columns, and what units eat, drink and burn. [49.0 to 54.0]
use crate::command::Refusal;
use crate::data::*;
use crate::events::What;
use crate::game::Game;
use crate::lines::Roads;
use crate::march::step_cost;
use crate::path;
use crate::unit::*;
use crate::weather::Sky;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Base {
    /// Filled by trucks from another dump.
    Field,
    /// Filled by ships.
    Port,
    /// Filled from Tripoli, by road.
    Edge,
    /// Never runs out. [57.0]
    Depot,
    /// Filled by the railway.
    Railhead,
    /// Filled from the air, a little, and by trucks as soon as they can reach it. new
    Air,
    /// Filled by ships over an open beach, when the sea and the enemy's aircraft let them. new
    Beach,
}

#[derive(Clone, Debug)]
pub struct Dump {
    pub hex: usize,
    pub side: usize,
    pub base: Base,
    /// What it was at first, and whose.
    pub(crate) born: (Base, usize),
    pub town: Option<usize>,
    pub goods: Goods,
    /// The dump its trucks load at, and the way from there.
    pub source: Option<usize>,
    pub way: Vec<usize>,
    /// The way has to be looked for again before anybody drives it.
    pub(crate) stale: bool,
    /// Truck effort for one trip.
    pub far: f32,
    /// Truck effort from here to each hex, as far as it can deliver.
    pub reach: Vec<f32>,
    /// Tons a stage wanted by the units on it, and by the dumps that load here as well.
    pub need: Goods,
    pub through: Goods,
    pub units: usize,
    /// 0 off, 1 normal, 2 first.
    pub priority: usize,
    /// Columns it should have.
    pub want: usize,
    /// Seconds nobody has used it.
    pub idle: f32,
    /// Points of helicopters on the way to it now, and the dump where they load.
    pub flown: f32,
    pub flown_from: usize,
    pub gone: bool,
}

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Leg {
    Loading(f32),
    Out,
    Unloading(f32),
    Back,
}

#[derive(Clone, Debug)]
pub struct Column {
    pub id: u32,
    pub side: usize,
    pub from: usize,
    pub to: usize,
    pub way: Vec<usize>,
    /// Which hex of the way it is on.
    pub at: usize,
    pub step: f32,
    pub hex: usize,
    pub trucks: f32,
    pub cargo: Goods,
    pub leg: Leg,
    /// Seconds that it has stood before a road that is closed.
    pub stuck: f32,
}
impl Column {
    pub fn resting(&self) -> bool {
        matches!(self.leg, Leg::Loading(_) | Leg::Unloading(_))
    }
}

impl Dump {
    pub fn room(&self, g: &Game) -> f32 {
        let s = &rules().supply;
        if self.town.is_some_and(|t| g.map.towns[t].size > 1) || self.base != Base::Field {
            s.dump_town * 2.0
        } else if self.town.is_some() {
            s.dump_town
        } else {
            s.dump_open
        }
    }
    pub(crate) fn new(hex: usize, side: usize, base: Base, town: Option<usize>) -> Dump {
        Dump {
            hex,
            side,
            base,
            born: (base, side),
            town,
            goods: [0.0; 4],
            source: None,
            way: vec![],
            stale: false,
            far: 0.0,
            reach: vec![],
            need: [0.0; 4],
            through: [0.0; 4],
            units: 0,
            priority: 1,
            want: 0,
            idle: 0.0,
            flown: 0.0,
            flown_from: 0,
            gone: false,
        }
    }
}

impl Game {
    pub(crate) fn set_up_supply(&mut self) {
        for row in &rules().scenarios[self.scenario].stock {
            let hex = self.map.place(&row.at);
            let base = match row.base.as_str() {
                "port" => Base::Port,
                "edge" => Base::Edge,
                "depot" => Base::Depot,
                "railhead" => Base::Railhead,
                "air" => Base::Air,
                "beach" => Base::Beach,
                _ => Base::Field,
            };
            let mut dump = Dump::new(hex, row.side, base, self.map.town(hex));
            dump.goods = row.goods;
            self.dumps.push(dump);
        }
    }

    /// A captured port starts working for its new owner.
    pub(crate) fn take_port(&mut self, town: usize, side: usize) {
        let t = &self.map.towns[town];
        if t.port <= 0.0 {
            return;
        }
        self.level[town] = (self.level[town] - 1.0).max(0.0);
        let hex = t.hex;
        if !self.dumps.iter().any(|d| !d.gone && d.hex == hex) {
            let base = self.base_at(hex, side, true, true);
            self.dumps.push(Dump::new(hex, side, base, Some(town)));
        }
    }

    /// What fills a dump its new owner has just taken. Not everybody has trains. [54.4]
    fn base_at(&self, hex: usize, side: usize, port: bool, railhead: bool) -> Base {
        if rules().supply.trains[side] > 0.0 && railhead && self.map.rail[hex] != 0 {
            Base::Railhead
        } else if port && rules().ships.open[side] {
            Base::Port
        } else {
            Base::Field
        }
    }

    /// A port on a river that the enemy has closed further down.
    fn closed(&self, d: &Dump) -> bool {
        d.base == Base::Port && d.town.is_some_and(|t| !self.river_open(t, d.side))
    }

    pub(crate) fn overrun(&mut self, hex: usize, side: usize) {
        let s = &rules().supply;
        for d in 0..self.dumps.len() {
            if self.dumps[d].gone || self.dumps[d].hex != hex || self.dumps[d].side == side {
                continue;
            }
            let port = self.dumps[d]
                .town
                .is_some_and(|t| self.map.towns[t].port > 0.0);
            let (was, owner) = self.dumps[d].born;
            let base = match self.dumps[d].base {
                // Its first owner knows how to fill it again.
                _ if owner == side => was,
                // Even one that has lain cut off, for the quays are still there.
                Base::Field if !port => Base::Field,
                base => self.base_at(hex, side, port, port || base == Base::Railhead),
            };
            for lines in &mut self.lines {
                lines.forget(d);
            }
            let dump = &mut self.dumps[d];
            for (g, keep) in dump.goods.iter_mut().zip(s.capture) {
                *g *= keep;
            }
            dump.side = side;
            dump.source = None;
            dump.priority = 1;
            dump.idle = 0.0;
            dump.base = base;
            let town = dump.town.map_or(0.0, |t| t as f32 + 1.0);
            self.tell(What::DumpTaken, 2, hex, town, 1.0 - side as f32);
        }
    }

    // --- Truck columns ---

    pub(crate) fn drive(&mut self) {
        let s = &rules().supply;
        let pace = s.convoy_effort * DT / rules().time.stage_secs;
        for c in 0..self.columns.len() {
            let (side, hex) = (self.columns[c].side, self.columns[c].hex);
            if self.shut(hex, side) {
                // Caught by the enemy. Some get away, without their loads.
                let lost = (self.columns[c].trucks * s.caught).ceil();
                self.columns[c].trucks = 0.0;
                self.trucks[side] = (self.trucks[side] - lost).max(0.0);
                self.tell(What::ColumnLost, 2, hex, lost, side as f32);
                continue;
            }
            match self.columns[c].leg {
                Leg::Loading(t) if t > 0.0 => self.columns[c].leg = Leg::Loading(t - DT),
                Leg::Loading(_) => self.load(c),
                Leg::Unloading(t) if t > 0.0 => self.columns[c].leg = Leg::Unloading(t - DT),
                Leg::Unloading(_) => {
                    let col = &mut self.columns[c];
                    col.leg = Leg::Back;
                    let d = &mut self.dumps[col.to];
                    if !d.gone && d.side == side {
                        let cargo = std::mem::take(&mut col.cargo);
                        for (g, more) in d.goods.iter_mut().zip(cargo) {
                            *g += more;
                        }
                    }
                }
                Leg::Out | Leg::Back => self.roll_on(c, pace),
            }
        }
        self.columns.retain(|c| c.trucks > 0.0);
    }

    fn roll_on(&mut self, c: usize, pace: f32) {
        let col = &mut self.columns[c];
        let to = &self.dumps[col.to];
        if col.leg == Leg::Out && (to.gone || to.side != col.side) {
            // Nobody is left to bring it to.
            (col.leg, col.step, col.stuck) = (Leg::Back, 0.0, 0.0);
        }
        let col = &self.columns[c];
        let out = col.leg == Leg::Out;
        let end = if out { col.way.len() - 1 } else { 0 };
        if col.at == end {
            let good = !self.dumps[col.to].gone && self.dumps[col.to].side == col.side;
            let more =
                self.columns.iter().filter(|o| o.to == col.to).count() <= self.dumps[col.to].want;
            let col = &mut self.columns[c];
            if !out {
                // What could not be brought to where it was needed.
                let home = &mut self.dumps[col.from];
                if !home.gone && home.side == col.side {
                    for (g, more) in home.goods.iter_mut().zip(std::mem::take(&mut col.cargo)) {
                        *g += more;
                    }
                }
            }
            if out {
                col.leg = Leg::Unloading(rules().supply.load_secs);
            } else if good && more {
                col.leg = Leg::Loading(rules().supply.load_secs);
            } else {
                col.trucks = 0.0;
            }
            return;
        }
        let next = col.way[if out { col.at + 1 } else { col.at - 1 }];
        // Trucks wait rather than drive into the enemy.
        let step = step_cost(self, Gait::Wheels, col.hex, next)
            .filter(|_| !self.shut(next, col.side) && !self.cut_off(next, col.side));
        let Some((cost, _)) = step else {
            return self.wait(c);
        };
        let col = &mut self.columns[c];
        col.stuck = 0.0;
        col.step += pace / cost;
        if col.step >= 1.0 {
            col.step = 0.0;
            col.at = if out { col.at + 1 } else { col.at - 1 };
            col.hex = next;
        }
    }

    /// A column waits a good while at a closed road, to be there when it opens: in tests an army whose trucks turned
    /// back early did worse. Then it goes back with its load. One that cannot get home either is broken up, sooner if
    /// its dump is lost, and its trucks find their own way.
    fn wait(&mut self, c: usize) {
        let col = &mut self.columns[c];
        col.stuck += DT;
        let to = &self.dumps[col.to];
        let hopes = !to.gone && to.side == col.side;
        let most = rules().supply.patience * if hopes { 6.0 } else { 1.0 };
        if col.stuck < most {
            return;
        }
        col.stuck = 0.0;
        if col.leg == Leg::Out {
            col.leg = Leg::Back;
            col.step = 0.0;
        } else {
            col.trucks = 0.0;
        }
    }

    /// Fills a column with what the far end is shortest of.
    fn load(&mut self, c: usize) {
        let s = &rules().supply;
        let (from, to, side) = (
            self.columns[c].from,
            self.columns[c].to,
            self.columns[c].side,
        );
        self.find_way(to);
        let (a, b) = (&self.dumps[from], &self.dumps[to]);
        if a.gone
            || b.gone
            || a.side != side
            || b.side != side
            || b.source != Some(from)
            || b.way.len() < 2
        {
            self.columns[c].trucks = 0.0;
            return;
        }
        let mut coming = b.goods;
        for other in self
            .columns
            .iter()
            .filter(|o| o.to == to && o.leg != Leg::Back)
        {
            for (sum, cargo) in coming.iter_mut().zip(other.cargo) {
                *sum += cargo;
            }
        }
        let lift = self.columns[c].trucks * s.lift;
        let mut gap = [0.0; 4];
        for i in 0..4 {
            // Even a quiet dump keeps a little of everything.
            let target = (b.through[i] * s.stock).max([200.0, 400.0, 200.0, 60.0][i]);
            gap[i] = (target - coming[i]).max(0.0).min(a.goods[i] * 0.9);
        }
        let total: f32 = gap.iter().sum();
        if total < lift * 0.2 {
            self.columns[c].leg = Leg::Loading(3.0);
            return;
        }
        let share = (lift / total).min(1.0);
        // The trucks burn fuel there and back. [49.12]
        let burnt = (self.columns[c].trucks * s.fuel * b.far * 2.0).min(a.goods[FUEL]);
        let way = b.way.clone();
        self.dumps[from].goods[FUEL] -= burnt;
        let col = &mut self.columns[c];
        for i in 0..4 {
            col.cargo[i] = (gap[i] * share).min(self.dumps[from].goods[i]);
            self.dumps[from].goods[i] -= col.cargo[i];
        }
        (col.way, col.at, col.step, col.leg) = (way, 0, 0.0, Leg::Out);
        col.hex = col.way[0];
    }

    // --- Units ---

    /// The effort to bring goods from a dump to a hex: by truck, and the last of the way by sledge if the side has any.
    fn drawn_from(&self, d: &Dump, hex: usize, side: usize) -> f32 {
        let by_truck = |h: usize| d.reach.get(h).copied().unwrap_or(f32::MAX);
        let there = by_truck(hex);
        let sledges = rules().supply.sledges[side];
        if sledges == 0 || there < f32::MAX {
            return there;
        }
        let grid = &self.map.grid;
        let disc = grid.disc(hex, sledges).flatten();
        disc.filter(|&h| by_truck(h) < f32::MAX)
            .map(|h| by_truck(h) + grid.distance(h, hex) as f32)
            .fold(f32::MAX, f32::min)
    }
    /// Units draw from the nearest dump, use what they need, and feel it when there is none.
    pub(crate) fn eat(&mut self, secs: f32) {
        let r = rules();
        let s = &r.supply;
        let part = secs / r.time.stage_secs;
        for d in &mut self.dumps {
            (d.need, d.units) = ([0.0; 4], 0);
        }
        for u in 0..self.units.len() {
            if self.units[u].gone {
                continue;
            }
            if self.units[u].wild() {
                self.graze(u, part);
                continue;
            }
            let (hex, side) = (self.units[u].hex, self.units[u].side);
            let carries = self.units[u].carries();
            let near = |d: &Dump| self.drawn_from(d, hex, side);
            let dump = (0..self.dumps.len())
                .filter(|&d| {
                    let dump = &self.dumps[d];
                    !dump.gone && dump.side == side && near(dump) <= s.reach
                })
                .min_by(|&a, &b| near(&self.dumps[a]).total_cmp(&near(&self.dumps[b])));
            let far = dump.map_or(0.0, |d| near(&self.dumps[d]));
            self.units[u].dump = dump;
            let mut use_up = self.units[u].daily();
            if self.sky == Sky::Hot {
                use_up[WATER] *= r.weather.hot_water;
            }
            let unit = &mut self.units[u];
            for (have, less) in unit.stock.iter_mut().zip(use_up) {
                *have = (*have - less * part).max(0.0);
            }
            if let Some(d) = dump {
                let dump = &mut self.dumps[d];
                let share = part * s.draw * (1.0 - 0.6 * far / s.reach);
                for i in 0..4 {
                    let want = (carries[i] - unit.stock[i])
                        .max(0.0)
                        .min(carries[i] * share);
                    let got = want.min(dump.goods[i]);
                    unit.stock[i] += got;
                    dump.goods[i] -= got;
                }
                dump.units += 1;
                let marching = unit.thirst() * unit.allowance() * 0.5;
                let shots = unit.salvo() * if unit.hot > 0.0 { 3.0 } else { 1.0 };
                for (need, more) in
                    dump.need
                        .iter_mut()
                        .zip([marching, shots, use_up[STORES], use_up[WATER]])
                {
                    *need += more;
                }
            }
            if dump.is_none() && s.parachute[side] > 0.0 {
                let sky = if self.flying() { 1.0 } else { s.drop_bad };
                let share = part * s.parachute[side] * sky;
                // Fuel does not come this way.
                for i in [AMMO, STORES, WATER] {
                    self.units[u].stock[i] += carries[i] * share;
                }
            }
            let unit = &mut self.units[u];
            // A town has a well. [52.1]
            if let Some(t) = self.map.town(hex) {
                let want = (carries[WATER] - unit.stock[WATER]).max(0.0);
                let got = self.drink(t, want.min(carries[WATER] * part * 3.0));
                let unit = &mut self.units[u];
                unit.stock[WATER] += got;
                if self.map.towns[t].oasis {
                    unit.stock[STORES] =
                        (unit.stock[STORES] + carries[STORES] * part * 3.0).min(carries[STORES]);
                }
            }
            let unit = &mut self.units[u];
            for i in 0..4 {
                unit.stock[i] = unit.stock[i].min(carries[i]);
            }
            self.feel(u, part);
        }
        for d in 0..self.dumps.len() {
            let dump = &mut self.dumps[d];
            if dump.town.is_some_and(|t| !self.course.dry.contains(&t)) && !dump.gone {
                dump.goods[WATER] = (dump.goods[WATER] + 600.0 * part).min(1500.0);
            }
            if dump.base == Base::Depot {
                dump.goods = [9000.0; 4];
            }
            dump.idle = if dump.units > 0 {
                0.0
            } else {
                dump.idle + secs
            };
        }
    }

    /// Hunger, thirst, pasta, and the workshops.
    fn feel(&mut self, u: usize, part: f32) {
        // Canvas neither eats nor drinks.
        if self.units[u].fake {
            return;
        }
        let r = rules();
        let hex = self.units[u].hex;
        let near = self.units[u].dump.is_some();
        let joins = self.welcome(u);
        let unit = &mut self.units[u];
        let (dry, hungry) = (unit.stock[WATER] <= 0.0, unit.stock[STORES] <= 0.0);
        // Pasta needs water. Without it they will not push on, and a shaken unit falls apart. [52.6]
        unit.fed = !hungry && !(unit.italian && unit.has(WATER) < 0.15);
        if hungry {
            unit.cohesion -= r.supply.starve[0] * part;
            unit.force[MEN] *= 1.0 - r.supply.starve[1] * part;
        }
        if dry {
            unit.cohesion -= 3.0 * part;
            unit.force[MEN] *= 1.0 - 0.06 * part;
        }
        if unit.italian
            && !unit.fed
            && unit.cohesion <= r.supply.pasta_cohesion
            && unit.state != State::Broken
        {
            unit.before_pasta = Some(unit.cohesion);
            unit.cohesion = r.effort.broken;
        }
        // With their pasta they are at once what they were.
        if let Some(was) = unit.before_pasta.filter(|_| unit.fed) {
            unit.before_pasta = None;
            unit.cohesion = unit.cohesion.max(was);
            if unit.state == State::Broken {
                unit.state = State::Resting;
            }
        }
        unit.cohesion = unit.cohesion.max(r.effort.floor);
        let shop = if near {
            r.supply.workshop
        } else {
            r.supply.workshop_field
        };
        let mended = if unit.still > 5.0 {
            (unit.broken * shop * part * 1.5).min(unit.broken)
        } else {
            0.0
        };
        unit.broken -= mended;
        unit.force[TANKS] += mended;
        if near && unit.still > 10.0 && unit.fed && !unit.ringed {
            let before = unit.points();
            for i in 0..5 {
                let room =
                    (unit.full[i] - unit.force[i] - if i == TANKS { unit.broken } else { 0.0 })
                        .max(0.0);
                let more = if unit.fake {
                    0.0
                } else {
                    unit.full[i] * r.supply.refit * r.supply.drafts[unit.side] * joins * part
                };
                unit.force[i] += more.min(room);
            }
            // New men have not seen what the others have.
            unit.learned *= (before / unit.points().max(0.1)).min(1.0);
        }
        let gives_up = r.scenarios[self.scenario].row.gives_up;
        if unit.state == State::Broken && (hungry || dry) {
            unit.adrift += part;
        } else {
            unit.adrift = 0.0;
        }
        if gives_up > 0.0 && unit.adrift >= gives_up {
            return self.lose(u, What::Surrendered);
        }
        let low = [
            (What::NoFuel, unit.wheels() && unit.has(FUEL) < 0.1),
            (What::NoAmmo, unit.has(AMMO) < 0.13),
            (What::NoWater, dry),
            (What::NoFood, hungry),
            // Food without the water to boil it in.
            (What::NoPasta, unit.italian && !unit.fed && !hungry),
            (What::Wavering, unit.cohesion < r.effort.broken * 0.65),
        ];
        for (what, bad) in low {
            if bad {
                self.warn(u, what, hex);
            }
        }
        let unit = &mut self.units[u];
        if unit.has(FUEL) > 0.4 && unit.has(AMMO) > 0.4 && unit.fed && !dry && unit.cohesion > -10.0
        {
            unit.warned = 0;
        }
    }

    /// What the heat takes from every dump and truck at the start of a hot stage. [29.34]
    pub(crate) fn bake(&mut self) {
        if self.sky != Sky::Hot {
            return;
        }
        let keep = 1.0 - rules().supply.leak_hot;
        let dumps = self
            .dumps
            .iter_mut()
            .filter(|d| !d.gone)
            .map(|d| &mut d.goods);
        for goods in dumps.chain(self.columns.iter_mut().map(|c| &mut c.cargo)) {
            goods[FUEL] *= keep;
            goods[WATER] *= keep;
        }
    }

    /// What leaks and dries up each week. [49.3]
    pub(crate) fn spoil(&mut self) {
        let s = &rules().supply;
        let tins = self.stage() <= self.scene().tins;
        for d in self.dumps.iter_mut().filter(|d| !d.gone) {
            let leak = if tins && d.side == 1 {
                s.leak_tins
            } else {
                s.leak[d.side]
            };
            let keep = 1.0 - leak;
            d.goods[FUEL] *= keep;
            d.goods[WATER] *= keep;
        }
    }

    // --- Dumps ---

    pub fn can_found(&self, side: usize, hex: usize) -> Result<(), Refusal> {
        let s = &rules().supply;
        let mine = || self.dumps.iter().filter(|d| !d.gone && d.side == side);
        if !self.map.is_land(hex) {
            return Err(Refusal::BadGround);
        }
        if self.enemy_near(hex, side) {
            return Err(Refusal::TooClose);
        }
        if mine().any(|d| self.map.grid.distance(d.hex, hex) < s.dump_gap) {
            return Err(Refusal::NearDump);
        }
        if mine().filter(|d| d.base == Base::Field).count() >= s.dumps {
            return Err(Refusal::AllDumps);
        }
        Ok(())
    }
    pub(crate) fn found(&mut self, side: usize, hex: usize) -> Result<(), Refusal> {
        self.can_found(side, hex)?;
        let town = self.map.town(hex);
        let port = town.is_some_and(|t| self.map.towns[t].port > 0.0 && self.owner[t] == side);
        let base = self.base_at(hex, side, port, false);
        self.dumps.push(Dump::new(hex, side, base, town));
        self.tell(What::DumpFounded, side, hex, 0.0, 0.0);
        self.link(side);
        Ok(())
    }

    /// A port that cannot feed an army by itself, in a campaign where trucks help it out.
    fn small_port(&self, town: Option<usize>) -> bool {
        town.is_some_and(|t| self.map.towns[t].port < self.scene().small_port)
    }

    /// Changes when a dump, the weather or the ground trucks can use does.
    fn supply_mark(&self, side: usize, shut: &[bool]) -> u64 {
        let mut mark = 0xcbf2_9ce4_8422_2325_u64;
        let mut add = |v: usize| mark = (mark ^ v as u64).wrapping_mul(0x100_0000_01b3);
        add(self.sky as usize * 4 + self.sky_region);
        add(self.course.breaks);
        for h in (0..shut.len()).filter(|&h| shut[h]) {
            add(h);
        }
        for (i, d) in self
            .dumps
            .iter()
            .enumerate()
            .filter(|(_, d)| !d.gone && d.side == side)
        {
            add(i * 16 + d.base as usize * 2 + self.closed(d) as usize + 1_000_000);
        }
        mark
    }

    /// Looks for the way to a dump over the ground as it was when the lines were last worked out, if that is still to do.
    fn find_way(&mut self, d: usize) {
        let dump = &self.dumps[d];
        let Some(from) = dump.source.filter(|_| dump.stale && !dump.gone) else {
            return;
        };
        let (start, end, side) = (self.dumps[from].hex, dump.hex, dump.side);
        let asked = std::cell::RefCell::new(vec![false; self.map.grid.len()]);
        let roads = Roads {
            near: &self.near,
            steps: &self.steps[1],
            shut: &self.lines[side].shut,
        };
        let way = path::find(&self.map.grid, start, end, 0.5, |a, b, w| {
            asked.borrow_mut()[b] = true;
            roads.cost(a, b, w)
        });
        self.lines[side].keep(d, start, asked.into_inner());
        self.dumps[d].way = way.unwrap_or_default();
        self.dumps[d].stale = false;
    }
    /// Before the weather changes what the roads cost.
    pub(crate) fn find_ways(&mut self) {
        for d in 0..self.dumps.len() {
            self.find_way(d);
        }
    }

    /// Works out how far each dump delivers, and which dump each one loads at.
    pub(crate) fn link(&mut self, side: usize) {
        // Most of the time nothing that matters has moved.
        let mut shut = self.all_shut(side);
        for (h, _) in self.bands.iter().filter_map(|b| b.cut) {
            shut[h] |= self.cut_off(h, side);
        }
        let mark = self.supply_mark(side, &shut);
        if self.linked[side] == mark {
            return;
        }
        self.linked[side] = mark;
        let mine: Vec<usize> = (0..self.dumps.len())
            .filter(|&d| !self.dumps[d].gone && self.dumps[d].side == side)
            .collect();
        let s = &rules().supply;
        let mut lines = std::mem::take(&mut self.lines[side]);
        let changed = lines.turn(self.ground_mark(), shut, self.dumps.len());
        let shut = lines.shut.clone();
        let roads = Roads {
            near: &self.near,
            steps: &self.steps[1],
            shut: &shut,
        };
        let mut legs = vec![];
        for &d in &mine {
            let moved = lines.field(d, &roads, self.dumps[d].hex, s.haul, changed.as_deref());
            let far = lines.far(d);
            legs.push(
                mine.iter()
                    .map(|&o| far[self.dumps[o].hex])
                    .collect::<Vec<f32>>(),
            );
            if moved || self.dumps[d].reach.is_empty() {
                let near = |&v: &f32| if v > s.reach { f32::MAX } else { v };
                let reach = &mut self.dumps[d].reach;
                reach.clear();
                reach.extend(far.iter().map(near));
            }
        }
        // Many short hops beat one long one, so a leg counts as its square.
        let mut total: Vec<f32> = mine
            .iter()
            .map(|&d| match self.dumps[d].base {
                Base::Field => f32::MAX,
                Base::Port if self.closed(&self.dumps[d]) => f32::MAX,
                // Any road is better than aircraft.
                Base::Air => 1e6,
                Base::Port if self.small_port(self.dumps[d].town) => 1e6,
                _ => 0.0,
            })
            .collect();
        let mut source = vec![None; mine.len()];
        for _ in 0..mine.len() {
            let mut better = false;
            for b in 0..mine.len() {
                for a in 0..mine.len() {
                    if a == b || total[a] == f32::MAX || legs[a][b] == f32::MAX {
                        continue;
                    }
                    let t = total[a] + legs[a][b] * legs[a][b] + 1.0;
                    if t < total[b] {
                        (total[b], source[b]) = (t, Some(a));
                        better = true;
                    }
                }
            }
            if !better {
                break;
            }
        }
        for (i, &d) in mine.iter().enumerate() {
            let from = source[i].map(|a| mine[a]);
            let start = from.map(|a| self.dumps[a].hex);
            // The same search over the same ground finds the same way. Otherwise the next column looks for it.
            self.dumps[d].stale = start.is_some_and(|a| !lines.known(d, a));
            if from.is_none() {
                self.dumps[d].way = vec![];
                lines.lose_way(d);
            }
            let dump = &mut self.dumps[d];
            dump.source = from;
            dump.far = source[i].map_or(0.0, |a| legs[a][i]);
        }
        self.lines[side] = lines;
    }
}
