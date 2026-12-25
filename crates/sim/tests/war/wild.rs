//! Mobs of emus, the wheat, and the guns.
use super::*;

/// The Emu War with nobody in it but these, and no orders but ours.
fn field(keep: &[&str]) -> (Game, Vec<usize>) {
    let mut g = quiet("emu");
    let keep: Vec<usize> = keep.iter().map(|k| unit_of(&g, k).unwrap()).collect();
    only(&mut g, &keep);
    g.units
        .iter_mut()
        .enumerate()
        .for_each(|(i, v)| v.gone = !keep.contains(&i));
    (g, keep)
}
/// Rounds of the Australians, in dumps and with them.
fn rounds(g: &Game) -> f32 {
    let dumps: f32 = g.dumps.iter().map(|d| d.goods[AMMO]).sum();
    let men = g.units.iter().filter(|v| v.side == 0 && !v.gone);
    dumps + men.map(|v| v.stock[AMMO]).sum::<f32>()
}
fn town(g: &Game, key: &str) -> usize {
    g.map.town(place(g, key)).unwrap()
}
/// Puts a mob on a farm and a unit next to it that has kept still.
fn ambush(g: &mut Game, gun: usize, mob: usize, farm: &str) -> usize {
    let hex = place(g, farm);
    let cohesion = g.units[mob].cohesion;
    put(g, mob, hex);
    g.units[mob].cohesion = cohesion;
    let beside = g.map.grid.around(hex).into_iter().flatten().next().unwrap();
    put(g, gun, beside);
    g.units[gun].still = 60.0;
    hex
}

#[test]
fn a_mob_lives_off_the_land() {
    let (mut g, u) = field(&["first"]);
    let hex = place(&g, "campiondam");
    put(&mut g, u[0], hex);
    let news = run(&mut g, 600.0);
    let mob = &g.units[u[0]];
    assert!(!mob.gone && mob.cohesion > -1.0);
    assert!(mob.has(WATER) > 0.9 && mob.has(STORES) > 0.9);
    assert!(!news
        .iter()
        .any(|e| [What::NoWater, What::NoFuel].contains(&e.what) && e.a == u[0] as f32));
    assert_eq!(g.harvest(), 1.0, "there is no wheat at a dam");
}

#[test]
fn it_eats_a_farm_bare_and_nobody_gets_it_back() {
    let (mut g, u) = field(&["first", "north"]);
    let hex = place(&g, "gimlet");
    put(&mut g, u[0], hex);
    let t = town(&g, "gimlet");
    run(&mut g, 60.0);
    let left = g.wheat(t).unwrap();
    assert!(left < 1.0 && left > 0.3, "{left} is left after a stage");
    assert_eq!(g.holds("gimlet"), 0);
    let mut news = vec![];
    for _ in 0..20 {
        // It would have to drink.
        let full = g.units[u[0]].carries();
        g.units[u[0]].stock = full;
        news.extend(run(&mut g, 30.0));
    }
    assert_eq!(g.wheat(t), Some(0.0));
    assert_eq!(g.holds("gimlet"), 1);
    let bare = |e: &&cna_sim::Event| e.what == What::TownTaken;
    assert_eq!(news.iter().filter(bare).count(), 1);
    // The settlers come back, but the wheat does not.
    let far = place(&g, "lakebrown");
    put(&mut g, u[0], far);
    let near = place(&g, "southcampion");
    put(&mut g, u[1], near);
    let to = hex;
    g.command(0, Command::Move { unit: u[1], to }).unwrap();
    run(&mut g, 240.0);
    assert_eq!(g.units[u[1]].hex, hex);
    assert_eq!(g.holds("gimlet"), 1);
}

#[test]
fn it_takes_no_town_and_attacks_nobody() {
    let (mut g, u) = field(&["first", "north"]);
    let (hex, from) = (place(&g, "campion"), place(&g, "campiondam"));
    put(&mut g, u[0], from);
    let farmers = place(&g, "walgoolan");
    put(&mut g, u[1], farmers);
    g.command(
        1,
        Command::Move {
            unit: u[0],
            to: hex,
        },
    )
    .unwrap();
    run(&mut g, 120.0);
    assert_eq!(g.units[u[0]].hex, hex);
    assert_eq!(g.holds("campion"), 0);
    // Straight at the settlers, who hold their fire. The lorry that has come since is not in this.
    g.units
        .iter_mut()
        .enumerate()
        .for_each(|(i, v)| v.gone = !u.contains(&i));
    let near = place(&g, "northwalgoolan");
    put(&mut g, u[0], near);
    g.units[u[1]].stance = Stance::FallBack;
    g.command(
        1,
        Command::Move {
            unit: u[0],
            to: farmers,
        },
    )
    .unwrap();
    let news = run(&mut g, 80.0);
    assert!(!news.iter().any(|e| e.what == What::Round));
    let (mob, men) = (&g.units[u[0]], &g.units[u[1]]);
    assert_eq!(g.map.grid.distance(mob.hex, men.hex), 1);
}

#[test]
fn a_gun_that_waited_opens_fire_and_the_mob_runs() {
    let (mut g, u) = field(&["gun1", "first"]);
    let hex = ambush(&mut g, u[0], u[1], "gimlet");
    let (birds, before) = (g.units[u[1]].points(), rounds(&g));
    let news = run(&mut g, 40.0);
    assert!(news.iter().any(|e| e.what == What::Round));
    assert!(rounds(&g) < before);
    let left: f32 = g
        .units
        .iter()
        .filter(|v| !v.gone && v.wild())
        .map(|v| v.points())
        .sum();
    assert!(left < birds && left > birds * 0.6, "{left} of {birds}");
    assert!(g.map.grid.distance(g.units[u[1]].hex, hex) >= 3, "it ran");
    assert!(g.units[u[0]].hex != hex, "nobody ran after it");
}

#[test]
fn who_is_told_to_leave_holds_his_fire() {
    let (mut g, u) = field(&["gun1", "first"]);
    g.units[u[0]].stance = Stance::FallBack;
    let hex = ambush(&mut g, u[0], u[1], "gimlet");
    let news = run(&mut g, 60.0);
    assert!(!news.iter().any(|e| e.what == What::Round));
    assert_eq!(g.units[u[1]].hex, hex);
}

#[test]
fn a_steady_gun_hits_more() {
    let (mut g, u) = field(&["gun1", "first"]);
    let hex = ambush(&mut g, u[0], u[1], "gimlet");
    let steady = g.odds(&[u[0]], hex, 0).total;
    g.units[u[0]].still = 0.0;
    assert!(g.odds(&[u[0]], hex, 0).total < steady);
}

#[test]
fn guns_jam_and_mobs_split_and_leave() {
    let (mut jams, mut splits, mut quits) = (0, 0, 0);
    for seed in 1..25 {
        let mut g = Game::of(seed, number("emu"), 0);
        g.computer = [false, false];
        let u = ["gun1", "first"].map(|k| unit_of(&g, k).unwrap());
        only(&mut g, &u);
        for _ in 0..12 {
            if g.units[u[1]].gone {
                break;
            }
            let full = g.units[u[0]].carries();
            g.units[u[0]].stock = full;
            ambush(&mut g, u[0], u[1], "gimlet");
            let news = run(&mut g, 25.0);
            jams += news.iter().filter(|e| e.what == What::Jammed).count();
            quits += news.iter().filter(|e| e.what == What::Quit).count();
        }
        splits += g.units.iter().filter(|v| v.parent == Some(u[1])).count();
    }
    assert!(
        jams > 5 && splits > 10 && quits > 5,
        "{jams} {splits} {quits}"
    );
}

#[test]
fn a_mob_splits_on_orders_and_joins_again() {
    let (mut g, u) = field(&["first"]);
    let points = g.units[u[0]].points();
    g.command(
        1,
        Command::Detach {
            unit: u[0],
            group: 0,
        },
    )
    .unwrap();
    let half = g.units.len() - 1;
    assert_eq!(g.units[half].parent, Some(u[0]));
    assert!((g.units[half].points() - points / 2.0).abs() < 0.01);
    g.command(1, Command::Join { unit: half }).unwrap();
    run(&mut g, 30.0);
    assert!(g.units[half].gone);
    assert!((g.units[u[0]].points() - points).abs() < 0.01);
}

#[test]
fn emus_overlook_who_keeps_still() {
    let (mut g, u) = field(&["gun1", "first"]);
    let hex = place(&g, "gimlet");
    put(&mut g, u[1], hex);
    let there = g.map.grid.disc(hex, 3).flatten();
    let there = there
        .into_iter()
        .find(|&h| g.map.grid.distance(h, hex) == 3)
        .unwrap();
    put(&mut g, u[0], there);
    g.units[u[0]].still = 0.0;
    run(&mut g, 3.0);
    assert!(
        g.units[u[0]].seen.is_some_and(|s| s.0 == there),
        "it has just come"
    );
    g.units[u[0]].still = 60.0;
    assert!(g.unnoticed(&g.units[u[0]], 1));
    assert!(!g.unnoticed(&g.units[u[0]], 0) && !g.unnoticed(&g.units[u[0]], 2));
}

/// They are after the wheat, not after a line. No town but farms falls to them, they never attack, and they keep apart.
#[test]
fn the_computer_plays_emus_as_emus() {
    at_once(1..7, |seed| {
        let mut g = Game::of(seed, number("emu"), 0);
        g.computer = [true, true];
        let (mut fed, mut seen, mut beside) = (0, 0, 0);
        while g.over.is_none() {
            run(&mut g, 15.0);
            for b in &g.battles {
                assert_eq!(b.side, 0, "only people shoot");
            }
            let mobs: Vec<usize> = g
                .units
                .iter()
                .filter(|v| !v.gone && v.wild())
                .map(|v| v.hex)
                .collect();
            for &hex in &mobs {
                seen += 1;
                fed += g
                    .map
                    .town(hex)
                    .is_some_and(|t| g.wheat(t).is_some() || g.map.towns[t].oasis)
                    as u32;
                beside += mobs
                    .iter()
                    .filter(|&&h| g.map.grid.distance(h, hex) == 1)
                    .count() as u32;
            }
        }
        assert!(fed * 4 > seen, "{fed} of {seen} at wheat or water");
        assert!(beside * 3 < seen, "{beside} neighbours for {seen}");
        for (t, town) in g.map.towns.iter().enumerate() {
            assert_eq!(
                g.owner[t] == 1,
                g.wheat(t) == Some(0.0),
                "town {t} at {}",
                town.hex
            );
        }
        assert!(g.harvest() < 0.9);
    });
}

#[test]
fn the_guns_go_home_and_come_back_with_their_rounds() {
    let mut g = quiet("emu");
    let gun = unit_of(&g, "gun1").unwrap();
    let before = rounds(&g);
    run(&mut g, 125.0);
    assert!(g.units[gun].gone);
    assert!(rounds(&g) > before - 3.0, "{} of {before}", rounds(&g));
    run(&mut g, 100.0);
    assert!(!g.units[gun].gone);
}

/// None of it is in any other war.
#[test]
fn no_other_campaign_has_animals() {
    for (scene, s) in campaigns() {
        let g = Game::of(1, scene, 0);
        assert_eq!(g.has_wild(), s.key == "emu", "{}", s.key);
        assert!(s.key == "emu" || (0..g.map.towns.len()).all(|t| g.wheat(t).is_none()));
    }
}
