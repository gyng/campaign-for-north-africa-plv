//! Whole wars and small scenes, played through the same door the client uses.
use cna_sim::data::{rules, theatres, Arm, AMMO, FUEL, STORES, WATER};
use cna_sim::works::Work;
use cna_sim::{Base, Command, Game, Pace, Refusal, Sky, Stance, State, What};

const AXIS: usize = 0;
const CW: usize = 1;

/// A war where nobody moves unless told to.
fn still() -> Game {
    let mut g = Game::new(1);
    g.computer = [false, false];
    g
}
fn run(g: &mut Game, secs: f32) -> Vec<cna_sim::Event> {
    let mut all = vec![];
    for _ in 0..(secs * 10.0) as u32 {
        g.step();
        all.extend(g.events.iter().copied());
    }
    all
}
fn place(g: &Game, town: &str) -> usize {
    g.map.place(town)
}
/// Puts a unit somewhere, fresh and full.
fn put(g: &mut Game, unit: usize, hex: usize) {
    let u = &mut g.units[unit];
    u.halt();
    (u.hex, u.from, u.effort, u.cohesion, u.stock) = (hex, hex, 0.0, 0.0, u.carries());
}
/// Sends everyone else off the map, so a scene has only these units in it.
fn only(g: &mut Game, keep: &[usize]) {
    for (i, u) in g.units.iter_mut().enumerate() {
        // Tobruk always has its garrison: a side with nobody left has lost.
        u.gone = !keep.contains(&i) && i != 9;
    }
}

#[test]
fn the_same_seed_and_orders_give_the_same_war() {
    let play = || {
        let mut g = Game::new(9);
        g.computer = [true, true];
        let to = place(&g, "agedabia");
        g.command(AXIS, Command::Move { unit: 0, to }).unwrap();
        run(&mut g, 400.0);
        g.units
            .iter()
            .map(|u| (u.hex, u.cohesion.to_bits(), u.stock.map(f32::to_bits)))
            .collect::<Vec<_>>()
    };
    assert_eq!(play(), play());
}

#[test]
fn a_war_ends_on_time_and_nothing_goes_below_zero() {
    let mut g = Game::new(4);
    g.computer = [true, true];
    while g.over.is_none() {
        g.step();
        for u in g.units.iter().filter(|u| !u.gone) {
            assert!(u
                .stock
                .iter()
                .chain(&u.force)
                .all(|v| *v >= 0.0 && v.is_finite()));
            assert!(g.map.is_land(u.hex));
        }
        for d in &g.dumps {
            assert!(d.goods.iter().all(|v| *v >= 0.0 && v.is_finite()));
        }
        assert!(g.trucks.iter().all(|t| *t >= 0.0));
    }
    assert!(g.stage() <= rules().scenarios[0].row.stages);
}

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
fn a_strong_attack_drives_a_weak_unit_out() {
    let mut g = still();
    let brega = place(&g, "brega");
    only(&mut g, &[0, 2, 5]);
    put(&mut g, 5, brega);
    for unit in [0, 2] {
        g.command(AXIS, Command::Move { unit, to: brega }).unwrap();
    }
    let news = run(&mut g, 120.0);
    assert!(news.iter().any(|e| e.what == What::Round));
    assert!(g.units[5].gone || g.units[5].hex != brega);
    assert_eq!(g.holds("brega"), AXIS);
}

#[test]
fn a_fortress_is_harder_to_attack_and_mass_helps() {
    let mut g = still();
    let tobruk = place(&g, "tobruk");
    let odds = |g: &Game, from: &[usize], hex| g.odds(from, hex, AXIS).total;
    let open = g
        .map
        .grid
        .around(place(&g, "msus"))
        .into_iter()
        .flatten()
        .find(|&h| g.map.town(h).is_none())
        .unwrap();
    put(&mut g, 9, open);
    let outside = odds(&g, &[0], open);
    put(&mut g, 9, tobruk);
    let inside = odds(&g, &[0], tobruk);
    assert!(inside < outside - 2.0, "{inside} {outside}");
    assert!(odds(&g, &[0, 2, 3], tobruk) > inside + 2.0);
}

#[test]
fn a_unit_without_shells_gives_up_when_attacked() {
    let mut g = still();
    let brega = place(&g, "brega");
    only(&mut g, &[0, 5, 9]);
    put(&mut g, 5, brega);
    for d in &mut g.dumps {
        d.gone = true;
    }
    g.auto_dumps = [false; 2];
    g.units[5].stock[AMMO] = 0.0;
    g.command(AXIS, Command::Move { unit: 0, to: brega })
        .unwrap();
    let news = run(&mut g, 80.0);
    assert!(news
        .iter()
        .any(|e| e.what == What::Surrendered && e.a == 5.0));
}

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

fn watched(scene: usize) -> Game {
    let mut g = Game::of(3, scene, 0);
    g.computer = [true, true];
    g
}

/// Every finished campaign of every theatre: its number, and what the data says of it.
fn campaigns() -> impl Iterator<Item = (usize, &'static cna_sim::data::Scenario)> {
    let all = theatres().flat_map(|t| &t.scenarios).enumerate();
    all.filter(|(_, s)| s.row.kind != "draft")
}

#[test]
fn every_unit_starts_on_ground_it_can_enter() {
    let mut bad = vec![];
    for (scene, s) in campaigns() {
        let g = Game::of(1, scene, 0);
        let map = &g.map;
        let here = || rules().units.iter().filter(|u| u.scenario == g.scenario);
        assert!((0..2).all(|side| here().any(|u| u.side == side && u.stage == 0)));
        for u in here() {
            let hex = map.place(&u.at);
            let t = &rules().terrain[map.terrain[hex] as usize];
            let way = map.road[hex] | map.track[hex] != 0;
            let cost = if u.arm == Arm::Foot { t.foot } else { t.motor };
            // A place at sea becomes the nearest land, which must not be far off.
            let far = u.at.strip_prefix('@').map_or(0.0, |at| {
                let lon: f32 = at.split(',').next().unwrap().parse().unwrap();
                let m = &rules().map;
                (map.grid.centre(hex).0 - (lon - m.west) * m.km_lon / m.hex_km).abs()
            });
            if !map.is_land(hex) || (cost <= 0.0 && !way) || far > 2.0 {
                bad.push(format!("{} {}", s.key, u.name));
            }
        }
    }
    assert!(bad.is_empty(), "{bad:?}");
}

#[test]
fn every_scenario_plays_to_its_end() {
    for (scene, _) in campaigns() {
        let mut g = watched(scene);
        let (mut rounds, mut early) = (0, 0);
        while g.over.is_none() {
            g.step();
            assert!(g.units.iter().all(|u| u.gone || g.map.is_land(u.hex)));
            rounds += g.events.iter().filter(|e| e.what == What::Round).count();
            let dry = |w: What| matches!(w, What::NoFuel | What::NoAmmo | What::NoWater);
            if g.stage() == 0 {
                early += g.events.iter().filter(|e| dry(e.what)).count();
            }
        }
        let row = g.scene();
        assert!(g.stage() <= row.stages, "{}", row.name);
        assert!(
            rounds > 10 || !row.computer,
            "nothing happens in {}",
            row.name
        );
        assert!(early < 3, "{} starts out of supply", row.name);
    }
}

#[test]
fn every_scenario_is_the_same_war_for_the_same_seed() {
    for (scene, _) in campaigns() {
        let play = || {
            let mut g = watched(scene);
            run(&mut g, 400.0);
            g.digest()
        };
        assert_eq!(play(), play());
    }
}

#[test]
fn advice_does_not_touch_the_war() {
    // Only one of two players may ask for it, so it must change nothing for either.
    let play = |asks: bool| {
        let mut g = watched(0);
        for _ in 0..40 {
            run(&mut g, 5.0);
            if asks {
                g.advise(AXIS);
                g.advise(1);
            }
        }
        g.digest()
    };
    assert_eq!(play(true), play(false));
}

#[test]
fn a_general_is_appointed_only_where_nobody_plays() {
    let mut g = Game::new(1);
    g.computer = [false, true];
    let general = |side| Command::General { side, sort: 9 };
    assert!(g.command(AXIS, general(0)).is_err());
    assert!(g.command(AXIS, general(7)).is_err());
    let was = g.digest();
    assert!(g.command(AXIS, general(1)).is_ok());
    assert_ne!(was, g.digest());
}

#[test]
fn nobody_leads_where_rommel_is_not() {
    for (i, s) in campaigns() {
        let mut g = Game::of(1, i, 0);
        // He may come later.
        let here = g.leader_from() == Some(0);
        assert_eq!(g.rommel.is_some(), here, "{}", s.key);
        let lead = g.command(AXIS, Command::Lead { unit: 0 });
        assert_eq!(lead.is_ok(), here);
    }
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

fn scene(key: &str) -> usize {
    let all = &rules().scenarios;
    all.iter().position(|s| s.key == key).unwrap()
}

#[test]
fn small_fights_stay_small() {
    let of = |s: &&cna_sim::data::Scenario| s.row.kind == "skirmish";
    for s in rules().scenarios.iter().filter(of) {
        let mut g = watched(scene(&s.key));
        let centre = place(&g, &s.row.results[0][0]);
        while g.over.is_none() {
            g.step();
            assert_eq!(g.at_sea, 0.0);
            for u in g.units.iter().filter(|u| !u.gone) {
                let far = g.map.grid.distance(u.hex, centre);
                assert!(
                    far < 26,
                    "{} is {far} hexes from {}",
                    rules().units[u.row].name,
                    s.key
                );
            }
        }
    }
}

#[test]
fn a_small_fight_ends_when_one_side_is_nearly_gone() {
    let mut g = Game::of(1, scene("mechili"), 0);
    g.computer = [false, false];
    run(&mut g, 2.0);
    assert_eq!(g.over, None);
    for u in g.units.iter_mut().filter(|u| u.side == AXIS).skip(1) {
        u.gone = true;
    }
    run(&mut g, 2.0);
    assert_eq!(g.over, Some(-3));
}

#[test]
fn the_lesson_cannot_go_wrong() {
    for seed in 1..9 {
        for pair in [[0, 1], [0, 2], [1, 2]] {
            let mut g = Game::of(seed, scene("lesson"), 0);
            let to = place(&g, "brega");
            for unit in pair {
                g.command(AXIS, Command::Move { unit, to }).unwrap();
            }
            let mut news = run(&mut g, 120.0);
            assert_eq!(g.holds("brega"), AXIS, "seed {seed} with {pair:?}");
            news.extend(run(&mut g, 900.0));
            assert!(g.over.is_none());
            assert!(!news.iter().any(|e| e.what == What::Weather));
            // Nobody but the player gives orders.
            let idle = (0..g.units.len()).filter(|u| !pair.contains(u) && g.units[*u].side == AXIS);
            assert!(idle.clone().all(|u| g.units[u].goal.is_none()));
        }
    }
}

#[test]
fn the_enemy_of_the_lesson_waits() {
    let mut g = Game::of(1, scene("lesson"), 0);
    g.computer = [false, true];
    let at = |g: &Game| g.units.iter().map(|u| u.hex).collect::<Vec<_>>();
    let start = at(&g);
    run(&mut g, 1200.0);
    assert_eq!(at(&g), start);
    assert!(g.over.is_none() && g.units.iter().all(|u| !u.gone));
}

#[test]
fn every_theatre_can_be_looked_at() {
    let many = theatres().map(|t| t.scenarios.len()).sum();
    for scene in 0..many {
        let mut g = watched(scene);
        let mut v = cna_sim::view::Views::default();
        for side in 0..3 {
            run(&mut g, 60.0);
            v.write(&g, side);
            let catalog = cna_sim::view::catalog(&g);
            assert!(catalog.contains(&g.scene().name));
        }
    }
}

/// Its place among the campaigns of all theatres.
fn garden() -> usize {
    let mut all = theatres().flat_map(|t| &t.scenarios);
    all.position(|s| s.key == "garden").unwrap()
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
fn a_lift_waits_for_the_weather_and_lands_once() {
    let mut late = false;
    for seed in 1..=12 {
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
        late |= came.is_none_or(|s| s > 6);
    }
    assert!(late, "it never rained");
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

/// A campaign of any theatre by its key, where nobody moves unless told to.
fn quiet(key: &str) -> Game {
    let mut all = theatres().flat_map(|t| &t.scenarios);
    let mut g = Game::of(1, all.position(|s| s.key == key).unwrap(), 0);
    g.computer = [false, false];
    g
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
fn a_unit_that_is_shut_in_falls_apart() {
    let mut g = quiet("barbarossa");
    let hex = g.map.place("@27.0,53.2");
    let side = |g: &Game, s: usize| -> Vec<usize> {
        let all = 0..g.units.len();
        all.filter(|&u| g.units[u].side == s).collect()
    };
    let (axis, soviet) = (side(&g, 0), side(&g, 1));
    for &u in &soviet[1..] {
        g.units[u].gone = u != soviet[7];
    }
    put(&mut g, soviet[0], hex);
    run(&mut g, 3.0);
    assert!(!g.units[soviet[0]].ringed);
    let around = g.map.grid.around(hex);
    for (&u, h) in axis.iter().zip(around.into_iter().flatten()) {
        put(&mut g, u, h);
    }
    run(&mut g, 60.0);
    assert!(g.units[soviet[0]].ringed);
    assert!(g.units[soviet[0]].cohesion < -5.0);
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

#[test]
fn a_side_can_have_more_than_one_way_home() {
    let g = quiet("olympic");
    let near = |at: &str| {
        g.units
            .iter()
            .any(|u| u.side == 0 && u.hex == g.map.place(at))
    };
    let ends = rules().place.ends[0].split(' ');
    assert_eq!(ends.clone().count(), 3);
    assert!(ends.clone().all(near), "each corps starts on its own beach");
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
fn only_so_many_can_attack_along_one_ridge() {
    let mut g = quiet("imphal");
    let hex = place(&g, "kohima");
    let near = g.map.grid.around(hex).into_iter().flatten().next().unwrap();
    let all: Vec<usize> = (0..g.units.len())
        .filter(|&u| g.units[u].side == 0)
        .collect();
    for &u in &all {
        put(&mut g, u, near);
    }
    let raw = |n: usize| g.odds(&all[..n], hex, 0).raw[0];
    assert!(raw(2) > raw(1));
    assert_eq!(raw(all.len()), g.odds(&all, hex, 0).raw[0]);
    let sum: f32 = all.iter().map(|&u| g.units[u].attack()).sum();
    assert!(raw(all.len()) < sum / rules().fight.scale * 0.9);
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

/// The whole desert war, where nobody moves unless told to, run on to a stage.
fn desert(stage: u32) -> Game {
    let mut g = quiet("full");
    while g.stage() < stage && g.over.is_none() {
        g.step();
    }
    g
}
fn unit_of(g: &Game, key: &str) -> Option<usize> {
    let is = |u: &cna_sim::Unit| !u.gone && u.group == 0 && rules().units[u.row].key == key;
    g.units.iter().position(is)
}

#[test]
fn a_unit_is_sent_to_another_front_and_not_out_of_a_fight() {
    let mut g = desert(37);
    let u = unit_of(&g, "indian5").unwrap();
    // An Italian division stands beside it, so it cannot go yet.
    let foe = unit_of(&g, "sirte").unwrap();
    let hex = place(&g, "siwa");
    put(&mut g, u, hex);
    let beside = g.map.grid.around(hex).into_iter().flatten().next().unwrap();
    put(&mut g, foe, beside);
    run(&mut g, 90.0);
    assert!(!g.units[u].gone && g.stage() == 38);
    let nofilia = place(&g, "nofilia");
    put(&mut g, foe, nofilia);
    let lost = g.fallen[CW];
    let news = run(&mut g, 90.0);
    assert!(g.units[u].gone);
    assert!(news.iter().any(|e| e.what == What::Left && e.a == u as f32));
    assert_eq!(g.fallen[CW], lost, "it is not a loss");
    assert!(unit_of(&g, "indian11").is_some(), "the others stay");
}

#[test]
fn new_tanks_come_at_their_date_and_a_battlegroup_gets_its_share() {
    let mut g = desert(107);
    let u = unit_of(&g, "armd4").unwrap();
    let name = |g: &Game, u: usize| rules().tanks[g.units[u].tank].name.clone();
    assert_eq!(name(&g, u), "Cruiser");
    g.command(CW, Command::Detach { unit: u, group: 0 })
        .unwrap();
    let part = g.units.len() - 1;
    run(&mut g, 70.0);
    assert_eq!([name(&g, u), name(&g, part)], ["Stuart", "Stuart"]);
    let tanks = g.units[u].full[1] + g.units[part].full[1];
    assert!((tanks - 26.0).abs() < 0.01, "{tanks}");
    assert!(g.units[part].full[1] > g.units[u].full[1]);
}

#[test]
fn a_lost_division_is_formed_again_with_half_its_strength() {
    let mut g = desert(2);
    let u = unit_of(&g, "cirene").unwrap();
    let foe = unit_of(&g, "armd7").unwrap();
    let beside = g.map.grid.around(g.units[u].hex).into_iter().flatten();
    let hex = beside.into_iter().find(|&h| g.map.is_land(h)).unwrap();
    put(&mut g, foe, hex);
    (g.units[u].cohesion, g.units[u].state) = (-90.0, State::Broken);
    let news = run(&mut g, 5.0);
    assert!(news.iter().any(|e| e.what == What::Surrendered));
    assert!(unit_of(&g, "cirene").is_none());
    while g.stage() < 48 {
        g.step();
    }
    let new = unit_of(&g, "cirene").unwrap();
    let share = g.units[new].points() / g.units[new].full_points();
    assert!((0.45..0.8).contains(&share), "{share}");
}

#[test]
fn a_long_war_can_end_before_its_last_day() {
    let town = |key: &str| rules().towns.iter().position(|(k, _)| k == key).unwrap();
    let mut g = desert(1);
    g.owner[town("alexandria")] = AXIS;
    run(&mut g, 300.0);
    assert_eq!(g.over, None, "Cairo is enough to go on");
    g.owner[town("cairo")] = AXIS;
    run(&mut g, 60.0);
    assert_eq!(g.over, None, "it takes a week");
    run(&mut g, 180.0);
    assert_eq!(g.over, Some(3));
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
fn a_broken_unit_that_nobody_feeds_does_not_stand_in_the_desert_for_ever() {
    let mut g = desert(1);
    let u = unit_of(&g, "maletti").unwrap();
    let hex = place(&g, "@23.0,29.6");
    put(&mut g, u, hex);
    (g.units[u].cohesion, g.units[u].state) = (-90.0, State::Broken);
    g.units[u].stock = [0.0; 4];
    g.auto_dumps = [false; 2];
    run(&mut g, 120.0);
    assert!(!g.units[u].gone);
    run(&mut g, 240.0);
    assert!(g.units[u].gone);
}

#[test]
fn the_tally_counts_for_the_side_it_happened_to() {
    let mut g = Game::of(3, 0, 0);
    g.computer = [true, true];
    let (mut towns, mut lost, mut trucks) = ([0.0; 2], [0.0; 2], [0.0; 2]);
    let mut v = cna_sim::view::Views::default();
    let at = |name: &str| cna_sim::view::HUD.iter().position(|n| *n == name).unwrap();
    while g.over.is_none() {
        g.step();
        for e in &g.events {
            match e.what {
                What::TownTaken => towns[e.b as usize] += 1.0,
                What::Destroyed | What::Surrendered => lost[g.units[e.a as usize].side] += 1.0,
                What::ColumnLost => trucks[e.b as usize] += e.a,
                _ => {}
            }
        }
        if g.tick == 3000 {
            v.write(&g, AXIS);
            assert!(v.hud[at("towns0")] >= 0.0);
            assert_eq!(v.hud[at("towns1")], -1.0, "theirs are not known yet");
        }
        g.events.clear();
    }
    assert!(towns[0] > 0.0 && lost[0] + lost[1] > 0.0);
    for s in 0..2 {
        assert_eq!(g.tally[s][0], towns[s]);
        assert_eq!(g.tally[s][1], lost[s]);
        assert!((g.tally[s][3] - trucks[s]).abs() < 0.1);
    }
    v.write(&g, AXIS);
    assert_eq!(v.hud[at("towns1")], towns[1]);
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

/// A division with engineers, alone on open ground beside a full dump.
fn diggers() -> (Game, usize) {
    let mut g = still();
    let u = (0..g.units.len())
        .find(|&u| g.units[u].side == AXIS && g.units[u].engineers() && g.units[u].wheels())
        .unwrap();
    only(&mut g, &[u]);
    g.sky = Sky::Normal;
    let hex = place(&g, "msus") + 3;
    put(&mut g, u, hex);
    // It pays for its work itself.
    (g.units[u].stock, g.units[u].dump) = ([200.0; 4], None);
    (g, u)
}
fn work(unit: usize, work: Work) -> Command {
    Command::Work {
        unit,
        work: Some(work),
    }
}

#[test]
fn engineers_lay_mines_only_while_they_stay_put() {
    let (mut g, u) = diggers();
    let hex = g.units[u].hex;
    g.command(AXIS, work(u, Work::Mines)).unwrap();
    let to = place(&g, "msus");
    g.command(AXIS, Command::Move { unit: u, to }).unwrap();
    run(&mut g, 2.0);
    assert!(g.units[u].work.is_none(), "it works on while it marches");
    let (mut g, u) = diggers();
    let stores = g.units[u].stock[STORES];
    g.command(AXIS, work(u, Work::Mines)).unwrap();
    assert!(g.units[u].stock[STORES] < stores);
    for _ in 0..80 {
        g.sky = Sky::Normal;
        run(&mut g, 1.0);
    }
    assert!(g.field(hex).is_some_and(|f| f.side == AXIS && !f.dummy));
    assert_eq!(
        g.command(AXIS, work(u, Work::Mines)),
        Err(Refusal::NothingToDo)
    );
}

#[test]
fn a_fortification_and_mines_help_the_defender() {
    let mut g = still();
    let own = g.units.iter().position(|u| u.side == AXIS).unwrap();
    let foe = g
        .units
        .iter()
        .position(|u| u.side == CW && u.size >= 2.0)
        .unwrap();
    only(&mut g, &[own, foe]);
    let hex = place(&g, "msus") + 3;
    put(&mut g, foe, hex);
    put(&mut g, own, hex + 1);
    let plain = g.odds(&[own], hex, AXIS).total;
    g.forts[hex] = 2.0;
    let walled = g.odds(&[own], hex, AXIS).total;
    assert!((plain - walled - 3.0).abs() < 0.01, "{plain} {walled}");
    g.fields.push(cna_sim::works::Field {
        hex,
        side: CW,
        dummy: false,
        found: false,
    });
    assert!((walled - g.odds(&[own], hex, AXIS).total - 1.0).abs() < 0.01);
}

#[test]
fn nobody_sees_a_minefield_before_somebody_runs_into_it() {
    let (mut g, u) = diggers();
    let (from, to) = (g.units[u].hex, g.units[u].hex + 1);
    for dummy in [false, true] {
        put(&mut g, u, from);
        g.fields = vec![cna_sim::works::Field {
            hex: to,
            side: CW,
            dummy,
            found: false,
        }];
        assert!(!g.field(to).unwrap().found);
        g.command(AXIS, Command::Move { unit: u, to }).unwrap();
        run(&mut g, 60.0);
        assert_eq!(g.units[u].hex, to);
        // A false field is gone, and a real one is on the map from now on.
        assert_eq!(
            g.fields.first().map(|f| f.found),
            if dummy { None } else { Some(true) }
        );
    }
}

/// Runs on under a clear sky.
fn fair(g: &mut Game, secs: u32) -> Vec<cna_sim::Event> {
    let mut all = vec![];
    for _ in 0..secs {
        g.sky = Sky::Normal;
        all.extend(run(g, 1.0));
    }
    all
}
fn first(g: &Game, side: usize) -> usize {
    g.units
        .iter()
        .position(|u| u.side == side && u.size >= 2.0)
        .unwrap()
}

#[test]
fn a_well_runs_dry_and_a_poisoned_one_gives_nothing() {
    let (mut g, u) = diggers();
    let hex = place(&g, "msus");
    let t = g.map.town(hex).unwrap();
    put(&mut g, u, hex);
    let full = g.wells[t];
    g.units[u].stock[WATER] = 0.0;
    fair(&mut g, 10);
    assert!(g.wells[t] < full && g.units[u].stock[WATER] > 0.0);
    g.command(AXIS, work(u, Work::Poison)).unwrap();
    fair(&mut g, 15);
    assert!(g.poisoned[t]);
    g.command(AXIS, work(u, Work::Sweeten)).unwrap();
    fair(&mut g, 70);
    assert!(!g.poisoned[t]);
}

#[test]
fn prisoners_walk_home_and_friends_set_them_free() {
    for freed in [false, true] {
        let mut g = still();
        let (own, foe) = (first(&g, AXIS), first(&g, CW));
        only(&mut g, &[own, foe]);
        let hex = place(&g, "agedabia") + 4;
        put(&mut g, foe, hex);
        put(&mut g, own, hex + 1);
        g.units[foe].stock[AMMO] = 0.0;
        g.units[foe].stance = Stance::Hold;
        g.command(AXIS, Command::Move { unit: own, to: hex })
            .unwrap();
        let mut left = 300;
        while !g.units[foe].gone && left > 0 {
            fair(&mut g, 1);
            left -= 1;
        }
        assert!(
            g.captives.iter().any(|c| c.side == AXIS),
            "nobody was taken"
        );
        let start = g.captives[0].hex;
        if freed {
            let friend = (0..g.units.len())
                .rfind(|&u| g.units[u].side == CW && u != foe)
                .unwrap();
            g.units[friend].gone = false;
            let there = place(&g, "nofilia");
            put(&mut g, own, there);
            put(&mut g, friend, start);
            assert!(fair(&mut g, 3).iter().any(|e| e.what == What::Freed));
            assert!(g.captives.is_empty());
        } else {
            fair(&mut g, 40);
            assert_ne!(g.captives[0].hex, start);
        }
    }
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
fn dummy_tanks_fool_the_enemy_until_a_patrol_looks() {
    let mut g = still();
    let own = (0..g.units.len())
        .find(|&u| g.units[u].side == CW && g.units[u].engineers())
        .unwrap();
    let foe = (0..g.units.len())
        .find(|&u| g.units[u].side == AXIS && g.units[u].scouts())
        .unwrap();
    only(&mut g, &[own, foe]);
    let hex = place(&g, "msus") + 3;
    put(&mut g, own, hex);
    let there = place(&g, "nofilia");
    put(&mut g, foe, there);
    (g.units[own].stock, g.units[own].dump) = ([200.0; 4], None);
    g.command(CW, work(own, Work::Decoy)).unwrap();
    fair(&mut g, 35);
    let fake = g.units.iter().position(|u| u.fake).unwrap();
    let there = place(&g, "alexandria");
    put(&mut g, own, there);
    put(&mut g, foe, hex + 1);
    fair(&mut g, 1);
    assert!(g.units[fake].glimpse[1] > 5.0, "nobody sees any tanks");
    assert_eq!(
        g.command(
            CW,
            Command::Move {
                unit: fake,
                to: hex + 5
            }
        ),
        Err(Refusal::Broken)
    );
    g.command(AXIS, work(foe, Work::Patrol)).unwrap();
    let events = fair(&mut g, 20);
    assert!(g.units[fake].gone && events.iter().any(|e| e.what == What::Unmasked));
}

#[test]
fn a_new_division_learns_its_trade_behind_the_front() {
    let mut g = still();
    let u = g.units.iter().position(|u| u.side == CW).unwrap();
    // A side with nobody left has lost.
    let foe = first(&g, AXIS);
    only(&mut g, &[u, foe]);
    let there = place(&g, "cairo");
    put(&mut g, u, there);
    g.units[u].green = 1.0;
    let morale = g.units[u].morale;
    fair(&mut g, 400);
    assert_eq!(g.units[u].green, 0.0);
    assert!((g.units[u].morale - morale - 1.0).abs() < 0.01);
}

/// Every campaign that has warships, raiders or engineers uses them, when the computer plays both sides.
#[test]
fn the_computer_uses_what_it_is_given() {
    let mut raids = 0;
    for (scene, s) in campaigns().filter(|(_, s)| s.row.kind == "campaign") {
        let mut g = watched(scene);
        let mut seen = std::collections::BTreeMap::new();
        while g.over.is_none() && g.stage() < 60 {
            g.step();
            for e in &g.events {
                let key = match e.what {
                    What::WorkDone => format!("work {}", cna_sim::works::WORKS[e.b as usize]),
                    What::Fleet | What::Raid | What::Mines | What::Freed | What::Trained => {
                        format!("{:?}", e.what)
                    }
                    What::Scouted | What::Unmasked | What::Well => format!("{:?}", e.what),
                    _ => continue,
                };
                *seen.entry(key).or_insert(0) += 1;
            }
        }
        println!("{}: {seen:?}, prisoners {:?}", s.key, g.taken);
        raids += seen.get("Raid").copied().unwrap_or(0);
        if s.row.warships.iter().any(|&w| w > 0.0) {
            assert!(
                seen.contains_key("Fleet"),
                "{}: the fleet stays in port",
                s.key
            );
        }
    }
    assert!(raids > 5, "{raids} raids in all campaigns");
}

#[test]
fn the_general_wants_what_the_campaign_asks_for() {
    for (i, s) in rules().scenarios.iter().enumerate() {
        if s.row.results.is_empty() || !s.row.computer {
            continue;
        }
        let named = |t: usize| {
            let key = &rules().towns[t].0;
            let mut words = s.row.results.iter().flatten().flat_map(|n| n.split(' '));
            words.any(|w| w == key)
        };
        let mut g = watched(i);
        run(&mut g, 5.0);
        for side in 0..2 {
            let p = g.advise(side).purpose;
            assert!(p.then >= p.now, "{}", s.key);
            for &t in &p.take {
                assert!(named(t) && g.owner[t] != side, "{}", s.key);
            }
            for &t in &p.keep {
                assert!(named(t) && g.owner[t] == side, "{}", s.key);
            }
        }
        let aims = |side: usize| !g.advise(side).purpose.take.is_empty();
        assert!(aims(0) || aims(1), "nobody wants anything in {}", s.key);
    }
}
