//! An air war with targets.
use super::*;

/// The Coalition with all its wings on strikes and no fight, and an Iraqi unit that it sees.
fn over_kuwait() -> (Game, usize) {
    let mut g = quiet("gulf");
    let u = (0..g.units.len())
        .find(|&u| g.units[u].side == 1 && g.sight[0][g.units[u].hex])
        .expect("somebody in sight");
    g.auto_air[0] = false;
    g.air[0] = [0, g.wings_of(0), 0, 0, 0, 0];
    g.command(0, Command::Bomb { unit: u }).unwrap();
    (g, u)
}

#[test]
fn only_a_campaign_with_air_defences_has_targets() {
    for (i, s) in theatres().flat_map(|t| &t.scenarios).enumerate() {
        assert_eq!(
            Game::of(1, i, 0).air_war(),
            s.row.flak != [0.0; 2],
            "{}",
            s.key
        );
        assert!(!Game::of(1, i, 1).air_war(), "{}", s.key);
    }
    let mut g = quiet("crusader");
    let sent = g.command(0, Command::Bomb { unit: 0 });
    assert_eq!(sent, Err(Refusal::NoWings));
}
#[test]
fn bombs_hit_the_target_and_nobody_else() {
    let (mut g, u) = over_kuwait();
    let before: Vec<f32> = g.units.iter().map(|u| u.points()).collect();
    let news = fair(&mut g, 30);
    assert_eq!(g.skies.target[0], Some(u));
    assert!(g.units[u].points() < before[u] * 0.97);
    for (i, unit) in g.units.iter().enumerate().filter(|(i, _)| *i != u) {
        assert_eq!(unit.bombed, 0.0, "{i}");
    }
    let told = |e: &cna_sim::Event| e.what == What::Bombed && e.a as usize == u;
    assert!(news.iter().any(told) || g.units[u].bombed < 0.05);
}
#[test]
fn a_unit_on_the_move_is_hit_harder() {
    let (mut g, u) = over_kuwait();
    fair(&mut g, 1);
    let still = g.bomb_harm(0);
    let next = g
        .map
        .grid
        .around(g.units[u].hex)
        .into_iter()
        .flatten()
        .next();
    g.units[u].way = vec![next.unwrap()];
    assert!(g.bomb_harm(0) > still * 1.5);
}
#[test]
fn guns_wear_the_wings_down_and_cover_hunts_the_guns() {
    let (mut g, _) = over_kuwait();
    let guns = g.skies.flak[1];
    fair(&mut g, 60);
    assert!(g.skies.mending[0] > 0.1);
    assert_eq!(g.skies.flak[1], guns);
    for (job, wings) in [(1, 0), (0, g.wings_of(0))] {
        g.command(0, Command::Air { job, wings }).unwrap();
    }
    fair(&mut g, 60);
    assert!(g.skies.flak[1] < guns * 0.8);
}
#[test]
fn the_staff_take_the_target_back() {
    let (mut g, u) = over_kuwait();
    g.command(0, Command::Bomb { unit: usize::MAX }).unwrap();
    assert!(!g.skies.chosen[0]);
    // Nobody can bomb his own, or what he does not see.
    let own = g.units.iter().position(|u| u.side == 0).unwrap();
    assert_eq!(
        g.command(0, Command::Bomb { unit: own }),
        Err(Refusal::NoUnit)
    );
    g.command(0, Command::Bomb { unit: u }).unwrap();
    g.units[u].gone = true;
    fair(&mut g, 2);
    assert!(g.skies.target[0] != Some(u) && !g.skies.chosen[0]);
}
#[test]
fn without_tankers_few_wings_reach_what_is_far_behind_the_front() {
    let (mut g, iraqi) = over_kuwait();
    // The Coalition has tankers, and Iraq has none.
    let hex = place(&g, "basra");
    put(&mut g, iraqi, hex);
    assert_eq!(g.reached(iraqi, 0), 1.0);
    let ours = first(&g, 0);
    let kuwait = place(&g, "kuwait");
    put(&mut g, ours, kuwait);
    assert_eq!(g.reached(ours, 1), 1.0);
    let far = |g: &Game, h: usize| {
        let units = g.units.iter().filter(|u| u.side == 1 && !u.gone);
        let towns = (0..g.owner.len()).filter(|&t| g.owner[t] == 1);
        units
            .map(|u| u.hex)
            .chain(towns.map(|t| g.map.towns[t].hex))
            .all(|o| g.map.grid.distance(o, h) > rules().bombing.far)
    };
    let away = (0..g.map.grid.len()).find(|&h| far(&g, h)).unwrap();
    put(&mut g, ours, away);
    assert_eq!(g.reached(ours, 1), rules().bombing.deep);
}
