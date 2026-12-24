//! The computer's general.
use super::*;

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

#[test]
fn units_that_the_computer_leads_stay_on_their_train() {
    let scene = number("olympic");
    // One war has too few rides to tell.
    let all = at_once(1..7, |seed| {
        let mut g = Game::of(seed, scene, 0);
        g.computer = [true, true];
        let (mut rides, mut short) = (0, 0);
        let mut left = vec![0; g.units.len()];
        while g.over.is_none() {
            // The enemy may stand on the line, and then everybody has to get out.
            let shut: Vec<bool> = g
                .units
                .iter()
                .map(|u| {
                    let next = u.train.last();
                    next.is_some_and(|&n| {
                        g.enemy_on(n, u.side)
                            || g.map
                                .grid
                                .around(n)
                                .into_iter()
                                .flatten()
                                .any(|h| g.enemy_on(h, u.side))
                    })
                })
                .collect();
            g.step();
            left.resize(g.units.len(), 0);
            for (i, (u, was)) in g.units.iter().zip(&mut left).enumerate() {
                let now = u.train.len();
                rides += (*was == 0 && now > 0) as u32;
                // It got out with some way to go.
                let near = shut.get(i) == Some(&true);
                short += (*was > 1 && now == 0 && !u.gone && !near) as u32;
                *was = now;
            }
        }
        (rides, short)
    });
    let (rides, short) = all.iter().fold((0, 0), |s, a| (s.0 + a.0, s.1 + a.1));
    assert!(rides > 30, "{rides} rides");
    assert!(short * 4 < rides, "{short} of {rides} rides were cut short");
}
