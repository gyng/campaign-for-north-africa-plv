//! Flat `f32` rows for one side, holding only what that side knows. The names of the columns are in `catalog`.
use crate::data::*;
use crate::game::Game;
use crate::supply::Leg;
use crate::unit::*;

pub const UNIT: [&str; 64] = [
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
    // The hex that helicopters take it to or -1, and the share of it that is there.
    "lift",
    "lifted",
    // Seconds until its gun works again.
    "jam",
    // Points of morale that it has gained in fights.
    "learned",
];
/// What else lies on the map. See `MARKS` for `kind`; what `a` and `b` are depends on it.
pub const THING: [&str; 7] = ["kind", "hex", "x", "z", "side", "a", "b"];
/// - fort: `a` is its level.
/// - well: `a` is how full it is, and `b` 1 if it is spoiled.
/// - band: guerrillas, `a` is how strong they are and `b` a row of the bands in the catalogue. - cut: a road or railway
///   that they have cut, `a` is the seconds left and `b` the same row. Both sides know of these.
/// - broken: a place without its bridge, road or railway, `a` is the seconds left.
/// - district: `a` is the share of it that is for the first side and `b` a row of the districts in the catalogue. Both know.
/// - captives: `a` is points of men. - party: raiders on their way, `a` is the dump and `b` the seconds left.
pub const THINGS: [&str; 11] = [
    "mines", "dummy", "fort", "well", "captives", "party", "fleet", "band", "cut", "broken",
    "district",
];
/// A squadron. `task` is a row of `TASKS`, `goal` the hex it is about, `hull` a share, and `wait` the seconds left at sea or in
/// port. What the enemy has is only shown while somebody sees it, and then not what it is about.
pub const SHIP: [&str; 14] = [
    "id", "row", "side", "hex", "x", "z", "next", "task", "goal", "hull", "wait", "port", "own",
    "fights",
];
/// An airfield. `row` is one of the `airfields` in the catalogue, `hex` is -1 beyond the map, `open` is 1 when it can be used, 0 while its
/// new owner clears it and -1 before it is built. Of the enemy's aircraft only the tens are known.
pub const AIRFIELD: [&str; 9] = [
    "row", "hex", "x", "z", "side", "fighters", "bombers", "fit", "open",
];
/// What the bombers of this side go for. `aim` is a row of `AIMS`, `at` depends on it, `chosen` is 1 when the player named it, and
/// `does` is what they do in a stage: see `Game::task_does`.
pub const TARGET: [&str; 7] = ["aim", "at", "hex", "x", "z", "chosen", "does"];
pub const DUMP: [&str; 23] = [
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
    // Points of helicopters that bring something, and the dump where they load or -1.
    "flown",
    "flownFrom",
];
pub const COLUMN: [&str; 8] = ["id", "side", "x", "z", "to", "loaded", "trucks", "heading"];
pub const BATTLE: [&str; 23] = [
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
    // From 0 to 1. `needStay` is below zero for whoever must not know it: it would tell what the defenders were ordered.
    "diceAttacker",
    "diceDefender",
    "diceStay",
    "needStay",
    // How much of a quarter the attackers have, from 0 to 1. Below zero where the houses do not count.
    "grip",
];
/// A round that was just fought. The dice are as in `BATTLE`. For the attacker `needStay` only says how it came out:
/// -1 when the defenders stood and -2 when they had to go.
pub const ROUND: [&str; 9] = [
    "hex",
    "side",
    "edge",
    "costAttacker",
    "costDefender",
    "diceAttacker",
    "diceDefender",
    "diceStay",
    "needStay",
];
/// `wheat` is the share of it that is left, or below zero where none was sown.
pub const TOWN: [&str; 9] = [
    "hex", "x", "z", "side", "level", "ships", "grip", "rubble", "wheat",
];
pub const HUD: [&str; 90] = [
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
    // This side's helicopters, the share of their flights that the sky allows, and how many times all of them the dumps want.
    "helis",
    "heliSky",
    "heliNeed",
    // Points of wounded men that they have flown out so far.
    "flownOut",
    // Whether there is an air war with targets, the unit that this side bombs or -1, whether it was picked by hand, the share
    // of it that goes in a stage, the share of the wings that is being mended, and the air defences of this side and the other.
    "airWar",
    "target",
    "chosen",
    "harm",
    "mending",
    "flak",
    "foeFlak",
    // Points of men of each side that ships have taken away, and whether ships lie off a town for them now.
    "away0",
    "away1",
    "embarking",
    // The share of the people that is for the first side, what is left of the patience at home, and the points of men that the army
    // from abroad has lost. All below zero in a campaign without districts.
    "mood",
    "patience",
    "menLost",
    // A war with airfields: whether this is one, the fighters and bombers of this side, what it should have, and those without a
    // field. Then those lost in fights, to guns, on the ground and by wear. Of the enemy what is known, in tens. Then how much
    // of the sky over the front this side has, and where that is.
    "airfields",
    "fighters",
    "bombers",
    "fightersFull",
    "bombersFull",
    "stranded",
    "lostFights",
    "lostGuns",
    "lostGround",
    "lostWear",
    "foeFighters",
    "foeBombers",
    "foeLost",
    "skyShare",
    "frontX",
    "frontZ",
    // What the aircraft on each job are worth over the front, in wings, or for the ships over the sea.
    "fly0",
    "fly1",
    "fly2",
    "fly3",
    "fly4",
    "fly5",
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
    /// Rows of `ROUND`: one for each round among the events, in the same order.
    pub rounds: Vec<f32>,
    /// Rows of `SHIP`.
    pub ships: Vec<f32>,
    /// Rows of `AIRFIELD`, and of `TARGET`.
    pub airfields: Vec<f32>,
    pub targets: Vec<f32>,
    /// Who has the sky. Only filled when somebody asks. See `Game::sky_layer`.
    pub sky: Vec<u8>,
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
                d.flown * hide,
                one((mine && d.flown > 0.0).then_some(d.flown_from)),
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
                b.dice[0],
                b.dice[1],
                b.dice[2],
                if all || b.side != side { b.need } else { -1.0 },
                g.quarter(b.hex).map_or(-1.0, |t| g.quarters[t].grip),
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
                if sees(t.hex) { g.quarters[i].grip } else { 0.0 },
                if sees(t.hex) {
                    g.quarters[i].rubble
                } else {
                    0.0
                },
                g.wheat(i).unwrap_or(-1.0),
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
        self.hud
            .extend([g.helis(s), g.heli_sky(), g.heli_need[s], g.course.saved[s]]);
        let flak = |s: usize| g.skies.flak[s] / g.scene().flak[s].max(1.0);
        self.hud.extend([
            g.air_war() as u8 as f32,
            g.skies.target[s].map_or(-1.0, |u| u as f32),
            g.skies.chosen[s] as u8 as f32,
            g.bomb_harm(s),
            g.skies.mending[s],
            flak(s),
            flak(1 - s),
        ]);
        self.hud.extend(g.course.away_by_sea);
        self.hud.push(!g.course.takes.is_empty() as u8 as f32);
        self.hud.extend(if g.hearts.on() {
            [g.hearts.mood(0), g.hearts.patience, g.hearts.lost]
        } else {
            [-1.0; 3]
        });
        self.aloft(g, s, all);
        self.lay_out(g, side);
        self.at_sea(g, side);
        self.events.clear();
        for e in &g.events {
            if all || e.side == side || (e.side == 2 && self.heard(g, side, e)) {
                let (x, z) = g.map.grid.centre(e.hex);
                self.events
                    .extend([e.what as u8 as f32, x, z, e.a, e.b, e.hex as f32]);
            }
        }
        self.rounds.clear();
        for r in g.rolled.iter().filter(|r| all || g.sight[side][r.hex]) {
            // That they went can be seen by all. Why they did not go is for the defenders to know.
            let need = match (side == r.side, r.dice[2] < r.need) {
                (true, true) => -2.0,
                (true, false) => -1.0,
                _ => r.need,
            };
            self.rounds
                .extend([r.hex as f32, r.side as f32, r.edge, r.hurt[0], r.hurt[1]]);
            self.rounds.extend(r.dice);
            self.rounds.push(need);
        }
    }

    fn aloft(&mut self, g: &Game, side: usize, all: bool) {
        self.airfields.clear();
        self.targets.clear();
        let foe = 1 - side;
        let tens = |n: f32| if all { n } else { (n / 10.0).round() * 10.0 };
        let (w, have, theirs) = (&g.aloft.sides[side], g.aloft.have(side), g.aloft.have(foe));
        self.hud.push(g.aloft.on as u8 as f32);
        self.hud.extend(have);
        self.hud.extend(w.full);
        self.hud.push(w.rear.iter().sum());
        self.hud.extend(w.lost);
        self.hud.extend(theirs.map(tens));
        self.hud
            .push(tens(g.aloft.sides[foe].lost.iter().sum::<f32>()));
        self.hud.push(g.sky_share(side, g.aloft.front));
        self.hud.extend([g.aloft.front.0, g.aloft.front.1]);
        for job in crate::air::JOBS {
            let at = if job == crate::air::Mission::Sea {
                g.lane()
            } else {
                g.aloft.front
            };
            let on = g.aloft.on;
            self.hud
                .push(if on { g.wings_over(side, job, at) } else { 0.0 });
        }
        for (i, f) in g.aloft.fields.iter().enumerate() {
            let mine = f.side == side;
            let know = |n: f32| if mine { n } else { tens(n) };
            let open = if g.stage() < rules().airfields[f.row].stage {
                -1.0
            } else {
                g.usable(i) as u8 as f32
            };
            self.airfields.extend([
                f.row as f32,
                g.field_hex(i).map_or(-1.0, |h| h as f32),
                f.spot.0,
                f.spot.1,
                f.side as f32,
                know(f.there[0]),
                know(f.there[1] + f.there[2]),
                f.fit,
                open,
            ]);
        }
        for &task in &w.tasks {
            let Some(hex) = g.aimed(side, task) else {
                continue;
            };
            let (x, z) = g.map.grid.centre(hex);
            self.targets.extend([
                task.aim as u8 as f32,
                task.at as f32,
                hex as f32,
                x,
                z,
                task.chosen as u8 as f32,
                g.task_does(side, task),
            ]);
        }
    }

    fn at_sea(&mut self, g: &Game, side: usize) {
        self.ships.clear();
        for (i, s) in g.squadrons.iter().enumerate().filter(|(_, s)| !s.gone) {
            let mine = side == WATCHER || s.side == side;
            if !mine && !g.spies(side, s.hex) {
                continue;
            }
            let (x, z) = between(g, s.hex, s.way.last().copied(), s.step);
            let next = s.way.last().map_or(-1.0, |&h| h as f32);
            let hull = s.hull / rules().squadrons[s.row].hull;
            let own = |v: f32| if mine { v } else { -1.0 };
            self.ships.extend([
                i as f32,
                s.row as f32,
                s.side as f32,
                s.hex as f32,
                x,
                z,
                next,
                own(s.task as u8 as f32),
                own(s.goal as f32),
                if mine {
                    hull
                } else {
                    (hull * 4.0).ceil() / 4.0
                },
                own(s.wait),
                s.in_port as u8 as f32,
                own(s.own as u8 as f32),
                g.engaged(i) as u8 as f32,
            ]);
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
        for &(hex, left) in &g.course.broken {
            put(9, hex, 2, left, 0.0);
        }
        for (i, &row) in g.hearts.rows.iter().enumerate() {
            put(10, g.hearts.at[i], 2, g.hearts.support[i], row as f32);
        }
        for b in &g.bands {
            let whose = rules().bands[b.row].side;
            if b.strength > 0.0 {
                put(7, b.hex, whose, b.strength, b.row as f32);
            }
            if let Some((hex, left)) = b.cut {
                put(8, hex, whose, left, b.row as f32);
            }
        }
    }

    /// News for both sides still needs somebody of ours to see it, unless everybody would hear.
    fn heard(&self, g: &Game, side: usize, e: &crate::events::Event) -> bool {
        use crate::events::What::*;
        match e.what {
            Weather | Over | TownTaken | PortHit | Cut | Robbed | Happened => true,
            // Its own fleet and raiders report home, and so does whoever was hit by them.
            Fleet | Raid if e.a as usize == side || (e.b > 0.0 && matches!(e.what, Raid)) => true,
            ShipsLost if g.squadrons[e.a as usize].side == side => true,
            Freed if e.b as usize == side => true,
            Unmasked if e.a as usize == side => true,
            ColumnLost | DumpTaken | Destroyed | Surrendered | FieldLost | FieldHit
                if e.b as usize == side =>
            {
                true
            }
            _ => g.sight[side][e.hex],
        }
    }

    fn unit(&mut self, g: &Game, side: usize, id: usize, u: &Unit) {
        let mine = u.side == side || side == WATCHER;
        let now = mine || (g.sight[side][u.hex] && !g.unnoticed(u, side) && !u.under());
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
        } else if u.under() && u.step > 0.0 {
            between(g, u.from, Some(u.hex), u.step)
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
            u.lift.filter(|_| mine).map_or(-1.0, |l| l.0 as f32),
            u.lift.filter(|_| mine).map_or(0.0, |l| l.1),
            if mine { g.jammed(id) } else { 0.0 },
            if mine { u.learned } else { 0.0 },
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
