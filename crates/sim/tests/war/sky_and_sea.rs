//! Weather, aircraft and ships.
use super::*;

#[test]
fn a_lift_waits_for_the_weather_and_lands_once() {
    let late = at_once(1..=12, |seed| {
        let mut g = Game::of(seed, garden(), 0);
        g.computer = [true, true];
        let row = |g: &Game| {
            let is = |u: &cna_sim::Unit| rules().units[u.row].key == "polish";
            g.units.iter().filter(|u| is(u)).count()
        };
        while row(&g) == 0 && g.stage() < 12 {
            g.step();
        }
        let came = (row(&g) > 0).then(|| g.stage());
        run(&mut g, 200.0);
        assert!(row(&g) < 2);
        assert!(came.is_none_or(|s| s >= 6 && s % 3 == 0));
        came.is_none_or(|s| s > 6)
    });
    assert!(late.contains(&true), "it never rained");
}

#[test]
fn ships_on_a_river_stop_at_the_first_town_the_enemy_holds() {
    let mut all = theatres().flat_map(|t| &t.scenarios);
    let wuhan = all.position(|s| s.key == "wuhan").unwrap();
    let mut g = Game::of(1, wuhan, 0);
    g.computer = [false, false];
    let town = |key: &str| rules().towns.iter().position(|(k, _)| k == key).unwrap();
    let port = place(&g, "anking");
    let dump = g.dumps.iter().position(|d| d.hex == port).unwrap();
    // Nobody eats there, so what comes is what is counted.
    for u in g.units.iter_mut().filter(|u| u.hex == port) {
        u.hex = g.map.place("nanking");
    }
    let landed = |g: &mut Game| {
        g.dumps[dump].goods = [0.0; 4];
        run(g, 10.0);
        g.dumps[dump].goods[STORES]
    };
    assert!(landed(&mut g) > 10.0);
    g.owner[town("wuhu")] = CW;
    assert_eq!(landed(&mut g), 0.0);
}

#[test]
fn a_campaign_can_have_seasons() {
    let g = quiet("barbarossa");
    let [summer, autumn] = [2, 26].map(|stage| g.chances(stage));
    assert!(summer[3] < 0.2 && autumn[3] > 0.5, "{summer:?} {autumn:?}");
    let g = still();
    assert_eq!(g.chances(0), g.chances(30));
}

#[test]
fn aircraft_and_the_leader_come_by_the_calendar() {
    let mut g = desert(1);
    let any = unit_of(&g, "cirene").unwrap();
    assert_eq!(g.wings_of(CW), 4);
    assert!(g.command(AXIS, Command::Lead { unit: any }).is_err());
    assert_eq!(g.rommel, None);
    while g.stage() < 64 {
        g.step();
    }
    assert_eq!(g.wings_of(CW), 6);
    assert_eq!(g.rommel, unit_of(&g, "panzer21"));
    // The short campaigns have none of this.
    let g = still();
    assert_eq!(g.wings_of(AXIS), rules().scenarios[0].row.wings[AXIS]);
}

#[test]
fn the_fleet_shells_the_coast_and_then_goes_home() {
    let mut g = still();
    let foe = first(&g, AXIS);
    only(&mut g, &[foe]);
    let hex = place(&g, "bardia");
    put(&mut g, foe, hex);
    assert_eq!(
        g.command(AXIS, Command::Fleet { hex }),
        Err(Refusal::NoFleet)
    );
    let inland = place(&g, "jarabub");
    assert_eq!(
        g.command(CW, Command::Fleet { hex: inland }),
        Err(Refusal::OutOfRange)
    );
    let before = g.units[foe].points();
    g.command(CW, Command::Fleet { hex }).unwrap();
    fair(&mut g, 61);
    assert!(g.units[foe].points() < before);
    assert_eq!(g.command(CW, Command::Fleet { hex }), Err(Refusal::NoFleet));
}
