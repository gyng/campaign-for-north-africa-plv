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
        ("does", r#"["wings 0"]"#),
        ("does", r#"["send nobody"]"#),
        ("does", r#"["dance 1 2"]"#),
        ("at", r#""atlantis""#),
    ] {
        let change = format!("event.luzon.calumpit.{key}={value}");
        assert!(
            cna_sim::data::load(None, &[change]).is_err(),
            "{key} = {value}"
        );
    }
}
