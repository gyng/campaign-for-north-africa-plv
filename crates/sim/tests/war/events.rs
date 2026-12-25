//! What campaigns have happen: conditions, and what comes of them.
use super::*;
use cna_sim::event::Act;

fn event(g: &Game, key: &str) -> usize {
    let mine = |e: &cna_sim::event::EventRow| e.key == key && e.scenario == g.scenario;
    rules().happenings.iter().position(mine).unwrap()
}
/// Luzon just before the first of January, with the Japanese far from Calumpit.
fn new_year() -> Game {
    let mut g = quiet("luzon");
    for u in &mut g.units {
        u.gone = u.side == AXIS && u.row % 3 > 0;
    }
    run(&mut g, 3.2 * rules().time.stage_secs);
    g
}
fn near(g: &mut Game) {
    let town = place(g, "calumpit");
    let free = |&h: &usize| {
        let far = g.map.grid.distance(h, town);
        (2..4).contains(&far) && g.map.is_land(h) && g.units.iter().all(|u| u.gone || u.hex != h)
    };
    let hex = (0..g.map.grid.len()).find(free).unwrap();
    let u = g
        .units
        .iter()
        .position(|u| !u.gone && u.side == AXIS)
        .unwrap();
    put(g, u, hex);
}

#[test]
fn an_event_waits_for_all_of_its_conditions_and_comes_once() {
    let mut g = new_year();
    let e = event(&g, "calumpit");
    // He comes too early, and goes away again.
    let mut early = g.clone();
    near(&mut early);
    run(&mut early, 2.0);
    assert!(!early.happened(e));
    // The day has come and he has not.
    run(&mut g, 0.4 * rules().time.stage_secs);
    assert!(!g.happened(e));
    near(&mut g);
    let told = run(&mut g, 5.0);
    assert!(g.happened(e));
    let news = told.iter().filter(|n| n.what == What::Happened);
    assert_eq!(news.filter(|n| n.a as usize == e).count(), 1);
}

#[test]
fn a_bridge_that_is_blown_up_stops_vehicles_until_it_is_mended() {
    let mut g = new_year();
    let Act::Break(at, stages) = &rules().happenings[event(&g, "calumpit")].acts[0] else {
        panic!("it breaks nothing");
    };
    let bridge = g.map.place(at);
    let cost = |g: &Game, gait| {
        let over = g.map.grid.around(bridge).into_iter().flatten();
        let over =
            over.filter(|&h| g.map.road[bridge] & (1 << g.map.grid.side(bridge, h).unwrap()) != 0);
        over.map(|h| cna_sim::step_cost(g, gait, h, bridge))
            .collect::<Vec<_>>()
    };
    assert_eq!(cost(&g, cna_sim::Gait::Wheels).len(), 2, "no road over it");
    assert!(cost(&g, cna_sim::Gait::Wheels).iter().all(Option::is_some));
    run(&mut g, 0.4 * rules().time.stage_secs);
    near(&mut g);
    run(&mut g, 2.0);
    assert!(g.broken(bridge));
    assert!(cost(&g, cna_sim::Gait::Wheels).iter().all(Option::is_none));
    assert!(cost(&g, cna_sim::Gait::Foot).iter().all(Option::is_some));
    run(&mut g, stages * rules().time.stage_secs);
    assert!(!g.broken(bridge));
    assert!(cost(&g, cna_sim::Gait::Wheels).iter().all(Option::is_some));
}

#[test]
fn a_loss_brings_the_event_before_its_day() {
    let mut g = quiet("luzon");
    let e = event(&g, "abucay");
    run(&mut g, 2.0);
    assert!(!g.happened(e));
    let town = g.map.town(place(&g, "abucay")).unwrap();
    g.owner[town] = AXIS;
    run(&mut g, 2.0);
    assert!(g.happened(e));
}

#[test]
fn bad_words_in_an_event_are_found_when_the_data_is_read() {
    for (key, value) in [
        ("when", r#"["stage soon"]"#),
        ("when", r#"["lost 1 atlantis"]"#),
        ("when", r#"["holds 2 manila"]"#),
        ("when", "[]"),
        ("when", r#"["down many ija16"]"#),
        ("when", r#"["down 1 nobody"]"#),
        ("when", r#"["down 1"]"#),
        ("does", r#"["wings 0"]"#),
        ("does", r#"["send nobody"]"#),
        ("does", r#"["dance 1 2"]"#),
        ("does", r#"["port atlantis 1 2"]"#),
        ("does", r#"["port manila 1"]"#),
        ("does", r#"["ease 0 lava 1"]"#),
        ("at", r#""atlantis""#),
    ] {
        let change = format!("event.luzon.calumpit.{key}={value}");
        assert!(
            cna_sim::data::load(None, &[change]).is_err(),
            "{key} = {value}"
        );
    }
}

#[test]
fn a_ruined_port_works_again_only_as_far_as_the_event_says() {
    // The harbour at Arromanches is towed over from England some days after the landing.
    let mut g = quiet("normandy");
    let row = event(&g, "mulberry_b");
    let Act::Port(town, now, most) = rules().happenings[row].acts[0] else {
        panic!("it is about no port");
    };
    run(&mut g, 4.0 * rules().time.stage_secs);
    assert_eq!(g.level[town], 0.0, "nothing to unload at yet");
    run(&mut g, 1.4 * rules().time.stage_secs);
    assert!(g.happened(row));
    // Aircraft may have hit it since.
    assert!(g.level[town] > now * 0.8, "{}", g.level[town]);
    let levels = g.map.towns[town].levels;
    assert_eq!(g.course.most(town, levels), most.min(levels));
    // Engineers mend it no further than they are allowed to.
    let most = now + 0.2;
    g.course.most = vec![(town, most)];
    let mut best = 0.0f32;
    for _ in 0..60 {
        run(&mut g, 0.05 * rules().time.stage_secs);
        best = best.max(g.level[town]);
    }
    assert!((best - most).abs() < 0.01, "{best}");
}

#[test]
fn ground_gets_easier_for_one_side_only() {
    let mut g = quiet("normandy");
    let row = event(&g, "cutters");
    let Act::Ease(side, ground, steps) = rules().happenings[row].acts[0] else {
        panic!("it makes nothing easier");
    };
    let full = rules().terrain[ground].shift;
    assert_eq!(g.course.shift(side, ground), full);
    g.course.ease.push((side, ground, steps));
    assert_eq!(g.course.shift(side, ground), full - steps);
    assert_eq!(g.course.shift(1 - side, ground), full);
    // It takes away what the ground costs, and gives nothing on top.
    g.course.ease = vec![(side, ground, 9.0)];
    assert_eq!(g.course.shift(side, ground), 0.0);
}

#[test]
fn ground_that_hides_is_seen_only_from_close_by() {
    let mut g = quiet("normandy");
    run(&mut g, 2.0);
    let mut hidden = 0;
    for hex in 0..g.map.grid.len() {
        let hide = rules().terrain[g.map.terrain[hex] as usize].hide;
        if hide == 0 || !g.sight[AXIS][hex] {
            continue;
        }
        let own = |h: usize| {
            let units = g.units.iter().filter(|u| !u.gone && u.side == AXIS);
            let towns = g.map.towns.iter().zip(&g.owner);
            units.map(|u| u.hex).any(|u| u == h)
                || towns.filter(|t| *t.1 == AXIS).any(|t| t.0.hex == h)
        };
        let near = g.map.grid.disc(hex, hide).flatten().any(own);
        hidden += usize::from(near);
        assert!(near, "hex {hex} is seen from too far");
    }
    assert!(hidden > 0, "nobody stands in such ground");
}

const GUARD: [&str; 7] = [
    "tawakalna",
    "medina",
    "hammurabi",
    "nebuchadnezzar",
    "adnan",
    "alfaw",
    "saiqa",
];

#[test]
fn a_result_can_ask_for_more_than_towns() {
    let mut g = quiet("gulf");
    let hold = |g: &mut Game, town: &str| {
        let town = g.map.town(place(g, town)).unwrap();
        g.owner[town] = 0;
    };
    for town in ["kuwait", "jahra"] {
        hold(&mut g, town);
    }
    assert_eq!(g.standing(), -1);
    let guard = |g: &Game, key: &str| {
        let mine = |u: &cna_sim::Unit| rules().units[u.row].key == key;
        g.units.iter().position(mine).unwrap()
    };
    // Gone, broken, shut in or bled white: each is one division less.
    let lost = guard(&g, GUARD[0]);
    g.units[lost].gone = true;
    assert_eq!(g.standing(), 1);
    let broken = guard(&g, GUARD[1]);
    g.units[broken].state = State::Broken;
    assert_eq!(g.standing(), 2);
    g.units[broken].state = State::Resting;
    assert_eq!(g.standing(), 1);
    let shut = guard(&g, GUARD[2]);
    g.units[shut].ringed = true;
    assert_eq!(g.standing(), 2);
    g.units[shut].ringed = false;
    assert_eq!(g.standing(), 1);
    let weak = guard(&g, GUARD[3]);
    let force = &mut g.units[weak].force;
    *force = force.map(|points| points * 0.45);
    assert_eq!(g.standing(), 2);
    // The way out has to be shut too.
    hold(&mut g, "safwan");
    assert_eq!(g.standing(), 3);
    // It was dear, so it is not the best of all.
    let heavy = event(&g, "heavy");
    assert!(!g.happened(heavy));
    g.course.done[heavy] = true;
    assert_eq!(g.standing(), 2);
}

#[test]
fn bad_words_in_a_result_are_found_when_the_data_is_read() {
    for line in [
        "atlantis",
        "2 of kuwait atlantis",
        "down 1 nobody",
        "some of kuwait",
    ] {
        let change = format!(r#"scenario.gulf.results=[["{line}"]]"#);
        assert!(cna_sim::data::load(None, &[change]).is_err(), "{line}");
    }
}

#[test]
fn a_town_whose_taps_are_dry_gives_no_water() {
    let mut g = quiet("island");
    let dry = event(&g, "dry");
    let Act::Dry(towns) = &rules().happenings[dry].acts[0] else {
        panic!("it dries up nothing");
    };
    let t = towns[0];
    let hex = g.map.towns[t].hex;
    let u = g.units.iter().position(|u| u.side == CW).unwrap();
    only(&mut g, &[u]);
    put(&mut g, u, hex);
    // Without a dump near it, only the town can help.
    for d in &mut g.dumps {
        d.gone = true;
    }
    let drinks = |g: &Game| {
        let mut g = g.clone();
        g.units[u].stock[WATER] = 0.1;
        run(&mut g, 0.3 * rules().time.stage_secs);
        g.units[u].stock[WATER]
    };
    let full = drinks(&g);
    g.course.dry.push(t);
    assert!(drinks(&g) < 0.1 && full > 0.1);
}
