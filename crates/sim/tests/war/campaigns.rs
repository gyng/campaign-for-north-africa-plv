//! The campaigns, each on its map.
use super::*;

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

fn fleet_sails(seed: u32, scene: usize) -> bool {
    let mut g = Game::of(seed, scene, 0);
    g.computer = [true, true];
    while g.over.is_none() {
        g.step();
        if g.events.iter().any(|e| e.what == What::Fleet) {
            return true;
        }
    }
    false
}

/// Plays one campaign to its end, computer against computer, and looks at everything on the way. Gives back how many
/// raids there were.
fn play_out(scene: usize, s: &cna_sim::data::Scenario) -> usize {
    let mut g = watched(scene);
    let key = &s.key;
    let skirmish = s.row.kind == "skirmish";
    let centre = skirmish.then(|| place(&g, &s.row.results[0][0]));
    let (mut rounds, mut early, mut raids, mut sails) = (0, 0, 0, false);
    let mut young = None;
    while g.over.is_none() {
        g.step();
        for u in g.units.iter().filter(|u| !u.gone) {
            assert!(g.firm(u.hex) || !u.train.is_empty(), "{key}");
            let mut all = u.stock.iter().chain(&u.force);
            assert!(all.all(|v| *v >= 0.0 && v.is_finite()), "{key}");
            if let Some(centre) = centre {
                let far = g.map.grid.distance(u.hex, centre);
                assert!(
                    far < 26,
                    "{} is {far} hexes from {key}",
                    rules().units[u.row].name
                );
            }
        }
        for d in &g.dumps {
            let fine = |v: &f32| *v >= 0.0 && v.is_finite();
            assert!(d.goods.iter().all(fine), "{key}");
        }
        assert!(g.trucks.iter().all(|t| *t >= 0.0), "{key}");
        assert!(!skirmish || g.at_sea == 0.0, "{key}");
        // A side has to use what it was given before the war is long under way.
        let counted = s.row.kind == "campaign" && g.stage() < 60;
        for e in &g.events {
            match e.what {
                What::Round => rounds += 1,
                What::NoFuel | What::NoAmmo | What::NoWater if g.stage() == 0 => early += 1,
                What::Raid if counted => raids += 1,
                What::Fleet => sails |= counted,
                _ => {}
            }
        }
        if g.tick == 4000 {
            young = Some(g.digest());
        }
    }
    assert!(g.stage() <= s.row.stages, "{key}");
    assert!(rounds > 10 || !s.row.computer, "nothing happens in {key}");
    assert!(early < 3, "{key} starts out of supply");
    let fleet = s.row.kind == "campaign" && s.row.warships.iter().any(|&w| w > 0.0);
    // In some wars it has no reason to sail, but not in five of them.
    let ever = || (4..8).any(|seed| fleet_sails(seed, scene));
    assert!(!fleet || sails || ever(), "{key}: the fleet stays in port");
    let mut again = watched(scene);
    run(&mut again, 400.0);
    let young = young.unwrap_or_else(|| g.digest());
    assert_eq!(
        young,
        again.digest(),
        "{key} is another war with the same seed"
    );
    raids
}

#[test]
fn every_campaign_plays_to_its_end() {
    let raids: usize = at_once(campaigns(), |(scene, s)| play_out(scene, s))
        .iter()
        .sum();
    assert!(raids > 5, "{raids} raids in all campaigns");
}

#[test]
fn the_lesson_cannot_go_wrong() {
    at_once(1..9, |seed| {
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
    });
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
    at_once(0..many, |scene| {
        let mut g = watched(scene);
        let mut v = cna_sim::view::Views::default();
        for side in 0..3 {
            run(&mut g, 60.0);
            v.write(&g, side);
            let catalog = cna_sim::catalog::catalog(&g);
            assert!(catalog.contains(&g.scene().name));
        }
    });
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
fn some_armies_come_only_when_a_town_is_lost() {
    let there = |lost: bool| {
        let mut g = quiet("korea");
        let hex = place(&g, "pyongyang");
        let t = g.map.town(hex).unwrap();
        while g.stage() < 32 && g.over.is_none() {
            g.owner[t] = if lost { CW } else { AXIS };
            g.step();
        }
        unit_of(&g, "cn40").is_some()
    };
    assert!(!there(false));
    assert!(there(true));
}

#[test]
fn bombs_and_mines_cut_what_comes_in_from_outside() {
    // From 9 May the North of 1972 gets less than half of its supplies, and the other side all of its own.
    let mut g = quiet("vietnam");
    assert_eq!(g.inflow(AXIS), 1.0);
    let home = place(&g, "donghoi");
    // Nothing leaves the depot: nobody has a truck.
    let gain = |g: &mut Game| {
        let mut at = |d: &cna_sim::Dump| d.base == Base::Edge && d.hex == home;
        let d = g.dumps.iter().position(&mut at).unwrap();
        g.dumps[d].goods = [0.0; 4];
        g.trucks = [0.0; 2];
        run(g, 2.0);
        g.dumps[d].goods.iter().sum::<f32>()
    };
    let before = gain(&mut g);
    while g.stage() < 11 {
        g.step();
    }
    assert!(g.inflow(AXIS) < 0.5);
    assert_eq!(g.inflow(CW), 1.0);
    let after = gain(&mut g);
    assert!(after < before * 0.8, "{after} of {before}");
    // Elsewhere nothing changes.
    let other = quiet("korea");
    assert_eq!([other.inflow(AXIS), other.inflow(CW)], [1.0, 1.0]);
}

/// Two towns on one hex: whoever takes it takes only one of them, and nobody can ever have the other.
#[test]
fn every_town_has_a_hex_of_its_own() {
    let mut bad = vec![];
    for (scene, s) in campaigns() {
        let map = Game::of(1, scene, 0).map;
        for (t, town) in map.towns.iter().enumerate() {
            if map.town(town.hex) != Some(t) {
                bad.push(format!("{} {}", s.key, rules().towns[t].0));
            }
        }
    }
    assert!(bad.is_empty(), "{bad:?}");
}
