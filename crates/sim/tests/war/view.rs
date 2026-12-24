//! What a side is told.
use super::*;

#[test]
fn a_watcher_sees_both_sides() {
    let mut g = still();
    run(&mut g, 2.0);
    let mut v = cna_sim::view::Views::default();
    v.write(&g, cna_sim::view::WATCHER);
    assert_eq!(v.units.len() / cna_sim::view::UNIT.len(), g.units.len());
    assert!(v.history.iter().all(|&m| m >= 0.0));
}

#[test]
fn nobody_orders_the_other_side_about() {
    let mut g = still();
    let to = place(&g, "msus");
    assert_eq!(
        g.command(CW, Command::Move { unit: 0, to }),
        Err(Refusal::NotYours)
    );
    assert_eq!(
        g.command(AXIS, Command::Move { unit: 0, to: 0 }),
        Err(Refusal::NoWay)
    );
    assert_eq!(
        g.command(AXIS, Command::Air { job: 0, wings: 99 }),
        Err(Refusal::NoWings)
    );
    // Less than none, as a page that cheats would send it.
    let wings = usize::MAX;
    assert_eq!(
        g.command(AXIS, Command::Air { job: 0, wings }),
        Err(Refusal::NoWings)
    );
}

#[test]
fn what_an_order_causes_is_told_once() {
    let mut g = still();
    let dump = g
        .dumps
        .iter()
        .position(|d| d.side == AXIS && !matches!(d.base, Base::Edge | Base::Depot))
        .unwrap();
    g.command(AXIS, Command::Blow { dump }).unwrap();
    let told = run(&mut g, 1.0);
    let blown = told.iter().filter(|e| e.what == What::DumpBlown).count();
    assert_eq!(blown, 1);
}

#[test]
fn a_side_is_only_told_what_it_can_see() {
    let mut g = still();
    run(&mut g, 2.0);
    let mut v = cna_sim::view::Views::default();
    v.write(&g, AXIS);
    let width = cna_sim::view::UNIT.len();
    assert_eq!(v.units.len() % width, 0);
    assert_eq!(v.hud.len(), cna_sim::view::HUD.len());
    let ids: Vec<usize> = v.units.chunks(width).map(|u| u[0] as usize).collect();
    // Tobruk's garrison is far away, and nobody has seen it.
    assert!(ids.contains(&0) && !ids.contains(&9));
}

#[test]
fn nobody_learns_more_of_an_enemy_out_of_sight() {
    let mut g = watched(0);
    let mut v = cna_sim::view::Views::default();
    let width = cna_sim::view::UNIT.len();
    let at = |name: &str| cna_sim::view::UNIT.iter().position(|n| *n == name).unwrap();
    let keys = [
        "state", "men", "strength", "spirit", "heading", "hot", "dug",
    ]
    .map(at);
    let mut last: std::collections::BTreeMap<usize, Vec<f32>> = Default::default();
    let mut compared = 0;
    for _ in 0..4000 {
        g.step();
        v.write(&g, AXIS);
        let mut now = std::collections::BTreeMap::new();
        for u in v.units.chunks(width) {
            if u[at("side")] as usize == AXIS || u[at("seen")] > 0.0 {
                continue;
            }
            let told: Vec<f32> = keys.iter().map(|&k| u[k]).collect();
            if let Some(before) = last.get(&(u[0] as usize)) {
                assert_eq!(before, &told, "unit {}", u[0]);
                compared += 1;
            }
            now.insert(u[0] as usize, told);
        }
        last = now;
    }
    assert!(compared > 100, "nobody went out of sight");
}

#[test]
fn the_film_is_shown_when_the_war_is_over() {
    let mut all = theatres().flat_map(|t| &t.scenarios);
    let derna = all.position(|s| s.key == "derna").unwrap();
    let mut g = Game::of(2, derna, 0);
    g.computer = [true, true];
    let mut v = cna_sim::view::Views::default();
    run(&mut g, 90.0);
    v.write(&g, AXIS);
    assert!(
        g.film.len() > 5 && v.film.is_empty(),
        "nobody may see it yet"
    );
    while g.over.is_none() {
        g.step();
    }
    v.write(&g, AXIS);
    let (stills, towns) = (v.film[0] as usize, v.film[1] as usize);
    assert_eq!((stills, towns), (g.film.len(), g.map.towns.len()));
    // Read as the page does, it comes out even.
    let mut at = 2;
    let mut last = -1.0;
    for _ in 0..stills {
        assert!(v.film[at] >= last);
        last = v.film[at];
        at += 2 + v.film[at + 1] as usize * cna_sim::view::FILM.len();
        at += 1 + v.film[at] as usize + towns;
    }
    assert_eq!(at, v.film.len());
    v.write(&Game::of(2, derna, 0), AXIS);
    assert!(v.film.is_empty(), "the next war starts without it");
}
