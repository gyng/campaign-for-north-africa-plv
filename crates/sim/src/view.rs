//! Flat `f32` rows for one side, holding only what that side knows, and the catalog as JSON.
use crate::air::MISSIONS;
use crate::data::*;
use crate::events::EVENTS;
use crate::game::Game;
use crate::hex::ROW;
use crate::supply::Leg;
use crate::unit::*;
use std::fmt::Write;

pub const UNIT: [&str; 60] = [
    "id",
    "row",
    "group",
    "parent",
    "side",
    "arm",
    "tank",
    "x",
    "z",
    "hex",
    "seen",
    "state",
    "men",
    "tanks",
    "guns",
    "at",
    "cars",
    "strength",
    "broken",
    "effort",
    "allowance",
    "cohesion",
    "spirit",
    "morale",
    "fuel",
    "ammo",
    "stores",
    "water",
    "pace",
    "stance",
    "goal",
    "wait",
    "dump",
    "led",
    "dug",
    "fed",
    "size",
    "heading",
    "canArmour",
    "canInfantry",
    "canGuns",
    "canRecon",
    "hot",
    "delegated",
    "next",
    "last",
    "attack",
    "defence",
    "antiTank",
    "burns",
    "eats",
    "drinks",
    "ringed",
    // The pieces of work it can begin now, a bit for each, the one it is at or -1, and the share that is done.
    "can",
    "work",
    "done",
    "green",
    "fake",
    "train",
    "scouted",
];
/// What else lies on the map. See `MARKS` for `kind`; what `a` and `b` are depends on it.
pub const THING: [&str; 7] = ["kind", "hex", "x", "z", "side", "a", "b"];
/// - fort: `a` is its level.
/// - well: `a` is how full it is, and `b` 1 if it is spoiled.
/// - captives: `a` is points of men. - party: raiders on their way, `a` is the dump and `b` the seconds left.
pub const THINGS: [&str; 7] = [
    "mines", "dummy", "fort", "well", "captives", "party", "fleet",
];
pub const DUMP: [&str; 21] = [
    "id",
    "hex",
    "x",
    "z",
    "side",
    "base",
    "town",
    "fuel",
    "ammo",
    "stores",
    "water",
    "needFuel",
    "needAmmo",
    "needStores",
    "needWater",
    "source",
    "priority",
    "want",
    "have",
    "units",
    "far",
];
pub const COLUMN: [&str; 8] = ["id", "side", "x", "z", "to", "loaded", "trucks", "heading"];
pub const BATTLE: [&str; 18] = [
    "hex",
    "x",
    "z",
    "side",
    "edge",
    "wait",
    "rounds",
    "hurtAttacker",
    "hurtDefender",
    "attack",
    "defence",
    "ground",
    "dug",
    "spirit",
    "size",
    "air",
    "rawAttack",
    "rawDefence",
];
pub const TOWN: [&str; 6] = ["hex", "x", "z", "side", "level", "ships"];
pub const HUD: [&str; 51] = [
    "tick",
    "stage",
    "part",
    "sky",
    "region",
    "trucks",
    "idle",
    "atSea",
    "toShips",
    "landed",
    "sunk",
    "fuelMix",
    "ammoMix",
    "storesMix",
    "autoMix",
    "autoShips",
    "autoDumps",
    "standing",
    "over",
    "cover",
    "strike",
    "roads",
    "ports",
    "sea",
    "recon",
    "wings",
    "quay",
    "riskTripoli",
    "riskNear",
    "riskFar",
    "lost",
    "killed",
    "rommel",
    "autoAir",
    // The tally of both sides. Below zero is what a side does not know.
    "towns0",
    "beaten0",
    "retreats0",
    "trucksLost0",
    "towns1",
    "beaten1",
    "retreats1",
    "trucksLost1",
    // The fleet of this side: its guns, seconds left at sea or in port, and whether it is out. Then its raiders.
    "guns",
    "sailing",
    "atCoast",
    "autoFleet",
    "parties",
    "ready",
    "autoRaids",
    // Points of prisoners that each side has taken.
    "taken0",
    "taken1",
];

/// A unit in the film.
pub const FILM: [&str; 7] = ["id", "row", "group", "side", "arm", "hex", "share"];
/// Two sides of these at each moment.
pub const MARK: [&str; 4] = ["force", "stock", "trucks", "towns"];
/// Somebody who watches both sides and leads neither.
pub const WATCHER: usize = 2;

#[derive(Default)]
pub struct Views {
    /// Rows of `MARK`, ours and theirs. Theirs are below zero until the war is over.
    pub history: Vec<f32>,
    /// The whole war once it is over: how many moments and towns, then for each the time, the units in rows of `FILM`,
    /// the hexes of fights, and who holds each town. Both lists start with how many there are.
    pub film: Vec<f32>,
    pub units: Vec<f32>,
    pub dumps: Vec<f32>,
    pub columns: Vec<f32>,
    pub battles: Vec<f32>,
    pub towns: Vec<f32>,
    pub hud: Vec<f32>,
    /// What the computer's generals think, for each side it runs: how it stands, what it is after, how many towns it keeps and how many
    /// units it leads, then the towns (town, points asked, points sent) and the units (id, row, group, hex of the
    /// unit, hex it should be on, a row of `WHYS`). The page decides who may read it.
    pub mind: Vec<f32>,
    /// What happened: kind, x, z, a, b, hex.
    pub events: Vec<f32>,
    /// Rows of `THING`.
    pub things: Vec<f32>,
    /// One for each hex this side can see.
    pub sight: Vec<u8>,
    /// How well our dumps reach each hex: 0 not at all, 255 on top of one.
    pub fed: Vec<u8>,
}

/// Which way from one place to the next, as a direction on the map.
fn heading(g: &Game, a: usize, b: usize) -> f32 {
    g.map.grid.side(a, b).map_or(-1.0, |s| s as f32)
}

/// The thoughts of a general as numbers. See `Views::mind`.
pub fn mind(out: &mut Vec<f32>, g: &Game, side: usize, m: &crate::brain::Mind) {
    out.extend([side as f32, m.free, m.known, m.dare, m.mood as u8 as f32]);
    let p = &m.purpose;
    out.extend([p.now as f32, p.then as f32]);
    let lists = [m.keeps.len(), m.wants.len(), m.notes.len()];
    out.extend(lists.map(|n| n as f32));
    out.extend([p.take.len(), p.keep.len()].map(|n| n as f32));
    out.extend(p.take.iter().chain(&p.keep).map(|&t| t as f32));
    for &(town, need, sent) in &m.keeps {
        out.extend([town as f32, need, sent]);
    }
    for &(town, worth, guard) in &m.wants {
        out.extend([town as f32, worth, guard]);
    }
    for n in &m.notes {
        let u = &g.units[n.unit];
        let row = [
            n.unit,
            u.row,
            u.group,
            u.arm as usize,
            u.hex,
            n.post,
            n.task,
            n.why.0 as usize,
        ];
        out.extend(row.map(|n| n as f32));
        out.extend(n.why.1);
    }
}

impl Views {
    fn feed(&mut self, g: &Game, side: usize, all: bool) {
        self.fed.clear();
        self.fed.resize(g.map.terrain.len(), 0);
        let most = rules().supply.reach;
        for dump in g
            .dumps
            .iter()
            .filter(|d| !d.gone && (all || d.side == side))
        {
            for (best, far) in self.fed.iter_mut().zip(&dump.reach) {
                if *far <= most {
                    *best = (*best).max((255.0 - 200.0 * far / most) as u8);
                }
            }
        }
    }

    pub fn write(&mut self, g: &Game, side: usize) {
        let all = side == WATCHER;
        let sees = |hex: usize| all || g.sight[side][hex];
        if g.over.is_none() {
            self.film.clear();
        } else if self.film.is_empty() {
            self.reel(g);
        }
        self.history.clear();
        for m in &g.history {
            for (s, m) in m.iter().enumerate() {
                let show = all || s == side || g.over.is_some();
                self.history
                    .extend(
                        [m.force, m.stock, m.trucks, m.towns].map(|v| if show { v } else { -1.0 }),
                    );
            }
        }
        self.mind.clear();
        // A player's own units may have been left to their commanders.
        let led = |s: usize| {
            g.units
                .iter()
                .any(|u| u.side == s && !u.gone && u.delegated)
        };
        for s in (0..2).filter(|&s| g.computer[s] || (all || s == side) && led(s)) {
            mind(&mut self.mind, g, s, &g.plans.minds[s]);
        }
        self.units.clear();
        for (id, u) in g.units.iter().enumerate() {
            if !u.gone {
                self.unit(g, side, id, u);
            }
        }
        self.dumps.clear();
        for (id, d) in g.dumps.iter().enumerate() {
            let mine = all || d.side == side;
            if d.gone || !(mine || sees(d.hex)) {
                continue;
            }
            let (x, z) = g.map.grid.centre(d.hex);
            let have = g.columns.iter().filter(|c| c.to == id).count();
            let one = |o: Option<usize>| o.map_or(-1.0, |v| v as f32);
            self.dumps.extend([
                id as f32,
                d.hex as f32,
                x,
                z,
                d.side as f32,
                d.base as u8 as f32,
                one(d.town),
            ]);
            let hide = if mine { 1.0 } else { 0.0 };
            self.dumps.extend(d.goods.map(|v| v * hide));
            self.dumps.extend(d.through.map(|v| v * hide));
            self.dumps.extend([
                one(d.source.filter(|_| mine)),
                d.priority as f32,
                d.want as f32,
                have as f32,
                d.units as f32,
                d.far,
            ]);
        }
        self.columns.clear();
        for c in &g.columns {
            if c.side != side && !sees(c.hex) {
                continue;
            }
            let next = match c.leg {
                Leg::Out => c.way.get(c.at + 1),
                Leg::Back => c.at.checked_sub(1).and_then(|i| c.way.get(i)),
                _ => None,
            };
            let (x, z) = between(g, c.hex, next.copied(), c.step);
            let loaded = c.cargo.iter().sum::<f32>();
            let to = next.map_or(-1.0, |&n| heading(g, c.hex, n));
            self.columns.extend([
                c.id as f32,
                c.side as f32,
                x,
                z,
                c.to as f32,
                loaded,
                c.trucks,
                to,
            ]);
        }
        self.battles.clear();
        for b in &g.battles {
            if !sees(b.hex) {
                continue;
            }
            let (x, z) = g.map.grid.centre(b.hex);
            let o = &b.odds;
            self.battles.extend([
                b.hex as f32,
                x,
                z,
                b.side as f32,
                b.edge,
                b.wait,
                b.rounds as f32,
                b.hurt[0],
                b.hurt[1],
                o.attack,
                o.defence,
                o.ground,
                o.dug,
                o.spirit,
                o.size,
                o.air,
                o.raw[0],
                o.raw[1],
            ]);
        }
        self.towns.clear();
        for (i, t) in g.map.towns.iter().enumerate() {
            let (x, z) = g.map.grid.centre(t.hex);
            self.towns.extend([
                t.hex as f32,
                x,
                z,
                g.owner[i] as f32,
                g.level[i],
                g.ship_to[i],
            ]);
        }
        self.feed(g, side, all);
        self.sight.clear();
        self.sight
            .extend((0..g.map.grid.len()).map(|h| sees(h) as u8));
        self.hud(g, if all { 0 } else { side });
        for (s, tally) in g.tally.iter().enumerate() {
            let known = all || s == side || g.over.is_some();
            self.hud.extend(tally.map(|n| if known { n } else { -1.0 }));
        }
        let s = if all { 0 } else { side };
        let f = &g.fleets[s];
        self.hud.extend([
            f.guns,
            f.wait,
            f.at.is_some() as u8 as f32,
            g.auto_fleet[s] as u8 as f32,
            g.scene().raiders[s] as f32,
            g.ready_parties(s) as f32,
            g.auto_raids[s] as u8 as f32,
        ]);
        self.hud.extend(g.taken);
        self.lay_out(g, side);
        self.events.clear();
        for e in &g.events {
            if all || e.side == side || (e.side == 2 && self.heard(g, side, e)) {
                let (x, z) = g.map.grid.centre(e.hex);
                self.events
                    .extend([e.what as u8 as f32, x, z, e.a, e.b, e.hex as f32]);
            }
        }
    }

    /// Everything else that lies on the map, as far as this side knows of it.
    fn lay_out(&mut self, g: &Game, side: usize) {
        self.things.clear();
        let all = side == WATCHER;
        let knows = |s: usize, hex: usize| all || s == side || g.sight[side][hex];
        let mut put = |kind: usize, hex: usize, whose: usize, a: f32, b: f32| {
            let (x, z) = g.map.grid.centre(hex);
            self.things
                .extend([kind as f32, hex as f32, x, z, whose as f32, a, b]);
        };
        for f in &g.fields {
            let own = all || f.side == side;
            if own || f.found {
                put((own && f.dummy) as usize, f.hex, f.side, 0.0, 0.0);
            }
        }
        for (hex, &level) in g.forts.iter().enumerate() {
            if level > 0.0 {
                put(2, hex, 2, level, 0.0);
            }
        }
        for (t, town) in g.map.towns.iter().enumerate() {
            if let Some(room) = g.well_room(t).filter(|_| knows(g.owner[t], town.hex)) {
                let bad = g.poisoned[t] as u8 as f32;
                put(3, town.hex, g.owner[t], g.wells[t] / room, bad);
            }
        }
        for c in g.captives.iter().filter(|c| knows(c.side, c.hex)) {
            put(4, c.hex, c.side, c.points, 0.0);
        }
        for p in g.parties.iter().filter(|p| all || p.side == side) {
            put(5, g.dumps[p.dump].hex, p.side, p.dump as f32, p.wait);
        }
        for (s, f) in g.fleets.iter().enumerate() {
            if let Some(hex) = f.at.filter(|&h| knows(s, h)) {
                put(6, hex, s, f.guns, f.wait);
            }
        }
    }

    /// News for both sides still needs somebody of ours to see it, unless everybody would hear.
    fn heard(&self, g: &Game, side: usize, e: &crate::events::Event) -> bool {
        use crate::events::What::*;
        match e.what {
            Weather | Over | TownTaken | PortHit => true,
            // Its own fleet and raiders report home, and so does whoever was hit by them.
            Fleet | Raid if e.a as usize == side || (e.b > 0.0 && matches!(e.what, Raid)) => true,
            Freed if e.b as usize == side => true,
            Unmasked if e.a as usize == side => true,
            ColumnLost | DumpTaken | Destroyed | Surrendered if e.b as usize == side => true,
            _ => g.sight[side][e.hex],
        }
    }

    fn unit(&mut self, g: &Game, side: usize, id: usize, u: &Unit) {
        let mine = u.side == side || side == WATCHER;
        let now = mine || g.sight[side][u.hex];
        let Some(hex) = (if now {
            Some(u.hex)
        } else {
            u.seen.map(|s| s.0)
        }) else {
            return;
        };
        let (x, z) = if !now {
            g.map.grid.centre(hex)
        } else if u.slide > 0.0 {
            let ((ax, az), (bx, bz), t) = (
                g.map.grid.centre(u.from),
                g.map.grid.centre(u.hex),
                u.slide / 2.0,
            );
            (bx + (ax - bx) * t, bz + (az - bz) * t)
        } else {
            between(g, u.hex, u.train.last().or(u.way.last()).copied(), u.step)
        };
        // An enemy's strength is only a guess, in fives and tenths, and from when it was last seen.
        let guess = |v: f32| if mine { v } else { (v / 5.0).ceil() * 5.0 };
        // Dummy tanks look like a battalion of real ones, and a patrol counts what is there.
        let scouted = !mine && u.scouted > g.tick;
        let guess = |v: f32| if scouted { v.round() } else { guess(v) };
        let fake = u.fake && !mine;
        let force = if (mine || now) && !fake {
            u.force
        } else {
            u.glimpse
        };
        let share = if u.fake {
            1.0
        } else {
            force.iter().sum::<f32>() / u.full_points()
        };
        let share = if mine {
            share
        } else {
            (share * 10.0).ceil() / 10.0
        };
        // Nobody knows what it does now where nobody looks.
        let live = |v: f32, unknown: f32| if mine || now { v } else { unknown };
        let hide = |v: f32| if mine { v } else { -1.0 };
        let one = |o: Option<usize>| o.map_or(-1.0, |v| v as f32);
        self.units.extend([
            id as f32,
            u.row as f32,
            u.group as f32,
            if mine { one(u.parent) } else { -1.0 },
            u.side as f32,
            u.arm as u8 as f32,
            u.tank as f32,
            x,
            z,
            hex as f32,
            now as u8 as f32,
            live(u.state as u8 as f32, State::Resting as u8 as f32),
            guess(force[MEN]),
            guess(force[TANKS]),
            guess(force[GUNS]),
            guess(force[AT]),
            guess(force[CARS]),
            share,
            hide(u.broken),
            hide(u.effort),
            u.allowance(),
            hide(u.cohesion),
            if mine {
                u.spirit(g.rommel == Some(id))
            } else {
                u.morale
            },
            u.morale,
            hide(u.has(FUEL)),
            hide(u.has(AMMO)),
            hide(u.has(STORES)),
            hide(u.has(WATER)),
            u.pace as u8 as f32,
            u.stance as u8 as f32,
            if mine {
                one(u.goal.or(u.order.map(|o| o.to)))
            } else {
                -1.0
            },
            u.order.filter(|_| mine).map_or(0.0, |o| o.wait),
            one(u.dump.filter(|_| mine)),
            live((g.rommel == Some(id)) as u8 as f32, 0.0),
            live(u.dug(), 0.0),
            live(u.fed as u8 as f32, 1.0),
            u.size,
            live(u.way.last().map_or(-1.0, |&n| heading(g, u.hex, n)), -1.0),
        ]);
        for k in 0..GROUPS.len() {
            self.units
                .push((mine && g.split(id, k).is_ok()) as u8 as f32);
        }
        let queue = |o: Option<&usize>| o.filter(|_| mine).map_or(-1.0, |&v| v as f32);
        self.units.extend([
            live(u.hot, 0.0),
            hide(u.delegated as u8 as f32).max(0.0),
            queue(u.then.first()),
            queue(u.then.last()),
        ]);
        // Strength in steps, tons of fuel for each point of effort, and tons of stores and water in a stage.
        let day = u.daily();
        self.units.extend(
            [
                u.attack() / rules().fight.scale,
                u.defence() / rules().fight.scale,
                u.anti_tank(),
                u.thirst(),
                day[STORES],
                day[WATER],
            ]
            .map(hide),
        );
        self.units.push(hide(u.ringed as u8 as f32));
        let leads = mine && side != WATCHER;
        let can = crate::works::ALL.iter().enumerate();
        let can = can.filter(|(_, &w)| leads && g.can_work(id, w).is_ok());
        let work = u.work.filter(|_| mine);
        self.units.extend([
            can.map(|(i, _)| (1u32 << i) as f32).sum(),
            work.map_or(-1.0, |(w, _)| w as u8 as f32),
            work.map_or(0.0, |(w, left)| 1.0 - left / Game::work_secs(w)),
            hide(u.green).max(0.0),
            (mine && u.fake) as u8 as f32,
            (mine && !u.train.is_empty()) as u8 as f32,
            scouted as u8 as f32,
        ]);
    }

    fn reel(&mut self, g: &Game) {
        let film = &mut self.film;
        film.extend([g.film.len() as f32, g.map.towns.len() as f32]);
        for still in &g.film {
            film.extend([still.time, still.units.len() as f32]);
            for &(id, hex, share) in &still.units {
                let u = &g.units[id as usize];
                film.extend([
                    id as f32,
                    u.row as f32,
                    u.group as f32,
                    u.side as f32,
                    u.arm as u8 as f32,
                    hex as f32,
                    share as f32 / 100.0,
                ]);
            }
            film.push(still.fights.len() as f32);
            film.extend(still.fights.iter().map(|&h| h as f32));
            film.extend(still.owner.iter().map(|&o| o as f32));
        }
    }

    fn hud(&mut self, g: &Game, side: usize) {
        let used: f32 = g
            .columns
            .iter()
            .filter(|c| c.side == side)
            .map(|c| c.trucks)
            .sum();
        let week = rules().time.week as f32;
        let (stage, part) = (g.stage() as f32, g.stage_part());
        let now = stage + part;
        // A port behind the front, and one near it. Without ships there is no risk to tell of.
        let port = |far: bool| {
            let mut ports = (0..g.map.towns.len()).filter(|&t| g.map.towns[t].port > 0.0);
            ports.find(|&t| g.is_far(t) == far)
        };
        let (near, far) = (port(false), port(true));
        let air = g.air[side].map(|n| n as f32);
        self.hud.clear();
        self.hud.extend([
            g.tick as f32,
            stage,
            part,
            g.sky as u8 as f32,
            g.sky_region as f32,
            g.trucks[side],
            (g.trucks[side] - used).max(0.0),
            g.at_sea,
            week - (now - (now / week).floor() * week),
            g.landed[0],
            g.landed[1],
            g.mix[0],
            g.mix[1],
            g.mix[2],
            g.auto_mix as u8 as f32,
            g.auto_ships as u8 as f32,
            g.auto_dumps[side] as u8 as f32,
            g.standing() as f32,
            g.over.map_or(0.0, |o| o as f32),
        ]);
        self.hud.extend(air);
        self.hud.extend([
            g.wings_of(side) as f32,
            g.quay[g.quay.len() - 1].iter().sum(),
            g.risk(None),
            g.risk(near),
            g.risk(far),
            g.fallen[side],
            g.fallen[1 - side],
            g.rommel.map_or(-1.0, |r| r as f32),
            g.auto_air[side] as u8 as f32,
        ]);
    }
}

fn between(g: &Game, a: usize, b: Option<usize>, t: f32) -> (f32, f32) {
    let (ax, az) = g.map.grid.centre(a);
    let Some(b) = b else { return (ax, az) };
    let (bx, bz) = g.map.grid.centre(b);
    (ax + (bx - ax) * t, az + (bz - az) * t)
}

fn list(items: impl Iterator<Item = String>) -> String {
    format!("[{}]", items.collect::<Vec<_>>().join(","))
}
fn words<'a>(items: impl IntoIterator<Item = &'a str>) -> String {
    list(items.into_iter().map(|s| format!("\"{s}\"")))
}

/// Names and numbers that do not change in a war.
/// Whose look, tools and flag a people shares.
pub fn camp(nation: &str) -> &str {
    match nation {
        // The Indian National Army fought beside the Japanese.
        "ina" => "japanese",
        "german" | "italian" | "japanese" | "american" | "chinese" | "soviet" => nation,
        _ => "commonwealth",
    }
}
pub fn catalog(g: &Game) -> String {
    let r = rules();
    let units = r.units.iter().map(|u| {
        format!(
            r#"{{"key":"{}","scenario":{},"name":"{}","short":"{}","side":{},"nation":"{}","people":"{}","stage":{},"stride":{},"force":[{}],"leaves":{},"rearm":{}}}"#,
            u.key,
            r.first + u.scenario,
            u.name,
            u.short,
            u.side,
            camp(&u.nation),
            u.nation,
            u.stage,
            u.stride,
            u.force.map(|f| f.to_string()).join(","),
            u.leaves,
            list(u.rearm.iter().map(|(stage, tank, _)| format!("[{stage},{tank}]")))
        )
    });
    let scenarios = theatres().flat_map(|t| t.scenarios.iter().enumerate().map(move |s| (t, s)));
    let scenarios = scenarios.map(|(t, (i, s))| {
        let theatre = t.theatre;
        let (key, s) = (&s.key, &s.row);
        // The stage in which the leader comes.
        let leader = t.units.iter().find(|u| u.scenario == i && u.key == s.rommel);
        format!(
            r#"{{"key":"{key}","theatre":{theatre},"kind":"{}","name":"{}","about":"{}","from":"{}","to":"{}","stages":{},"goal":{},"endings":{},"origin":"{}","rommel":{},"leaderFrom":{},"weather":{},"seasons":{}}}"#,
            s.kind,
            s.name,
            s.about,
            s.from,
            s.to,
            s.stages,
            words(s.goal.iter().map(String::as_str)),
            words(s.endings.iter().map(String::as_str)),
            s.origin,
            !s.rommel.is_empty(),
            leader.map_or(0, |u| u.stage),
            list(s.weather.iter().map(f32::to_string)),
            list(
                s.seasons
                    .iter()
                    .map(|s| list(s.iter().map(f32::to_string)))
            )
        )
    });
    let towns = r.towns.iter().zip(&g.map.towns).map(|((key, t), m)| {
        format!(
            r#"{{"key":"{key}","name":"{}","size":{},"port":{},"levels":{},"fort":{},"oasis":{},"hex":{}}}"#,
            t.name, t.size, t.port, t.levels, t.fort, t.oasis, m.hex
        )
    });
    let mut out = String::from("{");
    let mut put = |k: &str, v: String| {
        let _ = write!(out, "{}\"{k}\":{v}", if out.len() > 1 { "," } else { "" });
    };
    put("units", list(units));
    put("scenarios", list(scenarios));
    let theatres = theatres().map(|t| {
        let (p, m) = (&t.place, &t.map);
        format!(
            r#"{{"key":"{}","name":"{}","sides":{},"flags":{},"nations":{},"days":{},"edge":"{}","fleet":{},"leader":"{}","regions":{},"wide":{},"look":"{}","source":"{}","frame":[{},{},{},{}]}}"#,
            t.key,
            p.name,
            words(p.sides.iter().map(String::as_str)),
            words(p.flags.iter().map(String::as_str)),
            words(p.nations.iter().map(String::as_str)),
            p.days,
            p.edge,
            p.fleet,
            p.leader,
            words(p.regions.iter().map(String::as_str)),
            t.weather.wide,
            p.look,
            p.source,
            m.west,
            m.north - m.rows as f32 * ROW * m.hex_km / m.km_lat,
            m.west + m.cols as f32 * m.hex_km / m.km_lon,
            m.north
        )
    });
    put("theatres", list(theatres));
    let rulesets = r.rulesets.iter().map(|s| {
        format!(
            r#"{{"name":"{}","about":"{}","changes":{}}}"#,
            s.name,
            s.about,
            words(s.changes.iter().map(String::as_str))
        )
    });
    put("rulesets", list(rulesets));
    put("towns", list(towns));
    let line = |points: &[[f32; 2]]| {
        list(points.iter().map(|p| {
            let (x, z) = crate::map::point(r, *p);
            format!("[{x:.3},{z:.3}]")
        }))
    };
    put(
        "names",
        list(r.names.iter().map(|n| {
            format!(
                r#"{{"text":"{}","kind":"{}","size":{},"points":{}}}"#,
                n.text,
                n.kind,
                n.size,
                line(&n.points)
            )
        })),
    );
    let borders = r.borders.iter();
    let borders =
        borders.map(|b| format!(r#"{{"kind":"{}","points":{}}}"#, b.kind, line(&b.points)));
    put("borders", list(borders));
    let quoted = |all: &[String]| words(all.iter().map(String::as_str));
    put(
        "sheet",
        format!(
            r#"{{"title":"{}","under":"{}","scale":"{}","corners":{},"notes":{},"west":{},"north":{},"lon":{},"lat":{},"km":{}}}"#,
            r.sheet.title,
            r.sheet.under,
            r.sheet.scale,
            quoted(&r.sheet.corners),
            quoted(&r.sheet.notes),
            r.map.west,
            r.map.north,
            r.map.km_lon / r.map.hex_km,
            r.map.km_lat / r.map.hex_km,
            r.map.hex_km
        ),
    );
    put("tanks", words(r.tanks.iter().map(|t| t.name.as_str())));
    put(
        "tankRules",
        list(r.tanks.iter().map(|t| {
            format!(
                r#"{{"name":"{}","gun":{},"armour":{},"attack":{},"defence":{},"fuel":{},"wear":{}}}"#,
                t.name, t.gun, t.armour, t.attack, t.defence, t.fuel, t.wear
            )
        })),
    );
    put(
        "terrain",
        list(r.terrain.iter().map(|t| {
            format!(
                r#"{{"name":"{}","foot":{},"motor":{},"wear":{},"shift":{}}}"#,
                t.name, t.foot, t.motor, t.wear, t.shift
            )
        })),
    );
    put("groups", words(GROUPS.map(|g| g.0)));
    put("missions", words(MISSIONS));
    put("works", words(crate::works::WORKS));
    // Stages, tons of ammunition and tons of stores for each.
    put(
        "workCosts",
        list(crate::works::ALL.iter().map(|&w| {
            let cost = Game::work_cost(w);
            let stages = Game::work_secs(w) / r.time.stage_secs;
            format!("[{stages},{},{}]", cost[AMMO], cost[STORES])
        })),
    );
    put("thing", words(THING));
    put("things", words(THINGS));
    put("goods", words(r.supply.goods.iter().map(String::as_str)));
    put("refusals", words(r.refusals.iter().map(String::as_str)));
    put("events", words(EVENTS));
    put("states", words(STATES));
    put("whys", words(crate::brain::WHYS));
    put("unit", words(UNIT));
    put("dump", words(DUMP));
    put("column", words(COLUMN));
    put("battle", words(BATTLE));
    put("town", words(TOWN));
    put("hud", words(HUD));
    put("mark", words(MARK));
    let nums = |v: &[f32]| list(v.iter().map(f32::to_string));
    put(
        "rules",
        format!(
            r#"{{"steps":{},"attacker":{},"defender":{},"retreat":{},"foot":{},"motor":{},"armour":{},"recon":{},"carry":{}}}"#,
            nums(&r.fight.steps),
            nums(&r.fight.attacker),
            nums(&r.fight.defender),
            nums(&r.fight.retreat),
            r.effort.foot,
            r.effort.motor,
            r.effort.armour,
            r.effort.recon,
            nums(&r.supply.carry),
        ),
    );
    for (k, v) in [
        ("cols", g.map.grid.cols as f32),
        ("rows", g.map.grid.rows as f32),
        ("row", ROW),
        ("theatre", r.theatre as f32),
        ("hexKm", r.map.hex_km),
        (
            "latitude",
            r.map.north - r.map.rows as f32 * ROW * r.map.hex_km / r.map.km_lat / 2.0,
        ),
        ("tickHz", TICK_HZ),
        ("stageSecs", r.time.stage_secs),
        ("stages", r.scenarios[0].row.stages as f32),
        ("week", r.time.week as f32),
        ("brokenAt", r.effort.broken),
        ("scale", r.fight.scale),
        ("best", r.effort.best),
        ("push", r.effort.push),
        ("reach", r.supply.reach),
        ("lift", r.supply.lift),
        ("columnTrucks", r.supply.column),
        ("roundSecs", r.fight.round_secs),
        ("tripoli", r.ships.tripoli),
        ("pace", r.fight.pace),
        ("double", r.fight.double),
        ("barrage", r.fight.barrage_most),
        ("holdLoss", r.fight.hold_loss),
        ("attackEffort", r.effort.attack),
        ("defendEffort", r.effort.defend),
        ("rest", r.effort.rest),
        ("win", r.effort.win),
        ("rommel", r.command.rommel_morale),
        ("airCover", r.air.cover),
        ("airStrike", r.air.strike),
        ("airHunt", r.air.interdict),
        ("airWreck", r.air.wreck),
        ("airPort", r.air.port),
        ("airSea", r.air.ships),
        ("airRecon", r.air.recon as f32),
    ] {
        put(k, v.to_string());
    }
    out.push('}');
    out
}
