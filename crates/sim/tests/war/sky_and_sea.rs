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

#[test]
fn gunboats_go_up_the_river_to_the_first_town_of_the_enemy() {
    let mut g = watched(number("wuhan"));
    let at = |g: &Game, key: &str| place(g, key);
    // Matang is the first Chinese town above Anking, and Kiukiang lies behind it.
    let (matang, kiukiang, hills) = (at(&g, "matang"), at(&g, "kiukiang"), at(&g, "wuning"));
    assert!(g.in_reach(AXIS, matang));
    assert!(!g.in_reach(AXIS, kiukiang) && !g.in_reach(AXIS, hills));
    assert!(g.in_reach(CW, kiukiang) && !g.in_reach(CW, at(&g, "nanking")));
    // Its fort shoots back, and an open bank does not.
    let guns = g.fleets[AXIS].guns;
    g.command(AXIS, Command::Fleet { hex: matang }).unwrap();
    g.air = [[0; 6]; 2];
    g.auto_air = [false; 2];
    run(&mut g, 30.0);
    assert!(g.fleets[AXIS].guns < guns);
    let town = |key: &str| rules().towns.iter().position(|(k, _)| k == key).unwrap();
    g.owner[town("matang")] = AXIS;
    g.owner[town("hukow")] = AXIS;
    assert!(g.in_reach(AXIS, kiukiang));
}

#[test]
fn a_division_goes_by_sea_and_is_fed_over_the_beach() {
    let mut g = quiet("korea");
    let u = unit_of(&g, "rok1").unwrap();
    let (pusan, inchon) = (place(&g, "pusan"), place(&g, "inchon"));
    put(&mut g, u, pusan);
    let north = unit_of(&g, "nk4").unwrap();
    let sinuiju = place(&g, "sinuiju");
    let sail = |unit, to| Command::Move { unit, to };
    // The North has no ships, and nobody lands where there is no beach.
    put(&mut g, north, sinuiju);
    assert!(!g.landing(CW, place(&g, "seoul")));
    let town = g.map.town(inchon).unwrap();
    g.owner[town] = AXIS;
    g.command(CW, sail(u, inchon)).unwrap();
    run(&mut g, 5.0);
    assert!(g.afloat(u));
    let mut secs = 0;
    while g.units[u].hex != inchon && secs < 400 {
        run(&mut g, 1.0);
        secs += 1;
    }
    assert_eq!(g.units[u].hex, inchon);
    assert!(!g.afloat(u));
    assert_eq!(g.owner[town], CW);
    let beach = |d: &cna_sim::Dump| d.side == CW && d.base != Base::Field && d.hex == inchon;
    assert!(g.dumps.iter().any(beach));
    // The other way round: the North stays on land.
    let wonsan = place(&g, "wonsan");
    put(&mut g, north, wonsan);
    let _ = g.command(AXIS, sail(north, place(&g, "samchok")));
    run(&mut g, 20.0);
    assert!(!g.afloat(north));
}
