//! Names and numbers that do not change in a war, as JSON for the page.
use crate::air::MISSIONS;
use crate::data::*;
use crate::events::EVENTS;
use crate::game::Game;
use crate::hex::ROW;
use crate::unit::*;
use crate::view::*;
use std::fmt::Write;

fn list(items: impl Iterator<Item = String>) -> String {
    format!("[{}]", items.collect::<Vec<_>>().join(","))
}
fn words<'a>(items: impl IntoIterator<Item = &'a str>) -> String {
    list(items.into_iter().map(|s| format!("\"{s}\"")))
}

/// Whose look, tools and flag a people shares.
pub fn camp(nation: &str) -> &str {
    match nation {
        // The Indian National Army fought beside the Japanese. The South Koreans and the Turks had American arms.
        "ina" => "japanese",
        "german" | "italian" | "japanese" | "american" | "chinese" | "soviet" | "northkorean"
        | "northvietnamese" | "finnish" | "argentine" | "iraqi" | "emu" | "grenadian"
        | "mujahideen" => nation,
        // The army of the government in Kabul had Soviet arms.
        "afghan" => "soviet",
        // So had South Vietnam and the Philippine Army, and the National Liberation Front had those of the North.
        "southkorean" | "turkish" | "southvietnamese" | "filipino" => "american",
        // The Arab armies of 1991 fought beside the Americans, each with arms of its own: see the forces of that country.
        "egyptian" | "syrian" | "saudi" | "kuwaiti" => "american",
        // The Caribbean Peace Force of 1983 came on American aircraft.
        "jamaican" | "barbadian" => "american",
        "cuban" => "grenadian",
        "nlf" => "northvietnamese",
        // The two German armies of the Cold War, each with the arms of its camp or of its own.
        "westgerman" => "german",
        "eastgerman" => "soviet",
        // The Chinese People's Volunteers of 1950, who had another flag than the army of 1938.
        "volunteer" => "chinese",
        _ => "commonwealth",
    }
}
/// The towns whose loss brings a unit that waits for an event.
fn calls(r: &Rules, unit: &UnitRow) -> Vec<usize> {
    use crate::event::{Act, Term};
    let sends = |a: &Act| matches!(a, Act::Send(list) if list.iter().any(|&u| std::ptr::eq(&r.units[u], unit)));
    let events = r.happenings.iter().filter(|e| e.acts.iter().any(sends));
    let terms = events.flat_map(|e| e.when.iter().flatten());
    let towns = terms.filter_map(|t| match t {
        Term::Lost(_, towns) => Some(towns.clone()),
        _ => None,
    });
    towns.flatten().collect()
}

/// One unit of each people on a side of a campaign, for its flag. Which country of the Commonwealth a unit is from, the
/// first letters of its key say.
fn party(units: &[UnitRow], scenario: usize, side: usize) -> String {
    let mut seen = Vec::new();
    list(
        units
            .iter()
            .filter(|u| u.scenario == scenario && u.side == side)
            .filter_map(|u| {
                let start = u.key.trim_end_matches(|c: char| !c.is_ascii_alphabetic());
                let start = start
                    .split(|c: char| !c.is_ascii_alphabetic())
                    .next()
                    .unwrap_or(start);
                let camp = camp(&u.nation);
                let id = (if camp == "commonwealth" { start } else { "" }, &u.nation);
                (!seen.contains(&id)).then(|| {
                    seen.push(id);
                    format!(
                        r#"{{"key":"{}","nation":"{camp}","people":"{}"}}"#,
                        u.key, u.nation
                    )
                })
            }),
    )
}

pub fn catalog(g: &Game) -> String {
    let r = rules();
    let units = r.units.iter().map(|u| {
        format!(
            r#"{{"key":"{}","scenario":{},"name":"{}","short":"{}","side":{},"nation":"{}","people":"{}","stage":{},"stride":{},"wild":{},"force":[{}],"leaves":{},"rearm":{},"traits":{},"chief":{},"roused":{}}}"#,
            u.key,
            r.first + u.scenario,
            u.name,
            u.short,
            u.side,
            camp(&u.nation),
            u.nation,
            u.stage,
            u.stride,
            u.wild,
            u.force.map(|f| f.to_string()).join(","),
            u.leaves,
            list(u.rearm.iter().map(|(stage, tank, _)| format!("[{stage},{tank}]"))),
            list(u.traits.iter().map(usize::to_string)),
            list(u.chief.iter().map(usize::to_string)),
            words(calls(r, u).iter().map(|&t| r.towns[t].1.name.as_str()))
        )
    });
    let scenarios = theatres().flat_map(|t| t.scenarios.iter().enumerate().map(move |s| (t, s)));
    let scenarios = scenarios.map(|(t, (i, s))| {
        let theatre = t.theatre;
        let (key, s) = (&s.key, &s.row);
        // The stage in which the leader comes.
        let leader = t.units.iter().find(|u| u.scenario == i && u.key == s.rommel);
        format!(
            r#"{{"key":"{key}","theatre":{theatre},"kind":"{}","name":"{}","line":"{}","about":"{}","from":"{}","to":"{}","stages":{},"days":{},"men":{},"goal":{},"endings":{},"parties":[{},{}],"origin":"{}","rommel":{},"leaderFrom":{},"weather":{},"seasons":{},"rules":{}}}"#,
            s.kind,
            s.name,
            s.line,
            s.about,
            s.from,
            s.to,
            s.stages,
            t.days(i),
            s.men,
            words(s.goal.iter().map(String::as_str)),
            words(s.endings.iter().map(String::as_str)),
            party(&t.units, i, 0),
            party(&t.units, i, 1),
            s.origin,
            !s.rommel.is_empty(),
            leader.map_or(0, |u| u.stage),
            list(s.weather.iter().map(f32::to_string)),
            list(
                s.seasons
                    .iter()
                    .map(|s| list(s.iter().map(f32::to_string)))
            ),
            t.scenarios[i].rules
        )
    });
    let towns = r.towns.iter().zip(&g.map.towns).map(|((key, t), m)| {
        format!(
            r#"{{"key":"{key}","name":"{}","size":{},"streets":{},"port":{},"levels":{},"fort":{},"wheat":{},"oasis":{},"bare":{},"empty":{},"hex":{}}}"#,
            t.name,
            t.size,
            if r.streets.on { t.streets } else { 0 },
            t.port, t.levels, t.fort, t.wheat, t.oasis, t.bare, t.empty, m.hex
        )
    });
    let mut out = String::from("{");
    let mut put = |k: &str, v: String| {
        let _ = write!(out, "{}\"{k}\":{v}", if out.len() > 1 { "," } else { "" });
    };
    put("units", list(units));
    put("scenarios", list(scenarios));
    let known = r.traits.iter().map(|(key, t)| {
        format!(
            r#"{{"key":"{key}","name":"{}","about":"{}"}}"#,
            t.name, t.about
        )
    });
    put("traits", list(known));
    let leads = &r.scenarios[g.scenario].leads;
    put(
        "leads",
        list(leads.iter().map(|l| list(l.iter().map(usize::to_string)))),
    );
    let theatres = theatres().map(|t| {
        let (p, m) = (&t.place, &t.map);
        format!(
            r#"{{"key":"{}","name":"{}","sides":{},"flags":{},"nations":{},"edge":"{}","fleet":{},"leader":"{}","regions":{},"wide":{},"look":"{}","ice":[{},{}],"source":"{}","frame":[{},{},{},{}]}}"#,
            t.key,
            p.name,
            words(p.sides.iter().map(String::as_str)),
            words(p.flags.iter().map(String::as_str)),
            words(p.nations.iter().map(String::as_str)),
            p.edge,
            p.fleet,
            p.leader,
            words(p.regions.iter().map(String::as_str)),
            t.weather.wide,
            p.look,
            t.ice.from,
            t.ice.reach,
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
    // The side that has tunnels, or -1, and the towns at the two ends of each.
    let digs = r.tunnels.pace.iter().position(|&p| p > 0.0);
    let ends = crate::tunnel::pairs(r).into_iter();
    put(
        "tunnels",
        format!(
            r#"{{"side":{},"pairs":{}}}"#,
            digs.map_or(-1, |s| s as i32),
            list(ends.map(|[a, b]| format!("[{a},{b}]")))
        ),
    );
    // Only a country with heights has a letter for each hex.
    put(
        "heights",
        format!(
            r#"{{"step":{},"stands":{},"rows":"{}"}}"#,
            r.heights.step,
            r.heights.stands,
            r.heights.rows.concat()
        ),
    );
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
    let first = r.first;
    let ships = r.squadrons.iter().map(|s| {
        format!(
            r#"{{"key":"{}","name":"{}","short":"{}","side":{},"guns":{},"hull":{},"speed":{},"scenario":{}}}"#,
            s.key, s.name, s.short, s.side, s.guns, s.hull, s.speed, first + s.scenario
        )
    });
    put("squadrons", list(ships));
    let bands = r.bands.iter().map(|b| {
        let (key, name, scenario) = (&b.key, &b.name, first + b.scenario);
        let (side, stage) = (b.side, b.stage);
        format!(
            r#"{{"key":"{key}","name":"{name}","side":{side},"stage":{stage},"scenario":{scenario}}}"#
        )
    });
    put("bands", list(bands));
    let districts = r.districts.iter().map(|d| {
        let (key, name, people, scenario) = (&d.key, &d.name, d.people, first + d.scenario);
        format!(r#"{{"key":"{key}","name":"{name}","people":{people},"scenario":{scenario}}}"#)
    });
    put("districts", list(districts));
    let home = &r.patience;
    let home = if home.side < 2 { home.side as i32 } else { -1 };
    put("patience", format!("{home}"));
    let happenings = r.happenings.iter().map(|e| {
        let (tell, head, scenario, good) = (&e.tell, &e.head, first + e.scenario, e.good);
        format!(
            r#"{{"tell":"{tell}","head":"{head}","scenario":{scenario},"good":{good},"placed":{}}}"#,
            !e.at.is_empty()
        )
    });
    put("happenings", list(happenings));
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
    let airfields = r.airfields.iter().map(|f| {
        format!(
            r#"{{"key":"{}","name":"{}","town":{},"room":{},"stage":{},"scenario":{}}}"#,
            f.key,
            f.name,
            f.town.map_or(-1, |t| t as i32),
            f.room,
            f.stage,
            first + f.scenario
        )
    });
    put("airfields", list(airfields));
    put("aims", words(crate::skies::AIMS));
    // The range of the fighters and the bombers of each side, in hexes.
    let sky = r.scenarios[g.scenario].sky.as_ref();
    let far = |k: [f32; 2]| list(k.iter().map(|km| (km / r.map.hex_km).to_string()));
    put(
        "airReach",
        list(sky.into_iter().flat_map(|s| s.reach).map(far)),
    );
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
    put("round", words(ROUND));
    put("town", words(TOWN));
    put("ship", words(SHIP));
    put("airfield", words(AIRFIELD));
    put("target", words(TARGET));
    put("tasks", words(crate::squadron::TASKS));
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
        ("seaReach", r.seas.reach as f32),
        ("airRecon", r.air.recon as f32),
        ("bombHarm", r.bombing.harm),
        ("bombMoving", r.bombing.moving),
        ("bombSeek", r.bombing.seek),
        ("heliFlights", r.heli.weight / r.heli.lift),
        ("heliPace", r.heli.pace),
        ("heliLoad", r.heli.load),
        ("volley", r.wild.most),
        ("steady", r.wild.steady),
    ] {
        put(k, v.to_string());
    }
    out.push('}');
    out
}
