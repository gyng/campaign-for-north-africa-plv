//! Attacks, losses, and what becomes of units.
use super::*;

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
    let (guess, truth) = (
        g.forecast(&[foe], hex, AXIS).raw[1],
        g.odds(&[foe], hex, AXIS).raw[1],
    );
    assert!(
        guess > truth * 3.0,
        "the forecast gives it away: {guess}, {truth}"
    );
    // How tired they are and what they have left to fire is hidden as well.
    let before = g.forecast(&[foe], hex, AXIS).total;
    let tired = (g.units[fake].cohesion, g.units[fake].stock);
    (g.units[fake].cohesion, g.units[fake].stock) = (-15.0, [0.0; 4]);
    assert_eq!(g.forecast(&[foe], hex, AXIS).total, before);
    (g.units[fake].cohesion, g.units[fake].stock) = tired;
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

#[test]
fn breaking_off_and_coming_again_wins_no_rounds() {
    let rounds = |again: bool| {
        let mut g = still();
        let (unit, foe) = (g.rommel.unwrap(), 9);
        only(&mut g, &[unit, foe]);
        let hex = place(&g, "brega");
        let beside = g.map.grid.around(hex).into_iter().flatten();
        let mut beside = beside.filter(|&h| g.map.is_land(h));
        let from = beside.find(|&h| g.route(unit, h, hex).is_some()).unwrap();
        put(&mut g, foe, hex);
        put(&mut g, unit, from);
        g.units[foe].stance = Stance::Hold;
        g.units[foe].force = [60.0, 0.0, 20.0, 20.0, 0.0];
        g.step();
        g.command(AXIS, Command::Move { unit, to: hex }).unwrap();
        let mut n = 0;
        for _ in 0..300 {
            g.step();
            if g.events.iter().any(|e| e.what == What::Round) {
                n += 1;
                if again {
                    g.command(AXIS, Command::Halt { unit }).unwrap();
                    g.step();
                    let _ = g.command(AXIS, Command::Move { unit, to: hex });
                }
            }
        }
        n
    };
    let fair = rounds(false);
    assert!(fair > 1);
    assert!(rounds(true) <= fair);
}

#[test]
fn every_round_is_told_with_its_dice_and_only_the_attacker_is_left_in_doubt() {
    use cna_sim::view::{Views, ROUND};
    let mut g = still();
    let brega = place(&g, "brega");
    only(&mut g, &[0, 2, 5]);
    put(&mut g, 5, brega);
    for unit in [0, 2] {
        g.command(AXIS, Command::Move { unit, to: brega }).unwrap();
    }
    let mut views = [0, 1, 2].map(|_| Views::default());
    let mut rounds = 0;
    for _ in 0..1200 {
        g.step();
        let told: Vec<_> = g.events.iter().filter(|e| e.what == What::Round).collect();
        assert_eq!(told.len(), g.rolled.len());
        for (e, r) in told.iter().zip(&g.rolled) {
            assert_eq!((e.hex, e.a, e.b), (r.hex, r.hurt[0], r.hurt[1]));
            assert!(r.dice.iter().all(|d| (0.0..1.0).contains(d)));
        }
        for (side, v) in views.iter_mut().enumerate() {
            v.write(&g, side);
            assert_eq!(v.rounds.len(), g.rolled.len() * ROUND.len());
            for (row, r) in v.rounds.chunks(ROUND.len()).zip(&g.rolled) {
                let went = r.dice[2] < r.need;
                let said = if went { -2.0 } else { -1.0 };
                assert_eq!(row[8], if side == r.side { said } else { r.need });
            }
        }
        rounds += g.rolled.len();
    }
    assert!(rounds > 0);
}
