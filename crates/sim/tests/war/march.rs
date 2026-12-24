//! Marching, columns and orders.
use super::*;

#[test]
fn every_town_can_be_reached_by_road_or_track() {
    let g = still();
    for t in 0..g.map.towns.len() {
        assert!(
            g.route(0, g.units[0].hex, g.map.towns[t].hex).is_some(),
            "{}",
            rules().towns[t].1.name
        );
    }
}

#[test]
fn a_march_costs_effort_and_fuel_and_rommel_starts_at_once() {
    let mut g = still();
    only(&mut g, &[0, 3]);
    let to = place(&g, "agedabia");
    g.rommel = Some(0);
    for d in &mut g.dumps {
        d.gone = true;
    }
    g.auto_dumps = [false; 2];
    for unit in [0, 3] {
        g.command(AXIS, Command::Move { unit, to }).unwrap();
    }
    run(&mut g, 1.0);
    assert_eq!(g.units[0].state, State::Moving);
    assert_eq!(g.units[3].state, State::Waiting);
    run(&mut g, 5.0);
    assert!(g.units[0].effort > 0.0);
    assert!(g.units[0].has(FUEL) < 1.0);
}

#[test]
fn a_push_costs_cohesion_and_a_march_does_not() {
    let after = |pace| {
        let mut g = still();
        only(&mut g, &[0]);
        let to = place(&g, "siwa");
        g.command(AXIS, Command::Pace { unit: 0, pace }).unwrap();
        g.command(AXIS, Command::Move { unit: 0, to }).unwrap();
        let mut least = 0.0f32;
        for _ in 0..110 {
            // Tanks this fast outrun their fuel, which is another rule.
            g.units[0].stock = g.units[0].carries();
            run(&mut g, 1.0);
            least = least.min(g.units[0].cohesion);
        }
        least
    };
    assert!(after(Pace::March) >= -0.01);
    assert!(after(Pace::Push) < -3.0);
}

#[test]
fn no_fuel_stops_tanks_and_not_infantry() {
    let mut g = still();
    only(&mut g, &[0, 3]);
    for d in &mut g.dumps {
        d.gone = true;
    }
    g.auto_dumps = [false; 2];
    let (to, from) = (place(&g, "agedabia"), [g.units[0].hex, g.units[3].hex]);
    for unit in [0, 3] {
        g.units[unit].stock[FUEL] = 0.0;
        g.command(AXIS, Command::Move { unit, to }).unwrap();
    }
    run(&mut g, 30.0);
    assert_eq!((g.units[0].hex, g.units[0].state), (from[0], State::NoFuel));
    assert_ne!(g.units[3].hex, from[1]);
}

#[test]
fn a_battlegroup_leaves_and_comes_back_whole() {
    let mut g = still();
    only(&mut g, &[0]);
    let before = g.units[0].points();
    g.command(AXIS, Command::Detach { unit: 0, group: 0 })
        .unwrap();
    let group = g.units.len() - 1;
    assert!(g.units[0].points() < before && g.units[group].points() > 5.0);
    assert_eq!(
        g.command(AXIS, Command::Detach { unit: 0, group: 0 }),
        Err(Refusal::TooMany)
    );
    g.command(AXIS, Command::Join { unit: group }).unwrap();
    assert!(g.units[group].gone);
    assert!((g.units[0].points() - before).abs() < 0.01);
}

#[test]
fn a_unit_goes_on_to_the_next_place_in_its_queue() {
    let mut g = still();
    only(&mut g, &[0]);
    let (first, second) = (place(&g, "brega"), place(&g, "agedabia"));
    g.command(AXIS, Command::Move { unit: 0, to: first })
        .unwrap();
    g.command(
        AXIS,
        Command::Then {
            unit: 0,
            to: second,
        },
    )
    .unwrap();
    run(&mut g, 100.0);
    assert_eq!(g.units[0].hex, second);
}

#[test]
fn only_units_left_to_their_commander_move_by_themselves() {
    let mut g = still();
    let from = [g.units[0].hex, g.units[2].hex];
    g.command(AXIS, Command::Delegate { unit: 0, on: true })
        .unwrap();
    run(&mut g, 60.0);
    assert_ne!(g.units[0].hex, from[0]);
    assert_eq!(g.units[2].hex, from[1]);
}

#[test]
fn a_unit_goes_where_its_orders_say() {
    let mut g = quiet("imphal");
    g.computer = [true, false];
    let named = |g: &Game, short: &str| {
        let row = |u: &cna_sim::Unit| rules().units[u.row].short == short;
        g.units.iter().position(row)
    };
    // It may have to go round, or be thrown back once.
    let near = (0..16).any(|_| {
        run(&mut g, 60.0);
        let hex = place(&g, "kohima");
        let u = named(&g, "138 Inf");
        u.is_some_and(|u| g.map.grid.distance(g.units[u].hex, hex) <= 2)
    });
    assert!(near);
}

#[test]
fn troops_go_by_train_when_it_saves_a_long_march() {
    let mut g = still();
    let u = g.units.iter().position(|u| u.side == CW).unwrap();
    // A side with nobody left has lost.
    let foe = first(&g, AXIS);
    only(&mut g, &[u, foe]);
    let (from, to) = (place(&g, "alexandria"), place(&g, "matruh"));
    put(&mut g, u, from);
    let fuel = g.units[u].stock[FUEL];
    g.command(CW, Command::Move { unit: u, to }).unwrap();
    fair(&mut g, 12);
    assert!(!g.units[u].train.is_empty(), "it does not take the train");
    assert_eq!(g.units[u].effort, 0.0);
    fair(&mut g, 60);
    assert_eq!(g.units[u].hex, to);
    assert!(g.units[u].stock[FUEL] >= fuel * 0.99);
    // The Axis has no trains here.
    let u = g.units.iter().position(|u| u.side == AXIS).unwrap();
    g.units[u].gone = false;
    put(&mut g, u, from);
    g.command(AXIS, Command::Move { unit: u, to }).unwrap();
    fair(&mut g, 5);
    assert!(g.units[u].train.is_empty());
}

/// One unit of the Commonwealth and one of the enemy, who is far away.
fn alone(from: &str) -> (Game, usize, usize) {
    let mut g = still();
    let u = g.units.iter().position(|u| u.side == CW).unwrap();
    let foe = first(&g, AXIS);
    only(&mut g, &[u, foe]);
    let hex = place(&g, from);
    put(&mut g, u, hex);
    (g, u, foe)
}

#[test]
fn a_train_journey_keeps_the_orders_after_it() {
    let (mut g, u, _) = alone("alexandria");
    let (to, on) = (place(&g, "matruh"), place(&g, "barrani"));
    g.command(CW, Command::Move { unit: u, to }).unwrap();
    g.command(CW, Command::Then { unit: u, to: on }).unwrap();
    fair(&mut g, 12);
    assert!(!g.units[u].train.is_empty(), "it goes by train");
    fair(&mut g, 600);
    assert_eq!(g.units[u].hex, on);
}

#[test]
fn a_unit_goes_on_when_its_train_cannot() {
    let (mut g, u, foe) = alone("alexandria");
    let to = place(&g, "matruh");
    g.command(CW, Command::Move { unit: u, to }).unwrap();
    fair(&mut g, 12);
    let ahead = g.units[u].train[g.units[u].train.len() - 3];
    let mut beside = g.map.grid.around(ahead).into_iter().flatten();
    let beside = beside
        .find(|&h| g.map.is_land(h) && g.map.rail[h] == 0)
        .unwrap();
    put(&mut g, foe, beside);
    fair(&mut g, 3);
    assert!(g.units[u].train.is_empty(), "it got out");
    let home = place(&g, "nofilia");
    put(&mut g, foe, home);
    fair(&mut g, 600);
    assert_eq!(g.units[u].hex, to);
}

#[test]
fn a_new_order_reaches_a_unit_on_a_train() {
    let (mut g, u, _) = alone("alexandria");
    let (from, to) = (g.units[u].hex, place(&g, "matruh"));
    g.command(CW, Command::Move { unit: u, to }).unwrap();
    fair(&mut g, 12);
    let to = *g.units[u].train.last().unwrap();
    g.command(CW, Command::Move { unit: u, to: from }).unwrap();
    fair(&mut g, 200);
    assert_ne!(to, from);
    assert_eq!(g.units[u].hex, from);
}

#[test]
fn a_battlegroup_finds_its_division() {
    let mut g = still();
    let big = |u: &usize| g.units[*u].side == CW && g.units[*u].size >= 3.0;
    let all: Vec<usize> = (0..g.units.len()).filter(big).collect();
    let (whole, other, foe) = (all[0], all[1], first(&g, AXIS));
    only(&mut g, &[whole, other, foe]);
    let (hex, to) = (place(&g, "barrani"), place(&g, "sollum"));
    put(&mut g, whole, hex);
    let group = (0..4).find(|&k| g.split(whole, k).is_ok()).unwrap();
    g.command(CW, Command::Detach { unit: whole, group })
        .unwrap();
    let part = g.units.len() - 1;
    // It goes elsewhere meanwhile, and another division fills the hex.
    let far = place(&g, "matruh");
    put(&mut g, part, far);
    g.command(CW, Command::Join { unit: part }).unwrap();
    g.command(CW, Command::Move { unit: whole, to }).unwrap();
    fair(&mut g, 100);
    let full = g.units[whole].hex;
    put(&mut g, other, full);
    fair(&mut g, 900);
    assert!(g.units[part].gone, "it is part of its division again");
}

#[test]
fn a_full_place_on_the_way_does_not_end_the_march() {
    let mut g = still();
    let big = |u: &usize| g.units[*u].side == AXIS && g.units[*u].size >= 3.0;
    let all: Vec<usize> = (0..g.units.len()).filter(big).take(3).collect();
    only(&mut g, &all);
    let (hex, to) = (place(&g, "brega"), place(&g, "agedabia"));
    put(&mut g, all[1], hex);
    put(&mut g, all[2], hex);
    let unit = all[0];
    g.command(AXIS, Command::Move { unit, to: hex }).unwrap();
    g.command(AXIS, Command::Then { unit, to }).unwrap();
    fair(&mut g, 400);
    assert_eq!(g.units[unit].hex, to);
}

#[test]
fn skis_go_through_the_woods_and_boots_do_not() {
    let mut g = quiet("winter");
    let row = |g: &Game, skis: bool| {
        let same =
            |u: &cna_sim::Unit| u.arm == Arm::Foot && !u.gone && rules().units[u.row].skis == skis;
        g.units.iter().position(same).unwrap()
    };
    let (finn, guard) = (row(&g, true), row(&g, false));
    assert_eq!(g.units[finn].gait(), cna_sim::Gait::Skis);
    assert_eq!(g.units[guard].gait(), cna_sim::Gait::Foot);
    // Two hexes of forest without a way between them.
    let grid = g.map.grid;
    let wild = |h: usize| {
        g.map.terrain[h] == cna_sim::Terrain::Wood && g.map.road[h] | g.map.track[h] == 0
    };
    let pair = (0..grid.len()).filter(|&h| wild(h)).find_map(|a| {
        let b = grid.around(a).into_iter().flatten().find(|&b| wild(b));
        b.map(|b| (a, b))
    });
    let (a, b) = pair.unwrap();
    let cost = |gait| g.step_effort(gait, a, b);
    let (skis, boots) = (cost(cna_sim::Gait::Skis), cost(cna_sim::Gait::Foot));
    assert!(skis > 0.0 && skis * 3.0 < boots, "{skis} against {boots}");
    // No way at all for lorries.
    assert_eq!(cost(cna_sim::Gait::Wheels), 0.0);
    // Nobody has skis where `[way]` does not price them.
    g = quiet("compass");
    assert!(g.units.iter().all(|u| u.gait() != cna_sim::Gait::Skis));
}

#[test]
fn an_army_walks_over_the_ice_once_it_bears() {
    let mut g = quiet("winter");
    let viipuri = place(&g, "viipuri");
    let bay = |g: &Game| {
        let disc = g.map.grid.disc(viipuri, 4).flatten();
        disc.into_iter()
            .find(|&h| g.map.terrain[h] == cna_sim::Terrain::Sea)
            .unwrap()
    };
    let to = bay(&g);
    let unit = first(&g, CW);
    put(&mut g, unit, viipuri);
    let go = Command::Move { unit, to };
    assert!(!g.firm(to));
    assert_eq!(g.command(CW, go), Err(Refusal::NoWay));
    let secs = rules().time.stage_secs;
    g.tick = (rules().ice.from as f32 * secs * 10.0) as u32 - 5;
    // The ways are priced again when the stage begins.
    run(&mut g, 1.0);
    assert!(g.frozen(to));
    g.command(CW, go).unwrap();
    run(&mut g, 90.0);
    assert_eq!(g.units[unit].hex, to);
    // The open sea stays open, and so does the water of every other country.
    let far = |h: &usize| g.map.terrain[*h] == cna_sim::Terrain::Sea && !g.firm(*h);
    assert!((0..g.map.grid.len()).any(|h| far(&h)));
    let mut g = quiet("korea");
    g.tick = 1_000_000;
    assert!((0..g.map.grid.len()).all(|h| !g.frozen(h)));
}
