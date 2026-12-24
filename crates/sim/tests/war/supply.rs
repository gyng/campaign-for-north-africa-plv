//! Goods and the ways they come.
use super::*;

#[test]
fn italians_without_water_get_no_pasta() {
    let mut g = still();
    only(&mut g, &[0, 3]);
    for d in &mut g.dumps {
        d.gone = true;
    }
    g.auto_dumps = [false; 2];
    g.units[3].stock[WATER] = 0.0;
    g.units[3].cohesion = rules().supply.pasta_cohesion - 1.0;
    let news = run(&mut g, 3.0);
    assert!(news.iter().any(|e| e.what == What::NoPasta && e.a == 3.0));
    assert_eq!(g.units[3].state, State::Broken);
}

#[test]
fn trucks_carry_goods_to_a_forward_dump() {
    let mut g = still();
    let (brega, agedabia) = (place(&g, "brega"), place(&g, "agedabia"));
    only(&mut g, &[0]);
    put(&mut g, 0, agedabia);
    run(&mut g, 1.0);
    g.command(AXIS, Command::Found { unit: 0 })
        .or_else(|r| {
            if r == Refusal::NearDump {
                Ok(())
            } else {
                Err(r)
            }
        })
        .unwrap();
    run(&mut g, 150.0);
    let dump = g
        .dumps
        .iter()
        .find(|d| !d.gone && d.side == AXIS && d.hex == agedabia)
        .unwrap();
    assert!(dump.source.is_some());
    assert!(dump.goods[STORES] > 20.0, "{:?}", dump.goods);
    assert!(g.map.grid.distance(brega, agedabia) > 4);
}

#[test]
fn an_enemy_on_the_road_cuts_the_supply() {
    let mut g = still();
    let (agedabia, brega) = (place(&g, "agedabia"), place(&g, "brega"));
    only(&mut g, &[0, 5]);
    put(&mut g, 0, agedabia);
    run(&mut g, 60.0);
    put(&mut g, 5, brega);
    g.units[5].stance = Stance::Hold;
    let news = run(&mut g, 40.0);
    let cut = |g: &Game| {
        g.dumps
            .iter()
            .any(|d| d.side == AXIS && d.hex == agedabia && d.way.contains(&brega))
    };
    assert!(news.iter().any(|e| e.what == What::ColumnLost) || !cut(&g));
    assert!(!cut(&g));
}

#[test]
fn ships_land_where_they_are_sent() {
    let mut g = still();
    let t = g.map.town(place(&g, "benghazi")).unwrap();
    assert_eq!(
        g.command(
            AXIS,
            Command::Ship {
                town: t,
                share: 100
            }
        ),
        Err(Refusal::NotYourPort)
    );
    g.owner[t] = AXIS;
    g.command(
        AXIS,
        Command::Ship {
            town: t,
            share: 100,
        },
    )
    .unwrap();
    g.command(AXIS, Command::Mix { fuel: 100, ammo: 0 })
        .unwrap();
    only(&mut g, &[0, 9]);
    run(&mut g, 181.0);
    assert!(g.quay[t][FUEL] > 1000.0, "{:?}", g.quay[t]);
    assert_eq!(g.quay[t][AMMO], 0.0);
}

#[test]
fn a_town_on_the_railway_works_for_whoever_has_the_trains() {
    let mut g = still();
    let [matruh, fuka, barrani, agheila] =
        ["matruh", "fuka", "barrani", "agheila"].map(|t| place(&g, t));
    let base = |g: &Game| g.dumps.iter().find(|d| d.hex == matruh).unwrap().base;
    put(&mut g, 9, fuka);
    put(&mut g, 0, barrani);
    assert_eq!(base(&g), Base::Railhead);
    g.command(
        AXIS,
        Command::Move {
            unit: 0,
            to: matruh,
        },
    )
    .unwrap();
    run(&mut g, 60.0);
    assert_eq!(base(&g), Base::Port);
    put(&mut g, 0, agheila);
    g.command(
        CW,
        Command::Move {
            unit: 9,
            to: matruh,
        },
    )
    .unwrap();
    run(&mut g, 120.0);
    assert_eq!(base(&g), Base::Railhead);
}

#[test]
fn a_drop_zone_fills_from_the_air_until_the_enemy_is_beside_it() {
    let mut g = Game::of(1, garden(), 0);
    g.computer = [false, false];
    let zone = |g: &Game| g.dumps.iter().position(|d| d.base == Base::Air).unwrap();
    let d = zone(&g);
    let hex = g.dumps[d].hex;
    // Nobody eats there, so what comes is what is counted.
    for u in g.units.iter_mut().filter(|u| u.side == CW && u.size < 4.0) {
        u.gone = true;
    }
    for u in g.units.iter_mut().filter(|u| u.side == AXIS) {
        u.hex = 0;
    }
    let before = g.dumps[d].goods[STORES];
    run(&mut g, 20.0);
    let after = g.dumps[d].goods[STORES];
    assert!(after > before, "{before} to {after}");
    let foe = g.units.iter().position(|u| u.side == AXIS).unwrap();
    g.units[foe].hex = g.map.grid.around(hex).into_iter().flatten().next().unwrap();
    run(&mut g, 1.0);
    let before = g.dumps[d].goods[STORES];
    run(&mut g, 20.0);
    assert!(g.dumps[d].goods[STORES] <= before);
}

#[test]
fn a_railway_is_relaid_behind_the_front() {
    let mut g = quiet("barbarossa");
    let baranovichi = place(&g, "baranovichi");
    let t = g.map.town(baranovichi).unwrap();
    for d in g.dumps.iter_mut().filter(|d| d.hex == baranovichi) {
        d.gone = true;
    }
    let moscow = place(&g, "moscow");
    for u in g.units.iter_mut().filter(|u| u.side == 1) {
        (u.hex, u.from) = (moscow, moscow);
    }
    g.owner[t] = 0;
    let railhead = |g: &Game| {
        let mut here = g.dumps.iter().filter(|d| !d.gone && d.hex == baranovichi);
        here.any(|d| d.side == 0 && d.base == Base::Railhead)
    };
    run(&mut g, 30.0);
    assert!(!railhead(&g), "the line is not ready at once");
    run(&mut g, 300.0);
    assert_eq!(g.gauge[baranovichi], 0);
    assert!(railhead(&g));
}

#[test]
fn a_port_cut_off_on_the_river_lives_from_trucks() {
    let mut g = quiet("wuhan");
    let town = |key: &str| rules().towns.iter().position(|(k, _)| k == key).unwrap();
    let port = place(&g, "anking");
    run(&mut g, 2.0);
    let dump = |g: &Game| g.dumps.iter().find(|d| d.hex == port).unwrap().clone();
    assert!(dump(&g).source.is_none());
    // The town below it falls, and a dump on the road behind it takes over.
    g.owner[town("wuhu")] = CW;
    run(&mut g, 10.0);
    let at = g.dumps.iter().position(|d| d.hex == port).unwrap();
    assert!(g
        .dumps
        .iter()
        .all(|o| o.gone || o.source != Some(at) || g.dumps[at].source.is_some()));
    g.owner[town("wuhu")] = AXIS;
    run(&mut g, 10.0);
    assert!(dump(&g).source.is_none());
}

#[test]
fn a_drop_zone_works_again_for_the_side_that_takes_it_back() {
    let mut g = quiet("garden");
    let zone = g.dumps.iter().position(|d| d.base == Base::Air).unwrap();
    let hex = g.dumps[zone].hex;
    for u in g.units.iter_mut().filter(|u| u.hex == hex) {
        u.gone = true;
    }
    let of = |g: &Game, side: usize| {
        g.units
            .iter()
            .position(|u| u.side == side && !u.gone)
            .unwrap()
    };
    let (axis, allied) = (of(&g, AXIS), of(&g, CW));
    // A dump changes hands when somebody marches in.
    let mut beside = g.map.grid.around(hex).into_iter().flatten();
    let beside = beside
        .rfind(|&h| g.map.terrain[h] == cna_sim::Terrain::Clear)
        .unwrap();
    let far = g.units[axis].hex;
    let take = |g: &mut Game, unit: usize, side: usize| {
        put(g, unit, beside);
        g.command(side, Command::Move { unit, to: hex }).unwrap();
        run(g, 40.0);
    };
    take(&mut g, axis, AXIS);
    assert_eq!(
        (g.dumps[zone].side, g.dumps[zone].base),
        (AXIS, Base::Field)
    );
    put(&mut g, axis, far);
    take(&mut g, allied, CW);
    assert_eq!((g.dumps[zone].side, g.dumps[zone].base), (CW, Base::Air));
}

#[test]
fn a_beach_fills_from_the_sea_in_fair_weather_only() {
    let landed = |sky: Sky, foe: bool| {
        let mut g = quiet("olympic");
        g.auto_air = [false, false];
        g.air = [[0; 6]; 2];
        let d = g.dumps.iter().position(|d| d.base == Base::Beach).unwrap();
        let hex = g.dumps[d].hex;
        let far = place(&g, "fukuoka");
        for u in g.units.iter_mut() {
            (u.hex, u.from) = (far, far);
        }
        if foe {
            let beside = g.map.grid.around(hex).into_iter().flatten();
            let land = beside.into_iter().find(|&h| g.map.is_land(h)).unwrap();
            let u = g.units.iter().position(|u| u.side == 1).unwrap();
            put(&mut g, u, land);
        }
        g.sky = sky;
        g.dumps[d].goods = [0.0; 4];
        run(&mut g, 10.0);
        g.dumps[d].goods[STORES]
    };
    let [fair, rain, storm] = [Sky::Normal, Sky::Rain, Sky::Storm].map(|s| landed(s, false));
    assert!(fair > rain && rain > 0.0, "{fair} {rain}");
    assert_eq!(storm, 0.0);
    assert_eq!(landed(Sky::Normal, true), 0.0);
}

/// Imphal, with one unit of a side far from every dump.
fn cut_off(side: usize) -> (Game, usize) {
    let mut g = quiet("imphal");
    let u = g.units.iter().position(|u| u.side == side).unwrap();
    let hex = g.map.place("@95.6,25.0");
    put(&mut g, u, hex);
    g.auto_dumps = [false; 2];
    (g, u)
}

#[test]
fn hungry_men_starve_where_the_theatre_says_so() {
    let (mut g, u) = cut_off(0);
    // Three weeks of food are more than the other side carries.
    let stages = |u: &cna_sim::Unit| u.carries()[STORES] / u.daily()[STORES];
    let foe = g.units.iter().position(|u| u.side == 1).unwrap();
    assert!(stages(&g.units[u]) > stages(&g.units[foe]) * 1.9);
    let men = g.units[u].force[0];
    run(&mut g, 30.0);
    assert_eq!(g.units[u].force[0], men);
    g.units[u].stock[STORES] = 0.0;
    run(&mut g, 60.0);
    assert!(g.units[u].force[0] < men * 0.98);
}

#[test]
fn aircraft_feed_a_unit_that_no_dump_reaches() {
    let after = |side: usize| {
        let (mut g, u) = cut_off(side);
        g.units[u].stock[STORES] = 0.0;
        run(&mut g, 40.0);
        g.units[u].stock[STORES]
    };
    assert_eq!(after(0), 0.0);
    assert!(after(1) > 0.0);
}

#[test]
fn raiders_come_out_of_the_desert_and_burn_a_dump() {
    let mut hits = 0;
    for seed in 0..40 {
        let mut g = Game::new(seed);
        g.computer = [false, false];
        g.auto_raids = [false; 2];
        let dump = g.dumps.iter().position(|d| d.side == AXIS).unwrap();
        g.command(CW, Command::Raid { dump }).unwrap();
        assert!(g.command(AXIS, Command::Raid { dump: 0 }).is_err());
        let events = fair(&mut g, 200);
        hits += events.iter().any(|e| e.what == What::Raid && e.b == 1.0) as u32;
    }
    assert!((4..=26).contains(&hits), "{hits} of 40");
}

#[test]
fn a_refused_convoy_order_changes_nothing() {
    let mut g = still();
    let before = g.digest();
    let theirs = |&t: &usize| g.owner[t] == CW && g.map.towns[t].port > 0.0;
    let town = (0..g.owner.len()).find(theirs).unwrap();
    assert!(g.command(AXIS, Command::Ship { town, share: 50 }).is_err());
    // The convoys are the Axis's own.
    assert!(g.command(CW, Command::Ship { town, share: -1 }).is_err());
    assert!(g.command(CW, Command::Mix { fuel: 0, ammo: 0 }).is_err());
    assert_eq!(g.digest(), before);
}
