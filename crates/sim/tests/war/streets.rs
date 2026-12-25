//! Fights for the quarters of a city.
use super::*;

/// Brega as a dense quarter, held by one unit, with units of the Axis beside it. Everybody has plenty of everything.
fn city(streets: usize, seed: u32, from: &[usize]) -> (Game, usize, usize) {
    let mut g = Game::new(seed);
    g.computer = [false, false];
    let hex = place(&g, "brega");
    let t = g.map.town(hex).unwrap();
    g.map.towns[t].streets = streets;
    let mut keep = from.to_vec();
    keep.push(5);
    only(&mut g, &keep);
    put(&mut g, 5, hex);
    g.units[5].stance = Stance::Hold;
    let near = g.map.grid.around(hex).into_iter().flatten();
    let near: Vec<usize> = near.filter(|&h| g.map.from_sea[h] > 0).collect();
    for (i, &u) in from.iter().enumerate() {
        put(&mut g, u, near[i % near.len()]);
    }
    (g, hex, t)
}

/// Attacks until the quarter falls, with as many shells as anybody wants. Returns the seconds it took and the losses in points.
fn storm(g: &mut Game, hex: usize, from: &[usize], most: u32) -> (Option<u32>, f32) {
    let all = |g: &Game| from.iter().map(|&u| g.units[u].points()).sum::<f32>();
    let before = all(g);
    for sec in 0..most {
        for i in from.iter().copied().chain([5]) {
            let full = g.units[i].carries();
            g.units[i].stock = full;
        }
        for &unit in from {
            if g.units[unit].state != State::Attacking && g.units[unit].hex != hex {
                let _ = g.command(AXIS, Command::Move { unit, to: hex });
            }
        }
        fair(g, 1);
        if g.units[5].gone || g.units[5].hex != hex {
            return (Some(sec), before - all(g));
        }
    }
    (None, before - all(g))
}

/// The seconds it takes, which is `most` when it holds.
fn time(g: &mut Game, hex: usize, from: &[usize]) -> u32 {
    storm(g, hex, from, 1500).0.unwrap_or(1500)
}

#[test]
fn the_denser_the_houses_the_longer_a_quarter_holds() {
    for seed in 1..5 {
        let took = at_once(0..4, |streets| {
            let (mut g, hex, _) = city(streets, seed, &[0, 2]);
            time(&mut g, hex, &[0, 2])
        });
        assert!(took[0] < 60, "{took:?}");
        assert!(
            took[0] * 2 < took[1] && took[1] < took[2] && took[2] < took[3],
            "{took:?}"
        );
        // Days, but not for ever.
        assert!(took[2] > 180 && took[3] < 1500, "{took:?}");
    }
}

#[test]
fn tanks_alone_get_nowhere_among_houses() {
    let attack = |men: f32| {
        let (mut g, hex, _) = city(3, 2, &[0]);
        // Men, tanks, guns, anti-tank guns, cars.
        g.units[0].force = [men, 12.0 - men * 0.5, 0.0, 0.0, 0.0];
        let from = [0];
        let odds = g.odds(&from, hex, AXIS);
        (odds.total, storm(&mut g, hex, &from, 300).1)
    };
    let (alone, with) = (attack(0.0), attack(8.0));
    assert!(alone.0 < with.0 - 1.0, "{alone:?} {with:?}");
}

#[test]
fn who_is_cut_off_does_not_hold_as_long() {
    let took = |shut: bool| {
        let (mut g, hex, _) = city(3, 3, &[0, 2]);
        g.units[5].ringed = shut;
        time(&mut g, hex, &[0, 2])
    };
    let (open, shut) = (took(false), took(true));
    assert!(shut as f32 <= open as f32 * 0.85, "{open} {shut}");
}

#[test]
fn a_foothold_is_lost_when_nobody_fights_for_it() {
    let (mut g, hex, t) = city(3, 1, &[0, 2]);
    assert_eq!(storm(&mut g, hex, &[0, 2], 150).0, None);
    let had = g.quarters[t].grip;
    assert!(had > 0.05 && had < 1.0, "{had}");
    let ruins = g.quarters[t].rubble;
    assert!(ruins > 0.0);
    for unit in [0, 2] {
        g.command(AXIS, Command::Halt { unit }).unwrap();
    }
    fair(&mut g, 60);
    assert!(g.quarters[t].grip < had);
    // Houses do not grow again.
    assert_eq!(g.quarters[t].rubble, ruins);
}

#[test]
fn by_the_book_a_city_is_a_town_like_any_other() {
    let mut g = Game::of(1, number("crusader"), 1);
    let hex = place(&g, "tobruk");
    let t = g.map.town(hex).unwrap();
    g.map.towns[t].streets = 3;
    assert_eq!(g.quarter(hex), None);
}

/// A dense quarter far from the sea with one unit in it, two that attack from one side, and two to spare behind them.
#[test]
fn the_computer_shuts_in_a_quarter_with_those_it_can_spare() {
    let shut = |streets: usize| {
        let mut g = Game::new(3);
        let hex = place(&g, "msus");
        let t = g.map.town(hex).unwrap();
        g.map.towns[t].streets = streets;
        g.owner[t] = 1;
        only(&mut g, &[0, 1, 2, 3, 5]);
        put(&mut g, 5, hex);
        g.units[5].stance = Stance::Hold;
        let grid = g.map.grid;
        let near = grid.around(hex).into_iter().flatten().collect::<Vec<_>>();
        let far: Vec<usize> = (0..grid.len())
            .filter(|&h| grid.distance(h, near[0]) == 4 && grid.distance(h, hex) == 5)
            .collect();
        for (u, at) in [(0, near[0]), (2, near[1]), (1, far[0]), (3, far[1])] {
            put(&mut g, u, at);
        }
        g.computer = [true, false];
        (0..120).any(|_| {
            for i in [0, 1, 2, 3, 5] {
                let full = g.units[i].carries();
                g.units[i].stock = full;
            }
            fair(&mut g, 1);
            let notes = g.advise(AXIS).notes;
            notes
                .iter()
                .any(|n| n.why.0 == cna_sim::brain::Why::Surrounds)
        })
    };
    assert!(shut(3));
    // A village is stormed.
    assert!(!shut(1));
}
