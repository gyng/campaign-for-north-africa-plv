//! An air war with airfields. The relations are those of the dry runs that the rules were made with.
use super::*;
use cna_sim::skies::{reaching, Aim, AIMS, BOMBERS, FIGHTERS, SEA};
use cna_sim::Mission;

/// Nobody gives orders but the test, and the aircraft stay as they are shared out here: tenths of the fighters on guard and
/// tenths of the bombers on strikes.
fn duel(scene: &str, plans: [(usize, bool); 2]) -> Game {
    let mut g = quiet(scene);
    for (side, (guard, raid)) in plans.into_iter().enumerate() {
        g.auto_air[side] = false;
        g.air[side] = [guard, 10, 0, 0, 0, 0];
        if raid {
            let field = best_field(&g, 1 - side);
            let sent = Command::Target {
                aim: Aim::Field as usize,
                at: field,
            };
            g.command(side, sent).unwrap();
        }
    }
    g
}
fn town(g: &Game, key: &str) -> usize {
    let hex = place(g, key);
    g.map.towns.iter().position(|t| t.hex == hex).unwrap()
}
/// The field of a side with the most aircraft that the other can reach.
fn best_field(g: &Game, side: usize) -> usize {
    let there = |i: usize| g.aloft.fields[i].there.iter().sum::<f32>();
    (0..g.aloft.fields.len())
        .filter(|&i| g.aloft.fields[i].side == side && g.field_hex(i).is_some())
        .max_by(|&a, &b| there(a).total_cmp(&there(b)))
        .unwrap()
}
/// The same aircraft and the same quality on both sides.
fn even(g: &mut Game, head_start: f32) {
    for side in 0..2 {
        let n = if side == 0 { 1.0 + head_start } else { 1.0 };
        let have = g.aloft.have(side);
        for kind in [FIGHTERS, BOMBERS, SEA] {
            let to = if kind == FIGHTERS { 200.0 } else { 150.0 };
            let share = to * n / have[kind.min(1)];
            g.aloft.sides[side].rear[kind] *= share;
            let mine = g.aloft.fields.iter_mut().filter(|f| f.side == side);
            for f in mine {
                f.there[kind] *= share;
                f.plan[kind] *= share;
            }
        }
        g.aloft.sides[side].full = [200.0, 150.0];
    }
}
fn stages(n: f32) -> f32 {
    n * rules().time.stage_secs
}

#[test]
fn only_a_campaign_with_airfields_has_them_and_only_in_the_standard_rules() {
    let with = [
        "race", "compass", "crusader", "gazala", "alamein", "crete", "normandy",
    ];
    for (i, s) in theatres().flat_map(|t| &t.scenarios).enumerate() {
        let listed = with.contains(&s.key.as_str());
        assert_eq!(Game::of(1, i, 0).aloft.on, listed, "{}", s.key);
        for ruleset in [1, 2] {
            assert!(!Game::of(1, i, ruleset).aloft.on, "{} {ruleset}", s.key);
        }
    }
}
#[test]
fn every_side_has_fields_near_enough_to_the_front() {
    for scene in [
        "race", "compass", "crusader", "gazala", "alamein", "crete", "normandy",
    ] {
        let g = quiet(scene);
        let front = g.aloft.front;
        for side in 0..2 {
            let based: f32 = g
                .aloft
                .fields
                .iter()
                .filter(|f| f.side == side)
                .map(|f| f.there.iter().sum::<f32>())
                .sum();
            let all: f32 = g.aloft.have(side).iter().sum();
            assert!(based > all * 0.8, "{scene} {side}: {based} of {all}");
            assert!(
                g.wings_over(side, Mission::Strike, front) >= 0.0,
                "{scene} {side}"
            );
        }
        let sky = g.sky_share(0, front);
        assert!((sky + g.sky_share(1, front) - 1.0).abs() < 1e-3, "{scene}");
    }
}
#[test]
fn fewer_aircraft_get_there_the_further_it_is() {
    assert_eq!(reaching(10.0, 20.0), 1.0);
    assert!(reaching(15.0, 20.0) < 1.0);
    assert_eq!(reaching(20.0, 20.0), 0.25);
    assert_eq!(reaching(20.1, 20.0), 0.0);
}
#[test]
fn a_side_that_cannot_reach_the_place_does_nothing_there() {
    let mut g = quiet("gazala");
    let far = g.map.towns[town(&g, "cairo")].hex;
    let at = g.map.grid.centre(far);
    assert_eq!(g.wings_over(0, Mission::Cover, at), 0.0);
    let sent = Command::Target {
        aim: Aim::Town as usize,
        at: town(&g, "cairo"),
    };
    g.aloft
        .fields
        .iter_mut()
        .for_each(|f| f.there[BOMBERS] = 0.0);
    assert_eq!(g.command(0, sent), Err(Refusal::TooFar));
}
#[test]
fn a_field_further_forward_gives_more_of_the_sky() {
    let mut g = quiet("gazala");
    let front = g.aloft.front;
    let at = |g: &Game, name: &str| {
        let row = |f: &cna_sim::skies::Field| rules().airfields[f.row].key == name;
        g.aloft.fields.iter().position(row).unwrap()
    };
    let (near, far) = (at(&g, "gambut"), at(&g, "fuka"));
    let mut sky = |field: usize| {
        for f in g.aloft.fields.iter_mut().filter(|f| f.side == 1) {
            f.there = [0.0; 3];
        }
        g.aloft.fields[field].there = [200.0, 0.0, 0.0];
        g.sky_share(1, front)
    };
    let (close, back) = (sky(near), sky(far));
    assert!(close > back + 0.1, "{close} {back}");
}
#[test]
fn no_plan_beats_all_the_others() {
    // How many aircraft do the work of a wing differs from campaign to campaign, and with it what a raid is worth. In the
    // Race for Tobruk guard comes out on top, and in Crusader guard with a raid, where both sides have as many aircraft.
    for key in ["compass", "gazala", "alamein"] {
        no_plan_wins(key);
    }
}
fn no_plan_wins(key: &str) {
    // Guard, escort, and either of them with a raid on the enemy's field.
    let plans = [(9, false), (2, false), (9, true), (2, true)];
    let worth = |a: (usize, bool), b: (usize, bool)| {
        // Both ways round, so that the ground does not tell.
        let one = |plans: [(usize, bool); 2], side: usize| {
            let mut g = duel(key, plans);
            even(&mut g, 0.0);
            let secs = stages(6.0);
            let front = g.aloft.front;
            let mut work = 0.0;
            for _ in 0..secs as u32 {
                fair(&mut g, 1);
                work += g.wings_over(side, Mission::Strike, front)
                    - g.wings_over(1 - side, Mission::Strike, front);
            }
            let left = |s: usize| g.aloft.have(s).iter().sum::<f32>();
            work / secs * 5.0 + (left(side) - left(1 - side)) / 10.0
        };
        one([a, b], 0) + one([b, a], 1)
    };
    let table = at_once(plans, |a| plans.map(|b| worth(a, b)));
    for (i, row) in table.iter().enumerate() {
        let beats = (0..4).filter(|&j| j != i && row[j] > 0.0).count();
        println!("{:?}: {row:.2?}", plans[i]);
        assert!(
            beats < 3,
            "{key}: {:?} beats all others: {table:?}",
            plans[i]
        );
    }
}
#[test]
fn a_head_start_does_not_grow() {
    let mut g = duel("gazala", [(5, false); 2]);
    even(&mut g, 0.2);
    let ratio = |g: &Game| g.aloft.have(0)[0] / g.aloft.have(1)[0];
    let first = ratio(&g);
    let secs = stages(15.0) as u32;
    fair(&mut g, secs);
    let last = ratio(&g);
    assert!(last < first + 0.12, "{first} {last}");
}
#[test]
fn a_field_that_is_taken_costs_aircraft_and_is_no_use_at_once() {
    let mut g = quiet("gazala");
    let i = best_field(&g, 1);
    let town = rules().airfields[g.aloft.fields[i].row].town.unwrap();
    let before = g.aloft.have(1).iter().sum::<f32>();
    g.owner[town] = 0;
    fair(&mut g, 1);
    assert_eq!(g.aloft.fields[i].side, 0);
    assert!(!g.usable(i));
    assert!(g.aloft.sides[1].lost[2] > 1.0);
    assert!(g.aloft.have(1).iter().sum::<f32>() < before);
    let secs = stages(2.0) as u32;
    fair(&mut g, secs);
    assert!(g.usable(i));
}
#[test]
fn a_raid_digs_craters_and_they_are_filled() {
    let mut g = duel("gazala", [(2, true), (5, false)]);
    let i = g.aloft.sides[0].tasks[0].at;
    let secs = stages(1.0) as u32;
    fair(&mut g, secs);
    let hit = g.aloft.fields[i].fit;
    assert!(hit < 0.97, "{hit}");
    let off = Command::Target {
        aim: AIMS.len(),
        at: 9,
    };
    g.command(0, off).unwrap();
    assert!(g.aloft.sides[0].tasks.is_empty());
    fair(&mut g, secs * 3);
    assert!(g.aloft.fields[i].fit > hit);
}
#[test]
fn a_player_names_three_targets_at_most() {
    let mut g = quiet("gazala");
    let ours: Vec<usize> = (0..g.units.len())
        .filter(|&u| g.units[u].side == 1 && !g.units[u].gone)
        .take(4)
        .collect();
    assert_eq!(ours.len(), 4);
    for &u in &ours {
        g.units[u].seen = Some((g.units[u].hex, 0));
    }
    let mut send = |u: usize| g.command(0, Command::Target { aim: 0, at: u });
    for &u in &ours[..3] {
        assert_eq!(send(u), Ok(()));
    }
    assert_eq!(send(ours[3]), Err(Refusal::TooManyTargets));
    assert_eq!(send(ours[0]), Ok(()));
    let own = g.units.iter().position(|u| u.side == 0).unwrap();
    let sent = g.command(0, Command::Target { aim: 0, at: own });
    assert_eq!(sent, Err(Refusal::NoTarget));
    // The staff leave them alone.
    g.auto_air[0] = true;
    fair(&mut g, 20);
    let kept = g.aloft.sides[0].tasks.iter().filter(|t| t.chosen).count();
    assert_eq!(kept, 3);
}
#[test]
fn each_sort_of_target_is_hit() {
    let mut g = quiet("gazala");
    g.auto_air = [false; 2];
    let port = town(&g, "tobruk");
    let level = g.level[port];
    let sent = Command::Target {
        aim: Aim::Port as usize,
        at: port,
    };
    g.command(0, sent).unwrap();
    let u = (0..g.units.len())
        .find(|&u| g.units[u].side == 1 && g.sight[0][g.units[u].hex])
        .unwrap();
    let points = g.units[u].points();
    g.command(0, Command::Target { aim: 0, at: u }).unwrap();
    let secs = stages(1.0) as u32;
    fair(&mut g, secs);
    assert!(g.level[port] < level);
    assert!(g.units[u].bombed > 0.0 && g.units[u].points() < points);
}
#[test]
fn the_shares_are_tenths() {
    let mut g = quiet("gazala");
    let mut send = |job, wings| g.command(0, Command::Air { job, wings });
    assert_eq!(send(0, 11), Err(Refusal::NoWings));
    for job in 1..6 {
        send(job, 0).unwrap();
    }
    send(0, 10).unwrap();
    send(1, 7).unwrap();
    assert_eq!(send(2, 4), Err(Refusal::NoWings));
    send(2, 3).unwrap();
}
#[test]
fn the_same_orders_give_the_same_air_war() {
    let play = |_: usize| {
        let mut g = Game::of(7, number("crusader"), 0);
        for tick in 0..6000 {
            if tick == 900 {
                let _ = g.command(
                    0,
                    Command::Target {
                        aim: Aim::Port as usize,
                        at: town(&g, "matruh"),
                    },
                );
            }
            g.step();
        }
        g.digest()
    };
    let all = at_once([0, 1], play);
    assert_eq!(all[0], all[1]);
}
