//! Everything tunable, read from `data/*.toml`. The files are built in, and `load` swaps in others
//! while the program runs, so a new number needs no compiler. Notes on each number are in the files.
mod doc;
use doc::{Doc, Table};
use std::sync::atomic::{AtomicPtr, Ordering};

const BUILT_IN: &str = concat!(
    include_str!("../../../../data/map.toml"),
    "\n",
    include_str!("../../../../data/rules.toml"),
    "\n",
    include_str!("../../../../data/units.toml"),
    "\n",
    include_str!("../../../../data/scenarios.toml"),
    "\n",
    include_str!("../../../../data/race.toml"),
    "\n",
    include_str!("../../../../data/compass.toml"),
    "\n",
    include_str!("../../../../data/crusader.toml"),
    "\n",
    include_str!("../../../../data/gazala.toml"),
    "\n",
    include_str!("../../../../data/alamein.toml"),
    "\n",
    include_str!("../../../../data/skirmish.toml"),
    "\n",
    include_str!("../../../../data/text.toml"),
    "\n",
);
pub const TICK_HZ: f32 = 10.0;
pub const DT: f32 = 1.0 / TICK_HZ;
/// Fuel, ammunition, stores and water, in tons.
pub type Goods = [f32; 4];
pub const FUEL: usize = 0;
pub const AMMO: usize = 1;
pub const STORES: usize = 2;
pub const WATER: usize = 3;

/// A struct whose fields are the keys of a table.
macro_rules! row {
    ($name:ident { $($f:ident: $t:ty),* $(,)? }) => {
        #[derive(Clone, Debug)]
        pub struct $name { $(pub $f: $t),* }
        impl $name {
            fn read(t: &Table) -> Result<$name, String> {
                let row = $name { $($f: t.get(stringify!($f))?),* };
                t.done()?;
                Ok(row)
            }
        }
    };
}

row!(MapSize {
    west: f32,
    north: f32,
    cols: usize,
    rows: usize,
    km_lon: f32,
    km_lat: f32,
    hex_km: f32
});
row!(Shape { points: Vec<[f32; 2]> });
row!(Ground { kind: String, points: Vec<[f32; 2]> });
row!(TownRow {
    name: String,
    at: [f32; 2],
    port: f32,
    levels: f32,
    size: usize,
    fort: f32,
    oasis: bool,
    worth: f32,
});
row!(WayRow { kind: String, stops: Vec<String> });
row!(NameRow {
    text: String,
    kind: String,
    size: f32,
    points: Vec<[f32; 2]>
});
row!(SheetRow {
    title: String,
    under: String,
    scale: String,
    corners: [String; 2],
    notes: Vec<String>,
});
row!(Time {
    stage_secs: f32,
    week: u32
});
row!(TerrainRow {
    name: String,
    foot: f32,
    motor: f32,
    wear: f32,
    shift: f32
});
row!(Way {
    road_foot: f32,
    road_motor: f32,
    road_wear: f32,
    track_foot: f32,
    track_motor: f32,
    track_wear: f32,
    cliff_extra: f32,
});
row!(Effort {
    foot: f32,
    motor: f32,
    armour: f32,
    recon: f32,
    march: f32,
    push: f32,
    push_foot: f32,
    tired: f32,
    attack: f32,
    defend: f32,
    break_off: f32,
    detach: f32,
    dump: f32,
    rest: f32,
    win: f32,
    best: f32,
    broken: f32,
});
row!(CommandRow {
    delay: [f32; 2],
    rommel_morale: f32,
    rommel_secs: f32,
    groups: usize,
    think_secs: f32,
    garrison: f32
});
row!(Fight {
    round_secs: f32,
    men_attack: f32,
    men_defence: f32,
    gun_barrage: f32,
    gun_defence: f32,
    at_gun: f32,
    at_defence: f32,
    car_attack: f32,
    car_defence: f32,
    scale: f32,
    steps: Vec<f32>,
    attacker: Vec<f32>,
    defender: Vec<f32>,
    retreat: Vec<f32>,
    pace: f32,
    double: f32,
    barrage_most: f32,
    tank_kill: f32,
    retreat_cost: f32,
    hold_loss: f32,
    shell: f32,
    thirsty: f32,
    sight: i32,
    sight_recon: i32,
});
row!(Supply {
    goods: Vec<String>,
    fuel: f32,
    trucks_per: f32,
    ammo: f32,
    stores: f32,
    water: f32,
    pasta: f32,
    pasta_cohesion: f32,
    carry: [f32; 4],
    reach: f32,
    draw: f32,
    leak: [f32; 2],
    leak_hot: f32,
    dump_town: f32,
    dump_open: f32,
    dumps: usize,
    dump_gap: i32,
    dump_stores: f32,
    capture: [f32; 4],
    lift: f32,
    convoy_effort: f32,
    column: f32,
    load_secs: f32,
    caught: f32,
    stock: f32,
    rail: f32,
    refit: f32,
    workshop: f32,
    workshop_field: f32,
});
row!(Ships {
    landed: f32,
    tripoli: f32,
    risk: [f32; 3],
    relief: f32,
});
row!(Air {
    strike: f32,
    interdict: f32,
    wreck: f32,
    ships: f32,
    port: f32,
    recon: usize,
    cover: f32,
});
row!(WeatherRow {
    rain_reach: u8,
    storm_cost: f32,
    hot_water: f32,
    hot_wear: f32
});
row!(Wear { rate: f32 });
row!(TankRow {
    name: String,
    gun: f32,
    armour: f32,
    attack: f32,
    defence: f32,
    fuel: f32,
    wear: f32
});

row!(SceneRow {
    kind: String,
    name: String,
    about: String,
    from: String,
    to: String,
    stages: u32,
    goal: [String; 2],
    axis: Vec<String>,
    results: Vec<Vec<String>>,
    rommel: String,
    trucks: [f32; 2],
    trucks_new: [f32; 2],
    wings: [usize; 2],
    fixed: Vec<f32>,
    roll: Vec<f32>,
    turns: Vec<u32>,
    weather: [f32; 4],
    dug: [f32; 2],
    sit: [u32; 2],
    towns: Vec<String>,
    rout: f32,
    computer: bool,
});
row!(StockRow {
    side: usize,
    base: String,
    at: String,
    goods: Goods
});

/// One campaign.
#[derive(Clone, Debug)]
pub struct Scenario {
    pub key: String,
    pub row: SceneRow,
    pub stock: Vec<StockRow>,
    /// Towns whose worth, or whose port, is not what the map says: a row of `towns`, and the number.
    pub worth: Vec<(usize, f32)>,
    pub level: Vec<(usize, f32)>,
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
#[repr(u8)]
pub enum Arm {
    Armour,
    Motor,
    Foot,
    Recon,
}

#[derive(Clone, Debug)]
pub struct UnitRow {
    /// Once in each scenario, not once in the table.
    pub key: String,
    pub scenario: usize,
    pub name: String,
    pub short: String,
    pub side: usize,
    pub nation: String,
    pub arm: Arm,
    pub tank: usize,
    /// Men, tanks, guns, anti-tank guns, armoured cars.
    pub force: [f32; 5],
    pub morale: f32,
    pub size: f32,
    pub stage: u32,
    pub at: String,
}

pub struct Rules {
    pub map: MapSize,
    pub land: Shape,
    pub ground: Vec<Ground>,
    pub cliffs: Vec<Shape>,
    pub wadis: Vec<Shape>,
    pub towns: Vec<(String, TownRow)>,
    pub ways: Vec<WayRow>,
    /// Only for the page: what is written on the map, and the margin of the printed one.
    pub names: Vec<NameRow>,
    pub borders: Vec<Shape>,
    pub sheet: SheetRow,
    pub time: Time,
    /// In the order of `map::Terrain`.
    pub terrain: Vec<TerrainRow>,
    pub way: Way,
    pub effort: Effort,
    pub command: CommandRow,
    pub fight: Fight,
    pub supply: Supply,
    pub ships: Ships,
    pub air: Air,
    pub weather: WeatherRow,
    pub wear: Wear,
    pub tanks: Vec<TankRow>,
    /// Of every scenario, the first one's first.
    pub units: Vec<UnitRow>,
    pub scenarios: Vec<Scenario>,
    pub refusals: Vec<String>,
}

pub const TERRAINS: [&str; 10] = [
    "sea", "clear", "gravel", "rough", "mountain", "sand", "marsh", "delta", "cliff", "wadi",
];

impl Rules {
    fn read(doc: &Doc) -> Result<Rules, String> {
        let one = |name: &str| doc.table(&[name]);
        let all = |group: &str| doc.group(group);
        let tanks = all("tank");
        let scenes = all("scenario");
        let units = scenes.iter().enumerate().flat_map(|(i, (scene, _))| {
            let rows = all(&format!("unit.{scene}")).into_iter();
            rows.map(move |(key, table)| (i, key, table))
        });
        let units = units.map(|(scenario, key, table)| {
            let t = doc.table(&["unit", &table])?;
            let (kind, tank): (String, String) = (t.get("kind")?, t.get("tank")?);
            let row = UnitRow {
                key,
                scenario,
                name: t.get("name")?,
                short: t.get("short")?,
                side: t.get("side")?,
                nation: t.get("nation")?,
                arm: match kind.as_str() {
                    "armour" => Arm::Armour,
                    "motor" => Arm::Motor,
                    "foot" => Arm::Foot,
                    "recon" => Arm::Recon,
                    _ => return Err(format!("[{table}] `{kind}` is not a kind of unit")),
                },
                tank: tanks
                    .iter()
                    .position(|(k, _)| *k == tank)
                    .ok_or(format!("[{table}] there is no {tank}"))?,
                force: t.get("force")?,
                morale: t.get("morale")?,
                size: t.get("size")?,
                stage: t.get("stage")?,
                at: t.get("at")?,
            };
            t.done()?;
            Ok(row)
        });
        let towns: Vec<(String, TownRow)> = all("town")
            .into_iter()
            .map(|(k, t)| Ok((k, TownRow::read(&doc.table(&["town", &t])?)?)))
            .collect::<Result<_, String>>()?;
        let row = |table: &str, town: &str| {
            let at = towns.iter().position(|(k, _)| k == town);
            at.ok_or(format!("[{table}] there is no {town}"))
        };
        let changes = |table: String| -> Result<Vec<(usize, f32)>, String> {
            if !doc.has(&table) {
                return Ok(vec![]);
            }
            let all = one(&table)?.numbers()?;
            all.into_iter()
                .map(|(k, v)| Ok((row(&table, &k)?, v)))
                .collect()
        };
        let scenarios = scenes.iter().map(|(key, table)| {
            let s = SceneRow::read(&doc.table(&["scenario", table])?)?;
            if !["campaign", "skirmish", "lesson"].contains(&s.kind.as_str()) {
                return Err(format!("[{table}] `{}` is not a kind of war", s.kind));
            }
            for town in s
                .axis
                .iter()
                .chain(&s.towns)
                .chain(s.results.iter().flatten())
            {
                let list = town.split_once(" of ").map_or(town.as_str(), |(_, l)| l);
                for t in list.split(' ') {
                    row(table, t)?;
                }
            }
            Ok(Scenario {
                key: key.clone(),
                row: s,
                stock: all(&format!("stock.{key}"))
                    .iter()
                    .map(|(_, t)| StockRow::read(&one(t)?))
                    .collect::<Result<_, _>>()?,
                worth: changes(format!("worth.{key}"))?,
                level: changes(format!("level.{key}"))?,
            })
        });
        let scenarios = scenarios.collect::<Result<_, String>>()?;
        let rules = Rules {
            map: MapSize::read(&one("map")?)?,
            land: Shape::read(&one("shape.land")?)?,
            ground: all("ground")
                .iter()
                .map(|(_, t)| Ground::read(&one(t)?))
                .collect::<Result<_, _>>()?,
            cliffs: all("cliff")
                .iter()
                .map(|(_, t)| Shape::read(&one(t)?))
                .collect::<Result<_, _>>()?,
            wadis: all("wadi")
                .iter()
                .map(|(_, t)| Shape::read(&one(t)?))
                .collect::<Result<_, _>>()?,
            towns,
            scenarios,
            ways: all("road")
                .iter()
                .map(|(_, t)| WayRow::read(&one(t)?))
                .collect::<Result<_, _>>()?,
            names: all("name")
                .iter()
                .map(|(_, t)| NameRow::read(&doc.table(&["name", t])?))
                .collect::<Result<_, _>>()?,
            borders: all("border")
                .iter()
                .map(|(_, t)| Shape::read(&one(t)?))
                .collect::<Result<_, _>>()?,
            sheet: SheetRow::read(&one("sheet")?)?,
            time: Time::read(&one("time")?)?,
            terrain: TERRAINS
                .iter()
                .map(|t| TerrainRow::read(&one(&format!("terrain.{t}"))?))
                .collect::<Result<_, _>>()?,
            way: Way::read(&one("way")?)?,
            effort: Effort::read(&one("effort")?)?,
            command: CommandRow::read(&one("command")?)?,
            fight: Fight::read(&one("fight")?)?,
            supply: Supply::read(&one("supply")?)?,
            ships: Ships::read(&one("ships")?)?,
            air: Air::read(&one("air")?)?,
            weather: WeatherRow::read(&one("weather")?)?,
            wear: Wear::read(&one("wear")?)?,
            units: units.collect::<Result<_, String>>()?,
            tanks: tanks
                .iter()
                .map(|(_, t)| TankRow::read(&one(t)?))
                .collect::<Result<_, _>>()?,
            refusals: one("refusals")?.get("lines")?,
        };
        doc.done()?;
        Ok(rules)
    }
}

static NOW: AtomicPtr<Rules> = AtomicPtr::new(std::ptr::null_mut());

/// The rules in force.
pub fn rules() -> &'static Rules {
    let now = NOW.load(Ordering::Acquire);
    if now.is_null() {
        load(None, &[]).expect("the rules in data/ do not read");
        return rules();
    }
    // Rules are leaked, never freed, so this lives as long as the program.
    unsafe { &*now }
}

/// Swaps the rules in, with changes like `fight.pace=0.5` on top. Start a new war after it.
pub fn load(text: Option<&str>, changes: &[String]) -> Result<(), String> {
    let mut doc = Doc::read(text.unwrap_or(BUILT_IN))?;
    for c in changes {
        doc.set(c)?;
    }
    let rules = Box::leak(Box::new(Rules::read(&doc)?));
    NOW.store(rules, Ordering::Release);
    Ok(())
}

/// A straight-line reading of a table given as matching lists of places and values.
pub fn curve(at: &[f32], value: &[f32], x: f32) -> f32 {
    let n = at.len().min(value.len());
    if n == 0 {
        return 0.0;
    }
    for i in 1..n {
        if x < at[i] {
            let t = ((x - at[i - 1]) / (at[i] - at[i - 1])).max(0.0);
            return value[i - 1] + (value[i] - value[i - 1]) * t;
        }
    }
    value[n - 1]
}
