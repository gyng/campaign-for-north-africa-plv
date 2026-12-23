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
    run(&mut g, 60.0 * 8.0);
    let hex = place(&g, "kohima");
    let u = named(&g, "138 Inf").unwrap();
    assert!(g.map.grid.distance(g.units[u].hex, hex) <= 2);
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
